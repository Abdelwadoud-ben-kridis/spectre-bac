// Comptes : e-mail + mot de passe (Firebase Auth), progression dans Firestore, sans bibliothèque.
// Chaque résultat porte sa date : entre deux appareils, le plus récent gagne, exercice par exercice.
(()=>{
const C=window.COMPTES;if(!C)return;
const $=id=>document.getElementById(id),ls=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(k));v===null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){return null}};
const raw=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){return null}};
const AUTH='https://identitytoolkit.googleapis.com/v1/accounts:',DOC=u=>`https://firestore.googleapis.com/v1/projects/${C.projectId}/databases/(default)/documents/progress/${u}`;
let U=ls('dossier.user'),tok=null,exp=0,state='',mode='in',running=null,again=false,timer;

const MSG={EMAIL_EXISTS:'Un compte existe déjà avec cet e-mail. Connecte-toi.',INVALID_LOGIN_CREDENTIALS:'E-mail ou mot de passe incorrect.',INVALID_PASSWORD:'E-mail ou mot de passe incorrect.',EMAIL_NOT_FOUND:'E-mail ou mot de passe incorrect.',INVALID_EMAIL:'Cet e-mail n’est pas valide.',WEAK_PASSWORD:'Choisis un mot de passe d’au moins 8 caractères.',TOO_MANY_ATTEMPTS_TRY_LATER:'Trop d’essais. Réessaie dans quelques minutes.',USER_DISABLED:'Ce compte est désactivé.',CREDENTIAL_TOO_OLD_LOGIN_AGAIN:'Par sécurité, déconnecte-toi, reconnecte-toi, puis recommence.',net:'Pas de connexion internet. Réessaie.'};
const say=e=>MSG[e.code]||'Un problème est survenu. Réessaie.';
async function call(url,o={}){
  let r;try{r=await fetch(url,{cache:'no-store',...o})}catch(e){throw{code:'net'}}
  const j=await r.json().catch(()=>({}));if(!r.ok)throw{code:String(j.error?.message||'').split(/[ :]/)[0],status:r.status,kind:j.error?.status};return j;
}
const post=(m,b)=>call(AUTH+m+'?key='+C.apiKey,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});
async function token(){
  if(tok&&Date.now()<exp)return tok;const u=U;
  try{const j=await call('https://securetoken.googleapis.com/v1/token?key='+C.apiKey,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(u.rt)});
    if(U!==u)throw{code:'gone'};tok=j.id_token;exp=Date.now()+(j.expires_in-120)*1000;u.rt=j.refresh_token;ls('dossier.user',u);return tok}
  catch(e){if(e.status===400&&U===u){U=null;tok=null;ls('dossier.user',null);state='';draw();throw{code:'gone'}}throw e}
}

// S : {exercice:[résultat,date]}, '_' = dernier exercice ouvert
function stamp(){
  const S=ls('dossier.sync')||{},m=ls('dossier.marks')||{};m._=raw('dossier.last')||'';
  for(const id of new Set([...Object.keys(S),...Object.keys(m)])){const v=m[id]||'';if(v!==(S[id]?S[id][0]:''))S[id]=[v,Math.max(Date.now(),(S[id]?S[id][1]:0)+1)]}
  ls('dossier.sync',S);return S;
}
const merge=(a,b)=>{const o={...a};for(const id in b)if(!o[id]||b[id][1]>o[id][1])o[id]=b[id];return o};
const same=(a,b)=>{const k=Object.keys(a);return k.length===Object.keys(b).length&&k.every(i=>b[i]&&b[i][0]===a[i][0]&&b[i][1]===a[i][1])};
const clean=o=>Object.fromEntries(Object.entries(o||{}).filter(([k,v])=>/^(_|\w+-\d+)$/.test(k)&&Array.isArray(v)&&(k==='_'?/^(\w+-\d+)?$/:/^(ok|re)?$/).test(v[0])&&v[1]>0));
function apply(S){const m={};for(const id in S)if(id!=='_'&&S[id][0])m[id]=S[id][0];ls('dossier.sync',S);ls('dossier.marks',m);if(S._&&S._[0])raw('dossier.last',S._[0]);dispatchEvent(new Event('dossier:sync'))}
const wipe=()=>{['dossier.marks','dossier.sync','dossier.last','dossier.owner'].forEach(k=>raw(k,null));dispatchEvent(new Event('dossier:sync'))};

