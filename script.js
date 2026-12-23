/* Ink by Galaxy-Dawn (MIT). Adapted for Junjie Yao. */
'use strict';
const $ = selector => document.querySelector(selector);
const root = document.documentElement;
const meta = $('meta[name="color-scheme"]');
const theme = $('#themeToggle');
const nav = $('#toc');
const menu = $('.toc-toggle');
const details = $('#details');
const os = matchMedia('(prefers-color-scheme: dark)');
const small = matchMedia('(max-width: 48rem), (max-height: 40rem)');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const tocLinks = Array.from(nav.querySelectorAll('.toc-link'));
const sections = tocLinks.map(node => document.getElementById(node.dataset.section));
function save(key,value) {
  try { if (value) localStorage.setItem(key,value); else localStorage.removeItem(key); } catch {}
}
const scheme = () => os.matches ? 'dark' : 'light';
function paint() {
  const dark = (meta.content === 'light dark' ? scheme() : meta.content) === 'dark';
  root.dataset.theme = dark ? 'dark' : 'light';
  theme.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
  theme.setAttribute('aria-label',theme.title);
}
theme.addEventListener('click', () => {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  const value = next === scheme() ? '' : next;
  meta.content = value || 'light dark';
  save('ink-blue-theme',value);
  paint();
});
os.addEventListener('change',paint);
window.addEventListener('storage',event=>{
  if (event.key === 'ink-blue-theme' || !event.key) {
    meta.content = ['light','dark'].includes(event.newValue) ? event.newValue : 'light dark';
    paint();
  }
});
function setOpen(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label',open ? 'Close navigation' : 'Open navigation');
}
menu.addEventListener('click',()=>setOpen(menu.getAttribute('aria-expanded')!=='true'));
small.addEventListener('change',()=>setOpen(false));
document.addEventListener('click',e=>{if (!menu.contains(e.target)) setOpen(false);});
document.addEventListener('focusin',e=>{if (!menu.contains(e.target) && !nav.contains(e.target)) setOpen(false);});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && menu.getAttribute('aria-expanded')==='true'){
    setOpen(false);
    menu.focus();
  }
});
const hasMarkers = CSS.supports('scroll-target-group: auto') && CSS.supports('selector(a:target-current)');
function syncNav(){
  let current = hasMarkers ? nav.querySelector('a:target-current') : null;
  if(!current){
    let index=0;
    for(let i=1;i<sections.length;i++) {
      if(sections[i].getBoundingClientRect().top<=innerHeight*.35) index=i;
    }
    if(Math.ceil(scrollY+innerHeight) >= root.scrollHeight - 1) index=sections.length-1;
    current=tocLinks[index];
  }
  for(const link of tocLinks){
    if(!hasMarkers) link.classList.toggle('active',link===current);
    if(link===current) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  }
}
if(!hasMarkers) {
  const spy = new IntersectionObserver(syncNav,{rootMargin:'-20% 0px -50% 0px'});
  sections.forEach(s=>spy.observe(s));
}
if('onscrollend' in document) document.addEventListener('scrollend',syncNav);
else {
  let timer;
  window.addEventListener('scroll',()=>{
    clearTimeout(timer);
    timer=setTimeout(syncNav,85);
  },{passive:true});
}
window.addEventListener('resize',syncNav);
window.addEventListener('hashchange',()=>requestAnimationFrame(syncNav));
const light = $('.ink-wash');
$('#about').addEventListener('pointermove', event => {
  if(event.pointerType!=='mouse'||reduce.matches) return;
  light.style.setProperty('--dx',((event.clientX/innerWidth-.5)*32)+'%');
  light.style.setProperty('--dy',((event.clientY/innerHeight-.5)*29)+'%');
});
$('#about').addEventListener('pointerleave',()=>light.removeAttribute('style'));

theme.hidden=menu.hidden=false;
paint();
setOpen(false);
requestAnimationFrame(syncNav);
document.fonts.ready.then(syncNav);

function showDetail(id) {
  const fragment=document.getElementById(id).content.cloneNode(true);
  fragment.querySelector('h2').id='detail-title';
  details.classList.toggle('cv',id==='cv');
  const figure = id.startsWith('figure-');
  details.classList.toggle('figure-dialog',figure);
  if (figure) {
    const idx = id.slice(7);
    const pic = $(`.paper-figure[data-idx="${idx}"] img`).cloneNode();
    pic.loading='eager';
    fragment.querySelector('[data-open="zoom"]').append(pic);
  }
  $('#detail-body').replaceChildren(fragment);
  if(!details.open) details.showModal();
  else $('.close').focus({preventScroll:true});
  details.scrollTop=0;
}
function zoomFigure(e) {
  const scroller = $('.figure-scroll');
  const btn = scroller.querySelector('button');
  const rect = btn.getBoundingClientRect();
  const pointer = btn.contains(e.target) && e.detail;
  const x = pointer ? (e.clientX-rect.left)/rect.width : .5;
  const y = pointer ? (e.clientY-rect.top)/rect.height : .5;
  const zoomed = scroller.classList.toggle('zoomed');
  const label = zoomed ? 'Zoom out' : 'Zoom in';
  btn.setAttribute('aria-label',label);
  $('.dialog-links [data-open="zoom"]').textContent=label;
  if (zoomed) {
    scroller.scrollLeft=x*btn.offsetWidth-scroller.clientWidth/2;
    scroller.scrollTop=y*btn.offsetHeight-scroller.clientHeight/2;
  } else {
    scroller.scrollTo(0,0);
  }
}
if (!('closedBy' in details)) {
  let pressed=false;
  function outside(e) {
    const r=details.getBoundingClientRect();
    return e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom;
  }
  details.addEventListener('pointerdown',e=>{pressed=outside(e);});
  details.addEventListener('pointerup',e=>{if(pressed&&outside(e)) details.close();pressed=false;});
}
async function copyBib(){
  const text=$('#citation'), status=$('#copy-status');
  try{
    await navigator.clipboard.writeText(text.textContent);
    status.textContent='Copied';
  }catch{
    const range=document.createRange();
    range.selectNodeContents(text);
    const selection=window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    status.textContent='Text selected. Please copy it manually.';
  }
}
document.addEventListener('click',e=>{
  const btn=e.target.closest('[data-open]');
  if(!btn || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const {open,idx}=btn.dataset;
  if(!details.showModal) return;
  e.preventDefault();
  switch(open) {
    case 'article': case 'bib': case 'figure': showDetail(open+'-'+idx); break;
    case 'zoom': zoomFigure(e); break;
    case 'copy': copyBib(); break;
    case 'cv': showDetail('cv'); break;
    case 'print': window.print(); break;
  }
});
