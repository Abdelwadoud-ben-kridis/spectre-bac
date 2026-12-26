(()=>{
const DATA='data/',D={},wait={};
window.SP={put:(k,v)=>{D[k]=v}};
const need=k=>D[k]?Promise.resolve(D[k]):wait[k]=wait[k]||new Promise((ok,no)=>{const s=document.createElement('script');s.src=DATA+k+'.js';s.onload=()=>ok(D[k]);s.onerror=no;document.head.append(s)});
// KaTeX n'est chargé qu'à la première formule : l'accueil s'affiche sans l'attendre
let tx;const tex=()=>tx||(tx=Promise.all([['link','href','katex.min.css'],['script','src','katex.min.js']].map(([t,a,f])=>new Promise((ok,no)=>{const e=document.createElement(t);if(t==='link')e.rel='stylesheet';e[a]='katex/'+f;e.onload=ok;e.onerror=()=>{tx=null;e.remove();no(Error(f))};t==='link'?document.querySelector('link[href="style.css"]').before(e):document.head.append(e)}))));
const $=id=>document.getElementById(id),B=document.body,still=matchMedia('(prefers-reduced-motion:reduce)');
const MAT={maths:'Mathématiques',physique:'Physique',chimie:'Chimie',svt:'SVT'};
const SRC={off:'Officiel',red:'Rédigé pour le livre',teach:'Proposé par un professeur'};
const SRCR={off:'Officiel',red:'Rédigé, non officiel'};
const store={get:()=>{try{return JSON.parse(localStorage.getItem('dossier.marks'))||{}}catch(e){return{}}},set:m=>{try{localStorage.setItem('dossier.marks',JSON.stringify(m))}catch(e){}}};
const icon=n=>`<svg aria-hidden="true"><use href="#i-${n}"/></svg>`,esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
// réo : l'université et le groupe à la place de Principale / Contrôle
const ses=x=>x.k==='reo'?'Réo '+x.uni+(x.gr?', '+x.gr:'')+(x.au?', session d’'+x.au:''):x.s?'Contrôle':'Principale';
const low=x=>x.k==='reo'?'r'+ses(x).slice(1):ses(x).toLowerCase(),flat=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const EASE='cubic-bezier(.3,.7,.1,1)',phone=()=>innerWidth<=900;

let EX=[],BY={},CH={},cur=null,list=[];

// Temps conseillé, arrondi à 5 minutes. Bac : 3 h pour 20 points, donc 9 minutes par point. Réo : 2 h pour 20 points, donc 6. Sans points, pas de temps.
const PTS={'ES1-15':'5','CX1-13':'5'}; // absents de la table, lus dans l'énoncé officiel
const time=(p,k)=>{if(!p)return'';const m=Math.round(parseFloat(p.replace(',','.'))*k/5)*5;return m<60?m+'\u00a0min':'1\u00a0h'+(m>60?'\u00a0'+String(m-60).padStart(2,'0'):'')};
function build(T,R){
  T.chap.forEach(c=>CH[c[0]]=c);
  const g={};T.q.forEach(q=>(g[q[0]]=g[q[0]]||[]).push(q));
  EX=Object.keys(g).map(id=>{const e=T.ex[id],n={};g[id].forEach(q=>{const c=q[2].split('.')[0];n[c]=(n[c]||0)+1});
    const x={id,k:'bac',y:e[0],s:e[1],pts:e[2]||PTS[id],st:e[3],pe:e[4],bk:e[6],name:e[7].replace(/\s*·\s*/g,', ').replace(/ ([:;?!\/])/g,'\u00a0$1'),ch:Object.keys(n).sort((a,b)=>n[b]-n[a])[0],qs:g[id].map(q=>q[1]),p:Math.min(99,Math.max(1,Math.round(NIVEAU[id])))};
    x.t=time(x.pts,9);x.find=flat([x.name,x.y,ses(x),CH[x.ch][2],MAT[CH[x.ch][1]],'bac'].join(' '));return BY[id]=x});
  // la réorientation : mêmes chapitres, ses propres fichiers, chargés seulement quand on ouvre un exercice
  if(R)Object.entries(R.ex).forEach(([id,e])=>{
    const x={id,k:'reo',y:e[0],s:2,uni:e[1],gr:e[2].replace('gr. ','gr.\u00a0'),pts:e[3],st:e[4],pe:e[5],bk:e[7],name:e[8].replace(/ ([:;?!\/])/g,'\u00a0$1'),ch:e[9],tag:e[10],hp:e[10]==='Hors programme',num:e[11],au:e[12],qs:e[13],p:Math.min(99,Math.max(1,Math.round(e[14]))),te:e[15]};
    x.t=x.pts?time(x.pts,6):x.te?time(String(x.te),1):'';x.find=flat([x.name,x.y,ses(x),x.tag,CH[x.ch][2],MAT[CH[x.ch][1]],'reorientation',id].join(' '));EX.push(BY[id]=x)});
}

/* ---------- texte officiel ---------- */
function math(root){root.querySelectorAll('k,kd').forEach(k=>{katex.render(k.textContent,k,{displayMode:k.localName==='kd',throwOnError:false,strict:false})})}
async function figs(root){
  const F=[...root.querySelectorAll('figure[data-f]')];
  F.forEach(f=>{const[w,h]=f.dataset.r.split('/');f.style.width=f.dataset.w+'%';f.style.setProperty('--w',f.dataset.w+'%');f.style.aspectRatio=w+'/'+h});
  await Promise.all(F.map(async f=>{const[k,i]=f.dataset.f.split('/'),d=await need(k),m=new Image();m.alt='Figure de l’exercice';m.src=d[i];f.append(m)}));
}
function tables(root){root.querySelectorAll('table').forEach(t=>{if(t.parentElement.closest('table'))return;const d=document.createElement('div');d.className='tw';t.replaceWith(d);d.append(t)})}
// relie « 2. a) » de l'énoncé à la question 2a du corrigé
function link(root,names){
  const set=new Set(names),go=(n,id)=>{n.classList.add('go');n.dataset.q=id;n.tabIndex=0;n.role='button';n.setAttribute('aria-label',n.textContent+' : voir le corrigé')};
  if(cur.k==='reo')return root.querySelectorAll('.n[data-q]').forEach(n=>{if(set.has(n.dataset.q))go(n,n.dataset.q)}); // déjà reliées par pipeline/reo.py
  let sec='',num='',done=0;
  root.querySelectorAll('.h,.li').forEach(el=>{
    if(el.classList.contains('h')){const m=el.textContent.trim().match(/^(?:partie\s*)?([IVX]+|[A-D])(?=[\s.):\/–-]|$)/i);if(m){sec=m[1].toUpperCase();num=''}return}
    [...el.children].filter(n=>n.classList.contains('n')).forEach(n=>{
      const t=n.textContent.replace(/[\s.)°\/–-]+$/g,'').trim();let id;
      if(/^[IVX]+$|^[A-D]$/.test(t)){sec=t;num='';id=sec}
      else if(/^\d+(\.\d+)?$/.test(t)){num=t;id=sec+num}
      else if(/^[a-z]\d?$/.test(t))id=sec+num+t;
      if(id&&set.has(id)){go(n,id);done++}
    })});
  return done;
}

