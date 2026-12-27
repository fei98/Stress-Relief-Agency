// Workshop parcel. Geometry and contact are evaluated in the same local
// coordinate system as the original transparent adhesive mesh.
let frames=0,raf=0,last=0,elapsed=0,strokes=0;
let startX=0,startY=0,firstPos=[0,0],keyTravel=0,heldKey='',stroke=1,strokeCounted=false;
let noticeTimer=0,crate=0,shape=null,sleeve=0;
function fitCarton(wide){
  shape=Parcels.layout(crate,variation,wide);
  w=shape.width;HALF=shape.half;HEIGHT=shape.height;
  return shape
}
function setupAxes(t){
  const {from,to,r,wait,ink,hidden}=shape.seals[t.index];
  const [x,y]=from,dx=to[0]-x,dy=to[1]-y,length=hypot(dx,dy);
  t.b=[dx/length,dy/length,0];
  t.a=[t.b[1],-t.b[0],0];
  t.horizontal=Math.abs(dx)>Math.abs(dy);
  t.center=[x,y,crate===5&&t.index>=3?.08+.027*(t.index-3):.013*t.index];
  t.start=.353;t.end=length;t.radius=r;t.wait=wait;t.ink=ink;t.hidden=!!hidden;
  if(!crate){
    // Preserve the original sampling coordinates, including the skewed strips.
    const offset=t.index?x/t.b[0]:y;
    t.center=[0,y-offset*t.b[1],t.index?.031:0];
    t.start+=offset;t.end+=offset;
  }
  t.run=t.end-t.start;
  t.clear=(-t.start+.35)/t.run;
}
function exposed(t){
  if(crate===5 && t.index<3 && sleeve<1)return false;
  return !t.hidden || t.wait.every(i=>tapes[i].sim.done)
}
function toDraw(){
  const drawn=tapes.filter(t=>t.fly<1 && !(crate===5 && t.index<3 && sleeve===0));
  if(grabbed && drawn.includes(grabbed)) {
    drawn.splice(drawn.indexOf(grabbed),1);
    drawn.push(grabbed);
  }
  return drawn
}
// Compute the near and far edges of the contact patch in both tape frames.
// The upper tape may clear an intersection without being completely removed.
function obstruction(t){
  let blocker=null;
  t.stop=1;
  if(t.hidden)return null;
  for(const i of t.wait){
    const other=tapes[i];
    if(other.sim.done)continue;
    if(!crate){
      if(other.sim.p>=other.clear)continue;
      const stop=clamp((other.center[1]-other.radius-.038-t.start)/t.run);
      if(stop<t.stop){t.stop=stop;blocker=other}
      continue
    }
    const delta=sub(other.center,t.center);
    const det=t.b[0]*other.b[1]-t.b[1]*other.b[0];
    if(abs(det)<.001)continue;
    const a=(delta[0]*other.b[1]-delta[1]*other.b[0])/det;
    const b=(delta[0]*t.b[1]-delta[1]*t.b[0])/det;
    const breadth=(other.radius+t.radius*abs(dot(t.b,other.b))+.024)/abs(det);
    const clear=(b+(t.radius+.024)/abs(det)-other.start)/other.run;
    if(other.sim.p>=clear)continue;
    const stop=clamp((a-breadth-t.start)/t.run,0,.96);
    if(stop<t.stop){t.stop=stop;blocker=other}
  }
  return blocker
}
function blockedCue(t){
  if(crate===0)return '先揭开压在中缝上的横封';
  const upper=obstruction(t);
  return upper?'压住了，先'+actionCue(upper):'沿箭头继续揭开'
}
function freeStrips(){
  return shape.order.map(i=>tapes[i]).filter(t=>!t.sim.done&&exposed(t)&&!obstruction(t))
}
function keyStrip(dir){
  const free=freeStrips();
  const found=free.find(t=>t.b[0]*dir[0]-t.b[1]*dir[1]>.57);
  if(!found && free.length)message(actionCue(free[0]));
  return found
}
function measureStroke(t,x,y,a,b){
  const dx=b[0]-a[0],dy=b[1]-a[1],d=hypot(dx,dy);
  // Keep old grips orthogonal. The new slant seals instead follow the
  // projected diagonal so camera tilt never changes the required gesture.
  const diagonal=abs(t.b[0])>.4 && abs(t.b[1])>.4;
  t.axis=diagonal?[dx/d,dy/d]:t.horizontal?[Math.sign(dx),0]:[0,Math.sign(dy)];
  const [u,v]=t.axis;
  const rightEdge=u>0?width-x-12:x-12,lowEdge=v>0?height-y-20:y-20;
  const distance=min(u?rightEdge/abs(u):Infinity,v?lowEdge/abs(v):Infinity);
  const span=diagonal?d:t.horizontal?abs(dx):abs(dy);
  stroke=min(span*.89,max(44,distance/max(.05,1-t.sim.p)));
}
function pullStrip(t,dx,dy){
  const [u,v]=t.axis;
  let along=u*dx+v*dy;
  const across=-v*dx+u*dy;
  if(crate===3 && t.index!==0)along-=max(0,abs(across)-max(16,along*.36))*.93;
  const slack=min(3,stroke*.012);
  const delta=clamp((along-slack)/(stroke-slack),-.6,1.5);
  const limit=obstruction(t)?t.stop:1;
  t.blocked=limit<1&&t.sim._base+delta>limit+.009;
  const natural=clamp(delta,0,1)*(-v*dot(t.b,right)-u*dot(t.b,up))*scale*t.run;
  const side=(across-.5*natural)/(scale*1.42);
  const before=t.sim._pulled;
  t.sim.drag(delta,side,limit);
  t.attempt+=max(0,t.sim._pulled-before);
  if(!strokeCounted&&t.attempt>.00005){strokes++;strokeCounted=true}
  t.grip=[clamp(firstPos[0]+dx,14,width-14),clamp(firstPos[1]+dy,18,height-14)];
  if(t.blocked){
    const reach=max(0,limit-t.sim._base)*stroke+.035*scale;
    t.grip=[firstPos[0]+u*reach,firstPos[1]+v*reach]
  }
}
function unwrap(dt,speed){
  if(crate!==5 || sleeve>=1 || !tapes[3].sim.done || !tapes[4].sim.done)return false;
  sleeve=clamp(sleeve+dt*speed/.54);
  if(sleeve===1){
    if(soundOn)sendToBook({fx:'tick'});
    message('礼纸展开了，里面还有一层',1280)
  }
  return true
}
function invalidate(n=3){
  frames=max(frames,n);
  if(!raf)raf=requestAnimationFrame(tick)
}
function message(str,life=1450){
  const toast=el('toast');
  toast.textContent=str;toast.classList.add('show');
  clearTimeout(noticeTimer);
  noticeTimer=setTimeout(()=>toast.classList.remove('show'),life)
}
function actionCue(t){
  if(crate===3&&t.index!==0)return '向'+(t.b[0]>0?'右':'左')+(t.b[1]>0?'上':'下')+
    (t.ink?'斜拉花纹带':'斜揭透明胶');
  const direction=t.horizontal?t.b[0]>0?'右':'左':t.b[1]>0?'上':'下';
  const what=t.ink?'礼带':crate===4?'这一段':crate===1?'长胶':t.horizontal?'横封':'中缝';
  return '向'+direction+'揭开'+what
}
function persist(){
  const raw=JSON.stringify({...(crate?{v:3,crate}:{v:2}),variation,strokes,cleared:revealed,
    tapes:tapes.map(t=>[t.sim.p,clamp(t.sim._pulled,t.sim.p,1)])});
  sendToBook({raw,first:firstTouch,chain:0})
}
function reward(){
  if(revealed)return;
  revealed=true;persist();sendToBook({finished:true,strokes,quality:strokes===tapes.length})
}
function beginStage(){
  if(active!==null||keys)cancelGrab();
  crate=bootConfig.crate??0;
  const data=bootConfig.raw?Parcels.validate(JSON.parse(bootConfig.raw),crate):null;
  variation=data?.variation??((bootConfig.variant||0)%4);
  strokes=data?.strokes||0;
  finished=revealed=!!data?.cleared;elapsed=revealed?2:0;open=revealed?1:0;last=0;
  active=grabbed=null;keys=false;heldKey='';
  tapes=Array.from({length:Parcels.boxes[crate].count},(_,i)=>{
    const t=Object.assign(newTape(i!==0,i!==0),{index:i,snapped:false});
    const m=t.sim;
    if(!crate && i>0){
      // A short strip releases in two softer bursts. Long strips have more adhesive ridges.
      m._sticks=i===2||i===3?[[.31,.072,.85],[.73,.052,.79]]:
        [[.14,.042,.9],[.46,.072,.93],[.83,.043,.78]]
    }else if(crate===1){
      m._sticks=Array.from({length:6},(_,k)=>[.107+k*.15,.043+(k%2)*.021,.93]);
    }else if(crate===4)m._sticks=[[.32,.085,.94],[.76,.078,.89]];
    else if(crate===3&&i===2 || crate===5&&i>=3)m._sticks=[[.23,.10,.91],[.57,.088,.96],[.84,.07,.87]];
    if(data){
      const [p,pulled]=data.tapes[i];
      m.p=m._target=t.lastP=p;
      m._pulled=pulled;
      if(p>=m._finishAt){m._complete();t.fly=1;t.elapsed=1;t.snapped=true}
    }
    return t
  });
  sleeve=crate===5 && tapes[3].sim.done && tapes[4].sim.done?1:0;
  const box=Parcels.boxes[crate];
  canvas.setAttribute('aria-label',box.name+'。'+box.guide+'松手可以续撕。');
  resize();printCarton();camera();ui();persist();invalidate(12)
}
function ui(){
  el('info').hidden=finished;
  if(finished)return;
  const held=grabbed?.sim.held,blocked=held&&grabbed.blocked;
  const done=tapes.filter(t=>t.sim.done).length;
  const free=freeStrips();
  el('hint').hidden=!!held&&!blocked;
  el('meter').hidden=!held||!!blocked;
  el('gesture').style.display='none';
  if(held&&!blocked){
    const p=grabbed.sim.p;
    el('bar').style.transform='scaleX('+p+')';el('percent').textContent=Math.floor(p*100)+'%'
  }else{
    const title=blocked?blockedCue(grabbed):free.length===1?actionCue(free[0]):
      free.length===0?'展开礼纸…':[
        '从两侧黄耳，顺箭头撕','两端起手，沿箱身长拉','沿黄耳横揭，顺序任选',
        '先揭交叉处的花纹带','从上方黄耳起手','先揭开两道短横封'
      ][crate];
    if(el('caption').textContent!==title)el('caption').textContent=title
  }
  el('sub').hidden=false;
  const caption=Parcels.boxes[crate].name+'  '+done+' / '+tapes.length+(held?'':crate===4?
    '  ·  转角松手换下一段':crate===5?'  ·  '+(sleeve<1?'外层礼带':'内层胶带'):'  ·  松手可续撕');
  if(el('sub').textContent!==caption)el('sub').textContent=caption
}

