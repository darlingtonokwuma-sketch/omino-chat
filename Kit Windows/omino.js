// Omino Codex • personalizzazione locale per Antigravity IDE
// Pico 2: movimento a simulazione fisica, pose interpolate, disegno alla risoluzione dello schermo.
(() => {
  'use strict';
  if (!document.body || document.getElementById('omino-codex')) return;

  const pet = document.createElement('button');
  pet.id = 'omino-codex';
  pet.type = 'button';
  pet.title = 'Ciao, sono Pico!\nClic per il portatile · Trascinami in alto per il paracadute · Lanciami di lato per volare';
  pet.setAttribute('aria-label', 'Pico, il robot di Codex. Premi per il portatile, freccia su per il paracadute.');
  pet.style.cssText = [
    'all:initial', 'display:none', 'position:fixed', 'left:0', 'top:0', 'z-index:24',
    'width:40px', 'height:36px', 'overflow:visible', 'cursor:grab', 'touch-action:none',
    'user-select:none', '-webkit-app-region:no-drag', 'pointer-events:auto', 'border-radius:8px',
    'will-change:transform'
  ].join(';');
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;max-width:none;pointer-events:none';
  canvas.setAttribute('aria-hidden', 'true');
  const view = canvas.getContext('2d');
  const buffer = document.createElement('canvas');
  const ctx = buffer.getContext('2d');
  if (!view || !ctx) return;
  pet.append(canvas);
  document.body.append(pet);

  // Pico is drawn upright on a buffer, then leaned and squashed as a whole on the visible canvas.
  // One grid unit is two CSS pixels; (0,0) is between the boots.
  const WIDTH = 220, HEIGHT = 200, FEET_X = 110, FEET_Y = 150;
  let dpr = 1, unit = 2, ox = FEET_X, oy = FEET_Y;
  function fitCanvas() {
    dpr = window.devicePixelRatio || 1;
    unit = 2*dpr;
    ox = Math.round(FEET_X*dpr);
    oy = Math.round(FEET_Y*dpr);
    canvas.width = buffer.width = Math.round(WIDTH*dpr);
    canvas.height = buffer.height = Math.round(HEIGHT*dpr);
    canvas.style.width = canvas.width/dpr+'px';
    canvas.style.height = canvas.height/dpr+'px';
    canvas.style.left = 20-ox/dpr+'px';
    canvas.style.top = 36-oy/dpr+'px';
  }

  const ink = '#102339', deep = '#174d92', blue = '#2680de', sky = '#51b5ff',
    ice = '#a0e3ff', white = '#edffff', glass = '#102d48', glow = '#73fff2',
    gold = '#ffb649', peach = '#ff866a', rope = '#a9becd';
  // Rounding both edges keeps neighbouring blocks joined at any fractional position.
  function rect(x,y,w,h,color) {
    const l=Math.round(ox+x*unit), t=Math.round(oy+y*unit);
    ctx.fillStyle = color;
    ctx.fillRect(l,t,Math.round(ox+(x+w)*unit)-l,Math.round(oy+(y+h)*unit)-t);
  }
  function line(x,y,x1,y1,color,size=1) {
    const n = Math.max(1,Math.ceil(Math.max(Math.abs(x1-x),Math.abs(y1-y))*2/size));
    for(let i=0;i<=n;i++) rect(x+(x1-x)*i/n,y+(y1-y)*i/n,size,size,color);
  }
  const clamp = (x,lo=0,hi=1) => Math.min(hi,Math.max(lo,x));
  const mix = (a,b,t) => a+(b-a)*t;
  const sin = Math.sin, pi = Math.PI, round = Math.round;
  const ease = (rate,dt) => 1-Math.exp(-rate*dt);

  // Silhouette, blue shell, illuminated visor and a single amber antenna.
  const colors = {
    x:ink,d:deep,b:blue,s:sky,i:ice,w:white,v:glass,l:'#245073',
    t:glow,o:gold,p:peach,k:'#476683',g:'#7999b0',h:'#c9dfef'
  };
  const helmet = [
    '...xxxxxxxxxx...',
    '..xiiiiiiiiiisx.',
    '.xiwssssssssssbx',
    '.xissbbbbbbbbsbx',
    'xssxxxxxxxxxxsbx',
    'xbxllllllllllxbx',
    'xbxvvvvvvvvvvxbx',
    'xdxvvvvvvvvvvxdx',
    '.bxvvvvvvvvvvxb.',
    '.dsxxxxxxxxxxbd.',
    '..dbssssssssbd..',
    '...dddddddddd...'
  ];
  const laptop = [
    '.hhhhhhhhhh.',
    'hggggggggggk',
    'hkkwkkkkkkkx',
    'hkkkwkkkkkkx',
    'hkkwktttkkkx',
    '.kkkkkkkkkx.',
    'xhhhhhhhhhhx',
    '.xxxxxxxxxx.'
  ];
  function sprite(rows,x,y) {
    rows.forEach((row,j) => {
      for(let i=0; i<row.length; i++) {
        const c = colors[row[i]];
        if (c) rect(x+i,y+j,1,1,c);
      }
    });
  }

  function canopy(open,time) {
    // Each row describes the edge of a billowing, five-panel canopy.
    const profile = [4,8,11,13,15,16,17,18,18,19,19,19,19];
    const wide = open, tall = mix(.35,1,open);
    const top = -20-25*open;
    for(const dir of [-1,1]) for(const end of [6,17])
      line(dir*9,-13,dir*end*wide,top+12*tall,rope,.5);
    profile.forEach((w,row) => {
      const flutter = row>9 ? sin(time*7+row)*.25*(row-9) : 0;
      for(let col=-w;col<w;col++) {
        const d = Math.abs(col+.5);
        const first = 1+Math.floor(row*.29), second = 3+Math.floor(row*.7);
        const stripe = d>=first && d<second;
        if(row===12 && (d<3 || (d>5 && d<9) || (d>12 && d<17))) continue;
        let c = stripe ? (row>9 ? '#b5def1' : white) :
          row>=11 ? deep : row>8 || col>second+3 ? blue : sky;
        if(row===0 || (col<0 && d>w-2 && row<8)) c = ice;
        if(d>second && d<second+1 && row>4) c=blue;
        rect(col*wide+flutter,top+row*tall,wide,tall,c);
      }
    });
  }

  // ---- Pose: every joint glides towards the target of the current state. ----
  const REST = {neck:0,lx:-7,ly:-4,rx:7,ry:-4,fl:0,fr:0,gaze:0,look:0,lid:0,happy:0,wings:0,jet:0,laptop:0,air:0,nap:0};
  const RATE = {neck:13,gaze:11,look:11,lid:16,happy:18,wings:11,jet:15,laptop:10,air:16,nap:5};
  const pose = {...REST};
  let chute=0, chuteV=0;
  function targets(now,age) {
    const T = {...REST}, s = now/1000, a = age/1000;
    const breath = sin(s*2.2);
    const speed = Math.hypot(vel.x,vel.y);
    if(state==='idle' || state==='land') {
      T.neck = .3+.3*breath;
      T.ly = T.ry = -4+.3*breath;
      if(now-pointer.t<2500) {
        T.gaze = clamp((pointer.x-pos.x)/140,-1,1);
        T.look = clamp((pointer.y-pos.y+24)/160,-.6,.5);
      } else {
        const cycle = s%8.3;
        T.gaze = cycle<.85 ? -1 : cycle<1.75 ? 1 : 0;
      }
      if(state==='land') { T.lx=-8.5; T.rx=8.5; T.ly=T.ry=-6; T.happy=1; T.neck=.6; }
      if(now<waveUntil) { T.rx=9.5+1.4*sin(s*15); T.ry=-14; T.happy=1; }
    } else if(state==='typing') {
      const on = a>.25 && a<3.3 ? 1 : 0;
      T.laptop = a<3.35 ? 1 : 0;
      T.neck = 1+.35*sin(s*6)*on;
      T.gaze = .5*sin(s*2.4)*on; T.look=.5;
      T.lx=-5; T.rx=5;
      T.ly=-4+1.1*sin(s*21)*on; T.ry=-4-1.1*sin(s*21)*on;
    } else if(state==='sleep') {
      T.neck=3.3+.6*sin(s*1.5); T.lid=1; T.nap=1; T.ly=T.ry=-3;
    } else if(state==='wake') {
      if(a<.55) { T.lx=-9.5; T.rx=9.5; T.ly=T.ry=-14; T.neck=-1; T.happy=1; }
      else T.gaze = a<.92 ? -1 : 1;
    } else {
      T.air=1;
      const kick = sin(s*9)*clamp(speed/500,.35,1.2);
      T.fl=-.8+kick; T.fr=-.8-kick;
      if(state==='drag') {
        const flail = clamp(speed/700)*2.2*sin(s*24);
        T.lx=-9.5; T.rx=9.5; T.ly=-12.5+flail; T.ry=-12.5-flail;
        T.gaze=clamp(vel.x/350,-1,1); T.look=clamp(vel.y/500,-.6,.6);
      } else if(state==='parachute') {
        T.lx=-9.5; T.rx=9.5; T.ly=T.ry=-13;
        T.happy=chute>.6?1:0;
        T.look=.5;
      } else if(state==='jetpack') {
        T.jet=1; T.lx=-8.5; T.rx=8.5; T.ly=T.ry=-6+.5*sin(s*12);
        T.fl=T.fr=-.6; T.gaze=clamp(vel.x/250,-1,1);
      } else if(state==='wingsuit') {
        T.wings=1; T.gaze=clamp(vel.x/250,-1,1); T.happy=0;
      } else {
        T.lx=-9; T.rx=9; T.ly=T.ry=-11; T.happy=1;
      }
    }
    return T;
  }
  function blinkAt(now) {
    if(state==='sleep' || state==='drag') return 0;
    const bump = t => t<170 ? sin(t/170*pi) : 0;
    return Math.max(bump(now%3700),bump(now%9270));
  }

  function body(now,age) {
    const s=now/1000, P=pose, head=P.neck;
    if(chute>.03) canopy(chute,s);
    if(P.wings>.03) {
      const span=13*P.wings;
      for(const d of [-1,1]) for(let i=0;i<span;i++) {
        const y=-9+i*.38+sin(s*26+i*.7)*.03*i, x=d>0?6+i:-7-i;
        rect(x,y,1,(13-i)*.54+1.5,deep);
        rect(x,y,1,i>9?2:3,i>9?gold:sky);
        rect(x,y,1,1,i>9?white:ice);
      }
    }
    if(P.jet>.03) for(const d of [-1,1]) {
      const x=d*7*mix(.6,1,P.jet);
      rect(x-2,-9,4,7,ink); rect(x-1,-9,2,6,'#7899ae'); rect(x-2,-4,4,1,white);
      const len=(1.2+4.5*thrust+.8*sin(s*41+d))*P.jet;
      rect(x-1,-2,2,len,peach); rect(x-1,-2,2,len*.65,gold); rect(x-.5,-2,1,len*.35,white);
    }
    for(const dir of [-1,1]) {
      const x=dir*3, foot=dir<0?P.fl:P.fr;
      rect(x-1,-4,2,4+foot,deep);
      rect(x-1,-2+foot,2,1,ice);
      rect(x-1+(dir<0?-1:0),-1+foot,3,1,sky);
      if(P.wings>.5) continue;
      const hx=dir<0?P.lx:P.rx, hy=dir<0?P.ly:P.ry;
      line(dir*5-.5,-7,hx-.5,hy,deep); line(dir*5-.5,-6,hx-.5,hy+1,blue);
      rect(hx-1,hy,2,3,deep); rect(hx-1,hy,2,2,sky); rect(hx-1,hy,2,1,ice);
    }
    rect(-5,-8,10,5,deep); rect(-4,-7,8,3,blue);
    rect(-2,-6,4,2,ink); rect(-1,-6,2,1,glow);
    const hx=P.gaze*.35-P.nap, hy=-18+head;
    // The antenna is a tiny spring of its own.
    rect(hx-1+tip*.4,hy-2,1,3,deep);
    rect(hx-1.5+tip,hy-3,2,2,P.nap>.5?'#b4854c':gold); rect(hx-1.5+tip,hy-3,1,1,white);
    sprite(helmet,hx-8,hy);
    const lid=Math.max(P.lid,blinkAt(now));
    for(const dir of [-1,1]) {
      const x=hx+dir*3+P.gaze-1, y=hy+6+P.look;
      if(P.happy>.5 && lid<.5) {
        rect(x,y+.5,2,.75,glow); rect(x-.5,y+1,1,1,glow); rect(x+1.5,y+1,1,1,glow);
      } else {
        const h=Math.max(.7,2.5*(1-lid));
        rect(x,y+(2.5-h)*.6,2,h,P.nap>.5?ice:glow);
        if(lid<.4) rect(x,y,1,1,white);
      }
    }
    if(P.laptop>.02) {
      ctx.save(); ctx.beginPath(); ctx.rect(0,0,buffer.width,oy); ctx.clip();
      sprite(laptop,-6,-8*P.laptop);
      ctx.restore();
    }
  }
  function paint(now,age) {
    ctx.clearRect(0,0,buffer.width,buffer.height);
    body(now,age);
    view.setTransform(1,0,0,1,0,0);
    view.clearRect(0,0,canvas.width,canvas.height);
    const block=(x,y,w,h,color,alpha)=>{
      view.globalAlpha=alpha; view.fillStyle=color;
      view.fillRect(ox+x*dpr,oy+y*dpr,w*dpr,h*dpr);
    };
    // The shadow stays on the edge while Pico leaves it.
    const lift=home?clamp((home.y-pos.y)/70):0, half=16*(1-.5*lift)*(1+squash*.6);
    if(lift<1 && home) {
      block(-half,home.y-pos.y-2,half*2,2,'#0e2037',.23*(1-lift));
      block(-half*.75,home.y-pos.y-2,half*1.5,2,'#0e2037',.3*(1-lift));
    }
    for(const p of puffs) {
      const k=p.age/p.life, size=p.size*(1+k*.6);
      block(p.x-pos.x-size/2,p.y-pos.y-size/2,size,size,p.color,.75*(1-k));
    }
    if(pose.nap>.4) for(let i=0;i<3;i++) {
      const k=(now/3300+i/3)%1, x=14+k*18+sin(k*7+i)*2.5, y=-34-k*30, z=1+k*.7;
      const alpha=sin(k*pi)*pose.nap;
      block(x,y,6*z,1.6*z,ice,alpha); block(x+3.4*z,y+1.6*z,1.8*z,.9*z,ice,alpha); block(x+1.2*z,y+2.5*z,1.8*z,.9*z,ice,alpha); block(x,y+3.4*z,6*z,1.6*z,ice,alpha);
    }
    view.globalAlpha=1;
    const pivot=-20*pose.air*dpr;
    view.translate(ox,oy+pivot);
    if(Math.abs(lean)>.003) view.rotate(lean);
    if(Math.abs(squash)>.003) view.scale(1+squash*.7,1-squash);
    view.imageSmoothingQuality='high';
    view.drawImage(buffer,-ox,-oy-pivot);
  }

  // ---- Physics, in CSS pixels and seconds. ----
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let staticMode = reduced.matches;
  const clock = () => performance.now();
  let home=null, pos={x:0,y:0}, vel={x:0,y:0}, state='idle', start=0, flight=null, grab=null;
  let lean=0, leanV=0, squash=0, squashV=0, tip=0, tipV=0, thrust=0, puffs=[], lastPuff=0;
  let pointer={x:0,y:0,t:-Infinity}, waveUntil=0, nextWave=clock()+14000;
  let lastActive=clock(), first=true, introAt=Infinity, introAfterLanding=false, busy=false;
  let timer=0, animation=0, layoutFrame=0, lastFrame=0;
  fitCanvas();

  function setState(next) {
    state=next;
    pet.dataset.state=next;
    start=clock();
    pet.style.cursor=(state==='drag' || grab) ? 'grabbing':'grab';
  }
  function place(x,y) {
    pos={x,y};
    const snap=v=>Math.round(v*dpr)/dpr;
    const transform='translate('+snap(x-20)+'px, '+snap(y-36)+'px)';
    if(pet.style.transform!==transform) pet.style.transform=transform;
  }
  function puff(x,y,vx,vy,life,size,color=rope) {
    if(puffs.length<60) puffs.push({x,y,vx,vy,life,size,color,age:0});
  }
  function land() {
    const impact=clamp(Math.abs(vel.y)/500,.3,1);
    flight=null;
    squashV+=3+5*impact;
    leanV*=.3;
    for(const d of [-1,1]) for(let i=0;i<3;i++)
      puff(home.x+d*(9+i*2),home.y-2,d*(50+55*i)*impact,-(16+20*i)*impact,.3+.09*i,4-i*.6,i===2?white:rope);
    vel={x:0,y:0};
    setState('land');
    if(introAfterLanding) { introAfterLanding=false; introAt=clock()+1400; }
  }
  function hermite(a,va,b,vb,s) {
    const q=s*s, c=q*s;
    return (2*c-3*q+1)*a+(c-2*q+s)*va+(3*q-2*c)*b+(c-q)*vb;
  }
  function pull(target,spring,damping,limit,dt) {
    let ax=(target.x-pos.x)*spring-vel.x*damping, ay=(target.y-pos.y)*spring-vel.y*damping;
    const force=Math.hypot(ax,ay), k=Math.min(1,limit/Math.max(force,1));
    vel.x+=ax*k*dt; vel.y+=ay*k*dt;
    return k*force;
  }
  function advance(dt) {
    let x=pos.x+vel.x*dt, y=pos.y+vel.y*dt;
    const left=Math.min(24,home.x), right=Math.max(innerWidth-24,home.x), bottom=Math.max(innerHeight-2,home.y);
    if(x<left || x>right) { x=clamp(x,left,right); vel.x*=-.25; }
    if(y<44 && home.y>44) { y=44; vel.y=Math.max(0,vel.y); }
    if(y>bottom) { y=bottom; vel.y=Math.min(0,vel.y); }
    pos.x=x; pos.y=y;
  }
  function stepFlight(dt) {
    const f=flight, drop=home.y-pos.y;
    f.t+=dt;
    if(state==='parachute') {
      // Free fall, then the canopy bites and the fall settles into a swinging descent.
      if(!f.open && ((f.t>.15 && vel.y>240) || drop<85 || f.t>.9)) f.open=f.t;
      const grip=f.open ? clamp((f.t-f.open)/.35) : 0;
      const calm=clamp(drop/70,.55,1)*f.sink;
      vel.y+=(1500*(1-grip)+(calm-vel.y)*9*grip)*dt;
      const eta=Math.max(.25,drop/f.sink), w=clamp(4/eta,1.7,9);
      const sway=sin(f.t*2.7)*30*clamp((drop-25)/130);
      vel.x+=((home.x+sway-pos.x)*w*w*grip-vel.x*mix(1.2,2*w,grip))*dt;
      advance(dt);
      if(pos.y>=home.y) land();
    } else if(state==='jetpack') {
      const dx=Math.abs(home.x-pos.x);
      if(f.settling) {
        vel.x+=((home.x-pos.x)*70-vel.x*16)*dt;
        vel.y+=(95-vel.y)*9*dt;
        thrust+=(.35-thrust)*ease(10,dt);
      } else {
        const goal={x:home.x,y:home.y-42-Math.min(60,dx*.22)};
        const force=pull(goal,24,8.6,2600,dt);
        thrust+=(clamp(.4+force/2600+Math.max(0,-vel.y)/900,.4,1)-thrust)*ease(12,dt);
        if(dx<9 && Math.abs(pos.y-goal.y)<16 && Math.hypot(vel.x,vel.y)<140) f.settling=true;
      }
      advance(dt);
      if(f.t-lastPuff>.03) {
        lastPuff=f.t;
        for(const d of [-1,1]) puff(pos.x+d*14,pos.y+9,-vel.x*.1+d*8,80,.32,4);
      }
      if(f.settling && pos.y>=home.y) land();
    } else {
      // Curves start with the speed of the throw, so letting go never causes a jerk.
      const s=clamp(f.t/f.T), old={...pos};
      f.to.x+=(home.x-f.to.x)*ease(12,dt); f.to.y+=(home.y-f.to.y)*ease(12,dt);
      if(state==='jump') {
        pos.x=hermite(f.x,f.vx,f.to.x,0,s);
        pos.y=mix(f.y,f.to.y,s)-4*f.hop*s*(1-s);
      } else {
        pos.x=hermite(f.x,f.vx,f.to.x,f.ax,s);
        pos.y=hermite(f.y,f.vy,f.to.y,f.ay,s);
        if(f.t-lastPuff>.045) { lastPuff=f.t; puff(old.x,old.y-22,0,0,.38,2.5,ice); }
      }
      pos.x=clamp(pos.x,Math.min(24,home.x),Math.max(innerWidth-24,home.x));
      pos.y=clamp(pos.y,Math.min(44,home.y),Math.max(innerHeight-2,home.y));
      vel={x:(pos.x-old.x)/dt,y:(pos.y-old.y)/dt};
      if(s>=1) land();
    }
    if(flight && f.t>8) { pos={...home}; land(); }
  }
  function step(dt) {
    let want=0, stiff=130, damp=11;
    if(state==='drag') {
      vel.x+=((grab.tx-pos.x)*1500-vel.x*70)*dt; vel.y+=((grab.ty-pos.y)*1500-vel.y*70)*dt;
      pos.x+=vel.x*dt; pos.y+=vel.y*dt;
      want=clamp(vel.x*.0007,-.55,.55);
    } else if(flight) {
      stepFlight(dt);
      want=state==='wingsuit' ? clamp(vel.x*.0013,-.8,.8) :
        state==='parachute' ? clamp(vel.x*.0022,-.3,.3) :
        state==='jetpack' ? clamp(vel.x*.0008,-.42,.42) : clamp(vel.x*.0006,-.35,.35);
    }
    if(!flight && state!=='drag') {
      const k=ease(18,dt);
      pos.x+=(home.x-pos.x)*k; pos.y+=(home.y-pos.y)*k;
      stiff=230; damp=20;
    }
    leanV+=((want-lean)*stiff-leanV*damp)*dt; lean+=leanV*dt;
    const stretch=flight || state==='drag' ? -clamp(Math.abs(vel.y)*.00009,0,.09) : 0;
    squashV+=((stretch-squash)*420-squashV*17)*dt; squash=clamp(squash+squashV*dt,-.2,.3);
    tipV+=((-vel.x*.003-leanV*.25-tip)*260-tipV*9)*dt; tip=clamp(tip+tipV*dt,-2,2);
    const open=state==='parachute' && flight?.open ? 1 : 0;
    chuteV+=((open-chute)*(open?210:150)-chuteV*(open?17:25))*dt; chute=clamp(chute+chuteV*dt,0,1.15);
  }

  function stopLoop() {
    clearTimeout(timer); cancelAnimationFrame(animation);
    timer=animation=0;
  }
  // Wakes the loop at once, whatever pace it was running at.
  function kick() {
    if(!home || document.hidden) return;
    stopLoop();
    animation=requestAnimationFrame(frame);
  }
  function frame() {
    animation=0;
    if(!home || document.hidden) return;
    const now=clock();
    const dt=clamp((now-lastFrame)/1000,.001,.1);
    lastFrame=now;
    if(staticMode) {
      Object.assign(pose,REST); lean=squash=tip=chute=0; puffs=[];
      place(home.x,home.y); paint(2200,0);
      return;
    }
    const steps=Math.ceil(dt/.005);
    for(let i=0;i<steps;i++) step(dt/steps);
    for(const p of puffs) {
      const k=Math.exp(-5*dt);
      p.age+=dt; p.vx*=k; p.vy*=k; p.x+=p.vx*dt; p.y+=p.vy*dt;
    }
    puffs=puffs.filter(p=>p.age<p.life);
    transitions(now);
    const age=now-start, T=targets(now,age);
    for(const key in T) pose[key]+=(T[key]-pose[key])*ease(RATE[key]||(state==='typing'?40:20),dt);
    place(pos.x,pos.y);
    paint(now,age);
    // Full rate while something moves; about 30 frames a second at rest, fewer asleep.
    const lively=flight || state==='drag' || state==='land' || state==='wake' || state==='typing' ||
      now<waveUntil || puffs.length || chute>.03 || Math.abs(squashV)>.02 || Math.abs(home.x-pos.x)+Math.abs(home.y-pos.y)>.3;
    if(state==='sleep' && age>=120000) return;
    if(lively) animation=requestAnimationFrame(frame);
    else timer=setTimeout(()=>{ timer=0; animation=requestAnimationFrame(frame); },state==='sleep'?50:20);
  }
  function transitions(now) {
    if(flight || state==='drag' || grab) return;
    const age=now-start;
    if(state==='typing' && busy && age>2900) start=now-660;
    if((state==='land' && age>=520) || (state==='typing' && age>=3700) || (state==='wake' && age>=1300)) setState('idle');
    if(state!=='idle') return;
    if(now-lastActive>=60000 && !busy) setState('sleep');
    else if(now>=introAt || busy) { introAt=Infinity; setState('typing'); }
    else if(now>=nextWave) { nextWave=now+22000+Math.random()*16000; waveUntil=now+1300; }
  }

  function fly(mode,vx=0,vy=0) {
    vx=clamp(vx,-1500,1500); vy=clamp(vy,-1000,500);
    const dx=home.x-pos.x, dy=home.y-pos.y, distance=Math.hypot(dx,dy);
    lastPuff=0;
    vel={x:vx,y:vy};
    flight={t:0,x:pos.x,y:pos.y,to:{...home}};
    if(mode==='parachute') flight.sink=clamp(dy/2.6,130,270);
    else if(mode==='jump') {
      flight.T=clamp(.32+distance/620,.36,.62);
      flight.hop=Math.min(34,Math.max(12,pos.y-50));
      flight.vx=clamp(vx*flight.T,-160,160);
    } else if(mode==='wingsuit') {
      const T=flight.T=clamp(.95+distance/500,1.3,2.7);
      // A cubic strays from its start by about 4/27 of its launch speed: keep that inside the window.
      const room=6*(vx>0 ? innerWidth-30-pos.x : pos.x-30);
      flight.vx=clamp(vx*T,-Math.max(0,room),Math.max(0,room));
      flight.vy=clamp(vy*T,-6*Math.max(0,pos.y-50),dy);
      flight.ax=clamp(dx,-220,220); flight.ay=dy*.8;
    }
    if(mode==='jetpack') thrust=.2;
    setState(mode);
    kick();
  }
  function entrance() {
    if(!home || staticMode || grab || flight || home.y<133) return;
    place(clamp(home.x-58,44,innerWidth-44),Math.max(60,home.y-285));
    fly('parachute');
  }
  function release(vx,vy) {
    const up=home.y-pos.y, across=Math.abs(home.x-pos.x);
    fly(up>=64 ? (Math.abs(vx)>650?'wingsuit':across>up*3.5?'jetpack':'parachute') :
      across>150 || up<-30 ? 'jetpack':'jump',vx,vy);
  }
  function active(){
    lastActive=clock();
    if(state==='sleep') { setState('wake'); kick(); }
  }
  function type(){
    if(!home || grab || flight || staticMode) return;
    introAt=Infinity;
    if(state!=='typing') { setState('typing'); kick(); }
    else if(clock()-start>2400) start=clock()-650;
  }
  function dropGrab(){
    if(!grab) return;
    const id=grab.id;
    grab=null;
    if(pet.hasPointerCapture(id)) pet.releasePointerCapture(id);
  }
  function cancelDrag(){
    if(!grab) return;
    const dragged=state==='drag';
    dropGrab();
    if(dragged && home) release(0,0);
    else { setState('idle'); kick(); }
  }
  function sample(event) {
    const now=clock();
    const {clientX:x,clientY:y}=event;
    const points=grab.points;
    while(points.length>1 && points[0].t<now-90) points.shift();
    points.push({x,y,t:now});
    const dx=x-grab.x,dy=y-grab.y;
    if(state!=='drag' && Math.hypot(dx,dy)>4) { flight=null; setState('drag'); }
    if(state==='drag') {
      grab.tx=clamp(grab.startX+dx,21,innerWidth-21);
      grab.ty=clamp(grab.startY+dy,43,innerHeight-2);
      if(!animation) kick();
    }
  }
  pet.addEventListener('pointerdown', e=>{
    if(!home || grab || e.button!==0 || !e.isPrimary || staticMode) return;
    e.preventDefault();
    e.stopPropagation();
    active();
    introAt=Infinity; introAfterLanding=false;
    pet.setPointerCapture(e.pointerId);
    grab={id:e.pointerId,x:e.clientX,y:e.clientY,startX:pos.x,startY:pos.y,tx:pos.x,ty:pos.y,points:[{x:e.clientX,y:e.clientY,t:clock()}]};
    // Caught in mid-air, Pico stays in the hand instead of dropping home.
    if(flight) { flight=null; setState('drag'); } else setState('idle');
    kick();
  });
  pet.addEventListener('pointermove', e=>{if(e.pointerId===grab?.id) sample(e);});
  pet.addEventListener('pointerup', e=>{
    if(e.pointerId!==grab?.id) return;
    sample(e);
    const dragged=state==='drag';
    const oldest=grab.points[0], span=Math.max(16,clock()-oldest.t)/1000;
    const vx=(e.clientX-oldest.x)/span, vy=(e.clientY-oldest.y)/span;
    dropGrab();
    active();
    if(dragged) release(vx,vy);
    else type();
  });
  pet.addEventListener('lostpointercapture',cancelDrag);
  pet.addEventListener('pointercancel',cancelDrag);
  pet.addEventListener('pointerenter',()=>{
    active();
    if(state==='idle' && !grab && !staticMode) { waveUntil=clock()+1000; kick(); }
  });
  pet.addEventListener('mousedown',e=>e.preventDefault());
  pet.addEventListener('click',e=>{ e.stopPropagation(); if(!e.detail) type(); });
  pet.addEventListener('focus',()=>{ pet.style.outline=pet.matches(':focus-visible')?'2px solid #51b5ff':'none'; });
  pet.addEventListener('blur',()=>{ pet.style.outline='none'; });
  pet.addEventListener('keydown',e=>{
    if(e.key==='ArrowUp' && !grab) { e.preventDefault(); e.stopPropagation(); entrance(); }
  });
  window.addEventListener('blur',cancelDrag);
  window.addEventListener('pointerdown',active,{capture:true,passive:true});
  // Only the position is kept, so that the eyes can follow the pointer.
  window.addEventListener('pointermove',e=>{ pointer={x:e.clientX,y:e.clientY,t:clock()}; },{capture:true,passive:true});
  window.addEventListener('keydown',e=>{
    active();
    if(e.key==='Escape' && grab) cancelDrag();
  },true);
  const selector='[data-codex-composer-root], [data-composer-body], [data-codex-composer="true"]';
  document.addEventListener('input',e=>{
    if(e.target instanceof Element && e.target.closest(selector)){ active(); type(); }
  },true);

  // Follow the active composer across route changes, attachments and window resizes.
  // Never inspect message or editor contents, and never modify React's tree.
  let anchor=null;
  const observer = new ResizeObserver(planLayout);
  function visible(el) {
    return el.getClientRects().length && !el.closest('[inert], [hidden], [aria-hidden="true"]') &&
      getComputedStyle(el).visibility!=='hidden';
  }
  function planLayout() {
    if(!layoutFrame) layoutFrame=requestAnimationFrame(layout);
  }
  function layout() {
    layoutFrame=0;
    const overlay='dialog[open], [role="dialog"][data-state="open"], [aria-modal="true"]:not([data-state="closed"]), [role="menu"][data-state="open"], [role="listbox"][data-state="open"]';
    const blocked=document.hidden || Array.from(document.querySelectorAll(overlay)).some(visible);
    let next=null;
    if(!blocked) {
      for(const el of document.querySelectorAll(selector)) {
        if(!visible(el)) continue;
        const root=el.closest('[data-codex-composer-root]') || el.closest('[data-composer-body]') || el;
        const b=root.getBoundingClientRect();
        if(b.width<100 || b.height<18 || b.top<46 || b.top>innerHeight || b.right<86 || b.left>=innerWidth-86) continue;
        if(!next || b.bottom>next.b.bottom) next={root,b};
      }
    }
    const root=next?.root || null;
    if(anchor!==root) {
      observer.disconnect();
      anchor=root;
      if(anchor) observer.observe(anchor);
    }
    if(!next) {
      home=null;
      dropGrab();
      flight=null;
      stopLoop();
      pet.style.display='none';
      return;
    }
    const {b}=next;
    const wasHidden=!home;
    const wasBusy=busy;
    busy=Boolean(root.querySelector('button[aria-label="Stop"],button[aria-label="Interrompi"]'));
    const x=round(Math.min(innerWidth,b.right)-40),y=round(b.top);
    const changed=x!==home?.x || y!==home?.y;
    home={x,y};
    if(wasHidden){
      pet.style.display='block';
      setState('idle');
      vel={x:0,y:0}; lean=leanV=squash=squashV=0; puffs=[];
      place(x,y);
      if(first) {
        first=false;
        lastActive=clock();
        if(!staticMode && y>=133) {
          entrance();
          introAt=Infinity; introAfterLanding=true;
          return;
        }
      }
    }
    if(busy && !wasBusy) active();
    if(wasHidden || changed || wasBusy!==busy) kick();
  }
  new MutationObserver(records=>{
    if(records.some(record=>record.target!==pet)) planLayout();
  }).observe(document.body,{
    subtree:true,childList:true,attributes:true,
    attributeFilter:['data-state','aria-modal','aria-hidden','aria-label','hidden','inert','open']
  });
  document.addEventListener('visibilitychange',()=>{
    // Hidden webviews can pause animation frames before the next layout runs.
    cancelAnimationFrame(layoutFrame);
    layoutFrame=0;
    if(document.hidden) layout();
    else planLayout();
  });
  window.addEventListener('resize',()=>{cancelDrag();fitCanvas();planLayout();kick();});
  reduced.addEventListener('change',event=>{
    staticMode=event.matches;
    dropGrab(); flight=null; setState('idle'); if(home) place(home.x,home.y); kick();
  });
  layout();
})();