/* ---------- la page ---------- */
// une formule plus large que la page défile seule, sans pousser le texte
function wide(){document.querySelectorAll('.body k').forEach(k=>k.classList.remove('wide'));
  const L=[...document.querySelectorAll('.body k')].filter(k=>{const h=k.querySelector('.katex-html');if(!h)return;const w=k.closest('td,th,.b,p,li,.body').clientWidth;return w&&!k.closest('td,th')&&[...h.children].some(b=>b.offsetWidth>w)});L.forEach(k=>k.classList.add('wide'));
  // réo : un tableau trop large se serre un peu avant de défiler
  if(cur&&cur.k==='reo')document.querySelectorAll('.tw').forEach(t=>{t.classList.remove('serre','serre2');for(const c of['serre','serre2'])if(t.scrollWidth>t.clientWidth+1)t.classList.add(c)})}
const isOpen=()=>B.classList.contains('open');
// l'énoncé glisse à gauche, le corrigé entre à droite
function toggle(v=!isOpen()){
  if(v===isOpen())return;const s=$('sheet'),a=s.getBoundingClientRect().left;
  B.classList.toggle('open',v);$('see').setAttribute('aria-pressed',v);$('seet').textContent=v?(phone()?'Énoncé':'Fermer le corrigé'):(phone()?'Corrigé':'Voir le corrigé');
  wide();if(!v)focusQ(null);
  if(still.matches)return;
  const d=a-s.getBoundingClientRect().left;if(!phone()&&d)s.animate([{transform:`translateX(${d}px)`},{transform:'none'}],{duration:420,easing:EASE});
  if(v)$('csheet').animate([{opacity:0,transform:phone()?'translateY(24px)':'translateX(56px)'},{opacity:1,transform:'none'}],{duration:phone()?260:420,easing:EASE});
}
let ft;
function focusQ(q){
  document.querySelectorAll('.chips button,.n.go').forEach(b=>{const on=!!q&&b.dataset.q===q;b.classList.toggle('on',on);if(on&&b.matches('.chips *')){const c=b.parentElement;c.scrollTo({left:b.offsetLeft-c.clientWidth/2,behavior:still.matches?'auto':'smooth'})}});
  const c=$('cbody');clearTimeout(ft);c.querySelectorAll('.hit').forEach(x=>x.classList.remove('hit'));
  if(!q)return;const m=D['c'+cur.bk][cur.id][1][q];if(!m)return;
  const hit=[...c.children].filter(p=>+p.dataset.i>=m[0]&&+p.dataset.i<m[1]);if(!hit.length)return;
  hit.forEach(p=>p.classList.add('hit'));ft=setTimeout(()=>hit.forEach(p=>p.classList.remove('hit')),1800);
  const s=$('cscroll');s.scrollTo({top:s.scrollTop+hit[0].getBoundingClientRect().top-s.getBoundingClientRect().top-$('chead').offsetHeight-16,behavior:still.matches?'auto':'smooth'});
}
function openAt(q){toggle(true);focusQ(q)}
function row(x,m,far){return`<button class="row" data-e="${x.id}" ${x===cur?'aria-current="page"':''}><span class="y">${x.y}<small>${x.t}</small></span><span class="t"><b>${esc(x.name)}</b><small>${far?CH[x.ch][2]+', ':''}${far?low(x):ses(x)}, difficulté ${x.p} %</small></span><span class="st ${m[x.id]||''}">${m[x.id]?icon(m[x.id]):''}</span></button>`}
// hors programme : caché, sauf si on le demande
const seen=(x,w)=>!x.hp||w.includes('hors');
function side(){
  const m=store.get(),w=flat($('q').value.trim()).split(/\s+/).filter(Boolean),L=w.length?EX.filter(x=>seen(x,w)&&w.every(k=>x.find.includes(k))).sort((a,b)=>b.y-a.y):list;
  $('rows').innerHTML=L.slice(0,60).map(x=>row(x,m,w.length>0)).join('')||'<p class="none">Aucun exercice trouvé.</p>';
  const ok=list.filter(x=>m[x.id]==='ok').length;$('prog').textContent=w.length?L.length+(L.length>1?' exercices':' exercice'):`${ok} sur ${list.length} réussis`;
  $('bar').style.transform=`scaleX(${ok/list.length})`;$('bar').parentElement.hidden=w.length>0;
}
function marks(){
  const m=store.get()[cur.id];document.querySelectorAll('.marks button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===m));side();
}
async function show(id){
  const x=BY[id];if(!x)return;const from=$('app').hidden;cur=x;try{localStorage.setItem('dossier.last',id)}catch(e){}const only=HOME.kind()&&x.k;list=EX.filter(e=>e.ch===x.ch&&(!only||e.k===only)&&(!e.hp||e===x)).sort((a,b)=>b.y-a.y||a.s-b.s||a.id.localeCompare(b.id,'fr',{numeric:true}));
  const T=D.table,ch=CH[x.ch],[q,c]=await Promise.all([need('q'+x.bk),need('c'+x.bk),tex()]);if(cur!==x)return;
  document.title=`${x.name}, ${x.y}`;$('home').hidden=true;$('app').hidden=false;B.classList.remove('menu');toggle(false);
  $('mat').textContent=MAT[ch[1]];$('chap').textContent=$('chap2').textContent=ch[2];$('title').textContent=x.name;
  const reo=x.k==='reo';
  $('facts').innerHTML=(reo?[`<b class="reo">Réo</b> ${x.uni} ${x.y}${x.gr?', '+x.gr:''}${x.au?', session d’'+x.au:''}`,x.pts&&x.pts+(x.pts==='1'?' point':' points'),x.t&&(x.pts?`<span title="Le temps à l’examen : 2 h pour 20 points, soit 6 min par point">Environ ${x.t}</span>`:`<span title="Le sujet ne donne pas les points : temps estimé d’après la longueur de l’exercice, pour un sujet de 2 h">Environ ${x.t}, estimé</span>`),`<span title="Estimation : plus difficile que ${x.p} % des exercices du bac de la même matière">Difficulté estimée ${x.p} %</span>`,`<span title="Partie du programme">${x.tag}</span>`,`Livre réo ${x.num}, page ${x.pe}`]
    :[`${ses(x)} ${x.y}`,x.pts+' points',`<span title="Le temps à l’examen : 3 h pour 20 points, soit 9 min par point">Environ ${x.t}</span>`,`<span title="Estimation : plus difficile que ${x.p} % des exercices de la même matière">Difficulté ${x.p} %</span>`,`${T.books[x.bk][0]}, page ${x.pe}`]).filter(Boolean).map(t=>`<li>${t}</li>`).join('');
  $('src').textContent=reo?SRCR[x.st]:SRC[x.st]||'';
  $('credit').hidden=!reo;$('credit').textContent=reo?`Source : ${x.uni}, sujet de réorientation ${x.y}. Document via tariqi.tn.`:'';
  const E=$('ebody'),C=$('cbody'),ce=c[id],qs=x.qs.filter(n=>ce[1][n]);
  E.innerHTML=q.s[q.e[id]];C.innerHTML=Object.entries(ce[0]).map(([i,h])=>`<div class="part" data-i="${i}">${h}</div>`).join('');if(reo)C.insertAdjacentHTML('afterbegin',`<p class="srcl">Corrigé : ${SRCR[x.st].toLowerCase()}</p>`);
  link(E,qs);$('chips').innerHTML=qs.map(n=>`<button data-q="${n}">${n}</button>`).join('');
  [E,C].forEach(r=>{math(r);tables(r)});$('enonce').scrollTop=$('cscroll').scrollTop=0;wide();marks();
  const i=list.indexOf(x);$('prev').disabled=!i;$('next').disabled=i===list.length-1;$('pos').textContent=`${i+1} sur ${list.length}`;
  $('rows').querySelector('[aria-current]')?.scrollIntoView({block:'nearest'});
  if(!still.matches&&!from)$('sheet').animate([{opacity:.0},{opacity:1}],{duration:180});
  const F=Promise.all([figs(E),figs(C)]);if(!from)await F;else F.then(()=>{if(cur===x&&!$('app').hidden)B.dataset.ready=id});if(!from)B.dataset.ready=id;
}
const step=d=>{const x=list[list.indexOf(cur)+d];if(x)location.hash=x.id};
const menu=()=>B.classList.toggle(phone()?'menu':'noside');

$('see').onclick=()=>toggle();$('menu').onclick=menu;$('veil').onclick=()=>B.classList.remove('menu');
$('chips').onclick=e=>{const b=e.target.closest('[data-q]');if(b)focusQ(b.dataset.q)};
$('ebody').onclick=e=>{const n=e.target.closest('.go');if(n)openAt(n.dataset.q)};
$('ebody').onkeydown=e=>{const n=e.target.closest('.go');if(n&&(e.key==='Enter'||e.key===' ')){e.preventDefault();openAt(n.dataset.q)}};
document.querySelector('.marks').onclick=e=>{const b=e.target.closest('button');if(!b)return;const m=store.get();if(m[cur.id]===b.dataset.m)delete m[cur.id];else m[cur.id]=b.dataset.m;store.set(m);marks();dispatchEvent(new Event('dossier:mark'))};
addEventListener('dossier:sync',()=>{if(!$('app').hidden&&cur)marks();else if(!$('home').hidden)HOME.refresh()});
$('rows').onclick=e=>{const b=e.target.closest('[data-e]');if(b){location.hash=b.dataset.e;B.classList.remove('menu')}};
$('q').oninput=side;
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);$('print').onclick=()=>print();
addEventListener('resize',wide);
addEventListener('keydown',e=>{if($('app').hidden)return;if(e.target===$('q')){if(e.key==='Escape'){$('q').value='';side();$('q').blur()}return}
  if(e.ctrlKey||e.metaKey||e.altKey)return;if(e.key==='c')toggle();else if(e.key==='/'){e.preventDefault();B.classList.remove('noside');$('q').focus()}else if(e.key==='Escape')toggle(false);else if(e.key==='ArrowRight')step(1);else if(e.key==='ArrowLeft')step(-1)});
// accueil <-> exercice : la feuille de l'aperçu devient la page
const route=()=>{const h=location.hash.slice(1),go=()=>BY[h]?show(h):HOME.open(),swap=!!BY[h]===$('app').hidden;
  if(!swap||still.matches||!document.startViewTransition)return go();
  document.documentElement.classList.add('vt');document.startViewTransition(go).finished.finally(()=>document.documentElement.classList.remove('vt'))};
$('back').onclick=()=>{location.hash=''};
addEventListener('hashchange',route);
window.DOSSIER={show,toggle,openAt,all:()=>EX,by:id=>BY[id],ch:c=>CH[c],need,tex,math,figs,tables,store,icon,esc,ses,low,flat,row,seen,still,EASE,MAT};
Promise.all([need('table'),need('reo').catch(()=>null)]).then(([T,R])=>{build(T,R);HOME.init(T);const h=location.hash.slice(1);BY[h]?show(h):HOME.open()});
})();