// Contain the supplied illustration on the physical floor of each package.
// Compensate for the lid aspect ratio before uploading the paper texture.
function printCargo(g,image,tw,th){
  if(!crate){g.drawImage(image,-513,-578,1026,1156);return}
  const ratio=image.naturalWidth/image.naturalHeight;
  const relative=ratio*HALF/w;
  const sx=.92*tw*min(1,relative),sy=.92*th*min(1,1/relative);
  g.drawImage(image,-sx/2,-sy/2,sx,sy)
}
function printCarton(){
  if(!crate){
    texs.l=texture(lidTexture(false));texs.r=texture(lidTexture(true));texs.side=texture(sideTexture());
    return
  }
  const board=illustratedLid();
  for(let i=0;i<2;i++){
    const half=board.width/2;
    const split=surface(half,board.height,(g,x,y)=>{
      g.drawImage(board,half*i,0,half,y,0,0,half,y);edge(g,x,y,14,true)
    });
    texs[i?'r':'l']=texture(split)
  }
  texs.side=texture(outerWall());
  if(crate===3||crate===5)texs.ribbon=texture(wovenStrip());
  if(crate===5)texs.sleeve=texture(giftPaper());
}
function drawSleeve(){
  if(crate!==5||sleeve>=1)return;
  const travel=smooth(0,1,sleeve);
  for(const sign of [-1,1]){
    const mesh=[];
    let x=w*sign*(1+1.4*travel*travel),z=.066;
    // Integrating the tangent along the paper keeps every strip the same
    // length as the free edges curl back and fall off the sides of the lid.
    const count=38;
    for(let i=0;i<=count;i++){
      const u=i/count;
      const slope=(2.48+.49*u)*smooth(.01,.82,travel+.44*u*travel);
      const nx=sign*sin(slope),nz=cos(slope);
      if(i){x-=sign*w*nz/count;z+=w*sin(slope)/count}
      for(const s of [1,-1])mesh.push(x,s*HALF,z,nx,0,nz,.5+.5*(1-u)*sign,(1-s)*.5,0);
    }
    draw(mesh,0,texs.sleeve)
  }
}
const cartonColors=[
  null,['#d3a16a','#a87444','#425344','#ffeabd'],
  ['#e8d7b7','#a68a65','#26516a','#f9e6b9'],
  ['#ce975d','#a86e42','#613821','#ffedbd'],
  ['#c8c3a3','#9a936d','#23564e','#fff6d9'],
  ['#ffdfa6','#bf5435','#ad452b','#ffedb8']
];
function outerWall(){
  const [,tone,ink,light]=cartonColors[crate];
  return surface(1080,Math.round(1080*HEIGHT/(2*w)),(g,x,y)=>{
    paper(g,x,y,tone);
    const stripe=Math.min(y*.28,90);
    g.fillStyle=ink;g.fillRect(0,0,x,12);g.fillRect(0,y-23,x,6);
    rounded(g,66,y*.5-stripe,230,stripe*2,15,ink);
    paw(g,124,y*.5+.075*stripe,Math.min(92,stripe*1.75),light);
    label(g,'0'+(crate+1),227,y*.5,Math.min(78,stripe*1.55),light,850);
    label(g,['','WOOD','BAKE','COFFEE','TABLE','COOKIE'][crate],x*.497,y*.54,Math.min(stripe,43),light,800);
    barcode(g,772,y*.5-stripe*.7,201,stripe*1.35,ink);
    edge(g,x,y,17,true)
  })
}
function wovenStrip(){
  return surface(272,1432,(g,x,y)=>{
    const cloth=crate===3?'#126357':'#b32d28',ink='#ffe29a';
    g.fillStyle=cloth;g.fillRect(0,0,x,y);
    for(let i=0;i<x;i+=3){
      g.fillStyle=i%2?'#fff8be20':'#1d221b24';g.fillRect(i,0,1,y)
    }
    for(const u of [13,26,x-26,x-13]){
      g.fillStyle=ink;g.fillRect(u,0,3,y)
    }
    for(let i=0;i<6;i++){
      const t=i*238+86;
      if(crate===3)paw(g,136,t,102,ink,PI);
      else littleStar(g,136,t,56,ink);
      for(const off of [0,31])path(g,[[96,t+72+off],[136,t+97+off],[176,t+72+off]],ink,11)
    }
    fibers(g,x,y,.34)
  })
}
function littleStar(g,x,y,r,ink){
  path(g,Array.from({length:8},(_,i)=>{
    const a=i*PI/4,d=r*(i%2?.34:1);return [x+cos(a)*d,y+sin(a)*d]
  }),ink)
}
function giftPaper(){
  return surface(1024,1056,(g,x,y)=>{
    paper(g,x,y,'#1d6f62');
    for(let i=0;i<10;i++)for(let j=0;j<10;j++){
      const u=55+118*i+52*(j%2),v=43+118*j;
      if((i+j)%3===0)paw(g,u,v,53,'#f5ba68',(i%2?.4:-.4));
      else if(i%3===1)littleStar(g,u,v,33,'#f8dd9e');
      else {
        oval(g,u,v,30,30,'#ffe3a0');oval(g,u,v,24,24,'#297569');
        littleStar(g,u,v,17,'#f8dba0');
      }
      littleStar(g,u+54,v+41,9,'#f8dba0')
    }
    for(let i=0;i<3;i++){
      g.strokeStyle='#f9dba8';g.lineWidth=3;
      g.strokeRect(13+i*7,13+i*7,x-26-i*14,y-26-i*14)
    }
    for(const side of [-1,1])for(const end of [-1,1]){
      const a=side<0?0:x,b=end<0?0:y;
      path(g,[[a,b],[a-255*side,b],[a,b-255*end]],'#0a3b3e37');
      path(g,[[a-255*side,b],[a,b-255*end]],'#ffecb749',3)
    }
    edge(g,x,y,18,true)
  })
}
function illustratedLid(){
  const [base,,ink,light]=cartonColors[crate],factor=Math.floor(646/max(w,HALF));
  const x=2*Math.floor(w*factor),y=Math.floor(2*HALF*factor);
  return surface(x,y,g=>{
    paper(g,x,y,base);
    g.save();g.translate(x/2,y/2);g.scale(factor/100,factor/100);
    const W=w*100,H=HALF*100;
    g.strokeStyle=ink;g.lineWidth=1.35;
    for(const margin of [8,11])g.strokeRect(margin-W,margin-H,2*(W-margin),2*(H-margin));
    if(crate===1){
      // A screen-printed rolling pin and continuous grain on the long crate.
      for(let i=0;i<40;i++){
        const u=rng()*W*2-W;
        path(g,[[u,16-H],[u+(rng()-.5)*6,-45],[u-2,H-16]],'#8747203e',.42)
      }
      rounded(g,-9,-186,18,370,8,ink);
      rounded(g,-32,-143,64,286,11,ink);
      rounded(g,-28,-139,56,278,9,base);
      for(const k of [-1,1]) {
        rounded(g,11*k,-134,3,268,1,ink);
        for(const p of [153,160])rounded(g,-13,p*k,26,4,2,ink);
      }
      label(g,'烘 焙 木 作',0,-214,14,ink,900);
      paw(g,0,217,37,ink);
    }else if(crate===2){
      rounded(g,-180,-96,360,192,25,ink);
      rounded(g,-171,-87,342,174,20,base);
      rounded(g,-163,-79,326,158,13,ink);
      for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++){
        const u=i*61,v=j*47;
        oval(g,u,v,22,18,light);
        if(i%2===0)paw(g,u,v+1,22,ink);
        else littleStar(g,u,v,13,ink)
      }
      label(g,'S E A S I D E   •   B A K E W A R E',0,-131,11,ink,750);
      label(g,'防 粘 烤 盘',0,132,16,ink,800);
    }else if(crate===3){
      for(const sign of [-1,1]){
        for(const a of [0,24,48]) {
          const u=sign*(122-a*.37);
          oval(g,u,a-24,8,13,ink,.45);
          path(g,[[u-3,a-17],[u+2,a-33]],base,1.3)
        }
      }
      g.strokeStyle=ink;g.lineWidth=9;g.beginPath();g.arc(59,5,32,-PI/2,PI/2);g.stroke();
      rounded(g,-68,-35,132,102,[8,8,54,54],ink);
      rounded(g,-86,72,172,8,4,ink);paw(g,0,13,70,light);
      for(const sign of [-1,0,1]){
        g.beginPath();g.moveTo(sign*21,-54);g.bezierCurveTo(sign*21+17,-74,sign*21-17,-71,sign*21,-92);
        g.lineWidth=4;g.stroke()
      }
      label(g,'小 心 轻 放',0,-135,17,ink,800);
      label(g,'M O R N I N G   C O F F E E',0,128,12,ink,900)
    }else if(crate===4){
      for(let j=-1;j<=1;j++){
        const u=j*61;
        rounded(g,u-6,-61,12,206,6,ink);
        if(j===0)oval(g,u,-81,22,47,ink);
        else if(j<0){
          rounded(g,u-17,-79,34,34,12,ink);
          for(const k of [-1,0,1])rounded(g,u+14*k-3,-126,6,59,3,ink)
        }else rounded(g,u-6,-124,26,83,[6,19,3,6],ink);
        oval(g,u,126,2.5,4.1,light);
      }
      label(g,'餐 具 三 件 套',0,-157,15,ink,780);
      label(g,'S E A S I D E',0,165,12,ink)
    }else{
      for(const side of [-1,1])for(const y of [-109,0,109]){
        const x=side*87;
        oval(g,x,y,45,45,ink);oval(g,x,y,41,41,'#df9444');
        for(let j=0;j<14;j++)oval(g,x+36*cos(j*TAU/14),y+36*sin(j*TAU/14),2.6,2.6,light);
        if(side<0)paw(g,x,y+2,47,light,.14);
        else littleStar(g,x,y,25,light)
      }
      label(g,'曲 奇',0,6,17,ink,900)
    }
    g.restore()
  })
}
