// Accueil : tous les exercices, bac et réo, sur une seule carte (une ligne par chapitre, une colonne par année) et l'aperçu de la vraie feuille.
window.HOME=(()=>{
const $=id=>document.getElementById(id),B=document.body,wideMap=()=>innerWidth>900;
let top=0,X,EX,CHS,YEARS,AY,kind='',tag='',tiles={},labs=[],yl=[],band,colb,sub='',key='',hot=null,shown=null,played=false,open=new Set();
const last=()=>{try{return localStorage.getItem('dossier.last')}catch(e){return null}};
const chrono=(a,b)=>a.y-b.y||a.s-b.s||a.id.localeCompare(b.id,'fr',{numeric:true});
const words=()=>X.flat($('hq').value.trim()).split(/\s+/).filter(Boolean);
const plural=(n,a,b)=>n+' '+(n>1?b:a);

// Tout, Bac ou Réo. Le hors programme reste caché tant qu'on ne le demande pas.
const on=x=>(!kind||x.k===kind)&&(tag==='hp'?x.hp:X.seen(x,words())&&(!tag||x.tag.includes(tag)));
function pick(k){
  kind=k;tag='';if(key==='p'||key==='c'||key==='r')key='';const E=EX.filter(x=>!k||x.k===k);YEARS=[...new Set(E.map(x=>x.y))];
  $('hh').innerHTML=`${E.length} exercices${k==='bac'?' du bac':k?' de réo':EX.some(x=>x.k==='reo')?', bac et réo':' du bac'},<br>de ${YEARS[0]} à ${YEARS[YEARS.length-1]}`;
  document.querySelectorAll('#kind button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===k));sift();
}
function sift(){CHS.forEach(c=>c.V=c.L.filter(on))}
function init(T){
  X=DOSSIER;EX=[...X.all()].sort(chrono);AY=[...new Set(EX.map(x=>x.y))];
  CHS=T.chap.map(c=>({id:c[0],sub:c[1],name:c[2],L:EX.filter(x=>x.ch===c[0])}));
  $('kind').innerHTML=[['','Tout'],['bac','Bac'],['reo','Réo']].map(([k,n])=>`<button data-v="${k}">${n}</button>`).join('');$('kind').hidden=!EX.some(x=>x.k==='reo');
  let k0='';try{k0=localStorage.getItem('dossier.src')||''}catch(e){}pick(EX.some(x=>x.k===k0)?k0:'');
  $('tabs').innerHTML=[['','Tout'],['maths','Maths'],['physique','Physique'],['chimie','Chimie'],['svt','SVT']].map(([k,n])=>`<button data-s="${k}" aria-pressed="${!k}">${n}</button>`).join('');
  let g=$('grid');
  g.innerHTML='<div class="gin"></div>';g=g.firstChild;
  g.innerHTML='<i class="band"></i><i class="colb"></i><div class="yls">'+AY.map(y=>`<span class="yl" data-y="${y}">${y}</span>`).join('')+'</div>';
  band=g.querySelector('.band');colb=g.querySelector('.colb');yl=[...g.querySelectorAll('.yl')];
  let s='';CHS.forEach(c=>{
    if(c.sub!==s){s=c.sub;const h=document.createElement('p');h.className='gs';h.innerHTML=`<b>${X.MAT[s]}</b>`;g.append(h);labs.push({el:h,sub:s,head:true})}
    const b=document.createElement('button');b.className='gl';b.dataset.c=c.id;b.textContent=c.name;g.append(b);labs.push({el:b,sub:c.sub,c});
  });
  EX.forEach(x=>{const b=document.createElement('button');b.className='tile';b.dataset.e=x.id;b.tabIndex=-1;b.setAttribute('aria-label',`${X.ch(x.ch)[2]}, ${x.y}, ${X.ses(x)}, difficulté ${x.p} %${x.t&&', environ '+x.t} : ${x.name}`);b.innerHTML=`<i>${x.p}</i>`;g.append(b);tiles[x.id]={el:b,x}});
  bind();
}

// place chaque case ; un filtre par matière donne plus de hauteur aux lignes qui restent
// un chapitre qui a plus de deux exercices la même année prend une ligne plus haute, avec les cases sur plusieurs rangs
const has=l=>(!sub||l.sub===sub)&&(l.head||l.c.V.length>0);
const rangs=c=>Math.ceil(Math.max(...Object.values(c.V.reduce((n,x)=>(n[x.y]=(n[x.y]||0)+1,n),{})))/2);
const tall=l=>{if(!l.c)return 1;const R=rangs(l.c);return R<2?1:R===2?1.75:1+.85*(R-1)};
function layout(){
  if(!wideMap())return;const G=$('grid'),g=G.firstChild,big=innerWidth>=2000,LW=big?270:innerWidth<=1300?204:216,top=big?38:30,H=G.clientHeight;
  const V=labs.filter(has),nh=V.filter(l=>l.head).length,sum=V.reduce((n,l)=>n+tall(l),0)+nh*.3,fit=(H-top)/sum,low=big?26:20.5;
  // trop de rangs pour l'écran : les cases gardent une taille lisible et la carte défile, les années restent en haut
  const roll=fit<low&&kind!=='bac',rh=roll?low:Math.min(big?74:60,fit);G.classList.toggle('roll',roll);
  const W=g.clientWidth,cw=(W-LW)/YEARS.length,row={},hs={},hr={};let y=top;g.querySelector('.yls').style.height=top+'px';
  yl.forEach(e=>{const i=YEARS.indexOf(+e.dataset.y);e.classList.toggle('off',i<0);e.style.transform=`translate(${LW+Math.max(0,i<0?AY.indexOf(+e.dataset.y)-(AY.length-YEARS.length):i)*cw}px,0)`;e.style.width=cw+'px';e.style.height=top+'px'});
  labs.forEach(l=>{const v=has(l);l.el.classList.toggle('off',!v);l.el.inert=!v;if(!v)return;if(l.head)y+=rh*.3;
    l.el.style.transform=`translateY(${y}px)`;const lh=rh*tall(l);l.el.style.height=lh+'px';l.el.style.width=LW+'px';if(l.c)row[l.c.id]=y,hs[l.c.id]=lh,hr[l.c.id]=rangs(l.c);y+=lh});
  g.style.height=roll?y+4+'px':'';if(!roll)G.scrollTop=0;
  const pad=Math.max(2,rh*.13),gap=big?3:2,cell={};
  EX.forEach(x=>{if(on(x)&&row[x.ch]!=null)(cell[x.ch+x.y]=cell[x.ch+x.y]||[]).push(x);else tiles[x.id].el.classList.add('off')});
  Object.values(cell).forEach(L=>{const n=L.length,k2=n>2?2:n,w=(cw-gap*2-gap*(k2-1))/k2;L.forEach((x,k)=>{const t=tiles[x.id],r=row[x.ch];t.el.classList.remove('off');
    const R=kind==='bac'?Math.ceil(n/2):hr[x.ch],rs=n>2||kind!=='bac'?R:1;t.h=(hs[x.ch]-pad*2-(rs-1)*gap)/rs;t.px=LW+YEARS.indexOf(x.y)*cw+gap+(k%k2)*(w+gap);t.py=r+pad+(k/k2|0)*(t.h+gap);t.w=w;
    const fs=Math.min(big?15:12.5,(w-1)/1.22,t.h*.74),i=t.el.firstChild;i.style.fontSize=fs.toFixed(1)+'px';i.textContent=x.p+(w>=fs*2.75?' %':'');t.el.style.transform=`translate(${t.px}px,${t.py}px)`;t.el.style.width=w+'px';t.el.style.height=t.h+'px'})});
  geo={LW,cw,top,rh,row,hs,end:y};hover(hot&&on(hot)?hot:null,true);
}
let geo;

function paint(){
  const m=X.store.get(),w=words(),hit=x=>(!sub||X.ch(x.ch)[1]===sub)&&w.every(k=>x.find.includes(k))&&(!key||(key==='p'?x.s===0:key==='c'?x.s===1:key==='r'?x.k==='reo':m[x.id]===key));
  sift();
  const vis=EX.filter(on),H=vis.filter(hit),all=!w.length&&!key;let ok=0,re=0;const V=new Set(vis);
  EX.forEach(x=>{const t=tiles[x.id].el,s=m[x.id],v=V.has(x);if(v&&s==='ok')ok++;if(v&&s==='re')re++;t.className='tile'+(x.k==='reo'?' reo':x.s?' ctl':'')+(s?' '+s:'')+(hit(x)||all?'':' dim')+(!v||sub&&X.ch(x.ch)[1]!==sub?' off':'')+(x===hot?' hot':'')});
  $('hp').textContent=w.length||key||sub||tag?plural(H.length,'exercice','exercices')+(w.length?(H.length>1?' trouvés':' trouvé'):''):ok||re?`${plural(ok,'réussi','réussis')}, ${re} à refaire`:kind==='bac'?'Tous complets, avec leur corrigé.':'Avec leur corrigé.';
  const B1=([k,n,c,v,a,t])=>`<button data-${a||'k'}="${k}" aria-pressed="${(a?tag:key)===k}"${t?` title="${t}"`:''}>${c===null?'':`<i class="${c}"></i>`}${n}${v===''?'':`<span>${v}</span>`}</button>`;
  $('keys').innerHTML=[...(kind==='reo'?[['T1','T1',null,'','t','Programme du 1er trimestre'],['T2-T3','T2-T3',null,'','t','Programme des 2e et 3e trimestres'],['hp','Hors programme',null,EX.filter(x=>x.hp&&(!sub||X.ch(x.ch)[1]===sub)).length,'t','Caché sur la carte tant que tu ne le choisis pas']]:[['p','Principale','',''],['c','Contrôle','ctl',''],...(kind||!EX.some(x=>x.k==='reo')?[]:[['r','Réo','reo','']])]),['ok','Réussi','ok',ok],['re','À refaire','re',re]].map(B1).join('')+'<span class="note">Dans chaque case : la difficulté estimée, en %</span>';
  if(!wideMap())chaps(H,m,w);
  return H;
}

// téléphone et iPad debout : les chapitres, qui s'ouvrent sur place
function chaps(H,m,w){
  if(w.length||key){$('chaps').innerHTML=[...H].reverse().slice(0,60).map(x=>X.row(x,m,true)).join('')||'<p class="none">Aucun exercice trouvé.</p>';return}
  let s='';$('chaps').innerHTML=CHS.filter(c=>(!sub||c.sub===sub)&&c.V.length).map(c=>{const h=c.sub!==s?`<h2>${X.MAT[s=c.sub]}</h2>`:'',o=open.has(c.id);
    return h+`<div class="chap"><button class="cb" data-c="${c.id}" aria-expanded="${o}"><span><b>${c.name}</b><small>${c.V.length}</small></span><span class="strip${c.V.length>45?' many':''}">${c.V.map(x=>`<i class="${x.k==='reo'?'reo ':x.s?'ctl ':''}${m[x.id]||''}"></i>`).join('')}</span></button><div class="cl">${o?[...c.V].reverse().map(x=>X.row(x,m,false)).join(''):''}</div></div>`}).join('');
}

let pt,ft;
async function peek(x,why){
  if(!x)return;$('pol').textContent=why||'Ouvrir l’exercice';$('po').href='#'+x.id;if(shown===x)return;shown=x;
  const[q]=await Promise.all([X.need('q'+x.bk),X.tex()]);if(shown!==x)return;
  $('pw').textContent=X.ch(x.ch)[2];$('pt').textContent=x.name;$('pf').textContent=`Difficulté ${x.p} %, ${x.k==='reo'?`réo ${x.uni} ${x.y}${x.gr?', '+x.gr:''}`:X.low(x)+' '+x.y}${x.pts&&`, ${x.pts}\u00a0points`}${x.t&&`, environ ${x.t}`}`;
  const b=$('pb'),d=document.createElement('div');d.innerHTML=q.s[q.e[x.id]];b.replaceChildren(...[...d.childNodes].slice(0,14));
  X.math(b);X.tables(b);b.querySelectorAll('figure[data-f]').forEach(f=>{const[w,h]=f.dataset.r.split('/');f.style.width=f.dataset.w+'%';f.style.aspectRatio=w+'/'+h});
  clearTimeout(ft);ft=setTimeout(()=>{if(shown===x)X.figs(b)},220);
  if(!X.still.matches)[$('pw'),$('pt'),$('pf'),b].forEach((e,i)=>e.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:260,delay:i*22,easing:X.EASE,fill:'backwards'}));
}

// la case visée grandit, ses voisines s'écartent ; la ligne et l'année s'allument
let near=[];
function hover(x,quiet){
  if(hot&&hot!==x)tiles[hot.id].el.classList.remove('hot');hot=x;
  near.forEach(t=>t.el.firstChild.style.transform='');near=[];labs.forEach(l=>l.el.classList.toggle('on',!!x&&l.c?.id===x.ch));yl.forEach((e,i)=>e.classList.toggle('on',!!x&&+e.dataset.y===x.y));
  const vu=!!x&&geo&&geo.row[x.ch]!=null;band.classList.toggle('on',vu);colb.classList.toggle('on',vu);if(!vu)return;
  const t=tiles[x.id];t.el.classList.add('hot');
  band.style.transform=`translateY(${geo.row[x.ch]}px)`;band.style.height=geo.hs[x.ch]+'px';colb.style.transform=`translateX(${geo.LW+YEARS.indexOf(x.y)*geo.cw}px)`;colb.style.width=geo.cw+'px';colb.style.height=geo.end+'px';
  if(quiet&&$('grid').classList.contains('roll')){const G=$('grid'),a=t.py-geo.top-8,z=t.py+t.h+8;if(a<G.scrollTop)G.scrollTop=a;else if(z>G.scrollTop+G.clientHeight)G.scrollTop=z-G.clientHeight}
  if(X.still.matches)return;const cx=t.px+t.w/2,cy=t.py+t.h/2,R=Math.max(90,geo.rh*3.2);
  for(const id in tiles){const o=tiles[id];if(o===t||o.el.classList.contains('off'))continue;const dx=o.px+o.w/2-cx,dy=o.py+o.h/2-cy,d=Math.hypot(dx,dy);if(d<R){const k=(1-d/R)**2;o.el.firstChild.style.transform=`translate(${(dx/(d||1)*k*7).toFixed(1)}px,${(dy/(d||1)*k*7).toFixed(1)}px) scale(${(1-k*.14).toFixed(3)})`;near.push(o)}}
  if(!quiet){clearTimeout(pt);pt=setTimeout(()=>peek(x),70)}
}
const first=()=>{const L=CHS.find(c=>c.id==='RC').L.filter(x=>!kind||x.k===kind);return L.find(x=>x.k==='bac')||L[0]};
function rest(){const l=X.by(last()),m=X.store.get(),x=l&&(!kind||l.k===kind)?l:first();peek(x,x===l?(m[l.id]?'Revoir l’exercice':'Reprendre'):'Commencer')}

// une seule case à la fois se prend avec la touche Tab
function tabbed(){const v=x=>on(x)&&(!sub||X.ch(x.ch)[1]===sub),f=EX.find(x=>tiles[x.id].el.tabIndex===0);if(f&&v(f))return;if(f)tiles[f.id].el.tabIndex=-1;const n=EX.find(v);if(n)tiles[n.id].el.tabIndex=0}
let was=0;
function bind(){
  const g=$('grid');let touch=false;
  g.addEventListener('pointerdown',e=>touch=e.pointerType!=='mouse');
  g.addEventListener('pointerover',e=>{if(e.pointerType!=='mouse')return;const t=e.target.closest('.tile');if(t)hover(X.by(t.dataset.e))});
  g.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')hover(null)});
  g.onclick=e=>{const t=e.target.closest('.tile'),c=e.target.closest('.gl');
    if(t){const x=X.by(t.dataset.e);if(touch&&hot!==x)return hover(x);clearTimeout(pt);peek(x);location.hash=x.id}
    else if(c){const m=X.store.get(),L=[...CHS.find(k=>k.id===c.dataset.c).V].reverse();location.hash=(L.find(x=>m[x.id]!=='ok')||L[0]).id}};
  g.addEventListener('keydown',e=>{const t=e.target.closest('.tile');if(!t||!e.key.startsWith('Arrow'))return;e.preventDefault();const a=tiles[t.dataset.e],v=/Up|Down/.test(e.key),s=/Right|Down/.test(e.key)?1:-1;
    const c=Object.values(tiles).filter(o=>!o.el.classList.contains('off')&&(v?(o.py-a.py)*s>1:o.py===a.py&&(o.px-a.px)*s>1)).sort((p,q)=>v?(p.py-q.py)*s||Math.abs(p.px-a.px)-Math.abs(q.px-a.px):(p.px-q.px)*s)[0];if(c){t.tabIndex=-1;c.el.tabIndex=0;c.el.focus();hover(c.x)}});
  g.addEventListener('focusin',e=>{const t=e.target.closest('.tile');if(t&&!touch&&t.matches(':focus-visible'))hover(X.by(t.dataset.e))});
  tabbed();
  $('tabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;sub=b.dataset.s;$('tabs').querySelectorAll('button').forEach(o=>o.setAttribute('aria-pressed',o===b));hover(null);paint();layout();tabbed()};
  $('kind').onclick=e=>{const b=e.target.closest('button');if(!b||b.dataset.v===kind)return;pick(b.dataset.v);try{localStorage.setItem('dossier.src',kind)}catch(x){}hover(null);paint();layout();tabbed();if(!words().length)rest()};
  $('keys').onclick=e=>{const b=e.target.closest('button');if(!b)return;const t=b.dataset.t;if(t){tag=tag===t?'':t;hover(null);paint();layout();tabbed()}else{key=key===b.dataset.k?'':b.dataset.k;paint()}$('keys').querySelector(t?`[data-t="${t}"]`:`[data-k=${b.dataset.k}]`).focus()};
  $('hq').oninput=()=>{const n=EX.filter(on).length,H=(was!==n?(was=n,layout()):0,paint());clearTimeout(pt);if(words().length&&H.length){const x=H[H.length-1];pt=setTimeout(()=>{if(wideMap())hover(x,true);peek(x)},120)}else{hover(null);rest()}};
  $('hq').onkeydown=e=>{if(e.key==='Enter'){const H=paint();if(words().length&&H.length)location.hash=H[H.length-1].id}else if(e.key==='Escape'){$('hq').value='';$('hq').oninput()}};
  $('chaps').onclick=e=>{const r=e.target.closest('[data-e]'),c=e.target.closest('.cb');if(r){peek(X.by(r.dataset.e));location.hash=r.dataset.e}
    else if(c){const id=c.dataset.c,o=!open.has(id);o?open.add(id):open.delete(id);c.setAttribute('aria-expanded',o);const l=c.nextElementSibling,m=X.store.get();
      if(o){l.innerHTML=[...CHS.find(k=>k.id===id).V].reverse().map(x=>X.row(x,m,false)).join('');if(!X.still.matches)[...l.children].slice(0,12).forEach((r,i)=>r.animate([{opacity:0,transform:'translateY(-8px)'},{opacity:1,transform:'none'}],{duration:260,delay:i*18,easing:X.EASE,fill:'backwards'}))}else l.innerHTML=''}};
  addEventListener('keydown',e=>{if($('home').hidden||e.target===$('hq'))return;if(e.key==='/'&&!e.ctrlKey&&!e.metaKey){e.preventDefault();$('hq').focus()}});
  $('home').addEventListener('scroll',()=>{if(!$('home').hidden)top=$('home').scrollTop},{passive:true});
  let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{if(!$('home').hidden){$('grid').classList.add('snap');paint();layout();requestAnimationFrame(()=>$('grid').classList.remove('snap'))}},60)});
}

