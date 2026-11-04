(() => {
  'use strict';
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const header = document.querySelector('header');
  const menuButton = document.querySelector('.mobile-menu-toggle');
  const menu = document.querySelector('#site-nav');
  function setMenu(open) {
    header.classList.toggle('nav-open', open);
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? '收起导航' : '展开导航');
  }
  menuButton.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', event => { if (event.target.closest('a')) setMenu(false); });
  document.addEventListener('click', event => { if (!header.contains(event.target)) setMenu(false); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
      setMenu(false); menuButton.focus();
    }
  });
  matchMedia('(max-width: 900px)').addEventListener('change', () => setMenu(false));

  const hero=document.querySelector('.hero'), heroScenes=[...document.querySelectorAll('[data-hero-scene]')];
  let heroIndex=0,heroTimer,heroPointer=null;
  const heroMessages=[{title:'VR 门店全链路运营',copy:'连接内容、设备与门店经营。<br>头号空间，为 VR 线下体验店打造全链路运营平台。'},{title:'AI 店招助手 · 派托',copy:'语音交互 · 项目推荐 · 玩法咨询<br>派托在机台里与你对话，介绍项目、讲解玩法，解答到店咨询。'}];
  function showHero(next){heroIndex=(next+heroScenes.length)%heroScenes.length;heroScenes.forEach((el,i)=>{el.classList.toggle('is-active',i===heroIndex);el.setAttribute('aria-hidden',String(i!==heroIndex));});document.querySelectorAll('[data-hero-dot]').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===heroIndex)));hero.querySelector('.hero-business').textContent=heroMessages[heroIndex].title;hero.querySelector('.lead').innerHTML=heroMessages[heroIndex].copy;}
  function scheduleHero(){clearInterval(heroTimer);if(!reducedMotion.matches&&!document.hidden&&!hero.contains(document.activeElement))heroTimer=setInterval(()=>showHero(heroIndex+1),7000);}
  function moveHero(next){showHero(next);scheduleHero();}
  document.querySelectorAll('a[href="#top"]').forEach(link=>{if(link.textContent.includes('店招助手'))link.addEventListener('click',()=>moveHero(1));});
  document.querySelector('[data-hero-prev]').addEventListener('click',()=>moveHero(heroIndex-1));
  document.querySelector('[data-hero-next]').addEventListener('click',()=>moveHero(heroIndex+1));
  document.querySelectorAll('[data-hero-dot]').forEach((el,i)=>el.addEventListener('click',()=>moveHero(i)));
  hero.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'){heroPointer=[e.clientX,e.clientY];clearInterval(heroTimer);}});
  hero.addEventListener('pointerup',e=>{if(heroPointer){const dx=e.clientX-heroPointer[0],dy=e.clientY-heroPointer[1];heroPointer=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.2)moveHero(heroIndex+(dx<0?1:-1));else scheduleHero();}});
  hero.addEventListener('pointercancel',()=>{heroPointer=null;scheduleHero();});
  hero.addEventListener('mouseenter',()=>clearInterval(heroTimer));hero.addEventListener('mouseleave',scheduleHero);
  hero.addEventListener('focusin',()=>clearInterval(heroTimer));hero.addEventListener('focusout',()=>queueMicrotask(scheduleHero));
  document.addEventListener('visibilitychange',scheduleHero);reducedMotion.addEventListener('change',scheduleHero);showHero(0);scheduleHero();

  const voiceExamples=[['第一次来，不知道玩什么？','你更喜欢轻松探索，还是刺激挑战？告诉我你的偏好，我来介绍适合的项目和玩法。'],['我们两个人，可以一起玩吗？','可以先看看支持双人或多人联机的项目。选中感兴趣的内容，我来介绍玩法，再查看详情中的支持人数。'],['想了解门店服务，去哪里问？','可以问我已发布的门店服务、活动规则和会员权益。需要核实的信息，我会引导你查看页面或咨询店员。']];
  document.querySelectorAll('[data-voice-topic]').forEach((button,index)=>button.addEventListener('click',()=>{document.querySelector('[data-voice-question]').textContent=voiceExamples[index][0];document.querySelector('[data-voice-answer]').textContent=voiceExamples[index][1];document.querySelectorAll('[data-voice-topic]').forEach((el,i)=>el.setAttribute('aria-pressed',String(index===i)));}));

  // Use the photograph's actual fit and focal position at every breakpoint.
  function alignSurface(scene, display, corners) {
    const w = scene.clientWidth, h = scene.clientHeight;
    if (!w || !h) return;
    const photo = scene.querySelector('img');
    const style = getComputedStyle(photo);
    const ratio = photo.naturalWidth && photo.naturalHeight ? photo.naturalWidth / photo.naturalHeight : 1672 / 941;
    const photoW = style.objectFit === 'contain' ? Math.min(w, h * ratio) : Math.max(w, h * ratio);
    const photoH = photoW / ratio;
    const position = style.objectPosition.split(' ').map(value => parseFloat(value) / 100);
    const ox = (w - photoW) * (position[0] ?? .5), oy = (h - photoH) * (position[1] ?? .5);
    const source = [[0,0],[w,0],[w,h],[0,h]];
    const target = corners.map(([x,y]) => [ox + x * photoW, oy + y * photoH]);
    const rows = [], values = [];
    source.forEach(([x,y], i) => {
      const [u,v] = target[i];
      rows.push([x,y,1,0,0,0,-u*x,-u*y]); values.push(u);
      rows.push([0,0,0,x,y,1,-v*x,-v*y]); values.push(v);
    });
    for (let i=0; i<8; i++) {
      let pivot=i;
      for (let j=i+1; j<8; j++) if (Math.abs(rows[j][i]) > Math.abs(rows[pivot][i])) pivot=j;
      [rows[i],rows[pivot]]=[rows[pivot],rows[i]];
      [values[i],values[pivot]]=[values[pivot],values[i]];
      const divisor=rows[i][i];
      for (let k=i; k<8; k++) rows[i][k]/=divisor;
      values[i]/=divisor;
      for (let j=0; j<8; j++) if (j!==i) {
        const factor=rows[j][i];
        for (let k=i; k<8; k++) rows[j][k]-=factor*rows[i][k];
        values[j]-=factor*values[i];
      }
    }
    const [a,b,c,d,e,f,g,k]=values;
    display.style.transform=`matrix3d(${a},${d},0,${g},${b},${e},0,${k},0,0,1,0,${c},${f},0,1)`;
  }
  function bindSurface(scene, display, corners) {
    if (!scene || !display) return;
    const align = () => alignSurface(scene, display, corners);
    new ResizeObserver(align).observe(scene);
    scene.querySelector('img').addEventListener('load', align);
    align();
  }
  bindSurface(document.querySelector('.office-scene'), document.querySelector('.office-display'), [[.3732,.2115],[.8122,.2115],[.8122,.6578],[.3732,.6578]]);
  bindSurface(document.querySelector('.cashier-scene'), document.querySelector('.cashier-exact-screen'), [[.4372,.2295],[.8391,.2295],[.8391,.6312],[.4372,.6312]]);

  const office = document.querySelector('.office-carousel');
  if (office) {
    const slides = [...office.querySelectorAll('[data-office-slide]')];
    const tabs = [...office.querySelectorAll('[data-office-tab]')];
    let current = 0, timer, visible = false, hovered = false;
    function show(index) {
      current = index;
      slides.forEach((el,i) => { el.classList.toggle('is-active', i===index); el.setAttribute('aria-hidden', String(i!==index)); });
      tabs.forEach((el,i) => { el.classList.toggle('is-active', i===index); el.setAttribute('aria-pressed', String(i===index)); });
    }
    function schedule() {
      clearInterval(timer);
      if (visible && !document.hidden && !reducedMotion.matches && !hovered && !office.contains(document.activeElement)) {
        timer = setInterval(() => show((current+1)%slides.length), 5000);
      }
    }
    tabs.forEach((tab,i) => tab.addEventListener('click', () => { show(i); schedule(); }));
    office.addEventListener('mouseenter', () => { hovered=true; schedule(); });
    office.addEventListener('mouseleave', () => { hovered=false; schedule(); });
    office.addEventListener('focusin', schedule);
    office.addEventListener('focusout', () => queueMicrotask(schedule));
    document.addEventListener('visibilitychange', schedule);
    reducedMotion.addEventListener('change', schedule);
    new IntersectionObserver(entries => { visible=entries[0].isIntersecting; schedule(); }, {threshold:.2}).observe(office);
  }

  const root = document.querySelector('.venue-carousel');
  if (!root) return;
  const stage=root.querySelector('.venue-stage'), cards=[...root.querySelectorAll('.venue-card')];
  let index=0, timer, visible=false, hovered=false, pointer=null, suppressClickUntil=0;
  function show(next) {
    index=(next+cards.length)%cards.length;
    const w=stage.clientWidth, mobile=matchMedia('(max-width:650px)').matches;
    const spacing=mobile ? Math.min(175,w*.44) : Math.min(250,w/5.4);
    cards.forEach((card,i) => {
      let d=(i-index+cards.length)%cards.length;
      if (d>cards.length/2) d-=cards.length;
      const distance=Math.abs(d), hidden=distance>(mobile?1:2);
      card.style.transform=`translate(-50%,-50%) translateX(${d*spacing}px) translateZ(${-distance*40}px) rotateY(${d===0?0:(d>0?-24:24)}deg) scale(${1-distance*.02})`;
      card.style.opacity=hidden?'0':String(1-distance*.1);
      card.style.zIndex=String(20-distance); card.style.pointerEvents=hidden?'none':'auto';
      card.tabIndex=hidden?-1:0; card.setAttribute('aria-hidden',String(hidden));
      card.setAttribute('aria-pressed',String(d===0)); card.classList.toggle('is-active',d===0);
    });
  }
  function schedule() {
    clearInterval(timer);
    if (visible && !document.hidden && !reducedMotion.matches && !hovered && !root.contains(document.activeElement) && !pointer) {
      timer=setInterval(() => show(index+1), 3200);
    }
  }
  function move(next) { show(next); schedule(); }
  root.querySelector('.venue-prev').addEventListener('click', () => move(index-1));
  root.querySelector('.venue-next').addEventListener('click', () => move(index+1));
  cards.forEach((card,i) => card.addEventListener('click', () => { if (Date.now()>=suppressClickUntil) move(i); }));
  root.addEventListener('mouseenter', () => { hovered=true; schedule(); });
  root.addEventListener('mouseleave', () => { hovered=false; schedule(); });
  root.addEventListener('focusin', schedule);
  root.addEventListener('focusout', () => queueMicrotask(schedule));
  root.addEventListener('keydown', event => {
    if (event.key==='ArrowRight' || event.key==='ArrowLeft') { event.preventDefault(); move(index+(event.key==='ArrowRight'?1:-1)); }
  });
  stage.addEventListener('pointerdown', event => {
    if (event.pointerType==='mouse') return;
    pointer={x:event.clientX,y:event.clientY,id:event.pointerId};
    stage.setPointerCapture(event.pointerId); schedule();
  });
  stage.addEventListener('pointerup', event => {
    if (!pointer || pointer.id!==event.pointerId) return;
    const dx=event.clientX-pointer.x, dy=event.clientY-pointer.y;
    pointer=null;
    if (Math.abs(dx)>40 && Math.abs(dx)>Math.abs(dy)*1.2) {
      suppressClickUntil=Date.now()+350; move(index+(dx<0?1:-1));
    } else schedule();
  });
  stage.addEventListener('pointercancel', () => { pointer=null; schedule(); });
  new ResizeObserver(() => show(index)).observe(stage);
  new IntersectionObserver(entries => { visible=entries[0].isIntersecting; schedule(); },{threshold:.3}).observe(root);
  document.addEventListener('visibilitychange',schedule);
  reducedMotion.addEventListener('change',schedule);
  show(0);
})();
