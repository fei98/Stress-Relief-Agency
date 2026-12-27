// A surface of revolution with editable radii and a glaze band at each latitude.
// The stored profile is independent of animation time, device scale and frame rate.
(() => {
  const {PI,abs,cos,sin,exp,hypot,min,max,pow,ceil,floor,round,atan2,sqrt}=Math;
  const TAU=2*PI, now=()=>performance.now()/1000;
  const cap=(v,lo=0,hi=1)=>max(lo,min(hi,v));
  const mix=(a,b,t)=>a+(b-a)*cap(t);
  const distance=(p,q)=>hypot(p[0]-q[0],p[1]-q[1]);
  const gauss=(v,span)=>exp(-.5*(v/span)**2);
  const smooth=t=>cap(t)**2*(3-2*cap(t));
  const lowMotion=()=>typeof reduced!=='undefined' && reduced;
  const xs=[139,360,581], clays=['海砂白','晚霞红','礁石灰'];
  const labels=['松石','珊瑚','蜜金','月白','靛青'];
  const bodies=[[215,179,138],[184,98,62],[103,97,88]];
  const pigments=[[45,146,141],[208,91,62],[206,136,43],[226,225,202],[56,93,153]];
  const styles=['敞口碗','直身杯','细颈瓶'];
  const shell=[71,426],hand=[652,414],fireAt=[586,724];
  const baseY=490, center=360, nodes=19, bands=36;
  const rawHeights=[94,108,103],maxHeights=[285,303,310],stretch=[1,.96,.89];
  const blank=i=>({turn:0,angle:0,h:rawHeights[i],profile:Array(nodes).fill(0),
    grooves:0,slip:Array(bands).fill(-1),ink:-1,stamp:0});
  const copy=o=>({...o,profile:o.profile.slice(),slip:o.slip.slice()});
  const init=()=>({pick:0,pieces:clays.map((_,i)=>({wet:blank(i),fired:null}))});
  const brush=(s,i)=>s.pieces[i].wet || s.pieces[i].fired;
  const shaped=o=>o.h>=171 && o.grooves!==0 && o.profile.some(x=>abs(x)>=14);
  const fireable=o=>o.turn===100 && shaped(o) && o.slip.filter(v=>v>=0).length>=6;
  const stepX=n=>71+90*n;
  const progress=s=>s.pieces.map(p=>p.fired!==null);
  const reducedHeight=(o,i)=>smooth((o.h-rawHeights[i])/79);
  // Raising the wall redistributes the clay. Interpolate the edited radii
  // with a cubic spline, while keeping a stable foot under the vessel.
  function radius(o,i,t) {
    const v=cap(t),x=v*(nodes-1),a=floor(x),d=x-a;
    const p=o.profile,prior=p[max(0,a-1)],start=p[a],end=p[min(a+1,nodes-1)],next=p[min(a+2,nodes-1)];
    const amount=start+.5*d*((end-prior)+d*((2*prior-5*start+4*end-next)+d*(3*(start-end)+next-prior)));
    const lift=reducedHeight(o,i);
    const core=[145,138,133][i]*pow(rawHeights[i]/o.h,.415);
    const mound=1-.46*pow(v,4)+.09*sin(v*PI);
    const straight=.87+.136*sin(v*PI*.92)+.06*v;
    const foot=.78+.22*smooth(v/.25);
    return cap(core*mix(mound,straight,lift)*mix(foot,1,lift)+amount*(.12+.88*smooth(v/.32)),34,199);
  }
  function style(o,i) {
    const mouth=radius(o,i,1);
    let belly=0,neck=200;
    for(let j=3;j<=12;j++)belly=max(belly,radius(o,i,j/18));
    for(let j=13;j<=18;j++)neck=min(neck,radius(o,i,j/18));
    if(neck<=belly*.71 && mouth<belly*.96 && o.h>=208)return 2;
    if(mouth*2>=o.h*1.09 && mouth>=belly*.98)return 0;
    return 1;
  }
  const shapes=s=>new Set(s.pieces.map((p,i)=>p.fired?style(p.fired,i):-1).filter(v=>v>=0));
  const canDeliver=s=>shapes(s).size>=2;
  function badges(s) {
    const all=shapes(s),pots=s.pieces.map(p=>p.fired).filter(Boolean);
    return [all.has(0),all.has(2),pots.some(o=>new Set(o.slip.filter(v=>v>=0)).size>=3),
      pots.some(o=>o.stamp>0),all.size===3];
  }
  function ensure(cond){if(!cond)throw new Error('Invalid pottery save');}
  function shape(o,keys){
    ensure(o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&
      keys.every(k=>Object.prototype.hasOwnProperty.call(o,k)));
  }
  function integer(x,a,b){ensure(Number.isInteger(x)&&x>=a&&x<=b);return x;}
  function list(v,size,fn){ensure(Array.isArray(v)&&v.length===size);return Array.from(v,fn);}
  function validateVessel(o,i,fired) {
    shape(o,['turn','angle','h','profile','grooves','slip','ink','stamp']);
    const result={
      turn:integer(o.turn,0,100),angle:integer(o.angle,0,359),h:integer(o.h,rawHeights[i],maxHeights[i]),
      profile:list(o.profile,nodes,v=>integer(v,-90,117)),
      grooves:integer(o.grooves,0,(1<<nodes)-1),
      slip:list(o.slip,bands,v=>integer(v,-1,pigments.length-1)),ink:integer(o.ink,-1,pigments.length-1),
      stamp:integer(o.stamp,0,82)
    };
    ensure(!result.stamp||result.stamp>=15);
    if(result.turn<100)ensure(result.h===rawHeights[i]&&!result.grooves&&!result.stamp);
    if(!result.grooves)ensure(!result.profile.some(Boolean));
    if(!result.grooves)ensure(result.slip.every(v=>v===-1)&&result.ink===-1);
    if(fired)ensure(fireable(result)&&result.ink===-1);
    return result;
  }
  function validate(s,solved) {
    shape(s,['pick','pieces']);
    const pick=integer(s.pick,0,clays.length-1);
    const pieces=list(s.pieces,clays.length,(p,i)=>{
      shape(p,['wet','fired']);
      ensure(p.wet!==null||p.fired!==null);
      return {wet:p.wet===null?null:validateVessel(p.wet,i,false),
        fired:p.fired===null?null:validateVessel(p.fired,i,true)};
    });
    const result={pick,pieces};
    ensure(typeof solved==='boolean'&&(!solved||canDeliver(result)));
    return result;
  }
  const motion=new WeakMap();
  const textures=new Map(),porcelain=new WeakMap();
  function animate(s,seconds) {
    const a=motion.get(s)||{until:0};
    a.until=max(a.until,now()+seconds);
    motion.set(s,a);
    return a;
  }
  function restore(s){motion.delete(s);}
  function restart(s){s.pieces[s.pick].wet=blank(s.pick);restore(s);}
  function advice(kind) {
    return kind===0?'想做碗，往外扩开口沿':kind===2?'想做瓶，拉高后向内收颈':'想做杯，拉高后留下直口';
  }
  function guide(s) {
    const i=s.pick,p=s.pieces[i],o=p.wet||p.fired;
    const first='按住陶轮前沿，沿弧线横拨';
    const form=style(o,i),model=styles[form];
    const palette=o.ink<0?'选下方的釉色':labels[o.ink]+'釉 · 再点同色可返回塑形';
    const existing=shapes(s),other=s.pieces.findIndex((v,j)=>v.fired&&i!==j);
    const duplicate=other>=0&&style(s.pieces[other].fired,other)===form&&!canDeliver(s);
    const alter=advice(form===0?2:0);
    let target,detail;
    if(!p.wet) {
      target=model+' · 烧好了';
      if(duplicate){
        target='两件同形，点改坯再试';detail=alter;
      }else if(!canDeliver(s))detail='换另一团泥 · '+alter;
      else detail=existing.size===3?'三种器形都做好了':'可以交付，也可以继续创作';
    }else if(o.turn<100){
      target=first;detail='顺着金色箭头转动 · '+clays[i];
    }else if(o.h<171){
      target='按住泥坯向上提，拉高器身';detail='轻轻往上拖，拉出器口再捏形';
    }else if(!shaped(o)){
      target='横推器壁，收腰或扩口';
      detail=i===0?'从口沿向外推，能做浅碗':i===1?'往内捏一点，能做直身杯':'拉高坯，横向收窄上半部';
    }else if(!fireable(o)){
      target=model+' · '+(o.ink<0?'选色上釉':'拖过器身，让釉色转一圈');
      detail=duplicate?alter:palette+' · 留一道宽釉';
    }else if(duplicate){
      target='与上一件同形 · 换个轮廓';detail=(o.ink<0?'':'点右侧木刀 · ')+alter;
    }else{
      target=model+' · 满意就点入窑';detail=o.ink<0?'还能捏形、上釉，试试左侧贝壳':palette;
    }
    return [target,detail,
      '陶轮转起来后，向上拉高，向下压矮。横推泥壁，手指靠近哪一圈就改变哪一圈。碗口要宽，杯身偏直，瓶颈要比肚子细。左边的小海螺可以压在湿泥上。',
      '从陶轮下沿左边横拨到右边。沿泥坯向上拉一掌，再从右侧口沿朝外拖，烧成碗。换一团泥，拉得更高，在口沿下方向内推，收出瓶颈。选下方颜色再划过器身，点入窑。'];
  }

  const wheelAt=p=>atan2((p[1]-506)/99,(p[0]-center)/285);
  const wheelRadius=p=>hypot((p[1]-506)/99,(p[0]-center)/285);
  function onClay(p,o,i) {
    const t=cap((baseY-p[1])/o.h);
    return p[1]>=baseY-o.h-39 && p[1]<=baseY+32 && abs(p[0]-center)<=radius(o,i,t)+46;
  }
  function press(s,p) {
    const i=s.pick,slot=s.pieces[i],o=slot.wet;
    if(p[1]<135){
      const target=xs.findIndex(x=>abs(p[0]-x)<108);
      return target>=0?{kind:'pick',i:target}:null;
    }
    if(distance(p,fireAt)<94&&p[1]>645)return {kind:'fire'};
    if(!o)return null;
    if(distance(p,shell)<58) {
      if(o.h<171){note('器身拉高以后，再来压海螺印');return null;}
      return {kind:'stamp'};
    }
    if(distance(p,hand)<52)return {kind:'tool'};
    if(p[1]>652 && p[0]<483) {
      const choice=labels.findIndex((_,k)=>abs(p[0]-stepX(k))<=45);
      if(choice>=0)return {kind:'ink',i:choice};
    }
    if(p[1]>523 && p[1]<639 && wheelRadius(p)<1.28) {
      return {kind:'spin',prior:wheelAt(p),arc:0,preview:copy(o)};
    }
    if(o.turn<100){note('先从陶轮的前沿横着拨一把');return null;}
    if(!onClay(p,o,i))return null;
    return {kind:o.ink<0?'form':'paint',side:p[0]>=center?1:-1,
      zone:cap((baseY-p[1])/o.h),preview:copy(o),distance:0,started:now()};
  }
  function wheelMove(q,p,o) {
    const a=wheelAt(p),r=wheelRadius(p);
    if(r<.34||r>1.4) {q.prior=null;return;}
    if(q.prior!==null){
      const d=atan2(sin(a-q.prior),cos(a-q.prior));
      if(abs(d)<1.4)q.arc+=d;
    }
    q.prior=a;
    const v=q.preview;
    v.turn=min(100,o.turn+round(abs(q.arc)*114));v.angle=((o.angle+round(q.arc*180/PI))%360+360)%360;
    if(v.turn===100 && !q.tick){q.tick=true;beep('wheel');}
  }
  function formMove(q,p,o,i) {
    const dx=(p[0]-q.start[0])*q.side,dy=q.start[1]-p[1],d=q.preview;
    if(!q.axis){
      if(hypot(dx,dy)<9)return;
      q.axis=o.h<171||abs(dy)>abs(dx)*1.1?'y':'x';
      beep('wheel');
    }
    if(q.axis==='y'){
      const floorH=o.grooves||o.stamp?171:rawHeights[i];
      d.h=round(cap(o.h+dy*stretch[i],floorH,maxHeights[i]));
      return;
    }
    const pressure=cap(dx*stretch[i],-107,127),width=.155+min(.04,abs(pressure)/2700);
    const mark=round(q.zone*(nodes-1));
    d.profile=o.profile.map((z,j)=>{
      const t=j/(nodes-1),d=t-q.zone;
      // A ring expands beside an indentation, like clay displaced under wet fingers.
      // Opening a mouth draws material through the whole wall, forming a curved bowl.
      const lip=pressure>0?smooth((q.zone-.65)/.22):0;
      const local=gauss(d,width)*1.14-.14*gauss(d,.39);
      const influence=mix(local,.27*gauss(d,.22)+.73*t*(2-t),lip);
      return round(cap(z+pressure*influence,-90,117));
    });
    if(abs(pressure)>=12)d.grooves=o.grooves|(1<<mark);
    else d.grooves=o.grooves;
  }
  function paintMove(q,p,o,i) {
    const n=min(95,max(1,ceil(distance(q.prev,p)/6))),start=q.distance;
    let active=false;
    for(let k=1;k<=n;k++) {
      const x=mix(q.prev[0],p[0],k/n),y=mix(q.prev[1],p[1],k/n);
      if(!onClay([x,y],o,i)){active=false;continue;}
      const t=cap((baseY-y)/o.h),r=radius(o,i,t);
      const bend=r*.2*sqrt(max(0,1-((x-center)/r)**2));
      const row=round(cap((baseY-y+bend)/o.h)*(bands-1));
      const span=max(2,round(22*bands/o.h));
      for(let j=max(0,row-span);j<=min(row+span,bands-1);j++)q.preview.slip[j]=o.ink;
      active=true;
      q.distance+=distance(q.prev,p)/n;
    }
    if(active&&floor(q.distance/88)>floor(start/88))beep('glaze');
  }
  function move(s,q,p) {
    const i=s.pick,o=s.pieces[i].wet;
    if(!o)return;
    if(q.kind==='spin')wheelMove(q,p,o);
    if(q.kind==='form')formMove(q,p,o,i);
    if(q.kind==='paint')paintMove(q,p,o,i);
  }
  function finish(s,q,p) {
    const i=s.pick,piece=s.pieces[i],o=piece.wet;
    if(q.kind==='pick') {
      if(p[1]<152&&abs(p[0]-xs[q.i])<108&&q.i!==i){s.pick=q.i;restore(s);beep('tick');}
      return true;
    }
    if(q.kind==='fire'){
      if(distance(p,fireAt)>97)return true;
      if(!o) {
        piece.wet=copy(piece.fired);beep('tick');note('可以再捏一捏 · 入窑后替换原作');
      } else if(fireable(o)) {
        piece.fired=copy(o);piece.fired.ink=-1;piece.wet=null;
        const n=shapes(s).size;
        moveCount(true,true,n);beep('collect');animate(s,.92).fired=now();
        if(n===1&&progress(s).filter(Boolean).length>=2)note('两件同形，改一件轮廓不同的吧');
      } else note(guide(s)[0]);
      return true;
    }
    if(!o)return false;
    if(q.kind==='ink'){
      if(!shaped(o))note('拉高器身，横推泥壁留下手纹再上釉');
      else if(abs(p[0]-stepX(q.i))<66&&p[1]>631){o.ink=o.ink===q.i?-1:q.i;beep('tick');}
      return true;
    }
    if(q.kind==='tool') {
      o.ink=-1;beep('tick');note('塑形 · 竖向拉高，横向捏壁');return true;
    }
    return false;
  }
  function release(s,q,p){
    if(finish(s,q,p))return;
    const i=s.pick,piece=s.pieces[i],o=piece.wet;
    if(!o)return;
    if(q.kind==='stamp'){
      if(!onClay(p,o,i)){note('把海螺印压在湿泥上');return;}
      porcelain.delete(o);
      o.stamp=round(cap(100*(baseY+15-p[1])/o.h,15,82));
      animate(s,.64).seal=now();moveCount();beep('snap');note('海螺印 · 入窑后会留在陶器上');
      return;
    }
    const d=q.preview;
    if(q.kind==='spin'){
      if(abs(q.arc)<.1)return;
      const a=animate(s,1.9);a.wheel=now();a.direction=Math.sign(q.arc);
      beep('wheel');
    }else if(q.kind==='paint'){
      if(q.distance<14){note('沿着泥坯拖出一笔釉色');return;}
      if(q.distance<88)beep('glaze');
      animate(s,.8).wheel=now();
    }else{
      const amount=d.profile.reduce((v,n,k)=>max(v,abs(n-o.profile[k])),0);
      if(abs(d.h-o.h)<5&&amount<14){note(o.h<171?'往上提，拉高泥坯':'往内收腰，或往外扩口');return;}
      animate(s,.83).wheel=now();
    }
    piece.wet=d;
    moveCount();
  }


  // Build the visible half of each lathe ring. Its projected height changes with
  // radius; the tangent of the wall determines light and reflected highlights.
  const ink='#293c35',ivory='#fff7d9',gold='#ffce69';
  const pitch=.214;
  const rgb=(base,light=1,shine=0)=>'rgb('+base.map((v,j)=>
    round(cap(v*light+shine*(1-j*.035),0,255))).join(',')+')';
  const colorAt=(o,i,t)=>pigments[o.slip[round(cap(t)*(bands-1))]]||bodies[i];
  const coated=(o,t)=>o.slip[round(cap(t)*(bands-1))]>=0;
  function baked(key,w,h,fn,d=1.4) {
    if(!textures.has(key))textures.set(key,surface(round(w*d),round(h*d),(g,ww,hh)=>{
      g.scale(ww/w,hh/h);fn(g);flecks(g,ww,hh,9,144);
    }));
    return textures.get(key);
  }
  function ellipseLine(g,r,y,col,width=1,from=0,to=PI) {
    g.beginPath();g.ellipse(0,y,r,r*pitch,0,from,to);
    g.strokeStyle=col;g.lineWidth=width;g.stroke();
  }
  function illumination(g,base,r,t,slope,gloss,shine,modulation) {
    const grad=g.createLinearGradient(-r,0,r,0);
    const norm=1/sqrt(1+slope*slope);
    const ks=[-1,-.89,-.70,-.55,-.49,-.39,-.35,-.27,-.11,.16,.36,.62,.83,.91,.96,1];
    const spec=gauss(slope+.26,.9);
    for(const u of ks){
      const z=sqrt(max(0,1-u*u)),diffuse=max(0,(-.5*u+.64*z-.54*slope)*norm);
      const edge=gauss(abs(u)-.93,.068);
      const ambient=.52+.095*t+.13*(1-z);
      const light=(ambient+.59*diffuse-.12*gauss(u-.73,.21))*modulation;
      const specular=spec*(gauss(u+.466,.135)*.36+gauss(u+.421,.052)+.6*gauss(u+.282,.025));
      const highlight=shine*(specular*gloss+edge*(u<0?.12:.3)+.12*gauss(u-.21,.35));
      grad.addColorStop((u+1)/2,rgb(base,light,highlight));
    }
    return grad;
  }
  function scallop(g,x,y,k,pressed=false) {
    turn(g,x,y,k,.12,()=>{
      if(!pressed)shade(g,.4,6,11);
      const c=pressed?'#391f197b':'#b87241';
      oval(g,0,3,33,32,c);clearShade(g);
      for(let j=-4;j<=4;j++) {
        const a=j*.277;
        const x=sin(a)*32,y=17-cos(a)*33;
        const lit=pressed?'#fff0ba99':j%2?'#f5d9a5':'#ffedc5';
        oval(g,x+1,y+1,10,25,c,a);
        oval(g,x,y-2,8.7,22,lit,a);
        oval(g,x-1,y-3,3.6,18,pressed?'#6b39297d':'#fffcdd',a);
      }
      ring(g,-3,14,18,c,3.4,.1,1.7*PI);
      ring(g,-4,12,13,pressed?'#fff7c4b3':'#fff1c6',3.2,.05,1.85*PI);
      ring(g,-4,13,10,c,3,.8,1.9*PI);
      dot(g,-3,12,4,c);
      box(g,-19,29,38,10,5,c);
    });
  }
  function pottery(g,o,i,fired,preview=false){
    const h=o.h,lip=radius(o,i,1),foot=radius(o,i,0);
    const steps=preview?72:144,open=reducedHeight(o,i);
    const clay=bodies[i],rim=colorAt(o,i,1),r=lip*.218;
    const rand=rngFrom(201+i*66);
    // Lipped foot, contact shadow and a narrow unglazed firing line.
    oval(g,0,7,foot+3,(foot+3)*pitch,'#442d22');
    oval(g,0,4,foot+2,(foot+2)*pitch,lin(g,-foot,0,foot,0,rgb(clay,.72),rgb(clay,1.14),rgb(clay,.64),rgb(clay,.33)));
    let bottom=foot;
    for(let j=1;j<=steps;j++) {
      const t=j/steps, top=radius(o,i,t),y=-h*t,y0=y+h/steps+.87;
      const slope=(top-bottom)/(h/steps);
      const base=colorAt(o,i,t),painted=coated(o,t);
      const sheen=painted?(fired?.68:.49):.16;
      const shine=painted?(fired?97:75):46;
      const modulation=1+.009*sin(t*164+i)+.008*cos(t*390+i*7)+.006*sin(t*956+2);
      const color=illumination(g,base,(bottom+top)/2,t,slope,sheen,shine,modulation);
      g.beginPath();
      g.ellipse(0,y0,bottom,bottom*pitch,0,PI,0,true);
      g.lineTo(top,y);
      g.ellipse(0,y,top,top*pitch,0,0,PI);
      g.closePath();g.fillStyle=color;g.fill();
      bottom=top;
    }
    // Throwing rings follow the actual contour, including the finger indentation.
    for(let j=1;j<39;j++){
      const t=(j+.47*rand())/40,r=radius(o,i,t),y=-t*h;
      if(!preview||j%2===0){
        ellipseLine(g,r,y,coated(o,t)?'#28172210':'#50271b1d',.6+rand()*.6);
        ellipseLine(g,r-.45,y+1.45,'#fff6d319',.8);
      }
    }
    for(let j=1;j<nodes-1;j++)if(o.grooves&(1<<j)) {
      const t=j/(nodes-1),r=radius(o,i,t);
      ellipseLine(g,r,-h*t,'#33181041',2.5);
      ellipseLine(g,r,-h*t+2,'#fff4c74d',1.9);
    }
    for(let j=1;j<bands;j++)if(o.slip[j]!==o.slip[j-1]) {
      const t=(j-.5)/(bands-1),r=radius(o,i,t),y=-h*t;
      ellipseLine(g,r,y,'#34161333',2);
      ellipseLine(g,r,y+1.9,'#fffdbe60',1.4);
      const upper=o.slip[j];
      if(upper!==-1)for(let n=0;n<9;n++) {
        const a=PI*(.09+.82*rand()),d=rand()*6;
        const dx=cos(a)*r,dy=y+sin(a)*r*pitch;
        oval(g,dx,dy,2.2+d*.3,1.5+d,rgb(pigments[upper],.93-.28*cos(a)));
        oval(g,dx-1,dy+d*.43,1.1,1.4,'#fff4cf7b');
      }
    }
    if(!preview)for(let j=0;j<720;j++){
      const t=.042+rand()*.93,r=radius(o,i,t),a=.045+rand()*(PI-.09);
      const x=r*cos(a),y=-h*t+sin(a)*r*pitch;
      oval(g,x,y,.35+rand()*.75,.35+rand()*.54,rand()>.64?'#180f1426':'#ffe6a81c',rand());
    }
    if(o.stamp) {
      const t=o.stamp/100,r=radius(o,i,t);
      scallop(g,-.06*r,-h*t+r*pitch,min(.62,r*.011),true);
    }
    // The visible inner wall grows as the solid lump is pulled into a vessel.
    const y=-h;
    oval(g,0,y,lip,r,lin(g,-lip,0,lip,0,rgb(rim,.77),rgb(rim,1.12,19),rgb(rim,.86),rgb(rim,.61)));
    const mouth=max(1,(lip-10)*open);
    if(open>.06) {
      oval(g,0,y,mouth,mouth*pitch,
        lin(g,0,y-r,0,y+r,rgb(rim,.56),rgb(rim,.9),rgb(rim,.66),rgb(rim,.22)));
      g.save();g.beginPath();g.ellipse(0,y,mouth,mouth*pitch,0,0,TAU);g.clip();
      const shallow=smooth((lip/h-.41)/.49);
      const depth=.42+.52*shallow;
      oval(g,1,y+r*.67,mouth*.95,mouth*pitch*.92,
        radial(g,lip*.28,y+r*.32,mouth*1.04,rgb(rim,depth),rgb(rim,.24+.40*shallow),rgb(rim,.11+.3*shallow)));
      if(shallow>0) {
        g.save();g.globalAlpha=shallow*.84;
        oval(g,0,y+2,mouth,mouth*pitch,lin(g,-mouth*.6,y-r,mouth*.6,y+r,
          rgb(rim,.52),rgb(rim,.80),rgb(rim,1.06,10)));
        ellipseLine(g,mouth-4,y+1,'#fff4cc70',1.8,.11*PI,.39*PI);
        g.restore();
      }
      for(let j=1;j<4;j++)ellipseLine(g,mouth-j,y+3.7*j,'#46241840',1,PI,TAU);
      g.restore();
      ellipseLine(g,mouth,y,'#291c1b7d',2.4,PI,TAU);
    }else{
      for(let j=1;j<6;j++)ellipseLine(g,lip*j/7,y,'#6d492c3a',1,0,TAU);
    }
    ellipseLine(g,lip-1,y,'#fff2c476',3.2,PI,TAU);
    ellipseLine(g,lip-2,y,'#fff9d996',2.7,.71*PI,.96*PI);
    ellipseLine(g,lip-1,y+1.7,'#351d212b',2.1,0,PI);
    if(fired||o.ink>=0){
      const x=-lip*.45;
      oval(g,x,y+r*.89,9,2.2,'#fffcebce',.08);
    }
  }
  function vessel(g,o,i,x,y,scale,fired=false,preview=false) {
    turn(g,x,y,scale,0,()=>{
      oval(g,6,6,radius(o,i,0)*1.24,radius(o,i,0)*.28,'#30201d4c');
      if(preview){pottery(g,o,i,fired,true);return;}
      let image=porcelain.get(o);
      if(!image) {
        image=surface(660,645,(a,w,h)=>{
          a.scale(1.5,1.5);a.translate(220,365);pottery(a,o,i,fired);flecks(a,w,h,fired?6:12,74+i);
        });
        porcelain.set(o,image);
      }
      g.drawImage(image,-220,-365,440,430);
    });
  }
  function rack(g,s){
    shade(g,.27,8,16);box(g,24,8,672,115,20,'#804922');clearShade(g);
    box(g,24,4,672,112,20,lin(g,0,5,0,109,'#d5ac73','#b88453','#975d30'),'#ffe9b4',2);
    for(let j=0;j<9;j++)poly(g,[[30,13+j*11],[686,13+j*11]],'#5b351324',2);
    for(let i=0;i<3;i++) {
      const x=xs[i],p=s.pieces[i],o=p.fired||p.wet;
      const selected=s.pick===i;
      box(g,x-105,12,210,96,16,selected?'#fff0c6':'#67432891',selected?gold:'#f8d59b59',3);
      if(selected)poly(g,[[x-12,115],[x+12,115],[x,128]],gold);
      const heading=p.fired?styles[style(o,i)]:clays[i], msg=p.fired?(p.wet?'改坯中':'已烧好'):o.turn?'制作中':'待拉坯';
      const picX=x-49;
      const scale=min(81/(o.h+43),86/(2*max(...Array.from({length:nodes},(_,j)=>radius(o,i,j/18)))));
      const y=60+o.h*scale*.49;
      vessel(g,o,i,picX,y,scale,!!p.fired);
      textAt(g,heading,x+44,44,24,selected?ink:ivory,800);
      textAt(g,msg,x+44,77,19,selected?'#92582a':'#f6d49c',650);
      if(p.fired)sealCheck(g,x-82,31,14);
    }
  }
  function sealCheck(g,x,y,r) {
    dot(g,x,y,r+2,ivory);dot(g,x,y,r,'#2c7863');
    poly(g,[[x-r*.51,y],[x-r*.1,y+r*.38],[x+r*.54,y-r*.32]],ivory,r*.23);
  }
  function platter() {
    return baked('wheel',650,268,g=>{
      g.translate(325,112);
      oval(g,0,32,296,107,'#47291f60');
      const strips=[
        ['#453028','#744629','#986240','#512f25','#734e31'],
        ['#2c3537','#5d877e','#456c67','#284741','#516a58'],
        ['#563e25','#bf8841','#e0b36b','#815b37','#896742'],
        ['#34352d','#ded5b3','#787461','#444b44','#f0dcbd','#636450']
      ];
      for(const [j,dy] of [31,24,17,9].entries())oval(g,0,dy,285+j*3,106,lin(g,-286,0,289,0,...strips[j]));
      oval(g,0,0,295,106,lin(g,-280,-40,273,82,'#75684f','#f4dcb4','#aa8f69','#715544','#d5bc8d','#947258'));
      oval(g,0,-3,289,101,lin(g,-275,-23,249,53,'#807355','#c19768','#efd4a1','#b28b61','#745b45'));
      const r=rngFrom(296);
      for(let j=0;j<125;j++) {
        const rad=30+254*r();
        g.beginPath();g.ellipse(0,-3,rad,rad*.345,0,0,TAU);
        g.strokeStyle=j%2?'#5d3e231c':'#fff9dd3a';g.lineWidth=.44+r()*1.32;g.stroke();
      }
      for(const rad of [123,180,225,266,285]) {
        g.beginPath();g.ellipse(0,-3,rad,rad*.345,0,0,TAU);
        g.strokeStyle='#5b3b2670';g.lineWidth=1.9;g.stroke();
      }
      for(let j=0;j<196;j++){
        const a=r()*TAU,rad=96+r()*173;
        oval(g,rad*cos(a),rad*.345*sin(a),1+r()*4,.5+r()*2.3,j%3?'#6e3d272f':'#fff3b946');
      }
    });
  }
  function wheel(g,angle,ready) {
    shade(g,.28,13,22);
    g.drawImage(platter(),35,394,650,268);clearShade(g);
    g.save();g.translate(center,503);g.scale(1,.345);g.rotate(angle);
    for(let j=0;j<6;j++) {
      const a=j*TAU/6;
      const x=253*cos(a),y=253*sin(a);
      dot(g,x,y,13,'#674422');dot(g,x,y-3,10,'#edc573');dot(g,x,y-3,6,'#af783a');
      ring(g,0,0,235,'#fffbd955',3,a+.12,a+.38);
      for(let k=0;k<5;k++)poly(g,[[274*cos(a+.03*k),274*sin(a+.03*k)],[282*cos(a+.03*k),282*sin(a+.03*k)]],'#563822',2.9);
    }
    g.restore();
    if(!ready) {
      g.save();g.translate(center,503);g.scale(1,.345);
      ring(g,0,0,240,'#422c22bf',21,.73,2.4);
      ring(g,0,0,240,'#ffe494',10,.73,2.4);
      g.restore();
      for(let i=0;i<2;i++){
        const x=530-i*20;
        const pts=[[x-15,558],[x,568],[x-6,586]];
        poly(g,pts,'#624326',10);poly(g,pts,gold,6);
      }
    }
  }


  function paddle(g,x,y,k,on) {
    turn(g,x,y,k,.37,()=>{
      shade(g,.32,6,8);
      const timber=lin(g,-26,-30,29,12,'#94502a','#ffe0a6','#c47c37','#915025');
      g.beginPath();g.moveTo(-10,-74);g.quadraticCurveTo(0,-96,13,-70);
      g.quadraticCurveTo(34,-15,21,60);g.quadraticCurveTo(0,96,-19,77);
      g.quadraticCurveTo(-36,61,-19,16);g.quadraticCurveTo(-6,-18,-10,-74);
      g.fillStyle=timber;g.fill();clearShade(g);
      g.strokeStyle=on?'#ffe783':'#724021';g.lineWidth=2.6;g.stroke();
      for(let n=0;n<4;n++){
        g.beginPath();g.moveTo(-6+n*4,-53);
        g.bezierCurveTo(19+n*3,-5,-22+n*6,41,-18+n*9,74);
        g.strokeStyle='#88532570';g.lineWidth=1.5;g.stroke();
      }
      dot(g,2,-63,7,'#67391b');dot(g,2,-64,5,'#362a22');
      for(let k=0;k<7;k++) {
        box(g,-12,-41+k*5,30,6,3,lin(g,-12,-35,27,-33,'#1c483d','#578e76','#28574d'));
      }
    });
  }
  function colorDish(g,j,selected) {
    const x=stepX(j),base=pigments[j];
    shade(g,.43,6,5);dot(g,x,711,39,'#9e693f');clearShade(g);
    dot(g,x,707,38,lin(g,x-36,672,x+30,741,'#fff5cd','#d6c89c','#9f815e'));
    dot(g,x,707,32,radial(g,x+8,713,45,'#bca77a','#795f40'));
    oval(g,x,710,29,28,radial(g,x-11,699,39,rgb(base,1.2,25),rgb(base,.97),rgb(base,.65)));
    ring(g,x,710,24,'#fffbee7e',2.8,3.8,4.8);
    dot(g,x-9,697,3.5,'#fffbe7');
    for(let j=0;j<4;j++)dot(g,x+14*cos(j),708+14*sin(j),1.5,'#462d1f41');
    if(selected)ring(g,x,708,43,gold,5);
    textAt(g,labels[j],x,768,21,selected?gold:ivory,750);
  }
  function drawer(g,o,wet,q) {
    shade(g,.34,10,20);
    box(g,16,648,688,146,28,'#5c3723');clearShade(g);
    box(g,16,645,688,142,28,lin(g,44,641,682,772,'#c58f57','#e9bd7e','#af7239'),'#f7d99d',3);
    box(g,25,655,453,126,18,lin(g,25,663,483,783,'#653a23','#855832','#57351f'));
    for(let j=0;j<labels.length;j++)colorDish(g,j,wet&&o.ink===j);
    const y=q?.kind==='fire'?681:675,hot=wet&&fireable(o);
    box(g,491,y+6,194,88,29,wet?'#82391e':'#244838');
    box(g,491,y,194,88,29,lin(g,490,y,531,y+98,
      ...(hot?['#ffb362','#ef652c','#c24520']:wet?['#d1b07e','#b58e5e','#9e7443']:['#60967b','#3f7a68','#23584c'])),
      hot?'#ffdd8a':'#f6dead94',2);
    textAt(g,wet?'入窑':'改坯',587,y+42,33,hot||!wet?ivory:'#5c4027',850);
    if(hot){
      for(const x of [528,648])star(g,x,y+43,11,'#ffe5a7',4);
    }
  }
  function prompt(g,a,b) {
    g.save();g.setLineDash([7,10]);
    poly(g,[a,b],'#442919b0',6);poly(g,[a,b],ivory,3);g.setLineDash([]);
    dot(g,a[0],a[1],17,'#41241488');ring(g,a[0],a[1],16,ivory,3);
    const angle=atan2(b[1]-a[1],b[0]-a[0]);
    turn(g,...b,1,angle,()=>{
      for(const x of [0,-16]){
        const tips=[[x-12,-13],[x,0],[x-12,13]];
        poly(g,tips,'#4e2a1fa8',9);poly(g,tips,gold,5);
      }
    });
    g.restore();
  }
  function glint(g,o,i,angle,k) {
    const a=angle%TAU;
    for(let h=0;h<3;h++){
      const t=.3+.23*h;
      const theta=a+.34*sin(t*7+i)*.4+h*.145;
      if(cos(theta)<0)continue;
      const r=radius(o,i,t),x=sin(theta)*r,y=-o.h*t+r*pitch*cos(theta);
      g.save();g.globalAlpha=cap(cos(theta)*.53*k);
      oval(g,x,y,2+1.4*h,1.8+h*.45,'#fffcda');g.restore();
    }
  }
  function draw(g,s,q) {
    const i=s.pick,p=s.pieces[i],fx=motion.get(s)||{},time=now();
    const o=q?.preview||brush(s,i),wet=!!p.wet,active=q?.kind==='form'||q?.kind==='paint';
    const dt=max(0,time-(fx.wheel??-8)),release=fx.direction||-1;
    const spin=active||q?.kind==='spin'?0:release*(1-exp(-3*dt))*TAU;
    const angle=o.angle*PI/180+(lowMotion()?0:spin);
    rack(g,s);
    wheel(g,angle,o.turn===100);
    if(wet){
      if(q?.kind!=='stamp')scallop(g,...shell,.99);
      paddle(g,...hand,.89,o.ink<0);
    }
    const heat=(time-(fx.fired??-9))/.9;
    if(heat<1 && !lowMotion())dot(g,center,396,266,radial(g,center,396,266,'#ffbc3dcb','#ee542f5e','#ffea5600'));
    oval(g,370,503,radius(o,i,0)*1.61,42,'#3c200f21',-.04);
    vessel(g,o,i,center,baseY,1,!wet,active);
    if(wet&&o.turn===100&&(active||dt<1.9)){
      g.save();g.translate(center,baseY);glint(g,o,i,angle,active?1:1-dt/1.9);g.restore();
    }
    if(heat<1&&!lowMotion()){
      g.save();g.globalAlpha=1-heat;
      for(let j=0;j<12;j++){
        const x=center+sin(j*13)*176,y=baseY-o.h*j/12-90*heat;
        star(g,x,y,6+sin(j*36)*4,'#ffea85',4);
      }
      g.restore();
    }
    if(q?.kind==='stamp')scallop(g,...q.pos,.88);
    if(wet&&o.turn===100&&!q){
      if(o.h<171)prompt(g,[360,439],[360,273]);
      else if(!shaped(o)){
        const y=i===0?baseY-o.h+13:i===1?baseY-o.h*.58:baseY-o.h*.83;
        const x=center+radius(o,i,(baseY-y)/o.h)-8;
        prompt(g,[x,y],[x+(i===0?94:i===1?-46:-76),y]);
      }
    }
    if(active && q.kind==='paint') {
      dot(g,...q.pos,22,rgb(pigments[o.ink]));ring(g,...q.pos,23,'#ffefc5',3);
      turn(g,...q.pos,1,.64,()=>{
        shade(g,.2,5,8);box(g,-9,-150,18,121,7,lin(g,-8,0,8,0,'#5a2e17','#d38942','#894b29'));
        box(g,-17,-58,34,22,4,lin(g,-12,0,14,0,'#79481f','#ffdb8e','#a7672d'));
        box(g,-18,-36,36,40,[0,0,9,9],lin(g,0,-33,0,0,'#e8d8a3',rgb(pigments[o.ink])));clearShade(g);
      });
    }else if(active&&q.axis==='x'){
      const r=radius(o,i,q.zone),y=baseY-o.h*q.zone;
      ring(g,center+q.side*r,y,19,'#fff6c795',2.7);
    }
    drawer(g,o,wet,q);
  }
  function portrait(g,s) {
    const order=[1,0,2],x=[178,360,542];
    shade(g,.38,15,23);
    box(g,43,267,634,456,45,'#5d3720');clearShade(g);
    box(g,42,254,636,454,44,lin(g,44,279,544,671,'#fada92','#b97b41','#7b4124'),'#ffecc7',4);
    box(g,64,277,592,405,32,lin(g,74,252,614,634,'#82552f','#c68955','#e1b373'));
    for(let k=0;k<34;k++)poly(g,[[84,295+k*11],[639,309+k*11]],k%3?'#fff8b422':'#65392125',2);
    for(const i of order) {
      const o=s.pieces[i].fired,y=i===1?385:578,px=x[i];
      if(!o) {
        oval(g,px,y,103,36,'#80502b38');
        textAt(g,clays[i],px,y,23,'#fff1b6');continue;
      }
      const width=max(...Array.from({length:nodes},(_,j)=>radius(o,i,j/(nodes-1))));
      const k=min((i===1?124:119)/width,267/o.h);
      vessel(g,o,i,px,y,k,true);
      const py=i===1?451:641;
      box(g,px-66,py-19,132,38,12,'#58361eae');
      textAt(g,styles[style(o,i)],px,py,23,ivory,780);
    }
    if(badges(s)[3])scallop(g,360,616,.91);
  }
  GAMES.clay={init,validate,progress,canDeliver,badges,guide,restart,restore,portrait,draw,
    live:s=>(motion.get(s)?.until||0)>now(),down:press,move,up:release,tap:finish};
})();