async function once(u){
  for(let i=0;i<5;i++){
    const h={Authorization:'Bearer '+await token()};let d=null;
    try{d=await call(DOC(u.uid),{headers:h})}catch(e){if(e.status!==404)throw e}
    if(U!==u)throw{code:'gone'};
    let R={};try{R=clean(JSON.parse(d?.fields?.data?.stringValue||'{}'))}catch(e){}
    const S=stamp(),N=merge(S,R);if(!same(N,S))apply(N);if(d&&same(N,R))return;
    // on n'écrit que si personne d'autre n'a écrit entre-temps ; sinon on relit et on recommence
    try{await call(DOC(u.uid)+'?currentDocument.'+(d?'updateTime='+encodeURIComponent(d.updateTime):'exists=false'),{method:'PATCH',headers:{...h,'Content-Type':'application/json'},body:JSON.stringify({fields:{data:{stringValue:JSON.stringify(N)}}})});return}
    catch(e){if(!['FAILED_PRECONDITION','ALREADY_EXISTS','ABORTED'].includes(e.kind))throw e}
  }
  throw{code:'busy'};
}
function sync(){
  if(!U)return Promise.resolve(false);if(running){again=true;return running}
  const u=U;state='wait';draw();
  return running=(async()=>{let ok=true;do{again=false;try{await once(u)}catch(e){ok=false}}while(again&&ok&&U===u);running=null;if(U===u){state=ok?'ok':'err';draw()}return ok})();
}
const soon=()=>{clearTimeout(timer);timer=setTimeout(sync,900)};

async function enter(email,pw){
  const j=await post(mode==='up'?'signUp':'signInWithPassword',{email,password:pw,returnSecureToken:true});
  const own=raw('dossier.owner');if(own&&own!==j.localId)wipe();raw('dossier.owner',j.localId);
  U={uid:j.localId,email:j.email,rt:j.refreshToken};tok=j.idToken;exp=Date.now()+(j.expiresIn-120)*1000;ls('dossier.user',U);await sync();
}
function leave(){U=null;tok=null;state='';clearTimeout(timer);ls('dossier.user',null);wipe();mode='in';draw()}

