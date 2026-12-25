// Thème clair ou sombre. Chargé en premier, pour ne pas voir d'éclair blanc. Sans choix, on suit l'appareil.
(()=>{
const R=document.documentElement,M=matchMedia('(prefers-color-scheme:dark)'),K='dossier.theme';
const get=()=>{try{return localStorage.getItem(K)}catch(e){return null}};
function set(){
  const d=(get()||(M.matches?'dark':'light'))==='dark';R.dataset.theme=d?'dark':'light';
  document.querySelector('meta[name=theme-color]').content=d?'#111114':'#f3f3f5';
  document.querySelectorAll('.theme').forEach(b=>{const t=d?'Thème clair':'Thème sombre';b.setAttribute('aria-label',t);b.title=t});
}
set();document.addEventListener('DOMContentLoaded',set);
M.addEventListener('change',set);addEventListener('storage',e=>{if(e.key===K)set()});
document.addEventListener('click',e=>{if(!e.target.closest?.('.theme'))return;
  const n=R.dataset.theme==='dark'?'light':'dark',go=()=>{try{localStorage.setItem(K,n)}catch(x){}set();R.dataset.theme=n};
  if(document.startViewTransition&&!matchMedia('(prefers-reduced-motion:reduce)').matches)document.startViewTransition(go);else go()});
})();