async function show(){
  $('app').hidden=true;$('home').hidden=false;B.classList.remove('menu','open');document.title='Spectre, exercices du bac'+(EX.some(x=>x.k==='reo')?' et de réo':'');
  const g=$('grid');g.classList.add('snap');hover(null);paint();layout();g.offsetWidth;g.classList.remove('snap');
  $('home').scrollTop=top;shown=null;const l=X.by(last());await rest();
  // à l'ouverture, les années arrivent l'une après l'autre
  if(!played&&!X.still.matches&&wideMap())EX.filter(on).forEach(x=>{const t=tiles[x.id];if(t.py)t.el.firstChild.animate([{transform:'scaleY(0)',opacity:0},{transform:'none',opacity:1}],{duration:460,delay:120+YEARS.indexOf(x.y)*34+t.py*.12,easing:X.EASE,fill:'backwards'})});
  played=true;B.dataset.ready='home';
  if(wideMap()&&!l)setTimeout(()=>Object.keys({CX:1,AN:1,ES:1,PS:1,EL:1,MO:1,AT:1,CE:1,AB:1,PA:1,RE:1,GE:1,IM:1,NR:1,QS:1,QM:1}).reduce((p,k)=>p.then(()=>X.need('q'+k)),Promise.resolve()),1500);
}
return{init,kind:()=>kind,open:show,refresh:()=>{paint();if(!words().length&&!hot)rest()}};
})();
