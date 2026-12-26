// The same DOM supplies the print edition and the offline reader.
const pages = [...document.querySelectorAll('section.page')];
const {brand,edition} = document.body.dataset;
const number = n => String(n).padStart(2,'0');
const menu = document.querySelector('.menu');
const index = menu?.closest('.page') || pages[0];
const make = (tag,text,cls) => {
  const el=document.createElement(tag);
  if(cls)el.className=cls;
  if(text)el.textContent=text;
  return el;
};
pages.forEach((p,i)=>{
  p.id ||= 'p'+(i+1);
  const a=p.dataset;
  p.setAttribute('aria-label',a.title||'');
  if(a.head){
    const top=make('div','','top');
    top.append(make('span',a.head),make('span',a.head===edition?brand:edition||brand));
    p.append(top);
  }
  if(a.sec){
    const foot=make('div','','foot'), link=make('a',brand);
    link.href='#'+index.id;
    foot.append(link,make('span',a.sec),make('b',number(i+1)));
    p.append(foot);
  }
  if(a.teaser&&menu){
    const entry=make('a'),summary=make('div');
    entry.href='#'+p.id;
    summary.append(make('strong',a.short||a.title),document.createTextNode(a.teaser));
    entry.append(make('span',number(i+1)),summary,make('i','↗'));
    menu.append(entry);
  }
});
const bar=make('nav','','reader');
bar.setAttribute('aria-label','Reader controls');
bar.innerHTML='<button data-go="back" aria-label="Previous">←</button><span id="counter"></span><a></a><button data-go="spread"></button><button data-go="fit"></button><button data-go="next" aria-label="Next">→</button>';
bar.querySelector('a').href='#'+index.id;
bar.querySelector('a').textContent=menu?'Contents':'Cover';
document.body.append(bar);
for(let n=1;n+1<pages.length;n+=2){
  const spread=make('div','','spread');
  pages[n].before(spread);
  spread.append(pages[n],pages[n+1]);
}
let fit=true,paired=innerWidth/innerHeight>1.22;
const setting=n=>bar.querySelector('[data-go="'+n+'"]');
function nearest(){
  const dist=p=>Math.abs(p.getBoundingClientRect().top-16);
  return pages.reduce((best,p,i)=>dist(p)<dist(pages[best])?i:best,0);
}
function counter(){
  const n=nearest()+1;
  const pair=document.body.classList.contains('pair')&&n>1&&n<pages.length;
  document.getElementById('counter').textContent=number(n)+(pair?'–'+number(n+1):'')+' / '+pages.length;
}
function go(n){pages[Math.max(0,Math.min(pages.length-1,n))].scrollIntoView();counter()}
function advance(step){
  const n=nearest(),pair=document.body.classList.contains('pair');
  go(n+step*(pair&&n>0?2:1));
}
function scale(){
  const spread=paired&&innerWidth>640;
  document.body.classList.toggle('pair',spread);
  const w=(innerWidth-20)/(spread?1600:800),h=(innerHeight-82)/1066.66;
  document.documentElement.style.setProperty('--zoom', Math.max(.1,Math.min(w,fit?h:1.5)));
  setting('fit').textContent=fit?'Page width':'Fit page';
  setting('spread').textContent=spread?'Single':'Spreads';
  counter();
}
addEventListener('resize',()=>{const n=nearest();scale();go(n)});
addEventListener('scroll',counter,{passive:true});
bar.onclick=e=>{
  const n=nearest(),action=e.target.dataset.go;
  if(action==='fit'||action==='spread'){
    if(action==='fit')fit=!fit;else paired=!paired;
    scale();go(n);
  }else if(action)advance(action==='next'?1:-1);
};
const lightbox=make('dialog');
lightbox.setAttribute('aria-label','Enlarged product view');
lightbox.innerHTML='<form method="dialog"><span></span><div><button type="button" id="magnify">Zoom in</button><button>Close</button></div></form><div class="frame"><img alt=""></div>';
document.body.append(lightbox);
const frame=lightbox.querySelector('.frame'),magnify=lightbox.querySelector('#magnify');
magnify.onclick=()=>{
  const zoom=frame.classList.toggle('zoom');
  magnify.textContent=zoom?'Fit view':'Zoom in';
};
lightbox.addEventListener('click',e=>{if(e.target===lightbox)lightbox.close()});
for(const el of document.querySelectorAll('.screen')){
  const figure=el.closest('figure'),cap=figure?.querySelector('.fignote');
  el.tabIndex=0;
  el.setAttribute('role','button');
  el.setAttribute('aria-label','Enlarge. '+el.alt);
  const expand=()=>{
    const img=lightbox.querySelector('img');
    lightbox.querySelector('span').textContent=el.dataset.label||cap?.lastElementChild?.textContent||'Detail';
    img.src=el.src;img.alt=el.alt;
    frame.classList.remove('zoom');
    magnify.textContent='Zoom in';
    magnify.hidden=innerWidth>1470;
    lightbox.showModal();
    frame.scrollLeft=frame.scrollTop=0;
  };
  el.onclick=expand;
  if(cap){cap.onclick=expand;figure.classList.add('zoomable')}
  el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();expand()}};
}
addEventListener('keydown',e=>{
  if(!lightbox.open&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){
    e.preventDefault();advance(e.key==='ArrowRight'?1:-1);
  }
});
window.ready=document.fonts.ready.then(()=>{
  for(const el of document.querySelectorAll('[data-fit]')){
    el.style.whiteSpace='nowrap';el.style.width='max-content';el.style.transformOrigin='left center';
    const width=Number(el.dataset.fit);
    if(el.classList.contains('mast')){
      const target=width/el.offsetWidth;
      const size=parseFloat(getComputedStyle(el).fontSize);
      if(target<.85)el.style.fontSize=Math.max(44,size*target/.94)+'px';
      if(target>1.2)el.style.fontSize=Math.min(132,size*target)+'px';
    }
    const ratio=Math.min(el.classList.contains('mast')?1.16:Infinity,width/el.offsetWidth);
    el.style.transform='scaleX('+ratio+')';
    el.dataset.scale=ratio.toFixed(2);
  }
  scale();
  if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView();
});