const D=document.createElement('dialog');D.className='compte';D.setAttribute('aria-labelledby','ct');document.body.append(D);
const note=(t,good)=>{const n=D.querySelector('.cnote');n.textContent=t;n.classList.toggle('good',!!good)};
const busy=b=>D.querySelectorAll('button:not(.cx),input').forEach(e=>e.disabled=b);
const X='<button class="ic cx" type="button" aria-label="Fermer"><svg viewBox="0 0 20 20"><path d="M5 5l10 10M15 5L5 15"/></svg></button>';
function form(keep=''){
  const up=mode==='up',lost=mode==='lost';
  D.innerHTML=`${X}<form><h2 id="ct">${up?'Créer un compte':lost?'Mot de passe oublié':'Se connecter'}</h2><p class="csub">${lost?'Tu recevras un lien pour en choisir un nouveau.':'Retrouve ta progression sur tous tes appareils.'}</p>
  <label>E-mail<input name="email" type="email" autocomplete="email" required></label>
  ${lost?'':`<label>Mot de passe<input name="pw" type="password" autocomplete="${up?'new-password':'current-password'}" ${up?'minlength="8" ':''}required></label>`}
  ${up?'<p class="csmall">8 caractères au moins. Nous gardons ton e-mail et ta progression, rien d’autre.</p>':''}<p class="cnote" role="alert"></p>
  <button class="cgo">${up?'Créer mon compte':lost?'Envoyer le lien':'Se connecter'}</button>
  <p class="calt">${up?'<button type="button" data-go="in">J’ai déjà un compte</button>':lost?'<button type="button" data-go="in">Retour</button>':'<button type="button" data-go="up">Créer un compte</button><button type="button" data-go="lost">Mot de passe oublié</button>'}</p></form>`;
  const e=D.querySelector('[name=email]');e.value=keep;(keep&&!lost?D.querySelector('[name=pw]'):e).focus();
}
function panel(sure){
  const m=Object.values(ls('dossier.marks')||{}),n=k=>m.filter(v=>v===k).length;
  D.innerHTML=`${X}<h2 id="ct">Mon compte</h2><p class="csub cmail"></p><dl><div><dt>Réussis</dt><dd>${n('ok')}</dd></div><div><dt>À refaire</dt><dd>${n('re')}</dd></div></dl>
  <p class="cstate" role="status"></p><p class="cnote" role="alert"></p>
  ${sure==='del'?'<p class="csmall">Ton compte et ta progression seront effacés pour toujours.</p><button class="cgo red" data-do="del2">Supprimer définitivement</button><p class="calt"><button data-do="back">Annuler</button></p>'
  :sure==='out'?'<p class="csmall">Tes derniers résultats ne sont pas encore enregistrés en ligne. Si tu te déconnectes, ils seront perdus.</p><button class="cgo red" data-do="out2">Se déconnecter quand même</button><p class="calt"><button data-do="back">Annuler</button></p>'
  :'<button class="cgo plain" data-do="out">Se déconnecter</button><p class="calt"><button data-do="del">Supprimer mon compte</button></p>'}`;
  D.querySelector('.cmail').textContent=U.email;draw();
}
function draw(){
  document.querySelectorAll('.acc').forEach(b=>{b.hidden=false;b.classList.toggle('in',!!U);b.classList.toggle('err',!!U&&state==='err');b.setAttribute('aria-label',U?'Mon compte'+(state==='err'?', progression non enregistrée':''):'Se connecter');b.querySelector('span').textContent=U?U.email[0].toUpperCase():'Se connecter'});
  const s=D.querySelector('.cstate');if(s){s.textContent=state==='ok'?'Progression enregistrée':state==='err'?'Pas encore enregistrée. Nouvel essai dès que la connexion revient.':'Enregistrement…';s.classList.toggle('bad',state==='err')}
}
const show=()=>{if(U){panel();sync().then(()=>{if(D.open&&U&&D.querySelector('dl')&&!D.querySelector('.red'))panel()})}else{mode='in';form()}if(!D.open)D.showModal();if(!U)D.querySelector('input').focus()};
document.querySelectorAll('.acc').forEach(b=>b.onclick=show);
D.addEventListener('keydown',e=>e.stopPropagation());
let down;D.addEventListener('pointerdown',e=>down=e.target);
D.addEventListener('click',async e=>{
  if(e.target===D&&down===D||e.target.closest('.cx'))return D.close();
  const g=e.target.closest('[data-go]'),a=e.target.closest('[data-do]')?.dataset.do;
  if(g){const k=D.querySelector('[name=email]').value;mode=g.dataset.go;return form(k)}
  if(a==='del')panel('del');else if(a==='back')panel();else if(a==='out2'){leave();D.close()}
  else if(a==='out'){busy(true);clearTimeout(timer);if(running)await running;if(await sync()){leave();D.close()}else if(U)panel('out');else D.close()}
  else if(a==='del2'){busy(true);const u=U;
    try{const t=await token();await post('lookup',{idToken:t});await call(DOC(u.uid),{method:'DELETE',headers:{Authorization:'Bearer '+t}});await post('delete',{idToken:t});leave();D.close()}
    catch(x){if(U){busy(false);note(say(x));sync()}else D.close()}}
});
D.addEventListener('submit',async e=>{e.preventDefault();const f=e.target,em=f.email.value.trim(),pw=f.pw?.value;note('');busy(true);
  try{if(mode==='lost'){try{await post('sendOobCode',{requestType:'PASSWORD_RESET',email:em})}catch(x){if(x.code!=='EMAIL_NOT_FOUND')throw x}busy(false);note('Si un compte existe avec cet e-mail, le lien est parti. Regarde aussi dans les spams.',true)}
    else{await enter(em,pw);D.close()}}
  catch(x){busy(false);note(say(x))}});

addEventListener('dossier:mark',()=>{stamp();if(U)soon()});
addEventListener('online',sync);let seen=Date.now();
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){if(U){clearTimeout(timer);sync()}}else if(Date.now()-seen>20000){seen=Date.now();sync()}});
addEventListener('storage',e=>{if(e.key==='dossier.user'){U=ls('dossier.user');tok=null;state=U?state:'';draw();if(D.open)D.close()}});
draw();sync();
})();
