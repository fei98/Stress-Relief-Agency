// Three independent materials share a florist's bench. The work in progress,
// not the animation clock or active touch, is the source of each flower.
(() => {
  const {PI,abs,atan2,ceil,cos,exp,floor,hypot,max,min,round,sin,sqrt}=Math;
  const TAU=2*PI, names=['玫瑰软皂','翡翠硬皂','彩屑花模'];
  const between=(x,lo=0,hi=1)=>min(hi,max(lo,x));
  const mix=(a,b,t)=>a+(b-a)*t;
  const soft=t=>between(t)**2*(3-2*between(t));
  const polar=(a,r,x=0,y=0)=>[x+r*cos(a),y+r*sin(a)];
  const distance=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]);
  const now=()=>performance.now()/1000;
  const animations=new WeakMap();
  function motion(s,span=0) {
    if(!animations.has(s))animations.set(s,{end:0});
    const a=animations.get(s);
    if(span)a.end=max(a.end,now()+span);
    return a;
  }
  const restore=s=>animations.delete(s);
  const fresh=i=>i===0?{cuts:[],seal:false,turn:0}:
    i===1?{cuts:[],placed:[-1,-1,-1,-1]}:{chips:[],carry:[0,0],press:0,swirl:0};
  const init=()=>({at:0,jobs:[0,1,2].map(fresh),records:[null,null,null,null]});
  const done=(job,i)=>i===0?abs(job.turn)===540:
    i===1?job.placed.every(n=>n!==-1):job.press===1000;
  const progress=s=>s.jobs.map(done);
  const evidence=[0,1,2,0];
  function skill(job,b) {
    if(b===0)return job.cuts.some(([length,strokes,deviation])=>length===1000 && strokes===1 && deviation<=47);
    if(b===1)return done(job,1)&&job.cuts.filter(([w,,bias])=>w+abs(bias)<=73).length>=3;
    if(b===2)return done(job,2)&&job.chips.includes(0)&&job.chips.includes(1);
    return job.seal;
  }
  function badges(s) {
    return [...evidence.map((i,b)=>!!s.records[b]||skill(s.jobs[i],b)),progress(s).every(Boolean)];
  }
  function restart(s) {
    const i=s.at;
    // Save the actual evidence for an earned discovery, not a mutable flag.
    evidence.forEach((index,b)=>{
      if(index===i&&!s.records[b]&&skill(s.jobs[i],b))s.records[b]=s.jobs[i];
    });
    s.jobs[i]=fresh(i);
    restore(s);
  }
  function ensure(ok) { if(!ok)throw new Error('Invalid soap workshop state'); }
  function exact(o,keys) {
    ensure(o && typeof o==='object' && !Array.isArray(o) && Object.keys(o).length===keys.length &&
      keys.every(k=>Object.prototype.hasOwnProperty.call(o,k)));
  }
  function int(v,a,b) { ensure(Number.isInteger(v)&&v>=a&&v<=b);return v; }
  function list(v,n,read) {
    ensure(Array.isArray(v)&&v.length===n);
    return Array.from(v,read);
  }
  const prepared=(job,i)=>job.cuts.length===(i?4:3)&&job.cuts[job.cuts.length-1][i]===1000;
  function readJob(job,i) {
    if(i===2) {
      exact(job,['chips','carry','press','swirl']);
      ensure(Array.isArray(job.chips)&&job.chips.length<=16);
      const chips=Array.from(job.chips,n=>int(n,0,1)),carry=list(job.carry,2,n=>int(n,0,59));
      const press=int(job.press,0,1000),swirl=int(job.swirl,-100,100);
      ensure((!press||chips.length===16)&&(!swirl||press>0));
      return {chips,carry,press,swirl};
    }
    exact(job,i?['cuts','placed']:['cuts','seal','turn']);
    ensure(Array.isArray(job.cuts)&&job.cuts.length<=(i?4:3));
    const ranges=i?[[44,102],[1,1000],[-16,16]]:[[1,1000],[1,2],[0,128],[-36,36]];
    const cuts=Array.from(job.cuts,(c,j)=>{
      const cut=list(c,ranges.length,(v,b)=>int(v,...ranges[b]));
      if(j<job.cuts.length-1)ensure(cut[i]===1000);
      return cut;
    });
    if(i===0) {
      const turn=int(job.turn,-540,540);
      ensure(typeof job.seal==='boolean' && (!(turn||job.seal)||prepared({cuts},0)));
      return {cuts,seal:job.seal,turn};
    }
    const placed=list(job.placed,4,v=>int(v,-1,3)),used=placed.filter(v=>v>=0);
    ensure(new Set(used).size===used.length && (!used.length||prepared({cuts},1)));
    return {cuts,placed};
  }
  function validate(s,solved) {
    exact(s,['at','jobs','records']);
    const at=int(s.at,0,2),jobs=list(s.jobs,3,readJob);
    const records=list(s.records,4,(o,b)=>{
      if(o===null)return null;
      const copy=readJob(o,evidence[b]);ensure(skill(copy,b));return copy;
    });
    const out={at,jobs,records};
    ensure(typeof solved==='boolean'&&(!solved||progress(out).filter(Boolean).length>=2));
    return out;
  }

  const tabX=i=>132+228*i;
  const tabAt=([x,y])=>y>=11&&y<=110?[0,1,2].findIndex(i=>abs(x-tabX(i))<109):-1;
  const flower=[360,397],stamp=[557,184];
  const flakeSeat=i=>[132+152*i,682];
  const socket=i=>polar(i*PI/2-PI/2,131,...flower);
  const crumbX=i=>232+i*256;
  const slope=(lane,t)=>[.0,-11,9][lane]*sin(t*TAU);
  const pathY=(lane,t)=>264+98*lane+slope(lane,t);
  const pathX=(lane,t)=>lane===1?579-438*t:141+438*t;
  const guidePin=(lane,t)=>[pathX(lane,t),pathY(lane,t)];
  function cutting(j,i) {
    const n=j.cuts.filter(v=>v[i]===1000).length,row=j.cuts[n];
    const edge=i?615-j.cuts.slice(0,n).reduce((sum,v)=>sum+v[0],0):0;
    return {n,edge,row,base:(row?.[i]||0)/1000};
  }
  function guide(s) {
    const k=s.at,j=s.jobs[k];
    if(done(j,k))return [
      ['玫瑰皂卷好了','薄荷莲盛开了','小雏菊脱模了'][k],
      !k&&!j.seal?'还可以把右上角的贝壳印拖到花心':'可换一块继续，或重做这一朵',
      '三块皂可以随时切换。重做只会重置当前这块，之前发现的技巧会保留。',
      !k&&!j.seal?'将右上角小皂片的贝壳印移到花的中心。':'选择另一块皂，或欣赏自己的作品。'
    ];
    if(!k) {
      if(prepared(j,0))return [j.turn?(j.turn>0?'顺时针':'逆时针')+'沿花托继续盘花':'沿着花托绕圈，盘起皂卷',
        !j.seal?'右上角的贝壳印也能放进花心':'顺着圆圈继续绕 · '+floor(abs(j.turn)/5.4)+'%',
        '从花托边缘绕着中心转，松手后沿原来的方向继续。皂上的贝壳印也能取下来。',
        '先把右上角贝壳印拖进花心。在外圈按住，顺时针或逆时针绕一圈半。中途松手后沿原方向继续。'];
      const {n}=cutting(j,0);
      return ['握住刨刀，向'+(n===1?'左':'右')+'刨出皂卷',
        '已刨 '+n+' / 3 卷 · 贴着细线拉出长卷',
        '让刀刃掠过皂面，向上偏会更薄，向下压会刨得更厚。较大的偏角会把长卷分成小瓣。',
        '握着铜刨刀沿凹槽一直拉到对面。上排向右，中排向左，下排向右。贴近细线拉出一条完整长卷。'];
    }
    if(k===1) {
      if(prepared(j,1))return ['把薄皂片插进花托',
        '已插 '+j.placed.filter(i=>i>=0).length+' / 4 片 · 粗细和朝向由你搭配',
        '花托周围有四个空位。皂片卡进铜夹就会弯成花瓣，还能拖动换位。',
        '把下方四片分别拖到花心的上、右、下、左四个空位。'];
      const {n}=cutting(j,1);
      return ['从皂面上沿向下切',
        '切好 '+n+' / 4 片 · 靠右沿的金线最薄',
        '手指从上沿落刀。越靠近右边缘，切出的皂片越薄，越能透光。斜切会让一端厚一些。',
        '找到右边起第一道金色短线，按住沿它向下拖过整块硬皂，切满四片。'];
    }
    if(j.chips.length<16)return ['按住彩皂，在刨板上来回擦',
      '已收 '+j.chips.length+' / 16 份 · 换色能做出双色花心',
      '短行程也能留下细屑。先刨一种颜色，再换另一种，先后顺序会留在皂花里。',
      '先在左半边按住粉皂，上下来回一趟。再换右半边的绿皂来回擦，直到花模铺满。'];
    return ['握住木柄，向下压实花模','压花 '+floor(j.press/10)+'% · 偏向两侧可调整纹路',
      '慢慢推动压杆，细屑会从花心向外铺。左右偏转手柄可以改变纹路的方向。',
      '从木柄中央按下，向下拖到花模中心。松手后还可以从当前高度继续。'];
  }
  function down(s,p) {
    const tab=tabAt(p);
    if(tab!==-1)return {kind:'tab',tab};
    const k=s.at,j=s.jobs[k];
    if(!k&&prepared(j,0)&&!j.seal&&distance(p,stamp)<76)return {kind:'stamp'};
    if(done(j,k))return null;
    if(k!==2&&!prepared(j,k)) {
      const c=cutting(j,k);
      if(!k) {
        const [x,y]=guidePin(c.n,c.base);
        if(abs(p[0]-x)>108||abs(p[1]-y)>83){note('先握住刨刀的木柄');return null;}
        return {...c,kind:'shave',t:c.base,lean:0,deviation:0,sound:-1};
      }
      const width=c.row?c.row[0]:between(round(c.edge-p[0]),44,102);
      if(abs(p[0]-(c.edge-width))>74 || abs(p[1]-(221+c.base*290))>92) {
        note('从右侧金线的上沿开始下刀');return null;
      }
      return {...c,kind:'cut',width,t:c.base,bias:c.row?.[2]||0,sound:-1};
    }
    if(k===0) {
      const r=distance(p,flower);
      if(r<60||r>253){note('按着花托边缘，绕圈盘花');return null;}
      return {kind:'roll',angle:atan2(p[1]-flower[1],p[0]-flower[0]),degrees:j.turn,sound:-1};
    }
    if(k===1) {
      const id=j.placed.findIndex((slot,n)=>distance(p,slot===-1?flakeSeat(n):socket(slot))<(slot===-1?86:90));
      if(id===-1){note('拖动皂片，放进空花托');return null;}
      return {kind:'arrange',id};
    }
    if(j.chips.length<16) {
      const i=p[0]>=360?1:0;
      if(abs(p[0]-crumbX(i))>132 || p[1]<123 || p[1]>476){note('握住左边或右边的皂块');return null;}
      return {kind:'grate',i,travel:j.carry[i],chips:j.chips.slice(),noise:-1};
    }
    if(abs(p[0]-360)>219 || abs(p[1]-(222+j.press*.313))>91) {
      note('抓住横向木柄慢慢压下');return null;
    }
    return {kind:'press',t:j.press,swirl:j.swirl};
  }
  function tap(s,q,p) {
    if(q.kind!=='tab')return false;
    if(q.tab===tabAt(p)&&q.tab!==s.at) {
      s.at=q.tab;restore(s);beep('tick');
    }
    return true;
  }
  function sound(q,kind,gap) {
    const t=now();
    if(t-q.sound>=gap){beep(kind);q.sound=t;}
  }
  function move(s,q,p) {
    const j=s.jobs[s.at],dx=p[0]-q.start[0],dy=p[1]-q.start[1];
    if(q.kind==='shave'){
      const distance=dx*(q.n===1?-1:1);
      const t=between(q.base+distance/438);
      q.lean=between(dy+slope(q.n,q.base)-slope(q.n,t),-128,128);
      if(t>q.t){
        q.deviation=max(q.deviation,abs(q.lean));
        q.t=t;sound(q,'shave',.089);
      }
    } else if(q.kind==='cut'){
      const t=between(q.base+dy/290);
      if(t>q.t){
        q.bias=between(round((q.row?.[2]||0)-dx*.4),-16,16);
        if(q.t===q.base)beep('cut');
        q.t=t;sound(q,'shave',.17);
      }
    } else if(q.kind==='roll'){
      const a=atan2(p[1]-flower[1],p[0]-flower[0]);
      const delta=atan2(sin(a-q.angle),cos(a-q.angle))*180/PI;
      q.angle=a;
      const radius=distance(p,flower);
      if(radius<60||radius>257||abs(delta)>83)return;
      const sign=abs(q.degrees)>8?Math.sign(q.degrees):Math.sign(delta);
      if(sign*delta>0) {
        q.degrees=between(q.degrees+delta,-540,540);
        sound(q,'shave',.21);
      }
    } else if(q.kind==='grate'){
      const h=abs(between(p[1],141,462)-between(q.prev[1],141,462));
      if(h<.2||q.chips.length===16)return;
      q.travel+=h;
      const t=now();
      if(t-q.noise>.108){beep('shave');q.noise=t;}
      while(q.travel>=60&&q.chips.length<16){
        q.travel-=60;
        const a=motion(s,.46);
        if(!a.falls)a.falls=[];
        a.falls[q.chips.length]=t;
        q.chips.push(q.i);
      }
    } else if(q.kind==='press'){
      const t=between(round(j.press+dy/.313),0,1000);
      if(t>q.t){
        if(floor(t/200)>floor(q.t/200))beep('tick');
        q.t=t;q.swirl=between(round(j.swirl+dx*.74),-100,100);
      }
    }
  }
  function up(s,q,p) {
    if(tap(s,q,p))return;
    const k=s.at,j=s.jobs[k],before=done(j,k);
    if(q.kind==='shave'||q.kind==='cut') {
      const span=q.t>=.948?1000:round(q.t*1000);
      if(span<=round(q.base*1000)+6){note(k?'向下切过皂面':'沿刨刀箭头的方向拖');return;}
      j.cuts[q.n]=!k?[span,q.base?2:1,max(q.row?.[2]||0,round(q.deviation)),between(round(q.lean),-36,36)]:
        [q.width,span,q.bias];
      if(span===1000) {
        beep(k?'glass':'snap');
        motion(s,.67).shaving={n:q.n,t:now()};
      }
    } else if(q.kind==='stamp'){
      if(distance(p,flower)>133){note('把贝壳印拖到花心');return;}
      j.seal=true;beep('spark');note('发现纪念物 · 贝壳皂印');
    } else if(q.kind==='roll') {
      if(abs(q.degrees)<abs(j.turn)+3){note(j.turn?(j.turn>0?'顺时针':'逆时针')+'绕着花托转':'沿花托外圈继续绕');return;}
      j.turn=abs(q.degrees)>=525?Math.sign(q.degrees)*540:round(q.degrees);
    } else if(q.kind==='arrange'){
      const hole=[0,1,2,3].findIndex(i=>distance(p,socket(i))<104);
      if(hole===-1){note('把薄片插进金边的空位');return;}
      const other=j.placed.indexOf(hole);
      if(other===q.id)return;
      if(other!==-1)j.placed[other]=j.placed[q.id];
      j.placed[q.id]=hole;beep('glass');
      motion(s,.46).bloom={t:now(),id:q.id};
    } else if(q.kind==='grate'){
      if(q.chips.length===j.chips.length&&q.travel<=j.carry[q.i])return;
      const filled=q.chips.length===16;
      j.carry[q.i]=filled?0:floor(q.travel);
      j.chips=q.chips;
      if(filled)beep('snap');
    } else if(q.kind==='press') {
      if(q.t<=j.press)return;
      j.press=q.t>=946?1000:q.t;
      j.swirl=q.swirl;
    } else return;
    moveCount();
    if(!before&&done(j,k)){
      motion(s,1.1).finish=now();
      beep('collect');
    }
  }
  GAMES.soap={init,progress,validate,badges,restart,restore,guide,down,move,up,tap,draw,portrait,
    live:s=>(animations.get(s)?.end||0)>now()};
  // Statically textured stock is shared by the moving blade and loose shavings.
  const cache=new Map();
  function sprite(key,w,h,draw,k=1.35) {
    if(!cache.has(key))cache.set(key,surface(round(w*k),round(h*k),(g,a,b)=>{
      g.scale(a/w,b/h);draw(g);
    }));
    return cache.get(key);
  }
  function shadow(g,c,b=10,x=3,y=7) {
    g.shadowColor=c;g.shadowBlur=b;g.shadowOffsetX=x;g.shadowOffsetY=y;
  }
  function fill(g,p,c,line,w=1) {
    if(c){g.fillStyle=c;g.fill(p);}
    if(line){g.strokeStyle=line;g.lineWidth=w;g.stroke(p);}
  }
  function shape(g,d,c,line,w) {fill(g,new Path2D(d),c,line,w);}
  function brass(g,x,y,x2,y2) {
    return lin(g,x,y,x2,y2,'#7d411f','#df9050','#ffe2a1','#b5692c','#ffce82','#f7bd69','#874c25');
  }
  const metal=(g,x,y,x2,y2)=>lin(g,x,y,x2,y2,'#506468','#b0bec0','#fffdf4','#acbaba','#51656a','#dde3db','#66797a');
  function pebble(g,x,y,r) {
    dot(g,x,y,r,radial(g,x-1,y-2,r*1.35,'#fff4b6','#feb453','#91451c'));
    poly(g,[[x-r*.61,y+1],[x+r*.61,y-1]],'#703a1c',1.6);
  }
  function leaf(g,x,y,k,a) {
    turn(g,x,y,k,a,()=>{
      const path=new Path2D('M0 0 Q-99 -82 3 -182 C20 -125 90 -89 0 0Z');
      shadow(g,'#122f1e67',12,4,6);
      fill(g,path,lin(g,-39,-125,39,-92,'#244b3c','#648761','#b5c473','#679266','#1f5041'));
      clearShade(g);
      g.clip(path);
      shape(g,'M0 0 Q-12 -85 3 -179',null,'#c6d587',3.5);
      for(let i=0;i<12;i++)for(const side of [-1,1]) {
        const yy=-12*i;
        g.beginPath();g.moveTo(-4,yy);g.quadraticCurveTo(25*side,yy-20,48*side,yy-61);
        g.strokeStyle=i%2?'#dcf2a668':'#2c502d5e';g.lineWidth=1.8;g.stroke();
      }
      paperGrain(g,-60,-183,120,184,.28);
    });
  }
  function shell(g,x,y,r=1) {
    turn(g,x,y,r,0,()=>{
      shadow(g,'#6926106e',6,3,5);
      for(let j=-3;j<=3;j++){
        turn(g,0,24,1,j*.314,()=>{
          oval(g,0,-26,11,31,lin(g,-11,0,11,0,'#ae5b23','#ffe194','#fff2b8','#c7832b','#8d5522'));
          clearShade(g);
          poly(g,[[0,-49],[0,-12]],'#fff3bc83',2);
        });
        clearShade(g);
      }
      box(g,-16,19,32,11,5,brass(g,-17,0,17,0));dot(g,0,15,8,'#fff7d7');
    });
  }
  function tabs(g,s) {
    const flags=progress(s);
    for(let i=0;i<3;i++)turn(g,tabX(i),61,1,0,()=>{
      const selected=s.at===i;
      shadow(g,'#3b27104f',9,1,5);
      box(g,-106,-39,212,78,39,selected?'#205a4d':'#fff7de');clearShade(g);
      if(selected)box(g,-101,-34,202,68,34,null,'#ebffdfa1',1.3);
      const hue=['#ec7790','#4ca892','#edb041'][i];
      dot(g,-72,0,23,selected?'#ffffff29':'#8d67472c');
      if(flags[i]) {
        dot(g,-72,0,21,selected?'#e7f6cf':'#256552');
        poly(g,[[-82,0],[-74,8],[-61,-8]],selected?'#245648':'#fff',5);
      }else{
        for(let j=0;j<6;j++) {
          const a=j*TAU/6;
          oval(g,...polar(a,11,-72,0),10,7,hue,a);
        }
        dot(g,-72,0,7,'#ffecaa');
      }
      textAt(g,names[i],19,1,27,selected?'#fffaea':'#23483c',720);
    });
  }
  function plate(g) {
    shadow(g,'#4d240e61',21,5,13);
    box(g,52,162,616,419,97,'#9e7f5b');clearShade(g);
    box(g,50,152,620,420,96,lin(g,66,157,571,588,'#ffffff','#d2cec0','#fbf9eb','#d3c39c'));
    box(g,58,160,604,404,88,null,'#527d71',3);
    box(g,64,166,592,392,84,null,'#cf9b4b',1.8);
    box(g,76,178,568,368,72,lin(g,90,180,290,516,'#a1a899','#e7e0c8','#fff9df'),'#f9f9e8',2);
    for(let i=0;i<7;i++){
      box(g,157+i*66,214,10,302,5,'#b4b086');
      box(g,157+i*66,213,9,299,4,'#fffce1');
    }
  }
  function stool(g) {
    g.drawImage(sprite('plate',720,610,plate),0,0,720,610);
  }
  function barTexture(g,jade) {
    const r=rngFrom(jade?1509:659);
    const glaze=jade?['#b7f5d5','#69c8b7','#25a499','#21666f']:['#ffe0cb','#ff9e9e','#ea6177','#b43651'];
    box(g,0,0,540,290,15,lin(g,0,0,440,339,...glaze));
    g.save();
    g.beginPath();g.roundRect(0,0,540,290,15);g.clip();
    for(let j=0;j<22;j++){
      const x=-126+r()*699,y=r()*325;
      turn(g,x,y,.5+r(),-.6+r()*.4,()=>{
        const p=new Path2D('M-134 -41 C-51 -32 -30 42 42 4 S172 -20 195 39 Q102 -34 53 5 C-56 58 -32 -13 -134 -41Z');
        fill(g,p,j%3?'#fff8d83a':jade?'#00535649':'#a4385b40');
        g.translate(0,10);g.scale(1,.72);
        fill(g,p,null,'#ffffff2f',1.5);
      });
    }
    if(jade) {
      for(let i=0;i<21;i++) {
        const x=r()*538,y=r()*290;
        g.globalAlpha=.25;
        leaf(g,x,y,.13+.18*r(),r()*TAU);
        g.globalAlpha=1;
      }
    }
    for(let i=0;i<1320;i++){
      const x=540*r(),y=290*r(),d=.36+r()**4*(jade?3.7:1.9);
      dot(g,x,y,d,jade?'#18584542':'#8d282d25');
      dot(g,x-.54,y+.63,d*.74,'#fffae473');
    }
    box(g,0,0,540,290,0,lin(g,0,0,542,0,'#fff8eb5b','#ffffff03','#fff2cc21','#ffffff09','#ffffff00','#92341620'));
    paperGrain(g,0,0,540,290,jade?.17:.33);
    g.restore();
  }
  function stock(g,x,y,w,h,jade=false) {
    const size=jade?18:42;
    shadow(g,'#673b2572',18,7,10);
    box(g,x,y+13,w,h+18,size,jade?'#256554':'#963d40');
    clearShade(g);
    box(g,x,y,w,h+26,size,lin(g,x,y+h-18,x,y+h+28,
      ...(jade?['#afeddf','#44ae99','#0a766a','#479888']:['#ffc2a9','#ec6772','#bb3943','#df6161'])));
    g.save();
    g.beginPath();g.roundRect(x,y,w,h,size);g.clip();
    const base=sprite(jade?'green':'pink',540,290,t=>barTexture(t,jade));
    g.drawImage(base,x,y,540,h);
    g.restore();
    box(g,x,y,w,h,size,null,lin(g,x,y,x+w,y+h,'#fff9d6','#ffffff82','#d19b654c','#75241b69'),4);
    box(g,x+9,y+9,w-18,h-18,size*.76,null,'#fffce463',3);
    poly(g,[[x+size,y+6],[x+w-size,y+6]],'#fffce6b3',2.7);
    if(jade) {
      const edge=x+w;
      box(g,edge-23,y+16,22,h-25,6,lin(g,edge-24,y,edge,y,'#ffffff0f','#e4fff8a1','#1a676363'));
      poly(g,[[edge-9,y+17],[edge-9,y+h-4]],'#ffffdcbf',3.3);
    }
  }
  function wood(g,x,y,w,h) {
    box(g,x,y,w,h,h*.42,lin(g,x,y,x,y+h,'#784121','#d58e4b','#ffbc6d','#c57434','#713e20'),'#743512',1.8);
    for(let i=0;i<7;i++){
      g.beginPath();
      for(let j=0;j<17;j++){
        const u=j/16;
        g.lineTo(x+10+(w-20)*u,y+h*(.17+i*.112)+sin(u*8+i)*2.1);
      }
      g.strokeStyle=i%2?'#5c321b45':'#ffdb8a57';g.lineWidth=1.6;g.stroke();
    }
  }
  // An archimedean curl with the cross-section and the exposed outer wall
  // shaded separately. More blade tilt changes the pitch and radius.
  function curl(g,x,y,r,thick=0,angle=0,notch=false) {
    turn(g,x,y,r/50,angle,()=>{
      shadow(g,'#6723285a',10,3,7);
      const width=40+thick*.24;
      const pink=lin(g,-50,0,50,0,'#92263e','#f87782','#ffd0b8','#f7939d','#c44160','#f76f80');
      oval(g,0,width*.5,50,28,pink);clearShade(g);
      box(g,-50,-width*.5,100,width,0,pink);
      for(let n=0;n<7;n++) {
        const y=(n/6-.5)*width;
        g.beginPath();g.moveTo(-50,y);g.bezierCurveTo(-50,y+35,50,y+35,50,y);
        g.lineWidth=.8;g.strokeStyle=n%2?'#aa28442e':'#fff2bf4d';g.stroke();
      }
      oval(g,0,-width*.5,50,29,'#90283b');
      const rounds=2.73-thick*.017;
      const band=[];
      for(let i=0;i<=104;i++) {
        const t=i/104,a=TAU*rounds*(1-t)-.31;
        band.push([cos(a)*(5+44*t),-.5*width+sin(a)*(3+25*t)]);
      }
      poly(g,band,'#571d36c4',9.7);
      poly(g,band,lin(g,-47,0,46,0,'#e8526a','#ffd1b7','#ff899a'),8);
      poly(g,band.map(([x,y])=>[x,y-2]),'#ffe6d5ce',2.5);
      const t=band[band.length-1];
      poly(g,[t,[t[0]+1,t[1]+width]],'#ffc5b9',4);
      if(notch) {
        for(const x of [-35,-9,25])poly(g,[[x,8],[x-5,20],[x+4,36]],'#8d36415e',2.5);
      }
    });
  }
  function plane(g,x,y,dir,lean,progress) {
    turn(g,x,y,1,0,()=>{
      g.scale(dir,1);g.rotate(lean*.0048);
      shadow(g,'#56191378',10,2,10);
      box(g,-13,-51,27,102,6,metal(g,-11,0,15,0),'#6d4933',2);clearShade(g);
      box(g,-5,-48,14,96,4,brass(g,-4,0,10,0));
      for(const side of [-1,1]) {
        poly(g,[[-7,side*46],[-46,side*45],[-67,side*10]],'#543018',16);
        poly(g,[[-7,side*44],[-46,side*43],[-67,side*8]],'#dfa25b',10);
        pebble(g,-8,side*44,6);
      }
      turn(g,-58,-1,1,-PI/2,()=>wood(g,-54,-18,108,36));
      arrow(g,[-64,0],[-28,0],'#fff6bb',5,10);
      if(progress>.014) {
        const length=8+33*sqrt(progress);
        shape(g,'M-4 -35 Q-41 -68 -47 -26 L-47 20 Q-28 3 -1 31Z',
          lin(g,-52,0,0,0,'#b83151','#ffbdb4','#ffe0c4','#dc5268'));
        curl(g,-25,-34,length,lean*.34,-.14);
      }
    });
  }
  function looseRibbon(g,x,y,cut,scale=1) {
    const broken=cut[2]>47;
    if(!broken)curl(g,x,y,48*scale,cut[3],cut[3]*.005);
    else {
      curl(g,x-19,y-9,31*scale,cut[3],-.37,true);
      curl(g,x+21,y+15,29*scale,-cut[3],.29,true);
    }
  }
  function roseWork(g,j,q,a,t) {
    stool(g);stock(g,103,214,514,292);
    const {n,base}=cutting(j,0);
    for(let k=0;k<3;k++) {
      const portion=k<n?1:k===n && q?.kind==='shave'?q.t:k===n?base:0;
      const y=pathY(k,0),left=pathX(k,0),right=pathX(k,portion),lo=min(left,right),hi=max(left,right);
      g.save();g.setLineDash([10,11]);
      poly(g,Array.from({length:34},(_,i)=>guidePin(k,i/33)),'#fff7ccbe',2.9);
      g.restore();
      if(portion>0){
        const x=lo-5,w=hi-lo+10;
        const p=new Path2D();p.roundRect(x,y-37,w,74,14);
        fill(g,p,lin(g,x,y-37,x,y+37,'#ba4559','#f0928d','#ffcfad','#fac4a6','#ffd0b1','#f59589'));
        g.save();g.clip(p);
        for(let b=-4;b<5;b++){
          const v=y+7*b;
          poly(g,[[x,v],[x+w*.34,v+sin(b)*1.5],[x+w,v]],b%2?'#ffefe440':'#cd5a5825',2.5);
        }
        if(k===2 && hi>463)shell(g,507,y,.93);
        paperGrain(g,x,y-37,w,74,.42);
        g.restore();
      }
      if(k<n&&(reduced||a.shaving?.n!==k||t-a.shaving.t>=.5))looseRibbon(g,174+186*k,674,j.cuts[k]);
    }
    if(n<3) {
      const p=q?.kind==='shave'?q.t:base;
      const z=q?.lean||0;
      const [x,y]=guidePin(n,p);
      plane(g,x,y+z*.28,n===1?-1:1,z,p);
    }
    if(a.shaving&&!reduced&&t-a.shaving.t<.5&&n<3) {
      const k=a.shaving.n,f=soft((t-a.shaving.t)/.5);
      const [x,y]=guidePin(k,1);
      looseRibbon(g,mix(x,174+k*186,f),mix(y,674,f)-sin(PI*f)*101,j.cuts[k],.85+.15*f);
    }
  }
  function knife(g,x,y,bias) {
    turn(g,x,y,1,bias*.004,()=>{
      shadow(g,'#163a2f80',12,3,7);
      shape(g,'M-50 -35 L42 -35 L58 -16 L14 8 L-70 8 L-79 -15 Z',metal(g,0,-35,0,8),'#495651',2);
      clearShade(g);
      poly(g,[[-67,6],[14,6],[56,-16]],'#fff9df',3);
      wood(g,-168,-55,155,43);
      box(g,-29,-54,22,41,5,brass(g,-30,0,-6,0));
      for(const u of [-151,-51])pebble(g,u,-32,5);
      poly(g,[[0,-31],[0,7]],'#ffd85a',4);
      poly(g,[[-8,-27],[0,-14],[8,-27]],'#923d1f');
    });
  }
  function thinSlice(g,x,y,cut,k=1,angle=0) {
    const w=cut[0],dx=cut[2];
    turn(g,x,y,k,angle,()=>{
      const p=new Path2D();
      p.moveTo(-w/2+dx/2,-69);p.lineTo(w/2-dx/2,-69);
      p.quadraticCurveTo(w/2+13,-2,w/2+dx/2,65);p.lineTo(-w/2-dx/2,65);
      p.quadraticCurveTo(-w/2+12,0,-w/2+dx/2,-69);
      shadow(g,'#18453768',9,5,7);
      const transparent=w+abs(dx)<=73;
      fill(g,p,lin(g,-w*.5,-40,w*.5,54,...(transparent?
        ['#269484cc','#94ead5ab','#e3fee1b7','#62cfb69f','#2ca197ce']:
        ['#136b69','#4bba98','#98dbb0','#39a591','#1d7066'])),'#21675c',2);
      clearShade(g);
      g.clip(p);
      g.save();g.globalAlpha*=transparent?.34:.78;
      g.drawImage(sprite('green',540,290,t=>barTexture(t,true)),126,0,152,262,-65,-92,152,179);
      g.restore();
      if(transparent)box(g,-70,-74,140,148,1,'#e4fff24f');
      for(let a=0;a<5;a++)
        poly(g,[[-58+13*a,69],[-19+13*a,18],[46+13*a,-65]],'#ffffef70',a===1?9:1);
      fill(g,p,null,'#fffacaab',4);
    });
  }
  function jadeWork(g,j,q) {
    stool(g);
    const {base,n,row,edge}=cutting(j,1);
    stock(g,94,213,edge-94,296,true);
    const pos=q?.kind==='cut'?q.t:base;
    const width=q?.width||row?.[0]||58,bias=q?.bias||row?.[2]||0;
    const x=edge-width;
    if(pos>.005) {
      const b=x-bias*pos;
      poly(g,[[x,217],[b,221+290*pos]],'#085859',6);
      poly(g,[[x-3,219],[b-3,221+290*pos]],'#fefff5dc',2);
      g.save();g.beginPath();
      g.rect(b-26,200,width+84,pos*299);g.clip();
      g.globalAlpha=.5;
      thinSlice(g,edge-width*.5+14*pos,350,[width,0,bias],1.85,.074*pos);g.restore();
    }
    g.save();g.setLineDash([11,9]);
    poly(g,[[x-bias*pos,221+290*pos],[x-bias,509]],'#fff3a7',3.6);g.restore();
    for(const w of [44,58,76,92]) {
      poly(g,[[edge-w,511],[edge-w,w===58?536:528]],w===58?'#ffd74d':'#fcffe0',w===58?5:2);
    }
    knife(g,x-bias*pos,221+290*pos,bias);
    for(let i=0;i<n;i++)thinSlice(g,...flakeSeat(i),j.cuts[i],1,-.1+i*.055);
  }
  function roundDish(g,x,y,r) {
    turn(g,x,y,r/234,0,()=>{
      shadow(g,'#63301367',18,4,13);
      dot(g,0,8,233,'#98785b');clearShade(g);
      dot(g,0,0,234,lin(g,-141,-176,185,145,'#fef2db','#fffeef','#f1e5c9','#f9edd0','#c19e73'));
      ring(g,0,0,228,'#265d52',4);ring(g,0,0,213,'#c38638',2);
      for(let j=0;j<36;j++)dot(g,...polar(TAU*j/36,220),2.6,'#be973a');
      dot(g,0,0,207,radial(g,14,28,236,'#fff5dc','#fef7db','#f3e5ca','#d2bf96','#f5f2de'));
    });
  }
  function petalsBackdrop(g) {
    for(let j=0;j<6;j++) {
      const a=TAU*j/6+.086;
      leaf(g,36*cos(a),36*sin(a),.85+.1*cos(a*4),a+PI/2+.16);
    }
    dot(g,0,0,65,radial(g,-16,-24,77,'#8baf65','#556d44','#284838'));
    ring(g,0,0,53,'#d9b35a',7);
    pebble(g,0,0,33);
  }
  function rose(g,j,turns=j.turn) {
    const v=abs(turns)/540;
    if(v>0) {
      const sign=Math.sign(turns);
      g.save();g.scale(sign,1);
      const bands=[8,7,6,5,4,3];
      for(let n=0;n<bands.length;n++) {
        const band=bands[n],ribbon=j.cuts[2-floor(n/2)];
        const fraction=between(v*6-(5-n));
        const r=(166-25*n)*(1+ribbon[3]*.0015);
        if(!fraction)continue;
        for(let b=0;b<band;b++) {
          const f=between(fraction*band-b);
          if(!f)continue;
          const radius=r*(1+.041*sin(b*9+n)+.094*(f-1));
          const angle=(b+.49*(n%2)+.047*n)*TAU/band+ribbon[3]*.002;
          const w=radius*.96*sin(PI/band);
          turn(g,0,0,1,angle,()=>{
            const curl=ribbon[2]>47?12:2;
            g.scale(.55+.45*f,.56+.44*f);
            const p=new Path2D();
            p.moveTo(-w,-radius*.55);
            p.bezierCurveTo(-w*1.38,-.86*radius,-w*.6,-radius*1.17,-w*.17,-radius);
            p.quadraticCurveTo(w*.2,-radius+curl,w*.66,-radius*.94);
            p.bezierCurveTo(w*1.08,-radius*.9,w*1.14,-radius*.65,w*.75,-radius*.44);
            p.lineTo(0,-radius*.1);p.closePath();
            shadow(g,'#54112f80',7,1,5);
            const c=lin(g,-w*.37,-radius,w*.49,-radius*.38,'#ffc9b0','#fd8b94','#e65972','#ba3253','#802038');
            fill(g,p,c,'#ac294371',1.7);clearShade(g);
            g.clip(p);
            oval(g,-w*.15,-radius*.67,w*1.32,radius*.355,radial(g,-w*.14,-radius*.56,w*1.51,
              '#6a1536c9','#af183882','#fd8194a6','#ffd4b9'),-.15);
            g.beginPath();g.moveTo(-w*.96,-radius*.52);
            g.bezierCurveTo(-w*.61,-radius*.91,w*.1,-radius*.94,w*.9,-radius*.79);
            g.strokeStyle='#ffbcab9e';g.lineWidth=max(1,radius*.035);g.stroke();
            fill(g,p,null,'#ffe1c5b3',max(2,radius*.05));
          });
        }
      }
      if(v>.08)curl(g,0,-4,24,0,-.35);
      g.restore();
    }
    if(j.seal)shell(g,0,-3,.8);
  }
  function stampPlaque(g,x,y) {
    turn(g,x,y,1,.16,()=>{
      shadow(g,'#75282e61',8,2,4);
      box(g,-77,-51,154,106,26,'#a83950');clearShade(g);
      box(g,-77,-57,154,105,26,lin(g,-45,-60,38,48,'#ffcfb2','#ff99a0','#ec6b7a'));
      box(g,-70,-49,140,89,21,null,'#ffddd5c9',3);shell(g,0,-3,1.01);
    });
  }
  function roseBed(g,j,q) {
    roundDish(g,...flower,230);
    const turns=q?.kind==='roll'?q.degrees:j.turn;
    const v=abs(turns)/540;
    turn(g,...flower,1,0,()=>{
      petalsBackdrop(g);
      rose(g,j,turns);
      if(v<1) {
        g.setLineDash([9,10]);ring(g,0,0,175,'#79501bce',3);g.setLineDash([]);
        const a=turns*PI/180;
        g.save();if(turns<0)g.scale(-1,1);
        ring(g,0,0,175,'#ffc956',6,-PI/2,-PI/2+v*TAU);
        if(!turns) {
          ring(g,0,0,175,'#4b8062',10,PI*1.53,PI*1.87);
          arrow(g,polar(PI*1.84,175),polar(PI*1.9,175),'#4b8062',7,17);
        }else {
          const tip=-PI/2+v*TAU;
          arrow(g,polar(tip-.16,175),polar(tip+.035,175),'#23584e',5,15);
        }
        g.restore();
        if(q?.kind==='roll'){
          const [x,y]=polar(q.angle,175);
          curl(g,x,y,28,0,a);
        }
      }
    });
    if(!j.seal&&q?.kind!=='stamp')stampPlaque(g,...stamp);
    if(q?.kind==='stamp')shell(g,...q.pos,1.04);
    for(let i=0;i<3;i++) {
      const size=between(i+1-3*v);
      if(size>0)looseRibbon(g,165+195*i,686,j.cuts[i],size);
    }
  }
  function lotusPetal(g,cut,angle,scale,index) {
    const [width,,bias]=cut,t=between((width+abs(bias)-44)/69);
    turn(g,0,0,scale,angle+bias*.005,()=>{
      g.scale(.82+.25*t,1.03-.07*t);
      const p=new Path2D('M0 0 C-100 -52 -78 -129 0 -187 Q88 -116 53 -56 Q40 -24 0 0Z');
      shadow(g,'#20382d70',10,4,6);
      const shade=t>.42?['#d2f7c7','#77d4ac','#289682','#0c534d','#256958']:
        ['#e4ffe7e3','#8ae6c5c2','#49bfaccf','#2c9186ca','#275f54e8'];
      fill(g,p,lin(g,-42,-166,25,-24,...shade),'#1a7764',2.6);clearShade(g);
      g.clip(p);
      const tex=sprite('green',540,290,c=>barTexture(c,true));
      g.save();g.globalAlpha=.17+t*.22;
      g.drawImage(tex,index*104,0,160,285,-80,-194,160,220);g.restore();
      shape(g,'M0 -187 Q-28 -85 0 -4 C-8 -100 34 -119 0 -187Z',
        lin(g,-4,-177,0,-26,'#f0ffdfb3','#95ead8bb','#174c4459'));
      shape(g,'M-9 -159 Q-70 -91 -11 -32',null,'#d9ffe2a5',4);
      shape(g,'M12 -171 Q38 -121 14 -78',null,'#15594769',3.5);
      for(let i=0;i<7;i++){
        const y=-54-i*16;
        poly(g,[[0,y],[-14,y-10],[-72,y-49]],'#ffffff4e',1.5);
        poly(g,[[0,y],[15,y-9],[72,y-35]],'#04443437',1.5);
      }
      fill(g,p,null,'#eaffc9bc',6);
    });
  }
  function pollen(g,r=1) {
    turn(g,0,0,r,0,()=>{
      shadow(g,'#5d310e70',10,2,5);
      dot(g,0,0,39,radial(g,-8,-6,48,'#ffffca','#ffda68','#d88925','#8d4d22'));clearShade(g);
      for(let i=0;i<32;i++){
        const [x,y]=polar(i*2.399,6*sqrt(i));
        dot(g,x,y,5.9,radial(g,x-2,y-2,8,'#ffffec','#ffe68a','#d3822b'));
      }
    });
  }
  function lotus(g,j,active=-1,animation=null,t=0) {
    for(let i=0;i<4;i++) {
      const slot=j.placed[i];
      if(slot===-1||active===i)continue;
      const f=animation?.id===i&&!reduced?soft((t-animation.t)/.39):1;
      lotusPetal(g,j.cuts[i],slot*PI/2,.72+.28*f,i);
      lotusPetal(g,j.cuts[i],(slot+.5)*PI/2,.57+.18*f,i);
    }
    if(done(j,1))pollen(g);
  }
  function jadeBed(g,j,q,a,t) {
    roundDish(g,...flower,234);
    turn(g,...flower,1,0,()=>{
      petalsBackdrop(g);
      for(let i=0;i<4;i++){
        if(j.placed.includes(i))continue;
        turn(g,0,0,1,i*PI/2,()=>{
          g.setLineDash([9,6]);
          shape(g,'M0 -24 Q-88 -90 0 -186 Q88 -96 0 -24Z','#473b1c42','#ffdd83',4);
          g.setLineDash([]);
          arrow(g,[0,-158],[0,-109],'#ffedb5',4,11);
        });
      }
      lotus(g,j,q?.id??-1,a.bloom,t);
    });
    for(let i=0;i<4;i++){
      if(j.placed[i]===-1&&q?.id!==i)thinSlice(g,...flakeSeat(i),j.cuts[i],1,-.16+i*.09);
    }
    if(q?.kind==='arrange')thinSlice(g,...q.pos,j.cuts[q.id],1.15,(q.pos[0]-360)*.002);
  }
  function rasp(g) {
    shadow(g,'#6034108b',14,5,9);
    box(g,74,136,572,350,36,'#594435');clearShade(g);
    box(g,74,127,572,350,36,metal(g,74,127,643,146));
    box(g,88,140,544,324,28,lin(g,113,198,619,317,'#67757a','#cdd6cf','#f8f6e7','#bbc6c4','#82908e'),'#465c5a',2.7);
    for(let j=0;j<7;j++)for(let i=0;i<11;i++) {
      const x=110+i*47+(j%2)*22,y=164+j*45;
      turn(g,x,y,1,0,()=>{
        oval(g,0,1,15,9,lin(g,0,-8,0,10,'#2e403d','#3e4c4b','#a9bcb6'));
        shape(g,'M-17 2 Q0 -20 17 2 L13 7 Q0 -5 -13 7Z',
          lin(g,-15,1,17,3,'#687876','#ffffff','#9aaba6'),'#f8fff5bd',1);
      });
    }
    for(const x of [99,621])for(const y of [147,450])pebble(g,x,y,6);
    paperGrain(g,82,134,551,332,.22);
  }
  function chip(g,x,y,hue,angle,k=1) {
    turn(g,x,y,k,angle,()=>{
      const c=lin(g,-15,0,18,1,...(hue?['#22716b','#60cead','#c6f5ca','#4fb8a3']:
        ['#cc495c','#f28c96','#fff0cf','#e76b7f']));
      shape(g,'M-17 -10 Q4 4 22 -6 L11 6 Q-3 12 -19 0Z',c,hue?'#468975':'#c85964',1.1);
      poly(g,[[-15,-8],[0,-3],[15,-4]],'#ffffe89e',1.6);
    });
  }
  function mold(g,r) {
    turn(g,0,0,r/185,0,()=>{
      shadow(g,'#6a2c0f76',11,4,8);
      dot(g,0,0,185,'#763c22');clearShade(g);
      dot(g,0,0,182,brass(g,-172,-62,179,55));
      ring(g,0,0,167,'#ebdfbb',3);
      dot(g,0,0,160,radial(g,9,65,230,'#ffdeb2','#eaaa69','#9a5932','#613524'));
      for(let n=0;n<10;n++)turn(g,0,0,1,n*TAU/10,()=>{
        oval(g,0,-94,39,59,lin(g,-39,0,39,0,'#794626','#bc6e31','#e9ac5b','#895130'));
        poly(g,[[0,-150],[0,-67]],'#ffe398bb',3);
      });
    });
  }
  function chipsInMold(g,colors,scale,fx,t) {
    const n=colors.length;
    for(let i=0;i<n;i++){
      const age=t-(fx?.falls?.[i]??-1);
      const f=reduced?1:soft(age/.37),a=i*2.3999;
      const [x,y]=polar(a,scale*26*sqrt(i));
      const [u,v]=[mix(crumbX(colors[i])-360,x,f),mix(-207,y,f)];
      for(let b=0;b<5;b++)chip(g,u+13*cos(a+b),v+11*sin(a+b*2),colors[i],a+b*1.1,scale*(.7+b*.12));
    }
  }
  function daisy(g,j) {
    for(let i=0;i<16;i++){
      const a=i*TAU/16+j.swirl*.004;
      const pink=!j.chips[i];
      turn(g,0,0,i%2?.84:1,a,()=>{
        const p=new Path2D('M0 -8 Q-56 -114 -25 -153 Q0 -180 25 -153 Q56 -117 0 -8Z');
        shadow(g,'#64271165',9,3,7);
        const c=lin(g,-29,-120,32,-80,...(pink?
          ['#f17d81','#ffc2b8','#fff0d4','#ffa1a4','#d75867']:
          ['#299977','#93e3bd','#e9fdd3','#86d4ba','#398d73']));
        fill(g,p,c,pink?'#cb5e65':'#40846c',2.2);clearShade(g);
        g.clip(p);
        for(let a=-2;a<=2;a++){
          g.beginPath();g.moveTo(0,-35);g.quadraticCurveTo(j.swirl*.17+a*6,-96,a*14,-157);
          g.lineWidth=3.2;g.strokeStyle='#ffffd99d';g.stroke();
        }
        for(let a=0;a<9;a++)dot(g,17*sin(a*3.8+i),-79-a*8,2.2,'#fffbd5ac');
      });
    }
    pollen(g,1.32);
    for(let i=0;i<16;i++)chip(g,...polar(i*2.3999,10*sqrt(i)),j.chips[i],i*.57,.59);
  }
  function grateWork(g,j,q,a,t) {
    const colors=q?.chips||j.chips;
    g.drawImage(sprite('grater',720,510,rasp),0,0,720,510);
    for(let i=0;i<2;i++) {
      const held=q?.kind==='grate'&&q.i===i;
      const y=held?between(q.pos[1],182,418):288;
      const used=colors.filter(c=>c===i).length;
      const size=1-used*.022;
      turn(g,crumbX(i),y,size,i?.085:-.085,()=>{
        stock(g,-86,-84,172,152,!!i);
        g.save();g.beginPath();g.roundRect(-75,-75,150,126,18);g.clip();
        for(let n=0;n<14;n++) {
          const x=-60+n*9;
          poly(g,[[x,71],[x+sin(n)*2,14]],'#fffce682',2+n%3);
        }
        g.restore();
        if(!held) {
          arrow(g,[0,-5],[0,-55],'#fff7c8',6,14);
          arrow(g,[0,-5],[0,39],'#fff7c8',6,14);
        }
      });
    }
    turn(g,360,631,1,0,()=>{
      mold(g,126);chipsInMold(g,colors,.67,a,t);
    });
  }
  function pressWork(g,j,q,a,t) {
    const ratio=(q?.t??j.press)/1000;
    const lift=j.press===1000?(reduced||a.finish==null?1:soft((t-a.finish-.12)/.53)):0;
    const y=222+313*(ratio-lift);
    for(const x of [124,596]){
      shadow(g,'#41260b63',6,4,6);
      box(g,x-19,160,38,522,13,brass(g,x-19,0,x+19,0));clearShade(g);
      box(g,x-32,154,64,32,11,brass(g,x-32,0,x+32,0));
      const d=(631-y)/13;
      for(let i=0;i<13;i++) {
        const hy=y+25+i*d;
        poly(g,[[x-22,hy],[x+23,hy+d*.64]],'#664835',10);
        poly(g,[[x-22,hy-1],[x+23,hy+d*.64-1]],'#fbe2ae',5);
      }
      box(g,x-33,642,66,42,12,brass(g,x-33,0,x+33,0));
    }
    turn(g,360,525,1,0,()=>{
      mold(g,193);
      if(ratio<1)chipsInMold(g,j.chips,1+.27*ratio,null,t);
      if(ratio>.35) {
        g.save();g.globalAlpha=soft((ratio-.35)/.65);
        daisy(g,{chips:j.chips,swirl:q?.swirl??j.swirl});g.restore();
      }
    });
    turn(g,360,y,1,0,()=>{
      shadow(g,'#4722087d',18,5,13);
      box(g,-262,-23,524,49,12,brass(g,0,-26,0,26));clearShade(g);
      for(const x of [-236,236])pebble(g,x,0,14);
      turn(g,0,8,1,(q?.swirl??j.swirl)*.0009,()=>{
        wood(g,-182,-45,364,90);
        for(const x of [-141,141])box(g,x-14,-45,28,90,7,brass(g,0,-46,0,47));
        if(!lift)arrow(g,[0,-20],[0,24],'#fff1b3',6,16);
        else pebble(g,0,0,21);
      });
    });
  }
  function draw(g,s,q) {
    const i=s.at,j=s.jobs[i],a=motion(s),t=now();
    if(i===0) {
      if(prepared(j,0))roseBed(g,j,q);else roseWork(g,j,q,a,t);
    } else if(i===1){
      if(prepared(j,1))jadeBed(g,j,q,a,t);else jadeWork(g,j,q);
    } else {
      if(j.chips.length===16)pressWork(g,j,q,a,t);else grateWork(g,j,q,a,t);
    }
    tabs(g,s);
  }
  function portrait(g,s) {
    const picked=progress(s).map((v,i)=>v?i:-1).filter(i=>i!==-1);
    const spots=picked.length>2?[[222,242],[499,332],[305,565]]:[[247,273],[477,510]];
    const scale=picked.length>2?.85:1.04;
    turn(g,360,405,1,-.09,()=>{
      shadow(g,'#421c117a',23,5,13);box(g,-298,-350,596,700,92,'#355849');clearShade(g);
      box(g,-297,-359,594,703,92,lin(g,-198,-300,230,312,'#699684','#244b43'));
      box(g,-286,-346,572,676,83,null,'#ffdb93',4);
      box(g,-271,-331,542,647,73,lin(g,-246,-221,243,251,'#f6e5c5','#fffaec','#c69f76'));
      paperGrain(g,-268,-329,534,642,.3);
    });
    picked.forEach((i,n)=>{
      const [x,y]=spots[n];
      turn(g,x,y,scale,n*.44,()=>{
        petalsBackdrop(g);
        if(i===0)rose(g,s.jobs[i]);
        if(i===1)lotus(g,s.jobs[i]);
        if(i===2)daisy(g,s.jobs[i]);
      });
    });
    if(s.jobs[0].seal)turn(g,537,651,.95,.4,()=>{
      box(g,-58,-45,116,90,13,'#ffdba1','#956236',3);
      shell(g,0,0,.96);
    });
  }
})();
