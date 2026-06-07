/*
  script.js - Vanilla JS interactive birthday site
  Implements particle systems, confetti, fireworks, interactive cake, gifts,
  countdown timer, typewriter wishes, guestbook, ambient music, and celebration.
  No external libs. Uses WebAudio and Canvas API.
*/
(function(){
  'use strict';

  /* ---------------------- Configuration ---------------------- */
  // Set the target birthday date (change to desired date)
  const TARGET_DATE = new Date('2026-12-31T20:00:00');

  /* ---------------------- Utilities ---------------------- */
  const $ = s => document.querySelector(s);
  const $$ = s => document.querySelectorAll(s);

  // Simple easing
  function easeOutCubic(t){ return (--t)*t*t+1 }

  /* ---------------------- Loading screen ---------------------- */
  function hideLoading(){
    const loading = $('#loading');
    loading.style.transition = 'opacity 600ms ease';
    loading.style.opacity = '0';
    setTimeout(()=>loading.remove(),700);
  }

  /* ---------------------- Canvas setup ---------------------- */
  const particlesCanvas = document.getElementById('particles-canvas');
  const confettiCanvas = document.getElementById('confetti-canvas');
  const fireworksCanvas = document.getElementById('fireworks-canvas');
  const canvases = [particlesCanvas, confettiCanvas, fireworksCanvas];
  const ctx = {particles:particlesCanvas.getContext('2d'), confetti:confettiCanvas.getContext('2d'), fireworks:fireworksCanvas.getContext('2d')};
  // Respect device pixel ratio and throttle resizing
  let resizeTimer = null;
  function resizeCanvases(){
    canvases.forEach(c=>{
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      c.width = Math.round(innerWidth * ratio);
      c.height = Math.round(innerHeight * ratio);
      c.style.width = innerWidth + 'px';
      c.style.height = innerHeight + 'px';
      const g = c.getContext('2d'); g.setTransform(ratio,0,0,ratio,0,0);
    });
  }
  addEventListener('resize', ()=>{ if(resizeTimer) clearTimeout(resizeTimer); resizeTimer = setTimeout(resizeCanvases, 120); });
  resizeCanvases();
  addEventListener('resize', resizeCanvases);
  resizeCanvases();

  /* ---------------------- Particles (ambient) ---------------------- */
  const particles = [];
  // Adjust particle density for mobile / reduced-motion
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const PARTICLE_COUNT = prefersReduced ? 10 : (isTouch ? 30 : 80);
  function spawnParticles(n=PARTICLE_COUNT){
    for(let i=0;i<n;i++){particles.push({x:Math.random()*innerWidth,y:Math.random()*innerHeight,vx:(Math.random()-0.5)*0.3,vy:(Math.random()-0.2)*0.5,r:Math.random()*1.8+0.5,alpha:Math.random()*0.8+0.2,hue: Math.random()*360});}
  }
  spawnParticles();

  function updateParticles(dt){
    const g = ctx.particles; g.clearRect(0,0,innerWidth,innerHeight);
    for(const p of particles){p.x += p.vx*dt; p.y += p.vy*dt; p.alpha -= 0.0005*dt; if(p.alpha<0.05){p.x=Math.random()*innerWidth;p.y=innerHeight+20;p.alpha=0.8}
      const grd = g.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r*8);
      grd.addColorStop(0, `hsla(${p.hue},80%,65%,${p.alpha})`);
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grd; g.beginPath(); g.arc(p.x,p.y,p.r,0,Math.PI*2); g.fill();
    }
  }

  /* ---------------------- Confetti System ---------------------- */
  const confettiParticles = [];
  function confettiBurst(x = innerWidth/2, y = innerHeight/3, count=80){
    const actual = prefersReduced ? Math.min(12, count) : (isTouch ? Math.floor(count*0.6) : count);
    for(let i=0;i<actual;i++){
      confettiParticles.push({x,y,vx:(Math.random()-0.5)*8,vy:(Math.random()*-6)-2,rot:Math.random()*360,vr:(Math.random()-0.5)*10,w:6+Math.random()*12,h:10+Math.random()*10,color: ['#d4af37','#6d2bd6','#00d4ff','#ff6b9a'][Math.floor(Math.random()*4)],ttl:200 + Math.random()*80});
    }
  }

  function updateConfetti(dt){
    const g = ctx.confetti; g.clearRect(0,0,innerWidth,innerHeight);
    for(let i=confettiParticles.length-1;i>=0;i--){
      const p = confettiParticles[i]; p.vy += 0.18; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.ttl -= 1;
      g.save(); g.translate(p.x,p.y); g.rotate(p.rot*Math.PI/180);
      g.fillStyle = p.color; g.fillRect(-p.w/2, -p.h/2, p.w, p.h);
      g.restore();
      if(p.y>innerHeight+50 || p.ttl<0) confettiParticles.splice(i,1);
    }
  }

  /* ---------------------- Fireworks System ---------------------- */
  const fireworks = [];
  function spawnFirework(x,y,color){
    const count = 40 + Math.floor(Math.random()*60);
    const particles = [];
    for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2;const s=(Math.random()*4)+2;particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:60+Math.random()*60,color})}
    fireworks.push({particles,age:0});
  }

  function updateFireworks(dt){
    const g = ctx.fireworks; g.clearRect(0,0,innerWidth,innerHeight);
    for(let i=fireworks.length-1;i>=0;i--){
      const f = fireworks[i]; for(const p of f.particles){p.vy += 0.06; p.x += p.vx; p.y += p.vy; p.life -= 1; const alpha = Math.max(0,p.life/120);
        g.beginPath(); g.fillStyle = `rgba(${p.color.r},${p.color.g},${p.color.b},${alpha})`; g.arc(p.x,p.y, Math.max(0,2*alpha), 0, Math.PI*2); g.fill();
      }
      if(f.particles.every(p=>p.life<=0)) fireworks.splice(i,1);
    }
  }

  /* ---------------------- Animation loop ---------------------- */
  let last = performance.now();
  let active = true;
  function loop(now){
    if(!active){ last = now; requestAnimationFrame(loop); return; }
    const dt = Math.min(60, now - last); last = now;
    updateParticles(dt);
    updateConfetti(dt);
    updateFireworks(dt);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  // Pause animations when tab hidden for performance
  document.addEventListener('visibilitychange', ()=>{ active = !document.hidden; });

  // Reduce particle complexity on battery saver (if supported)
  if(navigator.getBattery){ navigator.getBattery().then(bat=>{ if(bat.level<0.25 || bat.saveBattery) { particles.length = 0; spawnParticles(Math.max(6, Math.floor(PARTICLE_COUNT/6))); } bat.addEventListener('levelchange', ()=>{ if(bat.level<0.25){ particles.length = 0; spawnParticles(Math.max(6, Math.floor(PARTICLE_COUNT/6))); } }); }); }

  /* ---------------------- WebAudio for SFX & Music ---------------------- */
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const audioCtx = new AudioCtx();
  // Ensure audio context resumes only after user interaction (autoplay policies)
  function ensureAudioResume(){ if(audioCtx.state === 'suspended') audioCtx.resume().catch(()=>{}); }
  ['click','touchstart','keydown'].forEach(evt=>{ window.addEventListener(evt, ensureAudioResume, {passive:true, once:true}); });

  function playSFX(type='pop',time=0){
    if(!audioCtx) return;
    const now = audioCtx.currentTime + time;
    // small SFX bank synthesized
    if(type==='pop'){
      const o = audioCtx.createOscillator(); const g = audioCtx.createGain(); o.type='sine'; o.frequency.setValueAtTime(800,now); g.gain.setValueAtTime(0.0001,now);
      g.gain.exponentialRampToValueAtTime(0.35, now+0.01); g.gain.exponentialRampToValueAtTime(0.001, now+0.5);
      o.connect(g); g.connect(audioCtx.destination); o.start(now); o.stop(now+0.6);
    } else if(type==='spark'){
      const o = audioCtx.createOscillator(); const g = audioCtx.createGain(); o.type='triangle'; o.frequency.setValueAtTime(1200,now);
      g.gain.setValueAtTime(0.0001,now); g.gain.exponentialRampToValueAtTime(0.5, now+0.02); g.gain.exponentialRampToValueAtTime(0.001, now+0.4);
      o.connect(g); g.connect(audioCtx.destination); o.start(now); o.stop(now+0.5);
    } else if(type==='celebrate'){
      const o1 = audioCtx.createOscillator(), g1 = audioCtx.createGain(); o1.type='sawtooth'; o1.frequency.setValueAtTime(220,now);
      g1.gain.setValueAtTime(0.0001,now); g1.gain.exponentialRampToValueAtTime(0.5, now+0.02); g1.gain.exponentialRampToValueAtTime(0.0001, now+2);
      o1.connect(g1); g1.connect(audioCtx.destination); o1.start(now); o1.stop(now+2.2);
    }
  }

  // Ambient music (simple pad) using oscillator + filter
  let musicGain, musicOsc;
  function startMusic(){
    if(musicGain) return;
    musicOsc = audioCtx.createOscillator(); musicGain = audioCtx.createGain(); const filter = audioCtx.createBiquadFilter();
    musicOsc.type='sine'; musicOsc.frequency.value = 110; filter.type='lowpass'; filter.frequency.value = 800;
    musicGain.gain.value = 0; musicOsc.connect(filter); filter.connect(musicGain); musicGain.connect(audioCtx.destination); musicOsc.start();
    musicGain.gain.linearRampToValueAtTime(0.08, audioCtx.currentTime + 1);
  }
  function stopMusic(){ if(musicGain){ musicGain.gain.linearRampToValueAtTime(0.0001, audioCtx.currentTime + 0.8); setTimeout(()=>{ musicOsc.stop(); musicOsc.disconnect(); musicGain=null; musicOsc=null },900); } }

  /* ---------------------- Cake & Candles ---------------------- */
  const candlesEl = document.getElementById('candles');
  function createCandles(n=5){
    candlesEl.innerHTML = '';
    for(let i=0;i<n;i++){const c = document.createElement('div'); c.className='candle'; c.dataset.lit='false'; const flame = document.createElement('div'); flame.className='flame'; c.appendChild(flame);
      c.tabIndex = 0; // keyboard focusable
      c.setAttribute('role','button');
      c.setAttribute('aria-pressed','false');
      c.addEventListener('click', ()=>{ const lit = c.classList.toggle('lit'); c.dataset.lit = lit; c.setAttribute('aria-pressed', String(!!lit)); playSFX('spark'); });
      c.addEventListener('keydown', (e)=>{ if(e.key === 'Enter' || e.key === ' ') { e.preventDefault(); c.click(); } });
      candlesEl.appendChild(c);
    }
  }
  createCandles(6);

  /* ---------------------- Countdown Timer ---------------------- */
  function updateCountdown(){
    const now = new Date(); let diff = Math.max(0, TARGET_DATE - now);
    const secs = Math.floor(diff/1000)%60; const mins = Math.floor(diff/60000)%60; const hours = Math.floor(diff/3600000)%24; const days = Math.floor(diff/86400000);
    $('#days').textContent = String(days).padStart(2,'0'); $('#hours').textContent = String(hours).padStart(2,'0'); $('#mins').textContent = String(mins).padStart(2,'0'); $('#secs').textContent = String(secs).padStart(2,'0');
  }
  setInterval(updateCountdown,1000); updateCountdown();

  /* ---------------------- Typewriter Wishes ---------------------- */
  const wishesEl = document.getElementById('wishes');
  const wishes = [
    "Wishing you joy, sparkle, and endless laughter.",
    "May your year be gilded in gold and neon dreams.",
    "Cheers to lavish moments and unforgettable nights.",
    "You are loved—today and always. Happy Birthday!"
  ];
  let wishIndex = 0;
  function typeWriter(target, text, cb){
    target.textContent = '';
    let i=0; function step(){ if(i<=text.length){ target.textContent = text.slice(0,i); i++; setTimeout(step, 28 + Math.random()*40); } else cb && setTimeout(cb,800); }
    step();
  }
  function cycleWishes(){ typeWriter(wishesEl, wishes[wishIndex], ()=>{ wishIndex = (wishIndex+1)%wishes.length; setTimeout(cycleWishes, 1000); }); }
  cycleWishes();

  /* ---------------------- Gifts ---------------------- */
  const giftsGrid = document.getElementById('gifts-grid');
  const giftMessages = ["A memory book","A secret playlist","A surprise trip voucher","You mean the world to us","A custom star named after you"];
  function populateGifts(){
    giftsGrid.innerHTML='';
    for(let i=0;i<6;i++){
      const g = document.createElement('div'); g.className='gift glass'; g.tabIndex = 0; g.setAttribute('role','button'); g.setAttribute('aria-label', 'Open gift');
      const lid = document.createElement('div'); lid.className='lid'; const body = document.createElement('div'); body.className='box-body'; body.textContent = 'Gift'; g.appendChild(lid); g.appendChild(body);
      g.addEventListener('click', ()=>{ g.classList.toggle('open'); playSFX('pop'); confettiBurst(innerWidth/2, innerHeight/3, 40); showGiftMessageModal(giftMessages[i%giftMessages.length]); });
      g.addEventListener('keydown', (e)=>{ if(e.key==='Enter' || e.key===' '){ e.preventDefault(); g.click(); } });
      giftsGrid.appendChild(g);
    }
  }
  // Gift modal for better interaction
  function showGiftMessageModal(msg){
    let modal = document.getElementById('gift-modal');
    if(!modal){ modal = document.createElement('div'); modal.id='gift-modal'; modal.className='glass'; modal.style.position='fixed'; modal.style.left='50%'; modal.style.top='50%'; modal.style.transform='translate(-50%,-50%)'; modal.style.padding='18px'; modal.style.zIndex='9999'; modal.style.maxWidth='90%'; modal.style.width='360px'; modal.setAttribute('role','dialog'); modal.setAttribute('aria-modal','true');
      const close = document.createElement('button'); close.className='glass-btn'; close.textContent='Close'; close.style.float='right'; close.addEventListener('click', ()=>{ modal.remove(); });
      const content = document.createElement('div'); content.style.marginTop='8px'; content.style.color='var(--accent-gold)'; content.id='gift-modal-content'; modal.appendChild(close); modal.appendChild(content); document.body.appendChild(modal);
    }
    document.getElementById('gift-modal-content').textContent = msg;
  }
  populateGifts();

  /* ---------------------- Gallery with 3D hover ---------------------- */
  const galleryGrid = document.getElementById('gallery-grid');
  function populateGallery(n=8){
    galleryGrid.innerHTML='';
    for(let i=0;i<n;i++){const card = document.createElement('div'); card.className='card'; const photo = document.createElement('div'); photo.className='photo'; photo.textContent = `Memory ${i+1}`; const caption = document.createElement('div'); caption.style.marginTop='10px'; caption.textContent = 'A precious moment'; card.appendChild(photo); card.appendChild(caption);
      // 3D hover (also respond to touch drag)
      card.tabIndex = 0;
      card.addEventListener('mousemove', e=>{
        const rect=card.getBoundingClientRect(); const cx = rect.left + rect.width/2; const cy = rect.top + rect.height/2; const dx = e.clientX-cx; const dy = e.clientY-cy; const rx = (-dy/20); const ry = (dx/20); card.style.transform = `translateZ(10px) rotateX(${rx}deg) rotateY(${ry}deg)`;
      });
      card.addEventListener('touchmove', e=>{ const t = e.touches[0]; const rect=card.getBoundingClientRect(); const cx = rect.left + rect.width/2; const cy = rect.top + rect.height/2; const dx = t.clientX-cx; const dy = t.clientY-cy; const rx = (-dy/25); const ry = (dx/25); card.style.transform = `translateZ(6px) rotateX(${rx}deg) rotateY(${ry}deg)`; });
      card.addEventListener('mouseleave', ()=>{ card.style.transform=''; });
      card.addEventListener('blur', ()=>{ card.style.transform=''; });
      galleryGrid.appendChild(card);
    }
  }
  populateGallery();

  /* ---------------------- Timeline ---------------------- */
  const timelineList = document.getElementById('timeline-list');
  function populateTimeline(items){ timelineList.innerHTML=''; items.forEach(it=>{const el=document.createElement('div'); el.className='timeline-item'; el.innerHTML = `<strong>${it.year}</strong><div style="flex:1;margin-left:12px">${it.text}</div>`; timelineList.appendChild(el);}); }
  populateTimeline([{year:'2015',text:'A first shared trip'},{year:'2018',text:'Graduation celebration'},{year:'2020',text:'Big move and new chapter'},{year:'2023',text:'A milestone achieved'}]);

  /* ---------------------- Guestbook ---------------------- */
  const guestForm = document.getElementById('guest-form');
  const guestListEl = document.getElementById('guest-list');
  function loadGuestbook(){ const data = JSON.parse(localStorage.getItem('guestbook')||'[]'); guestListEl.innerHTML=''; data.reverse().forEach(g=>{const el=document.createElement('div'); el.className='guest-item'; el.style.padding='8px'; el.style.borderRadius='8px'; el.style.background='linear-gradient(90deg, rgba(255,255,255,0.02), rgba(0,0,0,0.2))'; el.innerHTML = `<strong style="color:var(--accent-gold)">${g.name}</strong><div style="margin-top:6px">${g.message}</div>`; guestListEl.appendChild(el);}) }
  guestForm.addEventListener('submit', e=>{ e.preventDefault(); const name = $('#guest-name').value.trim(); const message = $('#guest-message').value.trim(); if(!name||!message) return; const data = JSON.parse(localStorage.getItem('guestbook')||'[]'); data.push({name,message,ts:Date.now()}); localStorage.setItem('guestbook', JSON.stringify(data)); $('#guest-name').value=''; $('#guest-message').value=''; playSFX('pop'); loadGuestbook(); });
  loadGuestbook();

  /* ---------------------- Controls and interactions ---------------------- */
  $('#open-gifts').addEventListener('click', ()=>{ document.getElementById('gifts').scrollIntoView({behavior:'smooth'}); confettiBurst(innerWidth/2, innerHeight/2, 80); playSFX('pop'); });
  $('#go-gallery').addEventListener('click', ()=>{ document.getElementById('gallery').scrollIntoView({behavior:'smooth'}); });

  // Music toggle
  const musicBtn = $('#music-toggle'); let musicOn=false;
  musicBtn.addEventListener('click', ()=>{
    if(!musicOn){ startMusic(); musicBtn.textContent='Music ⏸'; musicOn=true; } else { stopMusic(); musicBtn.textContent='Music ▶'; musicOn=false; }
  });

  // Parallax mouse for hero
  const hero = document.getElementById('hero'); const cake = document.getElementById('cake');
  // Parallax and touch gestures for hero/cake
  let lastTouch = null;
  function updateCakeTransform(x,y){ const cx = innerWidth/2; const cy = innerHeight/2; const dx = (x - cx)/cx; const dy = (y - cy)/cy; cake.style.transform = `rotateX(${dy*6}deg) rotateY(${dx*6}deg)`; }
  hero.addEventListener('mousemove', (e)=>{ updateCakeTransform(e.clientX, e.clientY); });
  hero.addEventListener('touchmove', (e)=>{ const t = e.touches[0]; lastTouch = t; updateCakeTransform(t.clientX, t.clientY); }, {passive:true});
  hero.addEventListener('mouseleave', ()=>{ cake.style.transform='rotateX(0) rotateY(0)'; });
  hero.addEventListener('touchend', ()=>{ cake.style.transform='rotateX(0) rotateY(0)'; });

  // Celebrate button
  $('#celebrate-btn').addEventListener('click', ()=>{ celebrate(); });

  function celebrate(){
    // Fireworks across the sky
    for(let i=0;i<8;i++){ const x = Math.random()*innerWidth; const y = Math.random()*innerHeight*0.5; const col = {r:Math.floor(100+Math.random()*155), g:Math.floor(100+Math.random()*155), b:Math.floor(100+Math.random()*155)}; spawnFirework(x,y,col); }
    confettiBurst(innerWidth/2, innerHeight/2, 160); // big confetti
    // light all candles
    $$('#candles .candle').forEach(c=>{ if(!c.classList.contains('lit')) c.classList.add('lit'); });
    playSFX('celebrate');
    // show final scene
    document.getElementById('final').scrollIntoView({behavior:'smooth'});
    // pop ambient additional bursts
    setTimeout(()=>{ spawnFirework(innerWidth*0.3, innerHeight*0.3, {r:212,g:175,b:55}); spawnFirework(innerWidth*0.7, innerHeight*0.2, {r:0,g:212,b:255}); },400);
  }

  // Make fireworks spawn on click anywhere for fun
  document.body.addEventListener('click', (e)=>{ if(e.target.closest('.glass-btn')) return; const x=e.clientX, y=e.clientY; spawnFirework(x,y,{r:255,g:200,b:50}); });

  // Confetti on page load, but respect reduced motion
  window.addEventListener('load', ()=>{ if(!prefersReduced) confettiBurst(innerWidth/2, innerHeight/4, 120); hideLoading(); });

  // small helper to trigger confetti by other actions
  window.confettiBurst = confettiBurst;

})();
