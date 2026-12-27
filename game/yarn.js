// Four different hitches on the same winding stand. Arc and handle positions are
// derived from durable thread lengths, never from the last pointer's coordinates.
(() => {
  const {PI,abs,cos,sin,exp,hypot,min,max,ceil,floor,round,atan2,sqrt}=Math;
  const TAU=2*PI, now=()=>performance.now()/1000;
  const reducedMotion=()=>typeof reduced!=='undefined' && reduced;
  const cap=(v,a=0,b=1)=>min(b,max(a,v));
  const mix=(a,b,t)=>a+(b-a)*cap(t);
  const blend=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
  const length=(p,b)=>hypot(p[0]-b[0],p[1]-b[1]);
  const wrap=a=>atan2(sin(a),cos(a));
  const at=(c,r,a)=>[c[0]+r*cos(a),c[1]+r*sin(a)];
  const centers=[108,276,444,612];
  const crank=[566,672], pin=[491,374], tag=[186,726];
  const names=['桃红单套','青绿双耳','杏黄绕钉','桑葚连环'];
  const winds=[2150,2520,2880,3420];
  const colors=[
    ['#77343a','#ab3f40','#e55b4e','#ff8971','#ffbb93'],
    ['#153f48','#156467','#2a9289','#5fc8b0','#a5ebce'],
    ['#8a4a21','#b76d22','#e49a25','#ffcb51','#ffec98'],
    ['#553558','#84436a','#b9618e','#e591b2','#ffcad4']
  ];
  const ivory='#fff2cd', ink='#233d35', brass='#ffd76b';
  const slide=(type,start,end,label,detail)=>({type,start,end,label,detail});
  const plans=[
    [
      slide('slack',[151,354],[295,355],'把左边的弧线推向结心','往右推松桃红线，先别拉铜扣'),
      slide('pull',[495,373],[637,373],'抓住铜扣向右抽出线头','圈已经松了，顺着开口往外拉')
    ],
    [
      slide('slack',[147,302],[275,349],'先往里推松两只线耳','左耳向右下推，右耳向左下推'),
      slide('slack',[572,302],[445,349],'右边耳朵也要留松量','按住右边弧线，往左下推'),
      slide('pull',[360,441],[360,565],'把铜扣从下方抽出来','两只耳朵都松了，顺着线头往下拉')
    ],
    [
      slide('slack',[373,234],[373,328],'按住顶端，向下推松线圈','木钉还挂着线，先把上面的弧线推松'),
      {type:'hook',label:'从木钉外侧绕出来',detail:'抓住白线环，从钉子右边绕过上方到左边'},
      slide('pull',[200,417],[73,417],'沿左侧短尾抽出铜扣','往左拉出线头，不必再绕木钉')
    ],
    [
      slide('slack',[570,362],[455,366],'先推松右边的大环','沿着右边的弧线向左推'),
      slide('link',[418,331],[522,236],'把小套环穿过刚松开的大环','抓住白线环，斜向右上方拉出'),
      slide('slack',[189,501],[197,394],'再松开左下方的套结','从下往上推弧线，给线头让路'),
      slide('pull',[277,257],[147,220],'最后把铜扣拉向左上方','让两圈线顺着同一根短尾滑脱')
    ]
  ];
  const answers=[
    '把左边圆弧向右推到白圈，松手。抓住右侧铜扣一直往右拉。',
    '按住左右两只耳朵的外沿，分别往中间推。等两边都留出松量，抓铜扣往下拉。',
    '先把上方的弧线向下推。捏住右侧白线环，沿着木钉右侧、上方、左侧划半圈，再从左边抽出铜扣。',
    '右边的大环往左推，露出的白线环斜向右上方抽出来。左边的下弧往上推，最后把铜扣拉向左上方。'
  ];
  const hookSpan=1.17*PI;
  const handle=(step,t)=>step.type==='hook'?at(pin,77,.19*PI-t*hookSpan):blend(step.start,step.end,t);
  const fresh=(i,record=null)=>({parts:plans[i].map(()=>0),tight:false,reel:0,longest:0,record});
  const progress=s=>s.balls.map(b=>b.record!==null);
  function badges(s){
    const [red,green]=s.balls;
    return [!!red.record?.clean,!!green.record,s.balls.some(b=>b.record?.longest>=2000),s.fish,progress(s).every(Boolean)];
  }
  function requireState(ok) { if(!ok)throw new Error('Invalid yarn state'); }
  function shape(v,keys) {
    requireState(v && typeof v==='object' && !Array.isArray(v) &&
      Object.keys(v).length===keys.length && keys.every(k=>Object.prototype.hasOwnProperty.call(v,k)));
  }
  function integer(n,lo,hi) {
    requireState(Number.isInteger(n) && n>=lo && n<=hi);
    return n;
  }
  function validate(s,solved){
    shape(s,['pick','fish','balls']);
    const pick=integer(s.pick,0,3);
    requireState(typeof s.fish==='boolean' && Array.isArray(s.balls) && s.balls.length===plans.length);
    const balls=Array.from(s.balls,(b,i)=>{
      shape(b,['parts','tight','reel','longest','record']);
      requireState(typeof b.tight==='boolean' && Array.isArray(b.parts) && b.parts.length===plans[i].length);
      const parts=Array.from(b.parts,(v,n)=>{
        if(n>0 && v!==0 && !(i===1&&n===1))requireState(b.parts.slice(0,n).every(f=>f===1000));
        return integer(v,0,1000);
      });
      const reel=integer(b.reel,0,winds[i]),longest=integer(b.longest,0,reel);
      requireState(reel===0 || (longest>0 && parts.every(v=>v===1000)));
      let record=null;
      if(b.record!==null) {
        shape(b.record,['clean','longest']);
        requireState(typeof b.record.clean==='boolean');
        record={clean:b.record.clean,longest:integer(b.record.longest,1,winds[i])};
      }
      if(reel===winds[i])requireState(record && (b.tight || record.clean) && record.longest>=longest);
      return {parts,tight:b.tight,reel,longest,record};
    });
    const result={pick,fish:s.fish,balls};
    requireState(typeof solved==='boolean' && (!solved || progress(result).filter(Boolean).length>=2));
    return result;
  }
  const events=new WeakMap();
  const motion=(s,duration=.36)=>{
    const fx=events.get(s)||{until:0};
    fx.until=max(fx.until,now()+duration);events.set(s,fx);return fx;
  };
  const stepOf=b=>b.parts.findIndex(v=>v<1000);
  const done=(b,i)=>b.reel===winds[i];
  function guide(s) {
    const i=s.pick,b=s.balls[i],n=stepOf(b),a=plans[i][n];
    let title,detail;
    if(done(b,i)) {
      title=names[i]+' · 收好了';
      detail=progress(s).every(Boolean)?'四团都收好了 · 向左抽线尾可重玩':'点上方换团 · 向左抽线尾可重玩';
    } else if(n<0){
      title='顺时针摇动右下角的木柄';
      detail='已绕 '+floor(100*b.reel/winds[i])+'% · 沿圆周转，松手可接着绕';
    }else if(i===1&&n===0&&b.parts[1]===1000){
      title='再推松左边的线耳';detail='抓左耳外沿，往右下方推向结心';
    }else {
      title=a.label;detail=a.detail;
    }
    return [title,detail,
      '看清哪一段压住了短线头。先把弯着的线向结心推，等线松开再拉带铜扣的短尾。右下角的木柄要沿圆周转。小猫的爪子底下还藏着什么？',
      answers[i]+' 最后握住右下方的圆柄，顺时针转到线团缠满。每次松手都会保留进度。'];
  }
  function press(s,p) {
    const i=s.pick,b=s.balls[i],next=stepOf(b),parts=b.parts;
    if(p[1]<165){
      const slot=centers.findIndex(x=>abs(p[0]-x)<82);
      return slot<0?null:{kind:'select',slot};
    }
    if(!s.fish && length(p,tag)<55)return {kind:'fish',pull:0};
    if(length(p,[106,670])<100)return {kind:'cat'};
    if(done(b,i))return length(p,[164,443])<69?{kind:'again',pull:0}:null;
    const r=length(p,crank);
    if(next<0){
      if(r>=39 && r<=127 && length(p,at(crank,82,b.reel*TAU/1000))<70)return {
        kind:'wind',amount:b.reel,origin:b.reel,delta:0,previous:atan2(p[1]-crank[1],p[0]-crank[0])
      };
      note('握住右下的圆柄，绕轴顺时针转');return null;
    }
    if(r<=120) {note('还有结，先给线留点松量');return null;}
    const steps=plans[i];
    const options=i===1&&next<2?[0,1].filter(k=>parts[k]<1000):[next];
    for(const k of options) {
      const step=steps[k],tip=handle(step,parts[k]/1000);
      if(length(p,tip)<=66) {
        return {kind:step.type,index:k,origin:parts[k],amount:parts[k],delta:0,
          previous:atan2(p[1]-pin[1],p[0]-pin[0])};
      }
    }
    const last=steps.length-1;
    if (next<last && length(p,handle(steps[last],0))<66)return {kind:'blocked',pull:0};
    note('从亮着的线圈抓起，沿箭头慢慢推');return null;
  }
  function rotateAround(q,p,center,sign) {
    const r=length(p,center);
    if(r<36 || r>145){q.previous=null;return;}
    const angle=atan2(p[1]-center[1],p[0]-center[0]);
    const change=q.previous===null?0:wrap(angle-q.previous);
    q.previous=angle;
    if(abs(change)<1.26)q.delta=max(0,q.delta+sign*change);
  }
  function move(s,q,p) {
    const i=s.pick,dx=p[0]-q.start[0],dy=p[1]-q.start[1];
    if(q.kind==='wind'){
      const before=q.amount;
      rotateAround(q,p,crank,1);
      q.amount=min(winds[i],q.origin+round(1000*q.delta/TAU));
      if(floor(q.amount/170)>floor(before/170))beep('reel');
      return;
    }
    if(q.kind==='blocked') {q.pull=cap(hypot(dx,dy)/75);return;}
    if(q.kind==='fish'||q.kind==='again'){
      q.pull=cap(dx*(q.kind==='fish'?1:-1)/98)*cap((119-abs(dy))/58);return;
    }
    if(q.index==null)return;
    const step=plans[i][q.index],previous=q.amount;
    if(q.kind==='hook'){
      rotateAround(q,p,pin,-1);
      q.amount=cap(q.origin+round(1000*q.delta/hookSpan),q.origin,1000);
    }else{
      const vx=step.end[0]-step.start[0],vy=step.end[1]-step.start[1],size=hypot(vx,vy);
      const along=(vx*dx+vy*dy)/(size*size),lateral=abs(vx*dy-vy*dx)/size;
      q.amount=max(q.amount,cap(q.origin+round(1000*along*cap((115-lateral)/55)),0,1000));
    }
    if(floor(q.amount/270)>floor(previous/270))beep('thread');
  }
  function control(s,q,p) {
    if(q.kind==='select'){
      if(abs(p[0]-centers[q.slot])<=85&&p[1]<174&&s.pick!==q.slot){
        s.pick=q.slot;events.delete(s);beep('tick');
      }
      return true;
    }
    if(q.kind==='cat'||q.kind==='fish'&&!q.moved){
      motion(s,.9).pat=now();beep('pop');
      if(!s.fish)note('猫爪边露出了一截小鱼尾巴');
      return true;
    }
    return false;
  }
  function release(s,q,p){
    if(control(s,q,p))return;
    const i=s.pick,b=s.balls[i];
    if(q.kind==='again'){
      if(q.pull>.76){s.balls[i]=fresh(i,b.record);events.delete(s);beep('thread');note('再解一次 · 之前的收获还在');}
      return;
    }
    if(q.kind==='fish'){
      if(q.pull<.79){note('捏住鱼尾，向右再拉一点');return;}
      s.fish=true;motion(s,.85).pat=now();beep('spark');moveCount();
      note('找到了小猫藏的小鱼线牌');return;
    }
    if(q.kind==='blocked'){
      if(q.pull>.31){
        b.tight=true;motion(s,.45).tight=now();moveCount(false);
        note('线头被压住了，先推松旁边的弧线');
      }
      return;
    }
    if(q.kind==='wind'){
      const delta=q.amount-q.origin;
      if(delta<12){note('沿着圆圈，顺时针摇一摇');return;}
      b.reel=q.amount;
      b.longest=max(b.longest,delta);
      moveCount(true,true,min(6,floor(delta/1000)));
      if(done(b,i)){
        b.record={clean:!b.tight||!!b.record?.clean,longest:max(b.longest,b.record?.longest||0)};
        motion(s,.88).finish=now();beep('collect');
      }
      return;
    }
    if(q.amount<=q.origin+3) {note(q.kind==='hook'?'绕过木钉上方，别从中间穿过去':'跟着箭头移动，别拉反了');return;}
    b.parts[q.index]=q.amount>=890?1000:q.amount;
    moveCount(true);
    if(b.parts[q.index]===1000){
      const fx=motion(s,.5);fx.slip=now();fx.step=q.index;
      beep(q.kind==='pull'?'snap':'thread');
      if(stepOf(b)<0)note('松开了！转动右下的摇柄',1280);
    }
  }


  // Cord is a curved bundle, with a narrow diagonal ply laid over its core.
  function smooth(raw) {
    const points=[raw[0]];
    for(let i=0;i<raw.length-1;i++){
      const a=raw[max(0,i-1)],b=raw[i],c=raw[i+1],d=raw[min(i+2,raw.length-1)];
      const n=cap(ceil(length(b,c)/13),3,22);
      for(let j=1;j<=n;j++){
        const t=j/n,t2=t*t,t3=t*t2;
        const z=[];
        for(let k=0;k<2;k++)z.push(.5*((2*b[k])+(c[k]-a[k])*t+
          (2*a[k]-5*b[k]+4*c[k]-d[k])*t2+(3*b[k]-a[k]-3*c[k]+d[k])*t3));
        points.push(z);
      }
    }
    return points;
  }
  function fibre(g,pts,i,r=9,shading=true) {
    if(pts.length<2)return;
    const c=colors[i];
    g.save();
    const stroke=(x,y,w,col)=>{
      g.save();g.translate(x,y);poly(g,pts,col,w);g.restore();
    };
    if(shading) {
      stroke(3.2,6,r*2.45,'#18150c38');stroke(1,3,r*2.3,'#100b124a');
    }
    stroke(0,0,r*2.12,c[0]);stroke(0,-r*.15,r*1.98,c[1]);
    stroke(-r*.08,-r*.31,r*1.56,c[2]);stroke(-r*.14,-r*.47,r*.8,c[3]);
    const step=max(4.2,r*.81);
    for(const shine of [0,1]){
      let next=0;
      g.beginPath();
      for(let j=1;j<pts.length;j++){
        const [x,y]=pts[j-1],dx=pts[j][0]-x,dy=pts[j][1]-y,d=hypot(dx,dy);
        if(!d)continue;
        const ux=dx/d,uy=dy/d;
        while(next<d){
          const a=x+ux*(next+shine*1.75),b=y+uy*(next+shine*1.75);
          const w=r*(shine?.61:.92);
          g.moveTo(a-uy*w-ux*r*.48,b+ux*w-uy*r*.48-r*.2);
          g.quadraticCurveTo(a-1.6,b-1.4,a+uy*w+ux*r*.46,b-ux*w+uy*r*.46-r*.18);
          next+=step;
        }
        next-=d;
      }
      g.lineCap='round';g.strokeStyle=shine?c[4]+'8a':c[0]+'60';
      g.lineWidth=shine?max(.7,r*.14):max(.8,r*.20);g.stroke();
    }
    g.restore();
  }
  function cord(g,raw,i,w) {fibre(g,smooth(raw),i,w);}
  function raster(key,w,h,paint,noise=7,d=1.25) {
    if(!images.has(key))images.set(key,surface(round(w*d),round(h*d),(g,pw,ph)=>{
      g.scale(pw/w,ph/h);paint(g);
      if(noise)flecks(g,pw,ph,noise,236);
    }));
    return images.get(key);
  }
  const images=new Map();
  function ballArt(i){
    return raster('ball'+i,272,272,g=>{
      const c=colors[i],rng=rngFrom(711+i*7);
      g.translate(136,136);
      dot(g,0,0,127,c[0]);g.save();g.beginPath();g.arc(0,0,126,0,TAU);g.clip();
      for(let group=0;group<10;group++){
        const offset=[-92,-38,17,73,-33,39,-70,35,-78,-18][group];
        const start=.34+[0,.022,.051,.046,.97,.94,-1.13,-1.04,.6,.64][group];
        const count=group===9?8:11;
        turn(g,0,0,1,start+i*.16,()=>{
          for(let j=0;j<count;j++){
            const y=offset+j*7.4+2*rng();
            if(abs(y)>130)continue;
            const pts=[];
            for(let k=-16;k<=16;k++){
              const x=k*8.75,bulge=(1-(k/16)**2);
              pts.push([x,y-26*bulge+2*sin(k*.28+group)+rng()*.7]);
            }
            fibre(g,pts,i,4.2+rng()*.7,false);
          }
        });
      }
      dot(g,0,0,130,radial(g,-29,-45,179,'#fff8d333','#ffead500','#431d2c25','#160c1f9f'));
      g.restore();
      for(let k=0;k<480;k++){
        const a=rng()*TAU,t=123+3*rng();
        poly(g,[[cos(a)*t,sin(a)*t],[cos(a+.02)*(t+2+4*rng()),sin(a+.02)*(t+3)]],c[2]+'9b',1.3);
      }
    },13);
  }
  function ball(g,i,x,y,r,angle=0) {
    g.save();shade(g,.4,6+r*.06,9+r*.08,3);
    oval(g,x,y+r*.08,r*.99,r*.94,'#3f1f1573');clearShade(g);
    turn(g,x,y,r/126,angle,()=>g.drawImage(ballArt(i),-136,-136,272,272));
    dot(g,x,y,r,radial(g,x-r*.4,y-r*.38,r*1.61,'#fffce731','#fffff000','#36142362'));
    g.restore();
  }
  function matArt() {
    return raster('felt',680,421,g=>{
      const tile=raster('knit',14,14,a=>{
        box(a,0,0,14,14,0,'#457164');
        for(let j=0;j<2;j++) {
          poly(a,[[7*j,-3],[7*j+3.5,3],[7*j,11],[7*j+3.5,17]],'#99b69354',2);
          poly(a,[[7*j+3,-3],[7*j+6.5,3],[7*j+3,11],[7*j+6.5,17]],'#1728154d',2);
        }
      },0,1);
      box(g,0,7,680,414,37,'#204234');
      box(g,0,1,680,413,37,g.createPattern(tile,'repeat'));
      box(g,2,1,676,412,36,lin(g,34,39,500,480,'#faffcd30','#e2daac18','#0e221e43'),'#bbd7aa91',2);
      g.setLineDash([9,8]);
      box(g,14,14,652,386,26,null,'#e9d695c0',2.3);
      g.setLineDash([]);
      for(const x of [33,647]) {
        for(let k=0;k<3;k++){
          poly(g,[[x-8,37+k*11],[x+8,28+k*11]],'#e5d4ac99',3);
        }
      }
    },13);
  }
  function tray(g,x,y,w,h) {
    g.save();shade(g,.28,10,14,4);box(g,x,y+6,w,h,27,'#66422a');clearShade(g);
    box(g,x,y,w,h,27,lin(g,x,y,x+w,y+h,'#f0bd7b','#b3733c','#d7a26c','#855226'),'#f9cd8a',3);
    box(g,x+10,y+10,w-20,h-20,19,lin(g,x,y,x,y+h,'#5c4025','#77502c','#b67d43'));
    for(let j=0;j<5;j++)poly(g,[[x+18,y+25+j*21],[x+w-18,y+26+j*21]],'#34160622',3);
    g.restore();
  }
  function medal(g,x,y,r=17) {
    dot(g,x+1,y+2,r+1,'#46391c8a');dot(g,x,y,r,ivory);dot(g,x,y,r-3,'#217863');
    poly(g,[[x-r*.45,y],[x-r*.11,y+r*.32],[x+r*.44,y-r*.35]],ivory,r*.2);
  }
  function drawBar(g,s){
    tray(g,22,10,676,139);
    for(let i=0;i<4;i++){
      const x=centers[i],b=s.balls[i],selected=s.pick===i;
      if(selected){
        box(g,x-75,18,150,124,20,lin(g,x,18,x,142,'#fff5d2','#f6c977'),'#ffe698',3);
        poly(g,[[x-11,147],[x+11,147],[x,160]],brass);
      }
      ball(g,i,x,65,42,i*.61);
      textAt(g,names[i],x,122,21,selected?ink:ivory,800);
      if(b.record)medal(g,x+44,42,20);
      else if(b.reel||b.parts.some(Boolean)){
        const t=b.parts.reduce((a,b)=>a+b,0)/(plans[i].length*2000)+.5*b.reel/winds[i];
        ring(g,x,65,48,ivory,5,-PI/2,-PI/2+TAU*t);
      }
    }
  }
  function notice(g,p,goal) {
    const d=atan2(goal[1]-p[1],goal[0]-p[0]),span=length(p,goal);
    g.save();
    g.setLineDash([6,7]);ring(g,...goal,25,'#fff6dcad',3);g.setLineDash([]);
    if(span>55)turn(g,...p,1,d,()=>{
      const x=min(span-23,74);
      for(const at of [x-13,x]) {
        const pts=[[at-7,-11],[at+4,0],[at-7,11]];
        poly(g,pts,'#442e1eae',10);poly(g,pts,brass,5);
      }
    });
    ring(g,...p,30,'#28362b80',6);ring(g,...p,30,ivory,3);
    g.restore();
  }
  function tailTip(g,p,d) {
    turn(g,...p,1,d,()=>{
      shade(g,.33,5,5);
      box(g,-17,-15,28,31,6,lin(g,0,-15,0,16,'#804016','#ffe097','#ac6420','#ffcd54','#96511d'));
      clearShade(g);ring(g,18,0,14,'#613c23',8);ring(g,18,-1,14,brass,5);
      for(const x of [-12,-3,6])poly(g,[[x,-14],[x,13]],'#fff2aeaa',2);
    });
  }
  function eye(g,p,i) {
    ring(g,p[0]+2,p[1]+3,16,'#1b201d6f',13);ring(g,...p,16,colors[i][0],12);
    ring(g,...p,16,colors[i][3],8);ring(g,...p,16,ivory,4,PI*.94,PI*1.73);
  }
  function peg(g,x,y,r=28){
    shade(g,.42,8,8,4);dot(g,x,y+2,r,'#613e24');clearShade(g);
    dot(g,x,y-5,r,lin(g,x-r,y-r,x+r,y+r,'#ffe2a3','#b27236','#6f4328'));
    dot(g,x,y-7,r-4,radial(g,x-7,y-15,r*1.4,'#ffda92','#c78848'));
    ring(g,x,y-7,r-8,'#a76b3244',2);
    dot(g,x,y-7,6,'#8f582b');dot(g,x-1,y-8,4,'#ffe094');
  }
  function coilPath() {
    return smooth([[245,435],[190,478],[103,439],[91,324],[131,254],[248,263],[293,403],[393,474],
      [535,463],[602,395],[596,282],[507,236],[426,272],[372,320],[288,335]]);
  }
  // Match points by arc length so the two halves slide out together without
  // reordering the turns of the yarn as the hitch is released.
  function measured(points) {
    const d=[0];
    for(let j=1;j<points.length;j++)d.push(d[j-1]+length(points[j],points[j-1]));
    let k=1;
    return Array.from({length:132},(_,j)=>{
      const u=d[d.length-1]*j/131;
      while(k<d.length-1 && d[k]<u)k++;
      return blend(points[k-1],points[k],(u-d[k-1])/max(.0001,d[k]-d[k-1]));
    });
  }
  function drawKnot(g,s,q,fx,unwind=0) {
    const i=s.pick,b=s.balls[i],steps=plans[i],last=steps.length-1;
    const v=b.parts.map((a,k)=>q?.index===k?q.amount/1000:a/1000);
    const pos=k=>handle(steps[k],v[k]);
    const t=now(),strain=q?.kind==='blocked'?q.pull:0;
    const u=(t-(fx.tight??-8))/.45;
    const wobble=u<1&&!reducedMotion()?sin(u*PI*4)*exp(-u*3)*25:0;
    const end=pos(last),angle=atan2(steps[last].end[1]-steps[last].start[1],steps[last].end[0]-steps[last].start[0]);
    const tip=at(end,strain*23+wobble,angle);
    const w=10-2*strain, open=v[last];
    const halves=[];
    const strand=pts=>halves.push(smooth(pts));
    if(i===0){
      const start=pos(0),extra=v[0]*84-strain*19;
      strand([[486,482],[346,486],[260,432],[277,370],[355,356],tip]);
      strand([[486,482],[592,412],[578,281],[497,238],[388+extra*.53,277],
        [364+extra+open*39,339],[310+extra+open*38,406+extra*.34],[start[0]+46,412+extra*.22],
        start,[start[0]+46,271-v[0]*13],[312+extra*.9,243],[411+extra*.7,300],
        [399+extra*.5,423-open*41],[295,510],[166,494],[120,430]]);
    } else if(i===1){
      const l=pos(0),r=pos(1),a=v[0],z=v[1];
      strand([[133,466],[213,505],[310,385],[362,308],tip]);
      strand([[133,466],[142,405],[264,386+54*a],[358,312+36*open],
        [464-z*79,238-20*z],[r[0]-20,251],[r[0],r[1]],[r[0]-44,379+60*z],[379+z*2,365+13*z],
        [344,302],[255+77*a,236],[l[0]+24,252],[l[0],l[1]],[l[0]+38,386+45*a],[303+25*a,393+12*a],
        [413,339],[495,460-open*38],[589,445]]);
    } else if(i===2) {
      const loop=pos(1),lift=v[1];
      strand([[552,476],[465,484],[359,420-open*46],[302,476],[247,445],tip]);
      strand([[552,476],[602,428],[583,291],[446,253],[368+38*v[0],395-open*134],
        [290,454-v[0]*2],[207,363],[234,277],[304,263],pos(0),[425,276+97*v[0]],
        [350,391+31*v[0]],[419,464-open*48],[510-100*lift,462-85*lift],loop]);
    }else{
      const left=pos(2),right=pos(0),loop=pos(1);
      strand([[128,371],[165,306],[301,314+v[2]*54],[339,395],[252,435],[218,372],tip]);
      strand([[128,371],[104,434],[120+55*v[2],504],[left[0],left[1]],
        [274,479-v[2]*84],[302+51*open,362],[214,313-open*43],[168,412],
        [304,451],[412,374],[476,263],[547-98*v[0],270],[right[0],right[1]],
        [483,467-33*v[1]],[371,449],[351,284+64*v[0]],[404,250+120*v[1]],loop]);
    }
    if(unwind>0){
      const from=measured([...halves[0].reverse(),...halves[1].slice(1)]),to=measured(coilPath());
      const rope=from.map((v,j)=>{
        const t=cap(unwind*1.22-.21*sin(PI*j/131));
        const p=blend(v,to[j],t*t*(3-2*t));
        p[1]+=sin(t*TAU)*sin(j*.26)*9*(1-t);
        return p;
      });
      fibre(g,rope,i,9);
      tailTip(g,rope[0],atan2(rope[0][1]-rope[1][1],rope[0][0]-rope[1][0]));
      return;
    }
    for(const path of halves)fibre(g,path,i,w);
    if(i===2) {
      peg(g,...pin,34);
      if(v[0]===1 && v[1]<1) {
        g.save();g.setLineDash([8,8]);
        ring(g,...pin,77,'#fff3ca9d',3,-PI*.98,.19*PI-v[1]*hookSpan);
        g.setLineDash([]);arrow(g,[467,299],[436,320],brass,5,12);g.restore();
      }
    }
    eye(g,halves[1][halves[1].length-1],i);
    tailTip(g,tip,angle);
    if(!q || q.kind==='select') {
      const n=stepOf(b),available=i===1&&n<2?[0,1].filter(k=>v[k]<1):[n];
      for(const k of available){
        if(steps[k].type==='hook')ring(g,...pos(k),31,ivory,3);
        else notice(g,pos(k),handle(steps[k],1));
      }
    }
  }


  function wicker(g,x,y,w,h) {
    g.save();g.translate(x,y);
    shade(g,.31,10,13);
    box(g,0,0,w,h,30,'#70442a');clearShade(g);
    g.beginPath();g.roundRect(0,0,w,h,30);g.clip();
    for(let i=0;i<w;i+=22){
      box(g,i,0,17,h,0,lin(g,i,0,i+17,0,'#9b5b2d','#deaa60','#ab743f'));
    }
    const yoke=lin(g,0,0,0,h,'#f4ba776b','#8c4f1e22','#431f1e74');
    for(let j=0;j<h;j+=14) {
      const reed=lin(g,0,j,0,j+13,'#ffc985','#de9744','#b87839');
      for(let i=j%28?12:-10;i<w;i+=44)box(g,i,j,37,12,4,reed,'#915424',1.1);
    }
    box(g,0,0,w,h,0,yoke);
    box(g,0,0,w,h,30,null,'#6f3921',9);
    const lip=lin(g,0,0,w,h,'#ffe5a1','#ce8b54','#945124');
    box(g,5,6,w-10,h-11,26,null,lip,9);
    g.restore();
  }
  function basket(g,x,y,w,h) {
    wicker(g,x,y,w,h);
    box(g,x+18,y+18,w-36,h-36,18,lin(g,x,y+16,x,y+h,'#532b1e','#8b5733','#cb925a'));
    for(let k=0;k<11;k++){
      const py=y+26+k*(h-52)/10;
      poly(g,[[x+26,py],[x+w-26,py]],'#ffcc802c',3);
    }
  }
  function windYarn(g,i,amount,q,fx) {
    const t=amount/winds[i],angle=amount*TAU/1000,r=42+92*sqrt(t),x=354,y=359;
    if(t>=1) {
      basket(g,143,230,424,277);
      const pull=q?.kind==='again'?q.pull:0;
      const tip=[164-98*pull,443];
      cord(g,[[333,417],[296,469],[223,434],tip],i,9);
      tailTip(g,tip,PI);
      if(!q)arrowCueTip(g,tip);
      const v=now()-(fx.finish??-10);
      ball(g,i,354,345,137,reducedMotion()?0:.32*exp(-6*v)*sin(v*18));
      medal(g,495,459,26);
      return;
    }
    for(let j=0;j<2;j++){
      const dx=144+j*415;
      peg(g,dx,381,25);
    }
    const pts=coilPath(),n=round(t*(pts.length-2));
    const remaining=pts.slice(n);
    if(remaining.length>1) {
      const wobble=q?.kind==='wind'?5*sin(angle*4):0;
      for(let j=0;j<remaining.length;j++)remaining[j][1]+=wobble*sin(j*.33);
      fibre(g,remaining,i,8.5);
      const d=atan2(remaining[0][1]-remaining[1][1],remaining[0][0]-remaining[1][0]);
      tailTip(g,remaining[0],d);
    }
    peg(g,x,y,r+11);
    ball(g,i,x,y,r,angle);
    g.save();g.globalAlpha=.78;
    ring(g,x,y,r+20,'#ffe5b437',5);
    if(t>0)ring(g,x,y,r+20,'#ffdc88',5,-PI*.5,-PI*.5+TAU*t);
    g.restore();
  }
  function arrowCueTip(g,p){
    for(let j=0;j<2;j++){
      const x=p[0]-50-j*13;
      poly(g,[[x+7,p[1]-10],[x-3,p[1]],[x+7,p[1]+10]],brass,5);
    }
  }
  function crankArt(g,angle,active,color) {
    turn(g,...crank,1,0,()=>{
      g.save();shade(g,.35,8,11);
      dot(g,0,3,114,'#473421');clearShade(g);
      dot(g,0,-4,111,lin(g,-83,-83,92,76,'#ffe7ac','#c58c51','#a0642e'));
      dot(g,0,-4,99,radial(g,-38,-54,150,'#c98a4a','#824f29','#69371f'));
      for(let i=0;i<36;i++){
        const z=TAU*i/36+angle;
        const radius=i%3===0?92:88;
        poly(g,[at([0,-4],79,z),at([0,-4],radius,z)],i%3?'#ffe88e64':'#ffdf92',3.2);
      }
      dot(g,0,-4,65,'#663817');
      dot(g,0,-7,60,lin(g,-60,-65,20,61,'#ffe8ad','#c68541'));
      for(let i=0;i<5;i++) {
        const a=TAU*i/5+angle;
        const [x,y]=at([0,-7],41,a);
        dot(g,x,y+1,11,'#ffe4b5');dot(g,x,y-1.2,10,'#5f391b');
      }
      if(active){
        const a=angle+.35;
        ring(g,0,0,120,ivory,5,a,a+1.45);
        arrow(g,at([0,0],120,a+1.21),at([0,0],120,a+1.48),ivory,5,14);
      }
      g.restore();
      turn(g,0,0,1,angle,()=>{
        shade(g,.35,6,6);
        box(g,-19,-17,121,34,17,lin(g,0,-17,0,17,'#ffeba9','#a16429','#d19440','#74441c'));
        clearShade(g);
        box(g,-15,-12,110,24,11,lin(g,0,-13,0,13,'#ffefa5','#ffc469','#9e6129'));
        dot(g,0,0,22,'#50301d');dot(g,0,-1,19,radial(g,-7,-8,28,'#f9efd5','#7b644e'));
        poly(g,[[-11,-4],[11,4]],'#65452a',5);
      });
      const [x,y]=at([0,0],82,angle);
      shade(g,.37,8,10);
      dot(g,x,y,31,'#693722');clearShade(g);
      const c=colors[color];
      dot(g,x,y-6,30,radial(g,x-8,y-20,46,c[4],c[2],c[0]));
      ring(g,x,y-6,24,'#fff1b983',3,-2.67,-1.1);
      if(active)ring(g,x,y-6,34,'#fff8dcef',3);
    });
  }
  function fishToken(g,x,y,k) {
    turn(g,x,y,k,-.19,()=>{
      shade(g,.38,5,6);
      poly(g,[[19,-1],[63,-22],[53,1],[60,26]],'#754223');
      oval(g,-5,3,47,28,'#663921');
      clearShade(g);
      poly(g,[[22,-6],[62,-25],[51,-2],[59,20]],'#bf7b40');
      oval(g,-5,-2,47,28,lin(g,-15,-27,5,28,'#ffdf8b','#d78e42','#a86b38'));
      dot(g,-28,-7,6,'#562e17');dot(g,-29,-8,3,ivory);
      ring(g,-31,-2,23,'#774320',2.7,-1.1,1.1);
      for(let j=0;j<3;j++)ring(g,3+9*j,-2,12,'#a0572e',2.4,-1.1,1.1);
      for(let j=-1;j<=1;j++)poly(g,[[39,-1+j*3],[55,-3+j*13]],'#70451c',2);
    });
  }
  function kittyArt(){
    return raster('kit',241,209,g=>{
      const r=rngFrom(378);
      g.translate(118,115);
      for(const sign of [-1,1]) {
        turn(g,sign*63,-50,1,sign*.36,()=>{
          poly(g,[[-40,30],[-17,-51],[-9,-58],[5,-60],[47,28]],'#ad562e');
          poly(g,[[-36,27],[-12,-49],[3,-54],[39,29]],'#eda451');
          poly(g,[[-24,12],[-6,-38],[30,24]],'#d67a5c');
          poly(g,[[-18,10],[-4,-24],[24,20]],'#ffbd98');
        });
      }
      oval(g,0,-6,105,82,radial(g,-24,-45,131,'#ffd58d','#e98c3e','#a9552b'));
      oval(g,0,17,98,63,radial(g,-17,0,112,'#fff8e3','#ffe4b7','#d89055'));
      for(let i=-1;i<=1;i++){
        oval(g,i*23,-66,8,i===0?22:16,'#be612e',i*.19);
        oval(g,i*23+1,-71,3,13,'#ac502b',i*.19);
      }
      for(const sign of [-1,1]){
        for(let j=0;j<2;j++)oval(g,sign*89,-17-j*17,7,14,'#b85c30',sign*1.27);
        oval(g,sign*61,25,15,8,'#f4ad89');
      }
      for(let k=0;k<1150;k++){
        const a=r()*TAU,v=sqrt(r()),x=103*v*cos(a),y=82*v*sin(a)-5;
        poly(g,[[x,y],[x+cos(a)*6,y+sin(a)*6]],k%3?'#fff3dc47':'#993b191e',1);
      }
      for(const sign of [-1,1]){
        for(let j=-1;j<=1;j++)poly(g,[[sign*44,34+j*5],[sign*109,33+j*18]],'#62371d8c',1.8);
      }
      poly(g,[[-9,20],[0,28],[9,20]],'#8f4930',6);
      poly(g,[[-17,32],[-10,39],[0,32],[10,39],[17,32]],'#713d26',3);
    },8);
  }
  function kitten(g,x,y,k,s,q,fx) {
    const t=now()-(fx.pat??-8),play=t<.85&&!reducedMotion();
    const look=q?.pos||[560,370];
    const dx=cap((look[0]-x)/250,-1,1),dy=cap((look[1]-y)/300,-1,1);
    turn(g,x,y,k,0,()=>{
      shade(g,.34,9,12);oval(g,0,15,88,90,'#bb672d');clearShade(g);
      oval(g,0,53,80,46,'#21645b');dot(g,0,79,20,'#93612f');dot(g,0,75,19,radial(g,-5,66,31,'#fff7ab','#df8a1e'));
      dot(g,0,81,5,'#692c1c');poly(g,[[-18,74],[17,74]],'#75451f',3);
      turn(g,0,play?-12*sin(t*PI/.85):0,1,.06*dx+.07,()=>{
        g.drawImage(kittyArt(),-118,-115,241,209);
        for(const sign of [-1,1]) {
          const px=sign*40,py=4;
          if(play)ring(g,px,py+6,13,'#5b3424',5,PI*1.12,PI*1.88);
          else{
            oval(g,px,py,14,16,'#623929');oval(g,px+4*dx,py+4*dy,11,13,'#252b28');
            dot(g,px-4+4*dx,py-5+3*dy,4,'#fffbe9');
          }
        }
      });
      for(const sign of [-1,1]){
        const px=sign*65,py=78+(play&&sign===1?-18*sin(t*PI/.85):0);
        shade(g,.28,5,8);oval(g,px,py,23,29,'#ce7a3c',sign*.32);clearShade(g);
        oval(g,px,py+6,23,22,'#ffe9c5');
        for(const d of [-1,1])poly(g,[[px+d*6,py+15],[px+d*8,py+26]],'#b2754961',2);
      }
    });
  }
  function draw(g,s,q) {
    const b=s.balls[s.pick],next=stepOf(b),fx=events.get(s)||{};
    const amount=q?.kind==='wind'?q.amount:b.reel;
    drawBar(g,s);
    g.save();shade(g,.31,10,15,5);
    g.drawImage(matArt(),20,169,680,421);g.restore();
    const slip=cap((now()-(fx.slip??-1))/.39);
    if(next>=0) {
      drawKnot(g,s,q,fx);
    }else if(!q && amount===0 && slip<1 && !reducedMotion()){
      drawKnot(g,s,null,fx,max(.001,slip));
    }else windYarn(g,s.pick,amount,q,fx);
    if(s.fish)fishToken(g,320,693,.85);
    else fishToken(g,158+105*(q?.kind==='fish'?q.pull:0),733,.99);
    kitten(g,104,664,.9,s,q,fx);
    crankArt(g,amount*TAU/1000,next<0&&amount<winds[s.pick],s.pick);
    const label=next<0?(amount===winds[s.pick]?'已收好':'绕线中'):'先松结';
    box(g,250,594,153,54,18,'#744927');
    box(g,250,590,153,54,18,lin(g,250,590,384,635,'#ffde97','#e0a95f'),'#88562c',2);
    for(const x of [265,388])dot(g,x,617,4,'#8e5a2e');
    textAt(g,label,326,618,25,'#684024',850);
  }
  function portrait(g,s) {
    basket(g,56,130,608,599);
    for(let i=0;i<4;i++){
      const x=219+i%2*278,y=293+floor(i/2)*258;
      if(s.balls[i].record){
        cord(g,[[x+63,y+11],[x+97,y+95],[x+14,y+114],[x-79,y+97]],i,7);
        ball(g,i,x,y,116,-.31*i);
      }else {
        g.save();g.setLineDash([7,8]);ring(g,x,y,104,'#ffe4a767',3);g.restore();
      }
    }
    if(s.fish)fishToken(g,458,709,.95);
    kitten(g,358,102,.81,s,null,{});
  }
  GAMES.yarn={
    init:()=>({pick:0,fish:false,balls:plans.map((_,i)=>fresh(i))}),
    draw,guide,validate,progress,badges,portrait,
    canDeliver:s=>progress(s).filter(Boolean).length>=2,
    restart(s){s.balls[s.pick]=fresh(s.pick,s.balls[s.pick].record);events.delete(s);},
    down:press,move,up:release,tap:control,
    restore:s=>events.delete(s),live:s=>(events.get(s)?.until||0)>now()
  };
})();
