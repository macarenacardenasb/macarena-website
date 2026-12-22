(() => {
  const pools = ['left','center','right'].map(position=>DATA.artworks.filter(a=>a.hero_position===position&&a.images?.length).sort((a,b)=>(a.hero_order??999)-(b.hero_order??999)));
  const motionPref = matchMedia('(prefers-reduced-motion: reduce)');
  let userPaused=false,inView=true,timer=null,nextSlot=0,generation=0;
  const tiles=[],root=$('triptych');
  const imageIndex=a=>a.hero_image_index??0, source=a=>a.images[imageIndex(a)];
  for(const options of pools){
    if(!options.length)continue;
    const button=el('button',null,'hero-tile');button.type='button';
    const first=el('img'),second=el('img');
    first.className='visible';first.src=source(options[0]);first.alt=title(options[0]);second.alt='';second.setAttribute('aria-hidden','true');
    button.append(first,second);root.append(button);
    const tile={button,options,index:0,layers:[first,second],front:0};tiles.push(tile);
    button.onclick=()=>{let a=tile.options[tile.index];openDetail(a,'artwork',imageIndex(a));schedule()};
    button.setAttribute('aria-label',title(options[0]));
  }
  root.hidden=!tiles.length;root.style.gridTemplateColumns='repeat('+Math.max(1,tiles.length)+',minmax(0,1fr))';
  const rotating=tiles.filter(t=>t.options.length>1);
  const eligible=()=>rotating.length&&!userPaused&&!motionPref.matches&&inView&&!document.hidden&&!$('detail').open;
  function schedule(){generation++;clearTimeout(timer);timer=null;if(eligible())timer=setTimeout(advance,4000)}
  async function advance(){
    if(!eligible())return;
    const tile=rotating[nextSlot++%rotating.length],token=generation,next=(tile.index+1)%tile.options.length,old=tile.layers[tile.front],back=tile.layers[1-tile.front],a=tile.options[next];
    back.src=source(a);
    try{await back.decode()}catch(e){schedule();return}
    if(token!==generation||!eligible())return;
    back.alt=title(a);back.removeAttribute('aria-hidden');old.alt='';old.setAttribute('aria-hidden','true');back.classList.add('visible');old.classList.remove('visible');tile.front=1-tile.front;tile.index=next;tile.button.setAttribute('aria-label',title(a));schedule();
  }
  window.updateHeroLanguage=()=>{$('hero-title').textContent=artist('hero_title','Memoria, materia y cotidianidad.','Memory, material and everyday life.');$('tag').textContent=artist('hero_intro','A través del grabado, la fotografía y el tejido, exploro las huellas del tiempo y la memoria presentes en lo cotidiano.','Through printmaking, photography and textiles, I explore the traces of time and memory in everyday life.');$('hero-cta').firstChild.textContent=t('Explorar obras ','Explore artworks ');$('motion').hidden=!rotating.length||motionPref.matches;$('motion').textContent=userPaused?t('Reanudar movimiento','Resume motion'):t('Pausar movimiento','Pause motion')};
  $('motion').onclick=()=>{userPaused=!userPaused;updateHeroLanguage();schedule()};document.addEventListener('visibilitychange',schedule);$('detail').addEventListener('close',schedule);motionPref.addEventListener('change',()=>{updateHeroLanguage();schedule()});
  if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;schedule()},{threshold:0.1}).observe(root);
  updateHeroLanguage();schedule();
})();
