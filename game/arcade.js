// The two cartridges follow the repaired handheld from the bench to the player.
// Only released gestures change a save. Animation and pressure stay off the disk.
(() => {
  const {abs, min, max, round, floor, hypot, sin, cos, PI, exp} = Math;
  const ink = '#223f3d', paper = '#fff4d5', gold = '#ffcc5a', dark = '#132d30';
  const point = (p, x, y, r) => hypot(p[0]-x,p[1]-y) <= r;
  const within = (p, x, y, w, h) => abs(p[0]-x) <= w/2 && abs(p[1]-y) <= h/2;
  const lim = (n,lo=0,hi=1) => min(hi,max(lo,n));
  const between = (a,b,t) => a+(b-a)*lim(t);
  const reducedMotion = () => typeof reduced !== 'undefined' && reduced;
  const names = ['珍珠入贝','飞羽相馆'];
  const accents = ['#20868b','#ce633b'];
  const now = () => performance.now()/1000;
  const effects = new WeakMap();
  function motion(s,duration) {
    const a = effects.get(s) || {until:0};
    a.until = max(a.until,now()+duration);
    effects.set(s,a);
    return a;
  }
  const live = s => (effects.get(s)?.until || 0)>now();
  const restore = s => effects.delete(s);
  function valid(check) {
    if (!check) throw new Error('Invalid handheld workshop state');
  }
  function int(v,low,high) {
    valid(Number.isSafeInteger(v) && low<=v && v<=high);
    return v;
  }
  function pair(a,limit) {
    valid(Array.isArray(a) && a.length===2);
    return [int(a[0],0,limit),int(a[1],0,limit)];
  }
  function shape(s,keys) {
    valid(s && typeof s==='object' && !Array.isArray(s) &&
      Object.keys(s).length===keys.length && keys.every(key=>Object.prototype.hasOwnProperty.call(s,key)));
  }
  const bits = n => (n&1)+((n>>1)&1)+((n>>2)&1);
  const has = (n,i) => !!(n & (1<<i));
  function feedbackError(text) { moveCount(false); note(text); }

  // A pair of oxidized finger groups and a thread caught beneath the other lip.
  const cartX = [190,530], tarnishX = [128,248];
  const threadHead = percent => [549+percent*.77,362+percent*.89];
  const ready = (s,i) => i===0?s.polish===3:s.thread===100;
  function guideContacts(s) {
    let task, detail;
    if (!ready(s,0)) {
      task='顺着金色触点擦掉铜绿';
      detail='从左卡的绿色斑点向下擦 · 还剩 '+(2-bits(s.polish))+' 处';
    } else if (!ready(s,1)) {
      task='抽掉卡槽里缠住的红线';
      detail='捏住右卡红线头，斜向右下拉';
    } else {
      task='逐盒放进读卡器';
      detail='拖住封面，触点朝下对准插槽 · 已读 '+bits(s.checked)+' / 2';
    }
    return [task,detail,
      '铜绿要从金手指的根部向外擦。红线勾在右卡槽里，抓着线头往右下抽。清好的卡带可以先送去试读。',
      '左盒两处绿色痕迹各向下擦一笔。再从右盒红线结往右下方拉出线头。分别把两张卡的封面拖到下方读卡器松手。'];
  }
  function contactDown(s,p) {
    const i=p[0]<360?0:1;
    if (has(s.checked,i)) { note('这盒读好了，试试另一盒');return null; }
    if (i===1 && !ready(s,1) && point(p,...threadHead(s.thread),61)) return {kind:'thread',amount:s.thread};
    if (!i && p[1]>=275 && p[1]<=404) {
      const spot=abs(p[0]-tarnishX[0])<abs(p[0]-tarnishX[1])?0:1;
      if (!has(s.polish,spot) && abs(p[0]-tarnishX[spot])<=58) return {kind:'wipe',spot,amount:0};
    }
    if (within(p,cartX[i],223,301,318)) return {kind:'read',i};
    return null;
  }
  function contactMove(s,q,p) {
    const dx=p[0]-q.start[0],dy=p[1]-q.start[1];
    if (q.kind==='wipe') {
      const cleaned=lim(dy/94)*lim((87-abs(dx))/42);
      q.amount=max(cleaned,q.amount);
    }
    if (q.kind==='thread') {
      const dist=(dx*.77+dy*.89)/(.77**2+.89**2);
      q.amount=max(q.amount,lim(s.thread+dist*lim((112-abs(.89*dx-.77*dy))/58),0,100));
    }
    if (!q.sound && (q.kind==='thread'?q.amount>s.thread+6:q.amount>.08)) {
      q.sound=true;beep('tick');
    }
  }
  function contactUp(s,q,p) {
    if (q.kind==='wipe') {
      if (q.amount<.8) return feedbackError('从绿斑顺触点向下擦到底');
      s.polish|=1<<q.spot;
      beep('spark');
      motion(s,.42).shine={at:now(),x:tarnishX[q.spot]};
    } else if (q.kind==='thread') {
      const value=round(q.amount);
      if (value<=s.thread) return feedbackError('捏着红线向右下抽');
      s.thread=value>=91?100:value;
      if (s.thread===100) {
        beep('snap');motion(s,.42).tail=now();
      }
    } else {
      if(!within(p,360,564,366,224)) return feedbackError('把卡带拖到读卡器上方');
      if(!ready(s,q.i)) {
        motion(s,.45).fault=now();
        return feedbackError(q.i?'还有红线卡在槽里':'还有铜绿没擦掉');
      }
      s.checked|=1<<q.i;
      motion(s,.54).read={at:now(),i:q.i};
      beep('snap');
    }
    moveCount(true,true,bits(s.checked));
    if(s.checked===3) solve();
  }
  GAMES.contacts={
    init:()=>({polish:0,thread:0,checked:0}),guide:guideContacts,live,restore,
    validate(s,solved) {
      shape(s,['polish','thread','checked']);
      const polish=int(s.polish,0,3),thread=int(s.thread,0,100),checked=int(s.checked,0,3);
      valid(thread<=90||thread===100);
      valid((!has(checked,0)||polish===3)&&(!has(checked,1)||thread===100));
      valid((checked===3)===solved);
      return {polish,thread,checked};
    },
    down:contactDown,move:contactMove,up:contactUp,draw:drawContacts
  };

  // 0 untested, 1 faulty, 2 removed, 3 repaired, 4 refitted, 5 verified.
  const keys = [[550,496],[456,555]], nests = [[577,744],[423,744]];
  const padAt = [221,538], letters=['A','B'];
  const seats = s => s.phase.filter(v=>v===5).length;
  function guideButtons(s) {
    const i=s.phase[0]===5 || (s.phase[1]>0 && s.phase[1]<5 && s.phase[0]===0)?1:0;
    const title=['试按红色 A 和黄色 B 键','把 '+letters[i]+' 键帽拖到下方托盘',
      i?'向上提起塌下的弹簧':'向右拨出卡住的碎屑',
      '把 '+letters[i]+' 键帽装回原位','再按一下 '+letters[i]+' 键，检查回弹','两颗按键回弹正常'];
    const detail=['注意屏幕上的回弹曲线',i?'弹力不足 · 捏住键帽往下取':'回弹卡住 · 捏住键帽往下取',
      i?'拉到上方刻线，让线圈恢复间距':'捏住孔里的木屑，往右抽出',
      '从托盘拖回刚刚修好的键孔','松开时应回到原来的高度','按键已通过自检'];
    return [title[s.phase[i]],detail[s.phase[i]],
      '试按时看屏幕里的两条曲线。回不到起点说明卡住了，按下去没有弹性则要调一下弹簧。两颗键可以分开修。',
      '点按红 A，拉进下方右槽。把孔里的木屑向右拨掉，装回红帽再按一下。点按黄 B，拉进左槽，向上提弹簧。装回黄帽再按一下。'];
  }
  function keyDown(s,p) {
    for (const i of [0,1]) {
      const phase=s.phase[i];
      if (within(p,...nests[i],134,127) && phase===3) return {kind:'fit',i};
      if (!point(p,...keys[i],64)) continue;
      if (phase===3) { note('从下方托盘拿起键帽');return null; }
      if (phase===2) return {kind:'fix',i,amount:0};
      motion(s,.34);
      return {kind:'press',i,time:now()};
    }
    if (point(p,...padAt,108)) return {kind:'pad'};
    return null;
  }
  function keyMove(s,q,p) {
    const dx=p[0]-q.start[0],dy=p[1]-q.start[1];
    if(q.kind==='press' && s.phase[q.i]===1 && dy>25) q.kind='lift';
    if(q.kind==='fix') {
      q.amount=max(q.amount,lim((q.i?-dy:dx)/95)*lim((90-abs(q.i?dx:dy))/48));
      if(!q.tick && q.amount>.55){q.tick=true;beep('tick');}
    }
  }
  function keyUp(s,q,p) {
    const i=q.i;
    if(q.kind==='pad') { beep('tick');return true; }
    if(q.kind==='press') {
      const was=s.phase[i];
      const a=motion(s,.68);
      a.recoil={at:now(),i,good:was>=4};
      if (was===0 || was===4) {
        s.phase[i]=was+1;
        moveCount(true,true,seats(s));
      }
      beep(was>=4?'snap':i?'move':'tick');
      if(seats(s)===2)solve();
      return true;
    }
    if (q.kind==='lift') {
      if(!point(p,...nests[i],103))return feedbackError('拖到下方标有 '+letters[i]+' 的凹槽');
      s.phase[i]=2;
    } else if(q.kind==='fit') {
      if(!point(p,...keys[i],65))return feedbackError('键帽要放回同色的圆孔');
      s.phase[i]=4;
    } else {
      if(q.amount<.78)return feedbackError(i?'抓住弹簧向上提':'把碎屑向右拨出去');
      s.phase[i]=3;
      motion(s,.58).fixed={i,at:now()};
    }
    moveCount(true);
    beep(q.kind==='lift'?'pop':'snap');
    return true;
  }
  GAMES.buttons={
    init:()=>({phase:[0,0]}),guide:guideButtons,draw:drawButtons,live,restore,
    validate(s,solved){
      shape(s,['phase']);
      const phase=pair(s.phase,5);
      valid(phase.every(v=>v===5)===solved);
      return {phase};
    },
    down:keyDown,move:keyMove,up:keyUp,tap(s,q,p){
      if(q.kind!=='press' && q.kind!=='pad')return false;
      return keyUp(s,q,p);
    }
  };

  // Pocket game controls. Card changes preserve unfinished rounds independently.
  const A=[534,478], B=[448,532], arrows=[233,516], cards=[[146,734],[352,734]], end=[580,735];
  const pitches=[82,157,236], perch=[-316,0,316];
  const pots=pitches.map(v=>50+v*1.58);
  const hasWin=s=>!!(s.rounds[0]||s.rounds[1]);
  const subject=pan=>perch.findIndex(x=>abs(x-pan)<51);
  const panFor=(s,q)=>q?.kind==='pan'?q.pan:s.pan;
  const aim=dx=>50+1.58*lim(dx,0,264);
  const shellAt=x=>pots.findIndex(v=>abs(v-x)<45);
  function guideArcade(s) {
    const i=s.card;
    let action,detail;
    if (s.delivered) {
      action='试机完成';detail='两张卡带都在这里了';
    } else if(i<0) {
      action='拖一张卡带到掌机顶部';
      detail=hasWin(s)?'可以换卡，也可以交付':'任选一款通关即可 · B 键退卡';
    } else if(s.mask[i]===7) {
      action='通关了！A 再玩，B 退卡';
      detail='拖另一张卡换游戏，或点右下角交付';
    } else if(i===0) {
      action='按住 A 向左拉，松手投珍珠';
      detail='落点对准三只贝壳 · 已投中 '+bits(s.mask[i])+' / 3';
    } else {
      action='横拖十字键取景，按 A 拍照';
      detail='小鸟对准取景框再拍 · 已记录 '+bits(s.mask[i])+' / 3';
    }
    return [action,detail,
      '把任意一盒卡拖到掌机顶部。海边看虚线落点，树林里左右拖动取景。已拍的鸟会留下标记。随时可按 B 退卡，进度会保留。',
      '蓝卡插入后，按住 A 向左慢拉，虚线落到张开的贝壳上就松手，依次点亮三只。橙卡插入后，先按 A 拍中间的鸟，再横拖十字键分别寻找左右两只。完成任一款就能交付。'];
  }
  function arcadeDown(s,p) {
    if(s.delivered)return null;
    if(point(p,...A,59))return {kind:'a',pull:0};
    if(point(p,...B,56))return {kind:'eject'};
    if(s.card>=0 && within(p,360,36,193,77))return {kind:'eject'};
    if(within(p,...end,203,105) && hasWin(s))return {kind:'deliver'};
    const i=cards.findIndex(c=>within(p,...c,188,142));
    if(i>=0 && s.card!==i)return {kind:'load',i};
    const pad=point(p,...arrows,105);
    if(s.card===1 && s.mask[1]!==7 && (pad || within(p,360,222,410,237))) {
      return {kind:'pan',pan:s.pan,pad};
    }
    return null;
  }
  function arcadeMove(s,q,p) {
    const dx=p[0]-q.start[0];
    if(q.kind==='a' && s.card===0) {
      const last=shellAt(aim(q.pull));
      q.pull=lim(-dx,0,264);
      const next=shellAt(aim(q.pull));
      if (next>=0 && last!==next && !has(s.mask[0],next))beep('tick');
    } else if(q.kind==='pan') {
      const prior=subject(q.pan);
      q.pan=round(lim(s.pan+dx*(q.pad?2.5:-1.7),-420,420));
      if(subject(q.pan)>=0 && prior!==subject(q.pan))beep('tick');
    }
  }
  function arcadeUp(s,q,p) {
    if(q.kind==='load') {
      if(!(p[1]<=170 && p[1]>=-110 && abs(p[0]-360)<=170)) {
        feedbackError('拿起下面的卡带，拖进掌机顶部插口');
        return true;
      }
      s.card=q.i;moveCount(true);
      motion(s,.36).boot=now();
      beep('snap');
      return true;
    }
    if(q.kind==='deliver') {
      if(hasWin(s) && within(p,...end,206,109)) {
        s.delivered=true;moveCount(true,true,bits(s.mask[0])+bits(s.mask[1]));
        beep('spark');solve();
      }
      return true;
    }
    if(s.card===-1) {note('先把下方卡带插到掌机顶端');return true;}
    if(q.kind==='eject') {
      s.card=-1;beep('snap');moveCount(true);restore(s);return true;
    }
    if(q.kind==='pan') {
      const nudge=!q.moved&&q.pad?Math.sign(p[0]-arrows[0])*79:0;
      const pan=lim(q.pan+nudge,-420,420);
      const i=subject(pan);
      s.pan=i>=0?perch[i]:pan;
      if(nudge) beep('tick');
      return true;
    }
    const game=s.card;
    if(s.mask[game]===7) {
      s.mask[game]=0;
      if(game===1)s.pan=0;
      restore(s);beep('snap');moveCount(true);return true;
    }
    if(game===0 && q.pull<22) {note('按住红色 A 键，向左拉开再松手');return true;}
    const x=aim(q.pull), item=game===0?shellAt(x):subject(s.pan);
    const hit=item>=0 && !has(s.mask[game],item);
    const a=motion(s,.52);
    if(game===0) {
      a.flight={at:now(),x,hit,item};
    } else {
      a.flash=now();
    }
    if(hit)s.mask[game]|=1<<item;
    s.tries[game]++;
    if(s.mask[game]===7)s.rounds[game]++;
    moveCount(hit,hit,bits(s.mask[0])+bits(s.mask[1]));
    if(hit)beep(s.mask[game]===7?'spark':game?'snap':'drip');
    else note(item>=0?(game?'这只拍过了，找找旁边的':'这只贝壳已经有珍珠了'):
      (game?'让小鸟进入中间的取景框':'落点要对准打开的贝壳'));
    return true;
  }
  GAMES.arcade={
    init:()=>({card:-1,mask:[0,0],rounds:[0,0],tries:[0,0],pan:0,delivered:false}),
    guide:guideArcade,draw:drawArcade,portrait,live,restore,
    down:arcadeDown,move:arcadeMove,up:arcadeUp,
    tap(s,q,p){if(q.kind==='load'){note('按住卡带，拖到掌机顶部');return true;}return arcadeUp(s,q,p);},
    both:s=>s.rounds.every(v=>v>0),
    validate(s,solved) {
      shape(s,['card','mask','rounds','tries','pan','delivered']);
      const card=int(s.card,-1,1),mask=pair(s.mask,7),rounds=pair(s.rounds,100000000),tries=pair(s.tries,1000000000);
      const pan=int(s.pan,-420,420);
      for(const i of [0,1]) {
        if(mask[i]===7)valid(rounds[i]>0);
        valid(tries[i]>=rounds[i]*3+(mask[i]===7?0:bits(mask[i])));
      }
      valid(typeof s.delivered==='boolean' && s.delivered===solved && (!s.delivered||hasWin(s)));
      return {card,mask,rounds,tries,pan,delivered:s.delivered};
    }
  };


  // Cache the plastic, labels and LCD backdrops. Dynamic parts use the same
  // logical coordinates at any device pixel ratio.
  const art = new Map();
  function baked(name,w,h,paint,noise=0,scale=1.5) {
    if(!art.has(name))art.set(name,surface(round(w*scale),round(h*scale),(g,ww,hh)=>{
      g.scale(ww/w,hh/h);paint(g);
      if(noise)flecks(g,ww,hh,noise,119);
    }));
    return art.get(name);
  }
  function square(g,x,y,w,h,col) {
    g.fillStyle=col;g.fillRect(round(x),round(y),w,h);
  }
  function stamp(g,x,y,r) {
    dot(g,x+1,y+3,r+2,'#23332d69');dot(g,x,y,r,paper);
    dot(g,x,y,r-4,'#287359');
    poly(g,[[x-r*.42,y],[x-r*.08,y+r*.32],[x+r*.45,y-r*.31]],'#fffbdd',max(3,r*.18));
  }
  function screw(g,x,y,r=10) {
    dot(g,x,y+1.6,r+1,'#fff0ca94');
    dot(g,x,y,r,'#192824');
    dot(g,x,y,r*.86,lin(g,x-r,y-r,x+r,y+r,'#65716b','#e0dbbc','#9b9c85','#636653'));
    turn(g,x,y,r/10,.44,()=>{
      box(g,-6,-1.5,12,3,1,dark);
      box(g,-1.5,-6,3,12,1,dark);
    });
  }
  function raised(g,text,x,y,size,color,glint='#fffbee88',width=550) {
    textAt(g,text,x,y+1.7,size,glint,800,'center',width);
    textAt(g,text,x,y,size,color,800,'center',width);
  }
  function arrowCue(g,x,y,x2,y2,hue=gold) {
    const angle=Math.atan2(y2-y,x2-x),d=hypot(x2-x,y2-y);
    turn(g,x,y,1,angle,()=>{
      for(const z of [0,14]){
        const a=d-15-z;
        poly(g,[[a-7,-11],[a+4,0],[a-7,11]],'#30322998',9);
        poly(g,[[a-7,-11],[a+4,0],[a-7,11]],hue,5);
      }
    });
  }
  function pixels(g,sprite,x,y,size,palette,flip=false) {
    const ww=sprite[0].length;
    sprite.forEach((line,j)=>{
      for(let k=0;k<line.length;k++){
        const color=palette[line[k]];
        if(color)square(g,x+(flip?ww-1-k:k)*size,y+j*size,size,size,color);
      }
    });
  }
  const birdPattern=[
    '......kkkkk....','.....kcccllk...','....kcccclwkk..',
    '...kccclllwkko.','...kcccllllaaoo','..kddcclwwwaa..',
    '..kdddddwwwak..','.kdddllldwwak..','.kddllldwwak...',
    'kddccddwwak....','kkddkkkkkk.....','.kk...k..k.....'
  ];
  function bird(g,x,y,i,n=1) {
    const tints=[['#318caa','#184e71','#8ce5db'],['#e96343','#873347','#ffb86d'],['#e7a746','#986036','#ffe885']];
    const [c,d,l]=tints[i];
    pixels(g,birdPattern,x-7*n,y-6*n,n,{k:'#1a3735',c,d,l,w:'#fff9d3',a:'#ddad72',o:'#ffcc54'},i===2);
  }
  function sky(g,w,h,color) {
    for(let j=0;j<h;j+=3)square(g,0,j,w,3,color[Math.min(color.length-1,floor(j*color.length/h))]);
  }
  function pixelSun(g,x,y,r,c) {
    for(let k=-r;k<=r;k++){
      const span=round(Math.sqrt(r*r-k*k));
      square(g,x-span,y+k,span*2+1,1,c);
    }
  }
  function cloudPixels(g,x,y,c) {
    for(const [u,v,w,h] of [[0,0,25,2],[4,-2,18,3],[8,-4,9,3],[10,-6,6,2],[26,1,5,1]])
      square(g,x+u,y+v,w,h,c);
  }
  function seaside() {
    return baked('seaside',128,75,g=>{
      sky(g,128,43,['#489bad','#5fb5be','#82c7bf','#a3dac5','#d8e1b6','#ffe7ab','#ffcc8b']);
      pixelSun(g,85,25,11,'#fff3b0');
      cloudPixels(g,7,19,'#fff6ce');cloudPixels(g,79,30,'#fff4d5');cloudPixels(g,105,16,'#d5efe0');
      for(let x=0;x<128;x++){
        const a=round(38-6*cos(x/14)-3*sin(x/5));
        square(g,x,a,1,42-a,'#79ac98');
        if (x<34 || x>94) {
          const b=round(36-8*cos(x/20)-2*sin(x/3));
          square(g,x,b,1,44-b,'#387578');
        }
      }
      for(let x=109;x<=118;x++) {
        const top=round(20+abs(x-113)*2);
        square(g,x,top,1,35-top,'#ffedd4');
      }
      square(g,110,27,7,3,'#d45b45');square(g,110,19,7,5,ink);
      square(g,111,20,4,3,'#fff297');square(g,108,18,11,1,'#923c35');
      square(g,110,16,7,2,'#cf513b');square(g,112,15,3,1,'#f46d44');
      skyAt(g,42,['#f2e8b1','#8ad2bf','#4db8b7','#37a6a8','#1b8296','#166379']);
      const random=rngFrom(111);
      for(let j=0;j<120;j++) {
        const x=random()*128,y=42+random()*33;
        square(g,x,y,1+floor(random()*7),1,abs(x-84)<13?'#ffefa688':'#eaffd950');
      }
      for (const [x,y] of [[41,22],[49,18],[62,25]]) {
        for(const [dx,dy] of [[-2,-1],[-1,0],[0,1],[1,0],[2,-1]])square(g,x+dx,y+dy,1,1,ink);
      }
      for(let x=0;x<24;x++) {
        const y=round(43+abs(x-12)*.55);
        square(g,x,y,1,76-y,'#164753');square(g,x,y,1,3,'#e9ad55');square(g,x,y-1,1,1,paper);
      }
    },0,1);
  }
  function skyAt(g,y,colors) {
    g.save();g.translate(0,y);sky(g,128,75-y,colors);g.restore();
  }
  function woods() {
    return baked('woods',345,75,g=>{
      sky(g,345,75,['#dd7b53','#ed965c','#ffb95c','#ffcf77','#ffe594','#fbdea1']);
      const r=rngFrom(613);
      for(const x of [82,176,270])pixelSun(g,x,22,10,'#ffefb4');
      for(let i=0;i<9;i++)cloudPixels(g,37*i+4,12+r()*18,'#ffe6a191');
      for(let x=0;x<345;x++) {
        const h=round(34+8*cos(.058*x)+5*sin(.11*x)+3*cos(.28*x));
        square(g,x,h,1,75-h,'#d38b56');
        const j=round(41+10*sin(.05*x)+2*sin(.44*x));
        square(g,x,j,1,75-j,'#926147');
      }
      for(let i=0;i<73;i++){
        const x=round(r()*345),y=round(31+r()*28),w=round(r()*5+4);
        const c=['#586748','#647848','#325949'][i%3];
        for(let k=0;k<20;k++) {
          const a=round(1+w*k/26)-k%6*.45;
          square(g,x-a,y+k,max(1,round(a*2)),1,c);
        }
        square(g,x-1,y+18,3,40,c);
      }
      for (let x=0;x<345;x+=3){
        const y=round(55+r()*11);
        square(g,x,y,3,80-y,'#21483f');
        square(g,x,y+1,2,1,'#54825a');
      }
      for (const x of [93,172,251]) {
        for (let i=0;i<52;i++) {
          const y=round(47+2*cos(i*.14));
          square(g,x-24+i,y,1,4,'#4d3d31');square(g,x-24+i,y,1,1,'#b4713a');
        }
        for(const dir of [-1,1]) {
          for(let i=0;i<8;i++) {
            const px=x+dir*(14+i);
            square(g,px,43-i,2,3,'#553725');
            if(i%3===0)square(g,px-2,42-i,6,2,'#81aa51');
          }
        }
      }
      for (const x of [44,126,213,301]) {
        for(let j=0;j<75;j++) {
          const dx=round(3*sin(j/17));
          square(g,x+dx,j,9,1,'#352f28');square(g,x+dx,j,2,1,'#824b33');
        }
        for(let i=0;i<21;i++){
          const bx=x-21+round(r()*48),by=round(r()*13);
          square(g,bx,by,round(4+r()*9),5,'#334734');
        }
      }
    },0,1);
  }
  function backgroundPixels(g,i,x,y,w,h,pan=0) {
    g.save();g.imageSmoothingEnabled=false;
    if (i)g.drawImage(woods(),round(108+pan/4),0,128,75,x,y,w,h);
    else g.drawImage(seaside(),x,y,w,h);
    g.restore();
  }
  function shellSprite(g,x,y,lit,bright,n=1) {
    const motif=['..mm...mm..','.mwwmmmwwm.','mwlwlwlwlwm','mlllwlwlllm',
      '.mdldldldm.','..mddlddm..','...mmmmm...'];
    const m=bright?'#fff9d5':'#613f45',d=lit?'#f5a534':'#db6652';
    pixels(g,motif,x-5*n,y-3*n,n,{m,w:paper,l:lit?'#ffe25b':'#ffb891',d});
    if(lit) {
      dot(g,x+n*.5,y-2.8*n,2.2*n,'#9a6545');
      dot(g,x+n*.5,y-3.2*n,1.93*n,'#fffce0');
      dot(g,x,y-3.75*n,.86*n,'#96d8da');
    }
  }

  // Embossed mouldings and printed labels repeat on the miniature copies.
  function cartFace(i) {
    return baked('cart'+i,320,376,g=>{
      const edge=i?'#782f22':'#14434c',core=i?'#ce6037':'#247f80';
      const light=i?'#ffac69':'#82d9c4';
      const random=rngFrom(i+821);
      g.translate(160,168);
      box(g,-146,-152,292,316,[24,24,12,12],edge);
      box(g,-146,-160,292,314,[23,23,10,10],lin(g,-85,-161,64,152,light,core,edge));
      box(g,-143,-156,286,303,[21,21,10,10],lin(g,-110,-156,125,136,light,core,core));
      box(g,-139,-153,278,281,[18,18,7,7],null,'#ffeed85c',2);
      box(g,-120,99,240,91,6,'#143b2d');
      box(g,-118,104,236,81,4,'#287356');
      for(let n=0;n<15;n++){
        const x=-111+n*15;
        const grad=lin(g,x,113,x+11,188,'#916330','#ffe286','#c68832','#ffdb72');
        box(g,x,117,11,67,1.3,grad);
        box(g,x+2,124,2,55,1,'#fff6b67a');
        box(g,x+4,108,3,10,0,'#b89338');
        if(n%2===0)dot(g,x+5,112,2,'#76622d');
        for(let k=0;k<3;k++)poly(g,[[x+1+4*k,162+9*random()],[x+1+4*k,176+7*random()]],'#6f441f65',.8);
      }
      box(g,-128,94,256,20,4,'#132a2a');
      box(g,-146,87,292,18,4,lin(g,0,85,0,106,light,core,edge));
      for(const sign of [-1,1]){
        for(let j=0;j<7;j++) {
          box(g,sign*136-7,-111+23*j,14,14,3,'#172d3196');
          box(g,sign*136-7,-113+23*j,14,13,3,lin(g,0,-114+23*j,0,-98+23*j,light,core,edge));
        }
        box(g,sign*135-11,103,22,58,4,lin(g,sign*135-12,104,sign*135+12,112,edge,core,light,core,edge));
      }
      for(let j=0;j<3;j++){
        box(g,-98,-149+j*9,196,6,3,edge);
        box(g,-98,-145+j*9,196,3,2,light);
      }
      box(g,-120,-114,240,188,14,edge);
      box(g,-117,-109,234,176,10,lin(g,0,-109,0,66,'#fff9d6','#fbdfac'));
      g.save();g.beginPath();g.roundRect(-111,-103,222,130,7);g.clip();
      backgroundPixels(g,i,-111,-103,222,130,i?-316:0);
      if(i)bird(g,4,-28,0,5);
      else shellSprite(g,20,-23,true,false,6);
      poly(g,[[-105,-109],[23,-109],[-39,37],[-105,37]],'#fffed71d');
      g.restore();
      textAt(g,names[i],-12,45,23,ink,900);
      textAt(g,'0'+(i+1),86,45,19,core,900);
      raised(g,'M O M O',0,79,13,edge,'#fff9bc86');
      g.fillStyle='#fff6c82d';
      for(let j=0;j<45;j++){
        const x=random()*226-113,y=random()*211-135;
        g.fillRect(x,y,random()*5,.7);
      }
    },9);
  }
  function cartridge(g,i,x,y,k=1,rot=0) {
    turn(g,x,y,k,rot,()=>{
      g.save();shade(g,.33,10*k,15*k,4*k);
      g.drawImage(cartFace(i),-160,-168,320,376);
      g.restore();
    });
  }
  function thread(g,amount,alpha=1) {
    g.save();g.globalAlpha=alpha;
    const [x,y]=threadHead(amount), t=amount/100;
    const a=between(448,x-31,t),b=between(343,y-38,t);
    const track=new Path2D();
    track.moveTo(a,b);track.bezierCurveTo(a-7,b+58-30*t,x-92+61*t,y-70+55*t,x-46+20*t,y-4);
    track.bezierCurveTo(x-27,y+23,x+9,y-36,x+12,y-7);track.quadraticCurveTo(x+18,y+18,x-5,y+13);
    for(const [w,col] of [[13,'#5d26197d'],[10,'#962f20'],[6,'#d95430'],[2.5,'#ffa67c']]){
      g.lineWidth=w;g.strokeStyle=col;g.lineCap='round';g.stroke(track);
    }
    for(let i=0;i<7;i++)poly(g,[[x-5,y+13],[x-8+i*3,y+25+3*sin(i*2)]],i%2?'#af3722':'#e65f36',1.8);
    g.restore();
  }
  function oxidation(g,x,amount) {
    const random=rngFrom(x);
    g.save();g.beginPath();g.rect(x-50,327+63*amount,100,69*(1-amount));g.clip();
    for(let i=0;i<104;i++){
      const u=x+(random()+random()-1)*43,v=352+(random()+random()-1)*31;
      dot(g,u,v,1.2+7.2*random(),['#29473cbd','#5d7839da','#3d7554d9','#4c986fce','#84bd69e8','#aa8437b0'][i%6]);
    }
    g.restore();
  }
  function readerBody() {
    return baked('reader',546,266,g=>{
      box(g,4,15,538,246,34,lin(g,0,23,0,264,'#4b5547','#162b2c','#3b534d','#12272a'));
      box(g,3,2,540,239,34,lin(g,87,0,412,240,'#719482','#345d54','#223f40','#142f34'));
      box(g,9,8,528,225,29,null,'#fff7cf44',2);
      box(g,101,35,344,59,18,'#96ad8b');
      box(g,101,34,344,57,17,lin(g,0,34,0,93,'#071c1e','#285045','#0e2527'));
      box(g,115,46,316,33,6,'#071717');
      for(let i=0;i<20;i++)box(g,131+14.55*i,66,6,11,2,'#b8944d');
      for (const x of [44,502]) {
        screw(g,x,38);
        for(let i=0;i<4;i++)box(g,x-5,89+i*20,10,13,4,'#16272a');
      }
      box(g,75,106,396,83,17,'#162e31','#84a48f',2);
      raised(g,'M O M O    /    读 卡 测 试',273,210,18,'#c4d1b6','#0e302f');
    },7);
  }
  function drawContacts(g,s,q) {
    const fx=effects.get(s)||{},time=now();
    const docking=q?.kind==='read' && q.moved;
    const ok=docking && within(q.pos,360,564,366,224);
    const elapsed=(time-(fx.read?.at??-10))/.54;
    const reading=elapsed<1&&!reducedMotion()&&!q;
    const x=87,y=495;
    g.save();shade(g,.29,16,26,4);g.drawImage(readerBody(),x,y,546,266);g.restore();
    if(ok)box(g,188,529,344,60,18,null,ready(s,q.i)?'#b5f6be':'#ed7f63',5);
    const fault=!reducedMotion() && time-(fx.fault??-10)<.42;
    for(const i of [0,1]){
      const lit=has(s.checked,i),cx=223+i*186;
      const col=lit?'#90e2ac':fault?'#f89865':ready(s,i)?'#ffce68':'#5c7971';
      if(lit)dot(g,cx,643,25,radial(g,cx,643,25,'#6eff998c','#5af68700'));
      dot(g,cx,643,12,'#0b1d21');dot(g,cx,643,9,col);dot(g,cx-2,641,3,'#fffaca92');
      textAt(g,'0'+(i+1)+(lit?'  通过':ready(s,i)?'  待读':'  待修'),cx+70,643,21,lit?'#a3efbb':paper,700);
    }
    for(const i of [0,1]) {
      const cx=cartX[i];
      const moving=docking&&q.i===i;
      if(moving || reading&&fx.read.i===i) {
        box(g,cx-132,75,264,311,21,'#b0926044','#ac8d58a0',4);
        textAt(g,names[i],cx,221,27,'#74512696');
        if(moving)continue;
      }
      if(reading&&fx.read.i===i){
        const t=lim((elapsed-.35)/.65),u=t*t*(3-2*t);
        g.save();g.beginPath();g.rect(0,0,720,556);g.clip();
        cartridge(g,i,between(360,cx,u),between(444,213,u),.97+.03*u);g.restore();
        continue;
      }
      cartridge(g,i,cx,213);
      if(has(s.checked,i)) stamp(g,cx+89,273,31);
      else if(ready(s,i)) {
        arrowCue(g,cx,407,cx,462,paper);
      } else if(!i) {
        for(const j of [0,1])if(!has(s.polish,j)) {
          const dx=tarnishX[j];
          oxidation(g,dx,q?.kind==='wipe'&&q.spot===j?q.amount:0);
          if(!q)arrowCue(g,dx,385,dx,452);
        }
      } else {
        thread(g,q?.kind==='thread'?q.amount:s.thread);
        if(!q) {
          const [a,b]=threadHead(s.thread);
          arrowCue(g,a+16,b+22,a+66,b+81);
        }
      }
    }
    if(!reducedMotion()) {
      const t=(time-(fx.tail??-10))/.42;
      if(t<1)thread(g,100+t*32,1-t);
      const e=(time-(fx.shine?.at??-10))/.42;
      if(e<1)star(g,fx.shine.x-33+e*64,368-34*e,sin(PI*e)*24,paper,4,e);
    }
    if(q?.kind==='wipe') {
      turn(g,...q.pos,1,-.7,()=>{
        g.save();shade(g,.25,6,6);
        box(g,-7,-164,14,173,7,lin(g,-7,0,7,0,'#ab9373','#fff9d9','#caaf84'));
        oval(g,0,-13,17,35,lin(g,-15,-6,16,-1,'#b7ac8b','#fffce7','#f4eacd','#a79d76'));
        g.restore();
        if(q.amount>.2)oval(g,0,15,10,7,'#538764a9');
      });
    } else if(docking) {
      const cx=ok?between(q.pos[0],360,.82):q.pos[0],cy=ok?457:q.pos[1];
      g.save();
      if(ok){g.beginPath();g.rect(-160,-280,1060,836);g.clip();}
      cartridge(g,q.i,cx,cy,ok?.98:1.025,ok?0:.035);
      if(!ready(s,q.i)) {
        g.save();g.translate(cx-cartX[q.i],cy-213);
        if(q.i)thread(g,s.thread);
        else for(const j of [0,1])if(!has(s.polish,j))oxidation(g,tarnishX[j],0);
        g.restore();
      }
      g.restore();
    }
  }


  // Shape, colors and key offsets match the restored M·08 pocket console.
  function shellArt() {
    return baked('pocket',680,840,g=>{
      const shape=[66,66,115,66];
      box(g,0,0,680,840,shape,lin(g,0,0,0,840,'#f6f0d7','#b7b7a0','#777966','#646550'));
      box(g,2,2,676,831,shape,lin(g,20,0,500,810,'#c4bea9','#fbf5dc','#a2a18c','#817962'));
      box(g,5,5,670,825,shape,lin(g,90,0,610,830,'#fffef0','#f2ecd3','#d3cbb2','#beb498'));
      box(g,10,9,660,816,shape,lin(g,44,30,635,880,'#fffbe5','#efe9d0','#eae0c6','#dbcfb4'),'#fffae280',3);
      g.save();g.beginPath();g.roundRect(11,11,658,812,shape);g.clip();
      for(let i=0;i<3;i++)poly(g,[[547+25*i,820],[696+25*i,655]],['#c65d3f','#e4aa45','#35877c'][i],17);
      g.restore();
      const frame=[40,40,66,40];
      box(g,39,42,602,405,frame,'#fff9e1');
      box(g,39,37,602,405,frame,'#767966');
      box(g,41,39,598,402,frame,lin(g,60,20,610,408,'#102723','#506861','#273d3c','#182b30'));
      box(g,45,43,590,393,frame,lin(g,47,50,570,453,'#385854','#213e3e','#203836','#2c4340'),'#63847e',2);
      box(g,76,84,528,316,18,lin(g,85,86,101,399,'#11221f','#081615','#778a76'));
      box(g,81,89,518,306,12,'#0c191a');
      textAt(g,'M O M O',338,65,18,'#dfebce',800);
      for(let j=0;j<3;j++)box(g,447+17*j,58,11,12,2,['#d36548','#edd16e','#7cc1ad'][j]);
      dot(g,88,65,8,'#112121');dot(g,88,65,5,'#8ff0af');
      dot(g,88,65,14,radial(g,88,65,14,'#85ffa984','#54d17800'));
      textAt(g,'PWR',123,66,13,'#cdceab',600);
      textAt(g,'C O L O R    L C D',338,416,13,'#9db9ab',650);
      turn(g,88,490,.75,-.06,()=>{
        poly(g,[[-35,12],[-33,-35],[-14,-19],[12,-19],[33,-34],[34,11]],ink);
        oval(g,0,8,35,23,ink);dot(g,-14,3,3,paper);dot(g,14,3,3,paper);
        poly(g,[[-9,16],[0,12],[9,16]],paper,3);
        for(const sign of [-1,1])for(let i=0;i<2;i++)poly(g,[[sign*22,10+i*6],[sign*42,7+i*12]],paper,2);
      });
      textAt(g,'MOMO',127,489,32,ink,900,'left');
      textAt(g,'pocket',241,490,27,'#bd5c3a',800,'left');
      textAt(g,'M·08',596,477,17,'#778071',800,'right');
      for(let j=0;j<2;j++) {
        const x=288+89*j;
        turn(g,x,754,1,-.20,()=>{
          box(g,-31,-9,62,23,11,'#fff3d3');box(g,-31,-12,62,23,11,'#777763');
          box(g,-28,-10,56,19,10,'#203934');box(g,-28,-14,55,17,9,lin(g,0,-14,0,3,'#61706b','#354945'));
        });
        textAt(g,j?'START':'SELECT',x,788,14,'#656a58',800);
      }
      turn(g,515,743,1,-.49,()=>{
        for(let j=0;j<6;j++){
          const x=(j-2.5)*17;
          box(g,x-4,-24,10,61,6,'#fff3cc');box(g,x-5,-26,9,61,6,'#7e7862');box(g,x-4,-25,7,57,4,'#34423c');
        }
      });
      box(g,52,771,152,41,20,'#fff9d7');
      box(g,51,769,152,41,20,'#887e60');box(g,54,772,146,32,16,'#223431');
      box(g,58,776,138,24,12,'#88d7a6');
      box(g,138,761,67,45,14,lin(g,138,760,138,805,'#ffc98a','#df5932','#92351d'));
      box(g,141,762,61,37,11,lin(g,0,761,0,799,'#ffad6c','#eb6037'));
      for(let j=0;j<5;j++)box(g,154+j*8,767,4,21,2,'#b84428');
      textAt(g,'OFF',76,750,15,'#846b51',800);
      textAt(g,'ON',222,788,15,'#24704c',800);
      const r=rngFrom(61);
      for(let i=0;i<97;i++) {
        const x=r()*612+34,y=454+r()*305;
        poly(g,[[x,y],[x+3+r()*13,y-r()*4]],'#805e381d',.5+r());
      }
    },8);
  }
  function body(g,x,y,k,screen) {
    turn(g,x,y,k,0,()=>{
      g.save();shade(g,.35,12,18,4);
      g.drawImage(shellArt(),0,0,680,840);g.restore();
      g.save();g.translate(84,92);g.beginPath();g.roundRect(0,0,512,300,10);g.clip();
      screen(g);
      for(let i=0;i<300;i+=5)square(g,0,i,512,1,'#18333021');
      poly(g,[[0,0],[319,0],[132,300],[0,300]],lin(g,0,0,234,300,'#f4ffef27','#ffffff00','#ffffec1b'));
      poly(g,[[361,0],[392,0],[207,300],[175,300]],'#f4fff915');
      box(g,1.5,1.5,509,297,9,null,'#fffede42',2);
      g.restore();
    });
  }
  function pad(g,x,y,k,dx,dy) {
    const t=lim(hypot(dx,dy)/25),angle=Math.atan2(dy,dx);
    turn(g,x,y,k,0,()=>{
      dot(g,0,1,118,'#fff9dc');dot(g,0,-2,117,'#b0a88d');
      dot(g,0,-1,113,lin(g,-61,-104,55,104,'#a69e85','#e7dfc5','#f5eed6'));
      function cross(z,c) {box(g,-35,z-100,70,200,12,c);box(g,-100,z-35,200,70,12,c);}
      shade(g,.55,6,9,3);cross(0,'#101e21');clearShade(g);
      g.translate(3*t*cos(angle),-8+5*t*sin(angle));g.rotate(.05*t*cos(angle));
      cross(0,'#132c30');cross(-4,lin(g,-45,-93,75,83,'#586460','#2d4548','#24383c'));
      poly(g,[[-96,-20],[-89,-32],[-31,-32],[-31,-93],[-27,-98],[26,-98]],'#87918b',3.5);
      poly(g,[[36,-34],[86,-34],[93,-31]],'#7d8782',2.5);
      dot(g,0,-2,29,radial(g,-12,-17,47,'#142b2d','#203739','#395354'));
      for(let j=0;j<4;j++) {
        const on=t>.2 && cos(angle+PI/2-j*PI/2)>.70;
        poly(g,[[0,-83],[-13,-63],[13,-63]],on?'#ffe680':'#192c2e');
        poly(g,[[-12,-62],[12,-62]],on?'#ffd460':'#647778',2.3);
        g.rotate(PI/2);
      }
    });
  }
  function socket(g,x,y,k) {
    turn(g,x,y,k,0,()=>{
      dot(g,0,2,61,'#fff3cd');dot(g,0,0,60,'#83785d');dot(g,0,-2,57,'#493e29');
      dot(g,0,-3,54,radial(g,6,26,80,'#345956','#173132','#111c22'));
      ring(g,0,-3,50,'#272e26',3);
    });
  }
  function keycap(g,i,x,y,k,depth=0,angle=0) {
    const red=i===0,z=-10+depth*10;
    turn(g,x,y,k,angle,()=>{
      shade(g,.48,8-5*depth,7,3);
      dot(g,0,0,52,red?'#8b2819':'#975419');clearShade(g);
      g.translate(0,z);g.scale(1+.033*depth,1-.051*depth);
      dot(g,0,0,51,lin(g,-45,-52,34,51,...(red?['#ffa481','#ea5938','#b1321b']:['#ffe990','#f4bd43','#d08b1e'])));
      dot(g,-1,-1,46,radial(g,-22,-20,80,...(red?['#fe8b67','#ef6747','#dc3a26']:['#ffdf73','#ffcb4f','#eca029'])));
      ring(g,0,0,48,'#fff6e1b3',2.5,PI*1.16,PI*1.72);
      raised(g,letters[i],0,1,35,red?'#a53322':'#a66016',red?'#ffdec1':'#fff4bf');
    });
  }
  function spring(g,x,y,k,extension) {
    turn(g,x,y,k,0,()=>{
      const h=17+extension*66;
      g.save();shade(g,.46,4,3);
      for(let j=0;j<6;j++) {
        const py=28-h*(j/5);
        g.beginPath();g.ellipse(0,py,27,11,0,0,2*PI);
        g.strokeStyle='#1e282a';g.lineWidth=8;g.stroke();
        g.strokeStyle=lin(g,-26,py,26,py,'#91856f','#fff8d5','#9ba2a8','#e8f2f1','#9e9580');g.lineWidth=5;g.stroke();
      }
      clearShade(g);
      oval(g,0,28-h,22,9,lin(g,0,18-h,0,36-h,'#747d70','#182825'));
      oval(g,0,26-h,12,6,'#b4832d');
      g.restore();
    });
  }
  function damping(t,good,i) {
    if (t<=0)return 0;
    if (t<.19)return (1-cos(PI*t/.19))*.5;
    const u=(t-.19)/.81;
    if (good)return cos(10.5*u)*exp(-5.2*u);
    return i?exp(-1.55*u):.63+.37*exp(-9*u);
  }
  function responseScreen(g,s,q,fx) {
    box(g,0,0,512,300,0,lin(g,0,0,480,300,'#203e38','#123334','#173537'));
    textAt(g,'按键回弹',29,35,28,'#dcefc1',800,'left');
    textAt(g,seats(s)+' / 2',478,35,26,'#97dab0',800,'right');
    const c=['#ff8860','#ffe190'];
    for(let i=0;i<2;i++){
      const phase=s.phase[i], y=113+i*110;
      const title=[['试按','试按'],['卡住','松软'],['有碎屑','簧片塌陷'],['装回','装回'],['复测','复测'],['正常','正常']][phase][i];
      box(g,20,y-49,472,97,13,'#0f2426','#4d7164',2);
      dot(g,58,y,24,c[i]);textAt(g,letters[i],58,y+1,28,ink,900);
      for(let j=0;j<9;j++)poly(g,[[103+j*30,y-35],[103+j*30,y+35]],'#72a59034',1.6);
      for(let j=0;j<3;j++)poly(g,[[100,y-28+j*28],[355,y-28+j*28]],'#72a59045',1.5);
      const held=q?.i===i && q.kind==='press';
      const rec=fx.recoil;
      let progress=held?.19:1;
      if(!held && rec?.i===i && !reducedMotion())progress=lim(.19+(now()-rec.at)*2.1);
      const seen=held||phase!==0;
      if(seen) {
        const pts=[];
        for(let k=0;k<=round(100*progress);k++){
          const t=k/100;
          pts.push([102+t*250,y-19+49*damping(t,phase===5||phase===4&&held,i)]);
        }
        const col=phase===5?'#89f9b9':c[i];
        poly(g,pts,col+'29',11);poly(g,pts,col,4);
        dot(g,...pts[pts.length-1],5,col);
      } else {
        g.setLineDash([8,8]);
        poly(g,[[104,y],[349,y]],'#97bc9c',3);g.setLineDash([]);
      }
      textAt(g,held?'按下':title,422,y+1,28,phase===5?'#91f6bc':seen?c[i]:'#ebf5ce',800,'center',106);
    }
  }
  function drawButtons(g,s,q) {
    const fx=effects.get(s)||{},time=now(),k=.822;
    body(g,80.5,16,k,screen=>responseScreen(screen,s,q,fx));
    const aim=q?.kind==='pad'?q.pos:padAt;
    pad(g,...padAt,k,aim[0]-padAt[0],aim[1]-padAt[1]);
    g.save();shade(g,.3,7,11);
    box(g,58,681,604,118,24,lin(g,60,681,123,800,'#8b6941','#bf965e','#735031'));
    clearShade(g);
    box(g,65,688,590,101,20,lin(g,60,686,186,777,'#e8c592','#c49052','#ba8246'),'#ffeeaf9b',2);
    for(let i=0;i<12;i++)poly(g,[[70,693+i*8],[638,699+i*7.6]],i%2?'#8553291e':'#fbe2ae41',1.3);
    textAt(g,'键帽托盘',202,729,29,'#6e421e',900);
    textAt(g,'MOMO  /  M·08',202,761,17,'#805937',800);
    g.restore();
    for(let i=0;i<2;i++){
      const [x,y]=keys[i],[nx,ny]=nests[i],phase=s.phase[i];
      const active=q?.i===i,repair=active && q.kind==='fix'?q.amount:0;
      socket(g,x,y,k);
      dot(g,nx,ny-2,49,'#ffdfa3');dot(g,nx,ny-5,48,radial(g,nx,ny+10,72,'#926131','#704c2c','#4c321c'));
      textAt(g,letters[i],nx,ny-4,33,'#e7b471',800);
      const lifting=active&&q.kind==='lift',fitting=active&&q.kind==='fit';
      if(phase===2||phase===3||lifting) {
        if(i===0){
          spring(g,x,y,k,.42);
          if(phase===2||lifting) {
            turn(g,x+repair*89,y-1,1,-.22,()=>{
              shade(g,.49,5,5);
              poly(g,[[-33,-9],[41,-12],[61,-5],[43,0],[58,11],[-20,8]],'#8c4b1f');
              clearShade(g);
              poly(g,[[-33,-10],[41,-15],[61,-6],[31,-1],[48,6],[-19,5]],'#f5b659');
              poly(g,[[-18,-4],[27,-9]],'#ffe498',3);
            });
            if(!active)arrowCue(g,x+49,y,x+117,y);
          }
        }else{
          const u=(time-(fx.fixed?.at??-10))/.58;
          const elastic=fx.fixed?.i===i&&u<1&&!reducedMotion()?sin(10*u)*exp(-3*u)*.17:0;
          spring(g,x,y,k,phase===3?.77+elastic:repair);
          if(phase===2&&!active)arrowCue(g,x,y-27,x,y-103);
        }
      }else{
        const held=active&&q.kind==='press';
        let depth=held?lim(.37+(time-q.time)*7):phase===1?i?.35:.72:0;
        const rec=fx.recoil,t=(time-(rec?.at??-10))/.53;
        if(!held && rec?.i===i && t<1 && !reducedMotion())depth=damping(.19+lim(t)*.81,rec.good,i);
        keycap(g,i,x,y,k,depth,i&&phase===1?.15:0);
        if(phase===5)stamp(g,x+33,y+29,17);
      }
      if((phase===2||phase===3)&&!fitting)keycap(g,i,nx,ny,k,0,i?-.11:.09);
      if(phase===1&&!active)arrowCue(g,x,y+52,nx,ny-47,paper);
      if(phase===3&&!active)arrowCue(g,nx,ny-45,x,y+53,paper);
      if(phase===4||phase===0)ring(g,x,y-6,53,'#c08e387c',3,-2.89,-.45);
    }
    if(q?.kind==='fit'||q?.kind==='lift') {
      const target=q.kind==='fit'?keys[q.i]:nests[q.i];
      ring(g,...target,54,'#287c63',5);
      keycap(g,q.i,...q.pos,1.01,0,.1);
    }
  }


  function pearlPoint(x,t) {
    return [50+t*(x-50),159+t*61-(279+x*.36)*t*(1-t)];
  }
  function pearl(g,x,y,r) {
    dot(g,x+1,y+1,r+2,'#5e4260');
    dot(g,x,y,r,radial(g,x-r*.3,y-r*.5,r*1.45,'#fffdf3','#ffffcc','#8edac7','#488897'));
    dot(g,x-r*.23,y-r*.34,r*.35,'#fff');
  }
  function lcdBar(g,label,count) {
    box(g,11,9,490,44,10,'#123433df');
    textAt(g,label,26,32,25,'#fff7d7',800,'left',307);
    for(let i=0;i<3;i++){
      const x=395+i*39;
      ring(g,x,31,11,'#b8d9b6',3);
      if(i<count)dot(g,x,31,9,'#ffdb65');
    }
  }
  function playPearl(g,s,q,fx) {
    backgroundPixels(g,0,0,0,512,300);
    const shot=fx.flight, t=reducedMotion()?1:lim((now()-(shot?.at??-3))/.355);
    const pulling=q?.kind==='a'&&s.mask[0]!==7;
    const x=aim(pulling?q.pull:0), lit=shellAt(x);
    for(let i=0;i<3;i++) {
      const on=has(s.mask[0],i)&&!(t<1&&shot.item===i&&shot.hit);
      if(pulling && i===lit && !on)dot(g,pots[i],221,49,radial(g,pots[i],221,49,'#fdff9ee9','#fce36200'));
      shellSprite(g,pots[i]-3,223,on,pulling&&i===lit,7);
    }
    poly(g,[[15,172],[31,151],[46,172],[60,151],[78,172]],'#824a39',7);
    poly(g,[[31,151],[46,166],[60,151]],'#fff2be',4);
    if(pulling && q.pull>10) {
      for(let i=2;i<20;i++){
        const p=pearlPoint(x,i/20);
        dot(g,...p,3.4,'#2459478c');dot(g,...p,2.7,paper);
      }
      const good=lit>=0&&!has(s.mask[0],lit);
      ring(g,x,216,20,good?'#fff9d7':'#ae483b',5);
      if(good)dot(g,x,216,8,gold);
    }
    if(t<1)pearl(g,...pearlPoint(shot.x,t),12);
    else if(s.mask[0]!==7)pearl(g,50,153,12);
    if(shot && t===1 && shot.hit && !reducedMotion()){
      const a=(now()-shot.at-.355)/.165;
      if(a>=0&&a<=1)for(const d of [-1,1])star(g,shot.x+d*(14+26*a),198-46*a,14*(1-a),paper,4);
    }
    lcdBar(g,pulling&&q.pull>10?'松手投出珍珠':names[0],bits(s.mask[0]));
  }
  function playBird(g,s,q,fx) {
    const pan=panFor(s,q),near=subject(pan);
    backgroundPixels(g,1,0,0,512,300,pan);
    for (let i=0;i<3;i++) {
      const x=256+perch[i]-pan;
      if(x< -75 || x>587)continue;
      bird(g,x,152,i,7);
      if(has(s.mask[1],i))stamp(g,x+55,191,17);
    }
    const color=near>=0?'#fff5a5':'#fffce8b8';
    for(const d of [-1,1])for(const t of [-1,1]) {
      const x=256+86*d,y=148+76*t;
      const pts=[[x-26*d,y],[x,y],[x,y-27*t]];
      poly(g,pts,'#26363082',9);poly(g,pts,color,5);
    }
    box(g,49,255,414,24,12,'#122d31c9');
    const target=pos=>256+pos*.45;
    for(let i=0;i<3;i++)dot(g,target(perch[i]),267,7,has(s.mask[1],i)?'#90ddb3':'#f9c957');
    ring(g,target(pan),267,14,paper,4);
    let caption=names[1];
    if(near>=0)caption=has(s.mask[1],near)?'拍过了，找下一只':'对准了 · 按 A 拍下';
    if(s.mask[1]===7)caption='小鸟拍齐了';
    lcdBar(g,caption,bits(s.mask[1]));
    const t=(now()-(fx.flash??-10))/.235;
    if(t<1&&!reducedMotion()) {
      g.save();g.globalAlpha=.74*(1-t)**3;box(g,0,0,512,300,0,'#fffbe9');g.restore();
    }
  }
  function endPanel(g,s,i) {
    box(g,68,65,376,165,20,'#163a38ee','#ffefb0',4);
    for(let n=0;n<3;n++)star(g,210+n*46,104,n===1?22:16,gold);
    textAt(g,names[i]+' · 通关',256,152,34,paper,900);
    textAt(g,'A 再玩     B 退卡',256,196,25,'#89dcbc',800);
  }
  function display(g,s,q,fx,photo) {
    const i=s.card,drag=q?.kind==='load';
    if(photo) {
      backgroundPixels(g,0,0,0,512,300);
      box(g,24,20,464,258,23,'#133639db',paper,3);
      for(let n=0;n<2;n++) {
        const y=100+99*n;
        textAt(g,names[n],114,y-5,29,paper,800,'left');
        textAt(g,s.rounds[n]?'通关 × '+s.rounds[n]:'已读卡',432,y-5,26,s.rounds[n]?gold:'#b9dec4',800,'right',164);
        if(n)bird(g,75,y,0,4);else shellSprite(g,73,y,true,false,5);
      }
      poly(g,[[49,145],[461,145]],'#91bc9f75',2);
      textAt(g,'MOMO   /   PLAY LOG',256,253,19,'#a5d2c6',750);
    }else if(i<0||drag){
      box(g,0,0,512,300,0,lin(g,0,0,512,290,'#345d4d','#133737','#193632'));
      for(let j=0;j<7;j++)for(let k=0;k<12;k++)
        square(g,13+43*k,19+j*42,2,2,'#fef0bc46');
      textAt(g,'M O M O   /   P O C K E T',256,48,18,'#a3d596',800);
      const n=drag?q.i:-1;
      if(drag) {
        if(n===0)shellSprite(g,255,121,true,true,9);
        else bird(g,258,117,0,7);
      }else{
        shellSprite(g,183,128,true,true,8);bird(g,321,116,1,7);
      }
      textAt(g,drag?names[n]:'请插入卡带',256,195,36,paper,850);
      textAt(g,drag?'对准上方插口后松手':'蓝卡投珍珠  ·  橙卡拍小鸟',256,249,24,'#a2d8b3',700);
    }else{
      if(i===0)playPearl(g,s,q,fx);
      else playBird(g,s,q,fx);
      if(s.mask[i]===7)endPanel(g,s,i);
      const t=(now()-(fx.boot??-10))/.29;
      if(t>=0&&t<1&&!reducedMotion()){
        g.save();g.globalAlpha=.48*(1-t);
        box(g,0,300*t,512,65,0,'#fffaaf');g.restore();
      }
    }
  }
  function cardRack(g,s,q,photo) {
    g.save();shade(g,.35,8,15,2);
    box(g,31,666,658,135,22,'#203b36');
    clearShade(g);
    box(g,31,661,658,132,23,lin(g,0,668,0,795,'#6b9280','#385f58','#284c48'),'#a4c2a0',3);
    for(let i=0;i<2;i++) {
      const [x,y]=cards[i],loaded=s.card===i&&!photo;
      box(g,x-89,y-59,178,109,16,'#183433','#749683',2);
      if(loaded||q?.kind==='load'&&q.i===i) {
        textAt(g,loaded?'机内':'插入',x,y-8,26,'#bad9a6',800);
      }else{
        cartridge(g,i,x-51,y-4,.29);
        textAt(g,names[i].slice(0,2),x+31,y-25,24,paper,800);
        textAt(g,names[i].slice(2),x+31,y+6,24,paper,800);
      }
      if(s.rounds[i])stamp(g,x+72,y-46,19);
    }
    if(photo) {
      textAt(g,'双卡留念',566,718,28,paper,850);
      textAt(g,'M·08',566,753,22,gold,800);
    }else if(hasWin(s)) {
      const pressed=q?.kind==='deliver';
      box(g,478,699,193,75,32,'#9b681d');
      box(g,478,pressed?699:691,193,75,32,lin(g,485,690,490,775,'#fff2ad','#ffcc53','#efab34'));
      textAt(g,'交付',576,pressed?736:728,32,'#4b3a19',850);
    }else{
      textAt(g,'任选一款',573,713,25,paper,760);
      textAt(g,'通关后交付',573,747,22,'#b9d5bb',700);
    }
    g.restore();
  }
  function slot(g,s,q) {
    const moving=q?.kind==='load';
    if(s.card>=0&&!moving) {
      box(g,278,4,164,60,13,accents[s.card],'#ffe1a687',3);
      textAt(g,names[s.card],360,25,22,paper,800);
    }else{
      const on=moving&&abs(q.pos[0]-360)<170&&q.pos[1]<170;
      box(g,230,2,260,61,18,on?'#267f61':'#163f3b','#d0d2a782',3);
      textAt(g,on?'松手插入':'↓  卡带插口  ↓',360,24,23,paper,750);
    }
  }
  function consoleDraw(g,s,q,photo) {
    const fx=photo?{}:effects.get(s)||{};
    if(!photo)slot(g,s,q);
    body(g,105,40,.75,g2=>display(g2,s,q,fx,photo));
    const p=q?.kind==='pan'&&q.pad?q.pos:arrows;
    pad(g,...arrows,.75,p[0]-arrows[0],p[1]-arrows[1]);
    for(const i of [0,1]){
      const [x,y]=i?B:A;
      const pressed=q?.kind===(i?'eject':'a');
      socket(g,x,y,.75);keycap(g,i,x,y,.75,pressed?1:0);
    }
    if(!photo&&s.card===0&&s.mask[0]!==7) {
      if(q?.kind==='a'&&q.pull>9) {
        const x=A[0]-q.pull;
        for(const d of [-1,1])poly(g,[[A[0]-17,A[1]+d*23],[x,A[1]]],'#9c462e',5);
        pearl(g,x,A[1],16);
      }else arrowCue(g,A[0]-38,A[1],A[0]-115,A[1],'#ffda51');
    }
    cardRack(g,s,q,photo);
    if(q?.kind==='load'){
      const close=abs(q.pos[0]-360)<170&&q.pos[1]<170;
      if(close){
        box(g,245,40,230,13,5,'#122d2d');
        g.save();g.beginPath();g.rect(0,-80,720,129);g.clip();
        cartridge(g,q.i,360,3,.65);g.restore();
      }else cartridge(g,q.i,q.pos[0],q.pos[1]-19,.66,-.05);
    }
  }
  function drawArcade(g,s,q) {consoleDraw(g,s,q,false);}
  function portrait(g,s) {consoleDraw(g,s,null,true);}
})();
