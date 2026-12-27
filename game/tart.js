// One baking job, three ways to use pressure. Only complete gestures modify a save.
(() => {
  const {abs, atan2, ceil, cos, floor, hypot, max, min, PI, round, sin, sqrt} = Math;
  const TAU = 2 * PI;
  const wrapY = row => 208 + 130 * row;
  const wrapX = col => 128 + 116 * col;
  const lemonAngle = i => i * TAU / 6 - PI / 2;
  const polar = (x,y,r,a) => [x + r*cos(a), y + r*sin(a)];
  const juice = s => s.pulp.reduce((a,b) => a+b, 0);
  const rimSize = 60, pieRadius = 185, inkLimit = 640;
  const full = rim => rim.every(Boolean);
  const pointCount = art => art.reduce((v,path) => v + path.points.length, 0);
  const twoTone = s => s.art.some(p => p.ink === 0) && s.art.some(p => p.ink === 1);
  const buttons = [
    ['vanilla',135,106], ['cocoa',251,106], ['undo',404,142], ['serve',578,176]
  ];
  const now = () => performance.now() / 1000;
  const fx = new WeakMap();
  function motion(s) {
    if (!fx.has(s)) fx.set(s, {until:0});
    return fx.get(s);
  }
  function animate(s,seconds) {
    const value = motion(s);
    value.until = max(value.until, now() + seconds);
    return value;
  }
  const live = s => (fx.get(s)?.until || 0) > now();
  const restore = s => fx.delete(s);

  function requireSave(ok) {
    if (!ok) throw new Error('Invalid lemon tart state');
  }
  function integer(v,lo,hi) {
    requireSave(Number.isInteger(v) && v >= lo && v <= hi);
    return v;
  }
  function vector(a,n,read) {
    requireSave(Array.isArray(a) && a.length === n);
    return Array.from(a,read);
  }
  function validateWrap(s,solved) {
    const rows = vector(s.rows,4,v => integer(v,0,31));
    requireSave(solved === rows.every(v => v === 31));
    return {rows};
  }
  function validateLemon(s,solved) {
    const pulp = vector(s.pulp,6,v => integer(v,0,4));
    const volume = juice({pulp});
    requireSave(volume <= 16 && solved === (volume === 16));
    return {pulp};
  }
  function validateFrost(s,solved) {
    const rim = vector(s.rim,rimSize,v => v === 0 ? 0 : integer(v,13,24));
    const ink = integer(s.ink,0,1);
    requireSave(typeof s.served === 'boolean' && solved === s.served);
    requireSave(Array.isArray(s.art) && s.art.length <= 32);
    requireSave(full(rim) || (s.art.length === 0 && ink === 0));
    requireSave(!s.served || (full(rim) && s.art.length > 0));
    let count = 0;
    const art = Array.from(s.art,path => {
      requireSave(Array.isArray(path.points) && path.points.length >= 2);
      count += path.points.length;
      requireSave(count <= inkLimit);
      let last = null, length = 0;
      const points = Array.from(path.points,sample => {
        const p = vector(sample,3,(v,i) => i === 2 ? integer(v,7,17) : integer(v,0,720));
        requireSave(hypot(p[0]-360,p[1]-407) <= 130);
        if (last) {
          const d = hypot(p[0]-last[0],p[1]-last[1]);
          requireSave(d > 0 && d <= 18);
          length += d;
        }
        last = p;
        return p;
      });
      requireSave(length >= 15);
      return {ink:integer(path.ink,0,1),points};
    });
    return {rim,ink,art,served:s.served};
  }

  // Independent strips make up the delivery package. Once unwrapped, free play
  // lets the finger roll in any direction or press a single dome.
  const freeWrap = () => typeof R!=='undefined' && R?.practice===true;
  function pressBubble(s,q,x,y,travel) {
    const row=q.free?round((y-208)/130):q.row;
    const col=round((x-128)/116);
    if (row<0 || row>3 || col<0 || col>4) return;
    const bit=1<<col,i=row*5+col;
    if ((q.rows[row]&bit) || hypot(x-wrapX(col),y-wrapY(row))>(q.free?57:49)) return;
    q.travel[i]+=travel;
    if (q.travel[i] < (q.free?4:17)) return;
    q.rows[row] |= bit;
    q.pops++;
    const a=animate(s,.38);
    if (!a.pops) a.pops={};
    a.pops[i]=now();
    beep('pop');
  }
  function releaseWrap(s,q) {
    if (!q.free) moveCount(q.pops>0,q.pops===5,q.pops);
    if (!q.pops) {
      if (!q.free) note('压住鼓起的圆泡，划过它的中心');
      return;
    }
    const a=animate(s,.57);
    if (!a.lifts) a.lifts={};
    for(let i=0;i<4;i++) {
      if (q.rows[i]===31 && s.rows[i]!==31) {
        a.lifts[i]={at:now(),sign:q.pos[0]>=q.start[0]?1:-1};
      }
    }
    s.rows=q.rows;
    if (s.rows.every(v=>v===31)) solve();
  }
  GAMES.wrap = {
    init:() => ({rows:[0,0,0,0]}), validate:validateWrap, live, restore,
    guide(s) {
      const left = s.rows.filter(v => v !== 31).length;
      if (freeWrap()) return ['随心捏一捏，听听泡泡声','单颗点破，或按住任意方向滑动',
        '轻轻按下去，或者一口气划过几排都可以。','随心沿任何方向划过鼓起的泡泡。'];
      return ['沿一排划过鼓起的气泡','还剩 '+left+' 条护垫 · 松手换一排',
        '每条护垫分开封口。从一端开始，手指压过圆鼓鼓的地方，扁下去的就压好了。',
        '从最上面一排的左端横划到右端，划过五颗再松手。剩下三排也这样做，左右都可以。'];
    },
    draw:drawWrap,
    down(s,p) {
      const row = round((p[1]-208)/130),free=freeWrap();
      if (!free && (row < 0 || row > 3 || abs(p[1]-wrapY(row)) > 64 || p[0]<33 || p[0]>687 || s.rows[row] === 31)) return null;
      return {row,free,rows:s.rows.slice(),travel:Array(20).fill(0),pops:0};
    },
    tap(s,q,p) {
      if (!q.free) return false;
      pressBubble(s,q,...p,10);
      releaseWrap(s,q);
      return true;
    },
    move(s,q,p) {
      const dx=p[0]-q.prev[0], dy=p[1]-q.prev[1], distance=hypot(dx,dy);
      const samples = min(200,max(1,ceil(distance/6)));
      for (let j=1;j<=samples;j++) {
        const x=q.prev[0]+dx*j/samples, y=q.prev[1]+dy*j/samples;
        pressBubble(s,q,x,y,distance/samples);
      }
    },
    up:releaseWrap
  };

  // A squeeze deforms one segment. Separate the applied pressure from the
  // gathered volume so a shallow press can be resumed from the same segment.
  GAMES.lemon = {
    init:() => ({pulp:[0,0,0,0,0,0]}), validate:validateLemon, live, restore,
    guide(s) {
      return ['从饱满的果肉向果心挤','已取 '+(juice(s)*2.5)+' / 40 毫升 · 到果心松手',
        '带水滴的果瓣还有汁。挤到果心就停，半途松手也能取汁。压过头会溅出一些。',
        '从正上方的水滴往圆心拖，在小圈里松手。再换右上、右下和正下方的果瓣，各挤一次。'];
    },
    draw:drawLemon,
    down(s,p) {
      const x=p[0]-360,y=p[1]-270,r=hypot(x,y);
      if (r<86 || r>234) return null;
      const i=(round((atan2(y,x)+PI/2)*6/TAU)+6)%6;
      if (s.pulp[i]===4) { note('这一瓣挤干了，换有水滴的那瓣');return null; }
      return {i,r,ux:x/r,uy:y/r,power:0,poured:0,spill:false};
    },
    move(s,q,p) {
      const x=p[0]-360, y=p[1]-270;
      const forward = x*q.ux+y*q.uy, sideways = abs(y*q.ux-x*q.uy);
      const force = clamp((q.r-forward)/(q.r-50))*clamp((125-sideways)/55);
      if (!q.power && force>0) beep('squeeze');
      q.power=max(q.power,force);
      if (!q.spill && forward < -68 && q.power>.85) {
        q.spill=true;
        const a=animate(s,.64);
        a.splash={at:now(),sign:x<0?-1:1};
        beep('drip');
        note('压过头啦，下次在果心松手');
      }
      const left=4-s.pulp[q.i];
      const units=q.power<.2 ? 0 : max(1,floor(left*q.power));
      const amount=min(16-juice(s),max(0,units-(q.spill?1:0)));
      if (q.poured!==amount) {
        if (amount>q.poured) beep('drip');
        q.poured=amount;
        const a=animate(s,.34);
        a.stream=now();
      }
    },
    up(s,q) {
      moveCount(!q.spill,q.poured===4);
      if (!q.poured && !q.spill) return note('顺着果瓣多挤一点，挤向中心');
      const a=animate(s,.57);
      a.release={at:now(),power:q.power,i:q.i,spill:q.spill};
      s.pulp[q.i]+=q.poured;
      if (juice(s)===16) solve();
    }
  };

  // The edge stores the size of individual piped shells. The central drawing
  // keeps bounded, resampled strokes rather than a bitmap or browser events.
  function pipeEdge(s,q,x,y) {
    const distance=hypot(x-360,y-407);
    if (abs(distance-pieRadius)>45) { q.marks.clear();return; }
    const i=(round((atan2(y-407,x-360)+PI/2)*rimSize/TAU)+rimSize)%rimSize;
    if (i%10===0) {
      q.marks.add(i);
      q.chain=max(q.chain,q.marks.size);
    }
    if (q.rim[i]) return;
    q.rim[i]=round(13+11*q.pressure);
    q.gained++;
    if (i%10===0) beep('tick');
  }
  function pipeInk(q,x,y) {
    if (q.path.points.length>=q.space) return;
    const r=hypot(x-360,y-407), k=max(1,r/129);
    const px=round(360+(x-360)/k),py=round(407+(y-407)/k);
    const pts=q.path.points,last=pts[pts.length-1];
    if (last) {
      const d=hypot(last[0]-px,last[1]-py);
      if (d<5) return;
      if (d>18) return;
      q.length+=d;
    }
    pts.push([px,py,round(7+q.pressure*10)]);
  }
  function buttonAction(s,q,p) {
    if (q.kind!=='button') return false;
    const [key,x,w]=q.btn;
    if (abs(p[0]-x)>w/2 || abs(p[1]-740)>39) return true;
    if (key==='serve') {
      if (!s.art.length) note('先在挞心挤出喜欢的图案');
      else { s.served=true;beep('snap');solve(); }
    } else if (key==='undo') {
      if (s.art.length) { s.art.pop();beep('tick'); }
      else note('还没画上奶油');
    } else {
      s.ink=key==='cocoa'?1:0;
      beep('tick');
    }
    return true;
  }
  GAMES.frost = {
    init:() => ({rim:Array(rimSize).fill(0),ink:0,art:[],served:false}),
    validate:validateFrost, live, restore, twoTone, draw:drawFrost,
    portrait(g,s) { paintTart(g,s,null,true); },
    guide(s) {
      const edge=full(s.rim);
      return [
        edge?'在挞心挤出喜欢的图案':'沿白色虚线挤一圈奶油',
        edge?(s.art.length?'可以换色、撤销，满意后点装盘':'拖慢一些更厚 · 点下方换口味'):
          '已装饰 '+round(100*s.rim.filter(Boolean).length/rimSize)+'% · 慢拖更饱满',
        edge?'在柠檬馅上拖动裱花，牛奶白和可可棕可以换着用。装盘后会保留你的图案。':
          '让裱花嘴沿着靠近挞皮的圆线走。一次绕过六个记号，试试能不能找到纪念物。',
        '从十二点钟方向的标记按住，贴着虚线绕完一圈再松手。换到中间画半颗心，换一种口味画另一半，点装盘。'
      ];
    },
    down(s,p) {
      if (s.served) return null;
      const r=hypot(p[0]-360,p[1]-407);
      const common={pressure:.68,prevTime:now(),soundAt:0};
      if (!full(s.rim)) {
        if (abs(r-pieRadius)>56) { note('先沿外圈的虚线裱花');return null; }
        return {...common,kind:'edge',rim:s.rim.slice(),marks:new Set(),chain:0,gained:0};
      }
      const btn=buttons.find(([,x,w]) => abs(p[0]-x)<=w/2 && abs(p[1]-740)<=39);
      if (btn) return {kind:'button',btn};
      if (r>150) { note('在挞心画图案，满意后装盘');return null; }
      const space=inkLimit-pointCount(s.art);
      if (space<6 || s.art.length>=32) { note('挞心铺满了，可以撤销或装盘');return null; }
      const q={...common,kind:'ink',path:{ink:s.ink,points:[]},length:0,space};
      pipeInk(q,...p);
      return q;
    },
    tap:buttonAction,
    move(s,q,p) {
      if (q.kind==='button') return;
      const t=now(),dx=p[0]-q.prev[0],dy=p[1]-q.prev[1],d=hypot(dx,dy);
      if (!d) return;
      const speed=d/max(.007,t-q.prevTime);
      q.pressure=lerp(q.pressure,clamp(1.12-speed/1450),.34);
      q.prevTime=t;
      const steps=min(240,ceil(d/7));
      for (let j=1;j<=steps;j++) {
        const x=q.prev[0]+dx*j/steps,y=q.prev[1]+dy*j/steps;
        if (q.kind==='edge') pipeEdge(s,q,x,y);
        else pipeInk(q,x,y);
      }
      if (t-q.soundAt>.105) { beep('cream');q.soundAt=t; }
    },
    up(s,q,p) {
      if (buttonAction(s,q,p)) return;
      if (q.kind==='edge') {
        if (!q.gained) return note('补上还留着虚线的地方');
        s.rim=q.rim;
        if (s.rim.filter(Boolean).length>=rimSize-2) {
          s.rim=s.rim.map(n=>n||17);
          note('花边齐了，现在可以自由裱花');
          beep('snap');
        }
        moveCount(true,full(s.rim),q.chain);
      } else {
        if (q.length<15) return note('按住拖动，画一小笔奶油');
        s.art.push(q.path);
        moveCount(true);
      }
    }
  };

  // Rendering uses lazy offscreen textures, so save validation also works
  // without a document or an active game instance.
  function drawWrap(g,s,q) { paintWrap(g,s,q); }
  function drawLemon(g,s,q) { paintLemon(g,s,q); }
  function drawFrost(g,s,q) { paintTart(g,s,q,false); }
  const textures=new Map();
  function texture(name,w,h,render,scale=1.25) {
    if (!textures.has(name)) {
      const cv=surface(round(w*scale),round(h*scale),(g,pw,ph) => {
        g.scale(pw/w,ph/h);
        render(g);
      });
      textures.set(name,cv);
    }
    return textures.get(name);
  }
  function shadow(g,color,blur,x,y) {
    g.shadowColor=color;g.shadowBlur=blur;g.shadowOffsetX=x;g.shadowOffsetY=y;
  }
  function fill(g,path,color,stroke,width=1) {
    if (color) {g.fillStyle=color;g.fill(path);}
    if (stroke) {g.strokeStyle=stroke;g.lineWidth=width;g.stroke(path);}
  }
  function curve(g,d,color,stroke,width) {fill(g,new Path2D(d),color,stroke,width);}
  function smoothRing(r,n,flute=0) {
    const p=new Path2D();
    for (let i=0;i<=n*12;i++) {
      const a=i*TAU/(n*12),rr=r+flute*cos(a*n);
      p[i?'lineTo':'moveTo'](rr*cos(a),rr*sin(a));
    }
    p.closePath();
    return p;
  }
  function napkin(g,x,y,w,h,angle) {
    turn(g,x,y,1,angle,()=>{
      shadow(g,'#54290d52',14,4,8);
      box(g,-w/2,-h/2,w,h,12,'#978771');
      clearShade(g);
      const area=new Path2D();
      area.roundRect(-w/2,-h/2-5,w,h,12);
      fill(g,area,lin(g,-w/2,-h/2,w/2,h/2,'#ffffff','#f7e8d1','#eee0c6'));
      g.clip(area);
      for(let k=0;k<2;k++){
        g.rotate(k*PI/2);
        for(let i=-10;i<=10;i++) {
          box(g,39*i,-400,17,800,0,'#265f6554');
          box(g,39*i+7,-400,2,800,0,'#013e5b28');
        }
        for(let i=-400;i<400;i+=3)box(g,i,-400,1,800,0,'#ffffff22');
      }
      g.rotate(-PI/2);
      g.setLineDash([5,4]);
      box(g,-w/2+9,-h/2+4,w-18,h-18,7,null,'#7b705980',1.5);
      g.setLineDash([]);
      paperGrain(g,-w/2,-h/2-5,w,h,.48);
    });
  }
  function herb(g,x,y,scale,angle) {
    turn(g,x,y,scale,angle,()=>{
      const leaf=new Path2D('M 0 0 Q -51 -48 3 -105 C 14 -81 48 -37 0 0Z');
      shadow(g,'#10201966',8,3,6);
      fill(g,leaf,lin(g,-21,0,21,0,'#2f602f','#65a244','#97b74b','#4e903a','#274a23'));
      clearShade(g);
      g.clip(leaf);
      for(let i=1;i<10;i++) {
        const y=-10*i;
        for(const dir of [-1,1]){
          g.beginPath();g.moveTo(1,y);g.quadraticCurveTo(dir*15,y-7,dir*25,y-31);
          g.lineWidth=1.2;g.strokeStyle='#d7e8a5a1';g.stroke();
        }
      }
      poly(g,[[0,0],[0,-37],[3,-105]],'#dbe483',2);
      paperGrain(g,-28,-105,56,105,.49);
    });
  }
  function makePan(g) {
    napkin(g,363,412,519,600,.155);
    turn(g,360,403,1,0,()=>{
      const outer=smoothRing(288,40,6);
      shadow(g,'#3819009e',26,10,21);
      fill(g,outer,'#554431');
      clearShade(g);
      fill(g,outer,radial(g,0,0,294,'#5f6564','#675c57','#464d4d','#d5c8ad','#6d655a'));
      for(let j=0;j<40;j++) {
        turn(g,0,0,1,j*TAU/40,()=>{
          const gleam=cos(j*4*TAU/40-.2)>.5;
          const edge=lin(g,-22,-275,22,-275,'#424547','#928f83',gleam?'#fff6dc':'#c7bb9d','#b39a78','#5f534c','#363c42');
          curve(g,'M-22 -281 Q0 -302 22 -281 L19 -231 L-19 -231 Z',edge);
          curve(g,'M-18 -284 Q-5 -293 13 -289',null,'#fff7ddda',2);
        });
      }
      fill(g,outer,null,lin(g,-205,-205,205,205,'#fff8e1','#473226','#fff3c5','#55514b'),5);
      const steel=lin(g,-146,-179,128,192,'#63554b','#999181','#b5a891','#737270','#a7a093','#746b60','#56524b');
      dot(g,0,0,247,steel);
      ring(g,0,0,244,'#342e29a3',5);
      ring(g,0,0,241,'#f9e6bbbd',2);
      const r=rngFrom(920);
      for(let i=0;i<470;i++) {
        const a=r()*TAU;
        ring(g,0,0,238*r(),i%2?'#20181129':'#fff0cc30',r()+.2,a,a+.4+r()*2.5);
      }
      dot(g,0,0,241,radial(g,0,0,241,'#16161800','#16161800','#16161800','#16161807','#16161840'));
      ring(g,0,0,115,'#46342392',3);
      ring(g,-1,-2,115,'#fbeed7c5',2);
      turn(g,0,-4,1,-.42,()=>{
        for(const [dx,dy,ink] of [[0,3,'#f7e4bf9c'],[0,0,'#493f35be']]){
          turn(g,dx,dy,1,0,()=>{
            oval(g,0,9,62,45,ink);
            dot(g,-59,9,7,ink);dot(g,58,9,7,ink);
            oval(g,19,-52,30,10,ink,-.54);
            oval(g,-18,-53,24,9,ink,.57);
          });
        }
        oval(g,0,9,55,39,steel);
        for(let j=0;j<6;j++) {
          const a=j*TAU/6;
          poly(g,[[0,9],[55*cos(a),9+39*sin(a)]],'#544741b0',5);
        }
      });
      g.save();
      g.clip(outer);
      paperGrain(g,-300,-300,600,600,.26);
      g.restore();
    });
  }
  function makeStrip(g) {
    const r=rngFrom(78);
    shadow(g,'#10282663',11,2,7);
    box(g,12,13,608,121,13,lin(g,0,12,0,134,'#d3edeedb','#76c9c7c9','#69b7bec7','#4c9fb6cf'),'#c3f8fbcf',2);
    clearShade(g);
    for (let i=0;i<5;i++) {
      const x=84+i*116;
      box(g,x-57,18,114,110,30,radial(g,x,74,70,'#bdf6f400','#86c7cd01','#459ba432','#e6fffc6c'));
      ring(g,x,74,52,'#033c544f',2.3);
      ring(g,x-1,73,53,'#e5ffffa3',2);
    }
    for(let i=0;i<60;i++){
      const x=18+10*i;
      for(const y of [18,24,124,130]){
        const v=r()*2+y;
        box(g,x,v,7,2,1,'#194f614c');
        box(g,x-1,v-1,7,1.5,1,'#ffffffb9');
      }
    }
    for(let j=0;j<6;j++){
      for(let n=0;n<5;n++){
        const x=26+j*116+5*r()-2;
        poly(g,[[x,21],[x-5+r()*9,37],[x+1,61],[x-3,82],[x+3,108],[x+1,126]],
          n%2?'#ffffff85':'#01334535',.5+r()*1.2);
      }
    }
    for(let j=0;j<20;j++){
      const x=r()*565+22;
      poly(g,[[x,22],[x+25,123]],j%2?'#d3ffff2a':'#1537400d',r()*11);
    }
    box(g,15,15,602,116,12,null,'#f8ffffbf',1.3);
  }
  function makeDome(g,popped) {
    g.translate(58,58);
    const r=rngFrom(184);
    if(popped) {
      dot(g,0,0,48,radial(g,-4,-5,56,'#3e787646','#26454423','#deffff7e','#25565965'));
      for(let j=0;j<24;j++){
        turn(g,0,0,1,j*TAU/24,()=>{
          const n=3+r()*24;
          const p=[[-2,47],[3,35],[1,29],[-2,n]];
          poly(g,p,'#2147545c',r()*3+1);
          poly(g,p.map(([x,y])=>[x-1.6,y-2]),'#ebfdfab5',1.6);
        });
      }
      oval(g,1,-4,15,8,'#123c426c',-.62);
      ring(g,-4,-3,13,'#f1ffffc5',2.3,0,2);
      return;
    }
    dot(g,3,5,50,'#1230434f');
    dot(g,0,0,49,radial(g,-9,-14,64,'#d8ffff9a','#a0e6ec8a','#64cdd6a5','#128497be','#08456bdb','#86ecf8e3'));
    ring(g,0,0,48,lin(g,-30,-38,35,38,'#ffffff','#f5ffffbf','#226278','#1d6b91','#d0fcff'),2.8);
    ring(g,-2,-1,44,'#baf6ffcd',2.4,2.90,5.1);
    ring(g,-5,-4,43,'#9eecf7ab',1.7,1.4,2.2);
    ring(g,2,1,43,'#efffffda',2.7,.6,1.24);
    oval(g,-15,-22,25,13,lin(g,-19,-34,-9,-13,'#ffffffbd','#e0ffff46'),-.53);
    oval(g,-20,-30,15,4.1,'#fffffff5',-.54);
    oval(g,-35,-15,3,5,'#fcffffe0',.56);
    oval(g,19,30,12,3,'#c3ffffbb',-.59);
    poly(g,[[4,-33],[9,-37],[16,-32],[12,-27]],'#e7ffff9e');
    dot(g,31,-16,3,'#e2ffffe3');
    for(let i=0;i<72;i++) {
      const a=TAU*r(),l=r()*3+.3;
      poly(g,[polar(0,0,46,a),polar(0,0,46-l,a+.035)],'#e4ffff4b',1);
    }
  }
  function paintWrap(g,s,q) {
    const pan=texture('pan',720,810,makePan);
    const strip=texture('strip',632,150,makeStrip,1.5);
    const dome=texture('dome',116,116,t=>makeDome(t,false),1.75);
    const flat=texture('flat',116,116,t=>makeDome(t,true),1.5);
    const state=motion(s),t=now();
    g.drawImage(pan,0,0,720,810);
    for(let row=0;row<4;row++){
      const y=wrapY(row);
      const selected=q?.row===row||q?.free;
      const mask=selected?q.rows[row]:s.rows[row];
      const lift=state.lifts?.[row];
      const leaving=s.rows[row]===31;
      if(leaving && (!lift || reduced || t-lift.at>.5)) continue;
      const k=leaving?ease((t-lift.at)/.5):0;
      turn(g,360+(lift?.sign||1)*k*88,y-k*33,1+.05*k,k*.14*(lift?.sign||1),()=>{
        g.globalAlpha=1-k*k;
        g.drawImage(strip,-316,-74,632,150);
        for(let i=0;i<5;i++){
          const x=wrapX(i),popped=(mask&(1<<i))!==0;
          const age=t-(state.pops?.[row*5+i]??-1);
          const press=selected?clamp(1-dist(q.pos,[x,y])/66):0;
          const snap=popped&&!reduced?clamp(1-age/.2):0;
          turn(g,x-360,0,1,-.085*sin(i*7+row*3),()=>{
            if (!popped) {
              g.scale(1+.06*press,1-.17*press);
              g.save();
              g.beginPath();g.arc(0,0,45,0,TAU);g.clip();
              const scale=pan.width/720;
              g.drawImage(pan,(x-36)*scale,(y-36)*scale,72*scale,72*scale,-46,-46,92,92);
              g.restore();
            } else if(snap) {
              g.scale(1+sin(snap*TAU)*.13,1-.25*snap);
              for(let n=0;n<9;n++) {
                const a=TAU*n/9+row+i;
                poly(g,[polar(0,0,64-28*snap,a),polar(0,0,64-14*snap,a)],'#faffed',3*snap);
              }
            }
            g.drawImage(popped?flat:dome,-58,-58,116,116);
          });
        }
        if(!mask && !selected) {
          for(let j=0;j<2;j++){
            const x=-295+j*590,sign=j?-1:1;
            poly(g,[[x-5*sign,-11],[x+3*sign,0],[x-5*sign,11]],'#e6ffffcd',3);
          }
        }
      });
    }
  }
  function makeGlassBase(g) {
    napkin(g,360,616,450,204,-.094);
    herb(g,239,122,.97,-.59);
    herb(g,225,138,1.24,-1.21);
    herb(g,198,130,.62,-2.06);
    oval(g,384,711,191,39,radial(g,360,723,213,'#24121472','#5b2f154f','#5b2f1500'));
    turn(g,360,600,1,0,()=>{
      const handle='M131 -37 C213 -73 245 -20 225 34 Q205 75 123 84';
      const glass=lin(g,0,-65,0,78,'#788e80','#fffed4','#b2c4ae','#fff','#47625c','#e2ffe0');
      g.lineCap='round';
      curve(g,handle,null,'#2145359c',36);
      curve(g,handle,null,glass,29);
      curve(g,handle,null,'#6d86799a',12);
      curve(g,'M156 -41 C214 -55 226 -19 215 25',null,'#ffffffdf',5);
      shadow(g,'#002e3d50',10,4,7);
      curve(g,'M-155 -72 L-189 -97 L-139 -87 Q0 -129 153 -75 L131 83 C127 136 -127 136 -131 83 Z',
        '#9fc8b791','#35514a9b',5);
      clearShade(g);
      oval(g,0,-72,154,37,lin(g,0,-111,0,-35,'#5f7e727a','#dff5debb','#7ba09047'));
      curve(g,'M-184 -93 L-142 -87 C-113 -121 146 -120 152 -75',null,'#feffedee',7);
      curve(g,'M-136 -74 C-118 -102 88 -112 136 -78',null,'#416f675e',3);
      oval(g,0,85,128,35,lin(g,-128,0,130,0,'#598b81','#d9f5d9cc','#51927c','#9db69c','#efffff','#2e625d'));
      oval(g,0,77,122,29,'#527d7461');
      g.save();g.scale(1,.25);ring(g,0,318,118,'#faffdf',7);g.restore();
    });
  }
  function lobePath(i) {
    const p=new Path2D();
    const a=lemonAngle(i),u=a-PI/6+.018,v=a+PI/6-.018;
    const rad=178+4*cos(i*2.4);
    p.moveTo(...polar(0,0,24,a));
    p.quadraticCurveTo(...polar(0,0,27,u),...polar(0,0,54,u));
    p.lineTo(...polar(0,0,rad-24,u));
    p.quadraticCurveTo(...polar(0,0,rad-2,u),...polar(0,0,rad,u+.14));
    for(let j=1;j<=17;j++){
      const t=lerp(u+.14,v-.14,j/17);
      p.lineTo(...polar(0,0,rad+1.5*sin(t*75)+.9*sin(t*21),t));
    }
    p.quadraticCurveTo(...polar(0,0,rad-3,v),...polar(0,0,rad-24,v));
    p.lineTo(...polar(0,0,52,v));
    p.quadraticCurveTo(...polar(0,0,27,v),...polar(0,0,24,a));
    p.closePath();
    return p;
  }
  function makeCitrus(g) {
    const r=rngFrom(526);
    g.translate(234,234);
    const rind=lin(g,-165,-116,129,184,'#fff8a4','#ffe13d','#f8be16','#e8830e','#ab4b00');
    dot(g,1,7,209,rind);
    ring(g,-1,-1,208,'#fff3ba',3,PI*.98,PI*1.68);
    dot(g,0,0,199,radial(g,0,0,199,'#fffce6','#fceeb8','#fffde1','#fffdda','#fff9c4'));
    ring(g,0,0,200,'#e6bc27',4);
    for(let j=0;j<1600;j++){
      const a=r()*TAU,dist=184+r()*(25+sin(a)*4);
      const [x,y]=polar(0,0,dist,a);
      const d=.3+r()*1.6;
      dot(g,x,y,d,'#a76a0e39');dot(g,x-.45,y+.8,d*.82,'#ffffb571');
    }
    for(let i=0;i<6;i++) {
      const a=lemonAngle(i),p=lobePath(i);
      fill(g,p,radial(g,0,0,189,'#fffcee','#ffe77d','#edba26','#ecb328','#ffeb9c'),'#ffeb85',3);
      g.save();g.clip(p);
      for(let row=0;row<10;row++) {
        const n=3+row*1.38,base=30+row*17;
        for(let k=-1;k<n+1;k++) {
          const theta=a+((k+.4+r()*.4)/n-.5)*1.08;
          const [x,y]=polar(0,0,base+7*r(),theta);
          const length=10+r()*9,rad=4.5+r()*2.4;
          turn(g,x,y,1,theta+(r()-.5)*.4,()=>{
            const d=new Path2D();
            d.moveTo(-length,0);
            d.quadraticCurveTo(-.24*length,-rad*1.6,length*.75,-.64*rad);
            d.bezierCurveTo(length*1.4,0,length,rad*1.27,length*.14,rad*.78);
            d.quadraticCurveTo(-length*.87,.7*rad,-length,0);
            const color=lin(g,0,-rad,0,rad,'#fff9c8',r()<.5?'#ffed7c':'#ffdf49',
              r()<.5?'#f8c52e':'#ffd13d','#eba61d','#fff48d');
            fill(g,d,color,'#fff3abb2',1.2);
            oval(g,length*.31,0,length*.29,.9,'#fffbce9a');
            if (r()>.61) dot(g,length*.61,-rad*.17,.9+r()*1.5,'#fffff6dc');
          });
        }
      }
      g.fillStyle=radial(g,0,0,184,'#fffce4a8','#fffcdf45','#ffab000e','#ffa5003a','#fff6ac69');
      g.fillRect(-195,-195,390,390);
      g.restore();
      for(let j=0;j<29;j++){
        const [x,y]=polar(0,0,31+r()*145,a+PI/6+(r()-.5)*.019);
        oval(g,x,y,2+r()*7,.6+r()*2,j%3?'#ffffffb0':'#c6932080',a+PI/6);
      }
    }
    for(const [x,y,a] of [[46,48,.74],[-75,36,2.86],[21,-96,1.92]]) {
      turn(g,x,y,1,a,()=>{
        shadow(g,'#a4640d99',4,3,1);
        curve(g,'M-17 0 C-9 -10 13 -12 14 1 Q12 14 -17 0',lin(g,0,-10,0,8,'#fffef2','#fffbd3','#bf862a'));
        clearShade(g);
        oval(g,1,-3,7,2,'#ffffffcc');
      });
    }
    dot(g,0,0,22,radial(g,0,0,22,'#dfaf3d','#fff1aa','#fffde8'));
    ring(g,0,0,9,'#daa64590',3);
    g.beginPath();g.arc(0,0,210,0,TAU);g.clip();paperGrain(g,-210,-210,420,420,.28);
  }
  function juiceDrop(g,x,y,r,body) {
    turn(g,x,y,r/16,0,()=>{
      curve(g,'M0 -22 C-3 -12 -16 -3 -16 6 A16 16 0 1 0 16 6 C16 -3 5 -13 0 -22Z',body,'#fff9d6c5',1.7);
      ring(g,-1,6,10,'#fffddfdb',3,PI*.69,PI);
    });
  }
  function meter(g,total,t) {
    turn(g,360,600,1,0,()=>{
      if(total>0) {
        const top=76-total*7.25,hw=119+total*.94;
        const juiceBody=new Path2D();
        juiceBody.moveTo(-hw,top);
        juiceBody.lineTo(-119,77);
        juiceBody.bezierCurveTo(-117,116,117,116,119,77);
        juiceBody.lineTo(hw,top);
        juiceBody.closePath();
        fill(g,juiceBody,lin(g,-125,0,125,0,'#e5800b','#f8bd17','#ffe94d','#fbc423','#b5710a'));
        oval(g,0,top,hw,25,lin(g,0,top-21,0,top+26,'#ffce15','#ffe644','#fff2a1'));
        g.save();g.translate(0,top);g.scale(1,25/hw);
        ring(g,0,0,hw,'#fffbcd',5,.16,2.93);
        g.restore();
        const r=rngFrom(960);
        for(let i=0;i<39;i++) {
          const a=r()*TAU,x=cos(a)*hw*.88,y=top+sin(a)*21;
          const rad=1.4+r()*4;
          dot(g,x,y,rad,'#fffccc');ring(g,x,y,rad,'#d89c0477',1.2);
        }
        if (t<.40) {
          g.save();g.translate(0,top);g.scale(1,.27);
          ring(g,0,0,14+163*t,'#ffffd8bc',6-12*t);
          g.restore();
        }
      }
      const reflection=lin(g,-156,0,155,0,'#25493c66','#f7ffda8c','#ffffff10','#ecf9eb48','#ffffdc16','#1333342e','#f8fbea08','#feffdf66','#3d746a38');
      curve(g,'M-156 -71 Q0 -1 155 -71 L131 81 C117 135 -115 135 -131 81 Z',reflection);
      curve(g,'M-153 -68 L-130 85 Q-123 110 0 116',null,'#f4fcf4bf',4);
      curve(g,'M-188 -96 L-153 -67 C-111 -22 128 -21 154 -72',null,'#46746486',9);
      curve(g,'M-188 -99 L-151 -71 C-110 -25 126 -26 154 -76',null,'#fcffec',7);
      curve(g,'M-115 -44 L-100 65 Q-98 80 -85 84 L-96 -39 Z','#ffffffb9');
      curve(g,'M117 -49 L101 76 Q114 66 121 4 L129 -54Z','#ffffeee3');
      curve(g,'M-86 -36 L-73 85 M110 -40 L102 -14',null,'#ffffffb5',3.5);
      for(let j=0;j<=6;j++){
        const y=72-j*14.5;
        poly(g,[[-57,y],[-57+(j%2?18:28),y]],'#305854d9',3.2);
        if(j%2===0)textAt(g,10*(j/2+1)+(j===6?' ml':''),-12,y,21,'#164d45',720,'left');
      }
      poly(g,[[-66,-15],[-78,-24],[-78,-6]],'#bd402f');
      poly(g,[[-63,-15],[-29,-15]],'#bd402f',4);
      if(total===16) {
        dot(g,68,49,24,'#277658');poly(g,[[56,48],[65,57],[80,41]],'#fffade',5);
      }
    });
  }
  function cutFace(g,s) {
    g.drawImage(texture('citrus',468,468,makeCitrus,1.5),-234,-234,468,468);
    s.pulp.forEach((n,i)=>{
      if (!n) return;
      g.save();
      const cut=lobePath(i);
      g.clip(cut);g.globalAlpha=n/4;
      fill(g,cut,radial(g,0,0,180,'#9a602694','#9673458c','#ffeda5c2'));
      const a=lemonAngle(i),r=rngFrom(132+i);
      for(let j=0;j<15;j++) {
        const t=a+(r()-.5)*.89;
        const p1=polar(0,0,33+r()*48,t),p2=polar(0,0,103+r()*19,t-.05),p3=polar(0,0,150+r()*34,t);
        poly(g,[p1,p2,p3],'#91631031',1+r()*4.5);
        poly(g,[p1,[p2[0]-2,p2[1]-1],p3],'#fff9db70',1+r());
      }
      g.restore();
    });
  }
  function squeezedFruit(g,s,active,squash) {
    if (squash<.001 || !active) {
      g.save();
      shadow(g,'#65371561',24,9,19);
      dot(g,0,6,203,'#8a6125');
      g.restore();
      cutFace(g,s);return;
    }
    // Compress a fan of flesh under the finger. A row of thin parallel slices
    // keeps the juicy texture and the rind together at the bending contact.
    const a=motion(s);
    const key=s.pulp.join('')+'-'+active.i;
    const angle=lemonAngle(active.i)+PI/2;
    if (a.contact!==key) {
      a.contact=key;
      a.cut=surface(468,468,t=>{
        t.translate(234,234);t.rotate(-angle);cutFace(t,s);
      });
    }
    if (!a.squeezed) a.squeezed=surface(468,468,()=>{});
    const layer=a.squeezed.getContext('2d');
    layer.clearRect(0,0,468,468);
    for(let x=-234;x<234;x+=2){
      const lift=(6+89*Math.exp(-x*x/8700))*squash;
      layer.drawImage(a.cut,x+234,0,2,468,x+234,lift,2,468-lift);
    }
    g.save();g.rotate(angle);
    g.scale(1+.058*squash,1);
    shadow(g,'#65371561',24,9,19);
    g.drawImage(a.squeezed,-234,-234);
    g.restore();
  }
  function paintLemon(g,s,q) {
    const a=motion(s),t=now(),age=t-(a.release?.at??-1);
    const active=q || (age<.49&&!reduced?a.release:null);
    const rebound=age<0?0:Math.exp(-age*10)*max(0,cos(age*14));
    const amount=active?(active.power||0)*(q?1:rebound):0;
    const count=juice(s)+(q?.poured||0);
    g.drawImage(texture('base',720,810,makeGlassBase),0,0,720,810);
    const flowing=t-(a.stream??-1);
    const splash=t-(a.splash?.at??-1);
    if (splash<.57&&!reduced){
      for(let j=0;j<9;j++){
        const k=splash*(1.6+.04*j),sign=a.splash.sign;
        const x=360+sign*(57+k*(167+13*j)),y=541-613*k*(1-k)+k*(95+j*8);
        juiceDrop(g,x,y,(1-k)*(5+j%5*2),'#ffdb43');
      }
    }
    if (flowing<.29 && !reduced) {
      const k=flowing/.29;
      const end=676-count*7.25;
      const stream=lin(g,344,0,375,0,'#dd8104','#ffe765','#fffdeb','#ffca16','#e5840e');
      g.beginPath();
      g.moveTo(360+9*sin(k*9),lerp(420,end,ease((k-.26)*1.44)));
      g.quadraticCurveTo(350,lerp(459,end,k),358,lerp(467,end,ease(4*k)));
      g.strokeStyle=stream;g.lineWidth=4+19*(1-k);g.lineCap='round';g.stroke();
      for(let j=0;j<5;j++) {
        const v=(k*2.3+j/5)%1;
        juiceDrop(g,360+sin(j*5)*23,lerp(446,end,v*v),(7+3*sin(j))*(1-k),'#ffce2a');
      }
    }
    meter(g,count,flowing);
    turn(g,360,270,1,0,()=>{
      squeezedFruit(g,s,active,amount);
      for(let i=0;i<6;i++){
        const a=lemonAngle(i),n=s.pulp[i];
        if (active && active.i===i && active.power>0) continue;
        const [x,y]=polar(0,0,144,a);
        if (n===4) {
          dot(g,x,y,18,'#fffde3ba');
          poly(g,[[x-9,y],[x-2,y+6],[x+10,y-8]],'#4b725d',4);
        } else {
          g.save();shadow(g,'#60380c66',4,1,3);
          juiceDrop(g,x,y,17-n,lin(g,-13,-17,6,17,'#40b9a8','#115d62','#123f4c'));
          g.restore();
        }
      }
      if (q) {
        const ok=q.power>=.99&&!q.spill;
        ring(g,0,0,54,q.spill?'#bd492e':ok?'#2f8b68':'#ffffde',6);
        if(ok) {
          dot(g,0,0,33,'#347762');
          poly(g,[[-17,0],[-4,13],[18,-13]],'#fffee6',5);
        }
      } else if (count===0) {
        ring(g,0,0,34,'#fffce0',4);
        arrow(g,[0,-109],[0,-53],'#76501f',5,13);
      }
    });
  }
  function curvedSpiral(g,x,y,r,a) {
    turn(g,x,y,r/51,a,()=>{
      const pts=[];
      for(let k=0;k<42;k++){
        const t=k/42;
        pts.push([(t-.5)*99,7*sin(11*t)]);
      }
      poly(g,pts,'#9856068e',7);
      poly(g,pts.map(([x,y])=>[x,y-2]),'#ffb717',6);
      poly(g,pts.map(([x,y])=>[x,y-4]),'#fff370',1.7);
    });
  }
  function garnish(g,x,y,a,k) {
    turn(g,x,y,k,a,()=>{
      herb(g,-13,7,.76,-1.51);
      herb(g,14,-1,.62,1.28);
      herb(g,5,-2,.63,.54);
      const slice=texture('citrus',468,468,makeCitrus,1.5);
      g.save();
      g.rotate(-.23);
      shadow(g,'#743f1188',6,1,5);
      ring(g,0,-19,53,'#e4a500',8,.07,PI-.07);
      clearShade(g);
      g.drawImage(slice,0,slice.height/2,slice.width,slice.height/2,-62,-21,124,62);
      poly(g,[[-54,-21],[54,-21]],'#fffbcb',2);
      g.restore();
      curvedSpiral(g,19,25,26,.37);
      curvedSpiral(g,26,28,22,.06);
    });
  }
  function makeTart(g) {
    const r=rngFrom(832);
    napkin(g,355,402,538,551,-.168);
    turn(g,360,407,1,0,()=>{
      shadow(g,'#48270a88',26,6,18);
      dot(g,0,0,301,'#566665');
      clearShade(g);
      dot(g,0,-6,300,lin(g,-190,-220,180,248,'#fffaf0','#bfdbd0','#fefbf0','#fff9e9','#c3dad4'));
      ring(g,0,-6,296,'#195968',4);
      ring(g,0,-6,289,'#307579',2);
      ring(g,0,-6,273,'#dfaf59',2.8);
      ring(g,0,-6,270,'#fff4b4',1);
      for(let j=0;j<72;j++) {
        turn(g,0,-6,1,j*TAU/72,()=>{
          if (j%3===0) {
            oval(g,-3,-281,2.5,5,'#32706f',-.8);
            oval(g,3,-281,2.5,5,'#32706f',.8);
          } else dot(g,0,-281,1.78,'#538981');
        });
      }
      dot(g,0,-6,269,radial(g,0,-6,269,'#fcf7d2','#f3eddf','#fcf6ed','#ffe6b957','#75674624'));
      const crust=smoothRing(255,40,4.8);
      shadow(g,'#581e029d',14,4,10);
      fill(g,crust,'#773003');
      clearShade(g);
      g.translate(0,-5);
      fill(g,crust,lin(g,-133,-215,180,181,'#f9c065','#c5731f','#9b490d','#b9641a'));
      for(let n=0;n<40;n++) {
        const a=n*TAU/40;
        turn(g,0,0,1,a,()=>{
          const toast=cos(a-.15)>0;
          const c=lin(g,-21,-247,21,-247,'#8a4216',toast?'#e6a651':'#c56e2e',
            toast?'#ffd48a':'#ec9e4e','#da7f2e','#a0440f','#863b14');
          curve(g,'M-20 -249 Q-7 -266 9 -257 Q16 -256 20 -249 L17 -211 L-17 -211Z',c);
          curve(g,'M-18 -245 Q-5 -256 10 -252 L16 -222 C5 -216 -14 -218 -15 -231Z',
            lin(g,0,-251,0,-223,'#ffd68e7d','#ffa93636','#b150166c'));
          for(let k=0;k<14;k++){
            const x=r()*33-17, y=-224-r()*25, d=2+r()*4.4;
            oval(g,x,y,d,d*.63,r()>.58?'#f9c5717a':'#96400877',r()*5);
          }
        });
      }
      g.save();
      g.clip(crust);
      for(let j=0;j<2850;j++){
        const a=r()*TAU;
        const [x,y]=polar(0,0,211+48*r(),a);
        const d=.45+2.28*r()**2;
        oval(g,x,y,d,1.23*d,'#7c2b0081',a);
        oval(g,x-.9,y-.98,d,d*.83,'#ffe59cbd',a);
      }
      paperGrain(g,-260,-260,520,520,.6);
      g.restore();
      const edge=smoothRing(222,40,1.88);
      fill(g,edge,'#843805','#ba5f16',5);
      g.translate(0,5);
      const filling=radial(g,-38,-42,280,'#ffea79','#ffdc43','#ffce20','#fdb31b','#dc720b');
      dot(g,0,0,215,filling);
      dot(g,0,0,215,radial(g,0,0,215,'#ffffed0f','#fff9af12','#fff8bd00','#fffff21a','#fdd90003','#92450158'));
      ring(g,0,0,212,'#ffec7b',2,2.64,4.94);
      ring(g,0,0,207,'#ffffc991',5,2.97,4.36);
      curve(g,'M-146 -114 C-101 -180 -52 -187 -20 -185 C-84 -160 -113 -152 -146 -114Z','#fffac655');
      oval(g,-139,-106,11,4,'#ffffe086',-.85);
      for(let i=0;i<225;i++) {
        const a=r()*TAU,rr=205*sqrt(r());
        const size=r()**3*1.8+.3;
        const [x,y]=polar(0,0,rr,a);
        dot(g,x,y,size,'#d7680c48');dot(g,x-.2,y+.77,size*.74,'#fffbd784');
      }
      for(let j=0;j<11;j++) {
        const angle=r()*TAU;
        const [x,y]=polar(0,0,211+r()*56,angle);
        curvedSpiral(g,x,y,8+r()*12,angle);
      }
      garnish(g,153,-174,.86,.9);
      garnish(g,-163,168,-2.28,.78);
    });
  }
  function creamShell(g) {
    g.translate(31,31);
    shadow(g,'#783e0d78',4,1.5,3);
    const swirl=new Path2D('M-24 0 Q-25 -18 -6 -22 Q12 -26 24 -7 Q17 0 26 7 Q19 21 -3 23 Q-20 22 -24 0Z');
    fill(g,swirl,radial(g,-9,-9,31,'#fffeec','#fdf9ed','#fbebcf','#c28b4b'));
    clearShade(g);
    g.clip(swirl);
    for(let i=0;i<7;i++) {
      turn(g,0,0,1,i*TAU/7+.43,()=>{
        curve(g,'M0 3 C-10 -2 -20 -13 -12 -26 L6 -26 C-3 -17 9 -8 3 4Z',
          lin(g,-16,-11,4,-12,'#a36d42a1','#f5e1c1','#fffbe7','#fffdf1','#d7ab78'));
        curve(g,'M1 0 Q-8 -8 -8 -22',null,'#ffffffa0',2);
      });
    }
    oval(g,3,-1,7,6,'#fffcee',-.6);
  }
  function decorateRim(g,rim,done) {
    const shell=texture('shell',62,62,creamShell,2);
    for(let i=0;i<rimSize;i++) {
      const a=TAU*i/rimSize-PI/2,r=rim[i];
      const [x,y]=polar(360,407,pieRadius,a);
      if (r) {
        turn(g,x,y,r/23,a+PI/2,()=>{
          g.drawImage(shell,-31,-31,62,62);
        });
      } else {
        ring(g,360,407,pieRadius,'#9347145b',6,a-.03,a+.03);
        ring(g,360,406,pieRadius,'#fffde2',5,a-.03,a+.03);
      }
    }
    for(let i=0;i<rimSize;i+=10) {
      const a=TAU*i/rimSize-PI/2;
      const [x,y]=polar(360,407,pieRadius,a);
      if (rim[i]) {
        for(let j=0;j<3;j++) {
          const [u,v]=polar(x,y,5,a+j*TAU/3);
          dot(g,u,v,3.5,'#e6a129');dot(g,u-1,v-1,1.9,'#fff3b6');
        }
      } else if (!done) {
        dot(g,x,y,17,'#8d460b7d');
        dot(g,x,y-1,15,'#fff9df');
        ring(g,x,y-1,10,'#be7a29',2);
        dot(g,x,y-1,5.5,'#2d7465');
      }
    }
  }
  // Each pass of the star nozzle leaves a continuous raised ribbon. Offset
  // contours follow the actual path, including speed changes and the lift-off.
  function pipeStroke(g,stroke) {
    const cocoa=stroke.ink===1;
    const pts=stroke.points.map(([x,y,r],j,array)=>{
      const u=array[max(j-1,0)],v=array[min(j+1,array.length-1)];
      const dx=v[0]-u[0],dy=v[1]-u[1],d=hypot(dx,dy)||1;
      const pressure=1+.042*sin(j*2.4);
      const end=min(1,(array.length-j)*.39);
      return {x:(u[0]+2*x+v[0])/4,y:(u[1]+2*y+v[1])/4,
        nx:-dy/d,ny:dx/d,r:r*pressure*end};
    });
    if (!pts.length) return;
    function ribbon(lo,hi,c) {
      const p=new Path2D();
      for(let j=0;j<pts.length;j++){
        const b=pts[j];
        p.lineTo(b.x+b.nx*b.r*lo,b.y+b.ny*b.r*lo);
      }
      for(let j=pts.length-1;j>=0;j--){
        const b=pts[j];
        p.lineTo(b.x+b.nx*b.r*hi,b.y+b.ny*b.r*hi);
      }
      p.closePath();fill(g,p,c);
    }
    const dark=cocoa?'#572719':'#d5ac79';
    const base=cocoa?'#81422e':'#f5e3bf';
    const ridge=cocoa?'#ae6847':'#fff8db';
    const glint=cocoa?'#e49667':'#fffef1';
    const lead=pts[0],end=pts[pts.length-1];
    shadow(g,'#70310585',5,1,4);
    ribbon(-1,1,dark);
    dot(g,lead.x,lead.y,lead.r,dark);
    clearShade(g);
    dot(g,lead.x,lead.y,lead.r,radial(g,lead.x-3,lead.y-4,lead.r*1.35,glint,ridge,base,dark));
    ribbon(-.89,.91,base);
    for(const k of [-.64,.05,.63]) {
      ribbon(k-.25,k+.24,ridge);
      ribbon(k-.18,k+.06,glint);
    }
    dot(g,end.x,end.y,end.r,ridge);
  }
  function pipingBag(g,x,y,tilt,pressure,cocoa,scale=1) {
    turn(g,x,y,scale,tilt,()=>{
      const w=1.04-pressure*.12;
      const c=cocoa?['#75422f','#c7977f','#a87056','#713c2f','#532d20']:
        ['#bfa889','#fffffc','#fffefa','#f4e6cd','#b09676'];
      const steel=lin(g,-17,-28,17,-28,'#515a59','#d5ded5','#fffffa','#637574','#b4c0b3','#344648');
      shadow(g,'#47200770',10,5,7);
      curve(g,'M-7 0 L-19 -57 L19 -57 L7 0 L4 -3 L0 0 L-4 -3Z',steel,'#656c61',1);
      g.scale(w,1);
      const bag='M-18 -42 Q-35 -109 -53 -143 C-69 -169 -34 -175 -17 -189 L-38 -224 L-21 -217 L-11 -233 L3 -219 L18 -232 L38 -213 L14 -189 C42 -169 65 -174 52 -135 L16 -42Z';
      curve(g,bag,lin(g,-54,-132,52,-132,...c),'#9e8d79',1);
      clearShade(g);
      curve(g,'M-11 -47 L-44 -159 L-17 -177 Q-31 -160 -24 -123Z','#ffffff5e');
      curve(g,'M5 -48 L21 -150 L6 -189 Q33 -145 12 -98Z','#7c431c2d');
      curve(g,'M-4 -182 L-21 -216 L-11 -213 L-2 -191 L7 -205 L11 -187Z','#8b592b50');
      box(g,-18,-193,37,12,5,'#c85836');
      poly(g,[[-15,-191],[16,-191]],'#ffc49a',2);
      curve(g,'M-38 -112 Q0 -98 38 -112 L33 -86 Q0 -73 -33 -86 Z','#267264');
      dot(g,0,-98,21,'#fff8e7');dot(g,0,-98,17,'#e9a221');
      for (let i=0;i<6;i++)poly(g,[[0,-98],polar(0,-98,15,i*TAU/6)],'#fff7d7',2);
      box(g,-21,-53,42,13,3,steel);
    });
  }
  function decorateButtons(g,s,q) {
    for(const btn of buttons){
      const [name,x,w]=btn;
      turn(g,x,740+(q?.btn===btn?3:0),1,0,()=>{
        const selected=name===(s.ink?'cocoa':'vanilla');
        const serve=name==='serve';
        const disabled=!s.art.length&&(serve||name==='undo');
        const c=disabled?'#918672':serve?'#fffdf3':'#274a3c';
        shadow(g,'#56260054',9,1,4);
        box(g,-w/2,-32,w,65,31,disabled?'#f1e4cc':serve?'#266d59':'#fffaeb');
        clearShade(g);
        if(selected) box(g,-w/2+2,-30,w-4,61,30,null,'#24725c',4);
        if(name==='vanilla'||name==='cocoa') {
          const cream=name==='vanilla';
          dot(g,-29,0,15,radial(g,-32,-5,21,...(cream?['#fff','#fff0cb','#b87f44']:['#bf764d','#894328','#502615'])));
          textAt(g,cream?'香草':'可可',15,0,23,c);
        } else if(serve) {
          textAt(g,'装盘',-16,0,26,c);
          arrow(g,[29,0],[54,0],c,3,8);
        } else {
          curve(g,'M-42 -3 C-23 -15 -17 8 -35 12 M-40 -11 L-44 -2 L-35 2',null,c,3);
          textAt(g,'撤销',14,0,24,c);
        }
      });
    }
  }
  function paintTart(g,s,q,portrait) {
    const done=portrait||s.served;
    g.drawImage(texture('pie',720,810,makeTart),0,0,720,810);
    decorateRim(g,q?.rim||s.rim,done);
    for(const stroke of s.art) pipeStroke(g,stroke);
    if(q?.kind==='ink') pipeStroke(g,q.path);
    if (done) return;
    if (q?.kind==='ink'||q?.kind==='edge'){
      const [x,y]=q.pos;
      pipingBag(g,x,y,q.start[0]>400?-.7:.7,q.pressure,!!s.ink,.88);
    } else if(!full(s.rim)) {
      pipingBag(g,272,203,-1.03,.35,false,.93);
    }
    if(full(s.rim)) decorateButtons(g,s,q);
  }
})();
