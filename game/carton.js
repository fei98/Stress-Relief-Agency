// Workshop parcel. Geometry and contact are evaluated in the same local
// coordinate system as the original transparent adhesive mesh.
let frames=0,raf=0,last=0,elapsed=0,strokes=0;
let startX=0,startY=0,firstPos=[0,0],keyTravel=0,heldKey='',stroke=1,strokeCounted=false;
let noticeTimer=0;
const fastenings=[
  // Height, direction, width, skew, length along the lid.
  [ 1.41,  1, .220, -.068, .99],
  [  .46, -1, .244,  .081, .79],
  [ -.47,  1, .185,  .025, .73],
  [-1.34, -1, .254, -.065, .99]
];
function setupAxes(t){
  if(!t.horizontal){
    t.b=[0,1,0];t.center=[0,0,0];t.start=-HALF+.255;t.end=HALF-.095;t.radius=.303;
  }else{
    const [y,dir,width,skew,span]=fastenings[t.index-1];
    const sign=variation%2?-dir:dir;
    const angle=variation%2?-skew:skew;
    const run=(variation>=2?(1.69-span):span)*w;
    t.b=[sign*cos(angle),sign*sin(angle),0];t.center=[0,y,.031];
    t.start=-run+.381;t.end=run-.09;t.radius=width;
  }
  t.a=[t.b[1],-t.b[0],0];
  t.run=t.end-t.start;
  t.clear=(-t.start+.35)/t.run;
}
function obstruction(){
  const crossings=tapes.slice(1).filter(t=>!t.sim.done&&t.sim.p<t.clear);
  return crossings[crossings.length-1]
}
function blocking(t){
  if(t.horizontal)return false;
  const crossing=obstruction();
  if(!crossing)return false;
  t.stop=clamp((crossing.center[1]-crossing.radius-.038-t.start)/t.run);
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
  return t.horizontal?(t.b[0]>0?'向右揭开横封':'向左揭开横封'):'沿中缝向上撕开'
}
function persist(){
  const raw=JSON.stringify({v:2,variation,strokes,cleared:revealed,
    tapes:tapes.map(t=>[t.sim.p,clamp(t.sim._pulled,t.sim.p,1)])});
  sendToBook({raw,first:firstTouch,chain:0})
}
function reward(){
  if(revealed)return;
  revealed=true;persist();sendToBook({finished:true,strokes,quality:strokes===tapes.length})
}
function beginStage(){
  if(active!==null||keys)cancelGrab();
  const data=bootConfig.raw?JSON.parse(bootConfig.raw):null;
  variation=data?.variation??(bootConfig.variant%4);
  strokes=data?.strokes||0;
  finished=revealed=!!data?.cleared;elapsed=revealed?2:0;open=revealed?1:0;last=0;
  active=grabbed=null;keys=false;heldKey='';
  tapes=Array.from({length:fastenings.length+1},(_,i)=>{
    const t=Object.assign(newTape(i!==0,i!==0),{index:i,snapped:false});
    const m=t.sim;
    if(i>0){
      // A short strip releases in two softer bursts. Long strips have more adhesive ridges.
      m._sticks=i===2||i===3?[[.31,.072,.85],[.73,.052,.79]]:
        [[.14,.042,.9],[.46,.072,.93],[.83,.043,.78]]
    }
    if(data){
      const [p,pulled]=data.tapes[i];
      m.p=m._target=t.lastP=p;
      m._pulled=pulled;
      if(p>=m._finishAt){m._complete();t.fly=1;t.elapsed=1;t.snapped=true}
    }
    return t
  });
  canvas.setAttribute('aria-label','透明胶封箱。任选一侧黄色拉片，沿箭头揭掉四条横封，再向上揭开中缝。松手可以续撕。');
  resize();camera();ui();persist();invalidate(12)
}
function ui(){
  el('info').hidden=finished;
  if(finished)return;
  const held=grabbed?.sim.held,blocked=held&&grabbed.blocked;
  const done=tapes.filter(t=>t.sim.done).length;
  const remaining=tapes.slice(1).filter(t=>!t.sim.done);
  el('hint').hidden=!!held&&!blocked;
  el('meter').hidden=!held||!!blocked;
  el('gesture').style.display='none';
  if(held&&!blocked){
    const p=grabbed.sim.p;
    el('bar').style.transform='scaleX('+p+')';el('percent').textContent=Math.floor(p*100)+'%'
  }else{
    const label=blocked?'压住了，先揭横封':remaining.length===1?actionCue(remaining[0]):
      remaining.length?'从两侧黄耳，顺箭头撕':'沿着中缝向上撕';
    el('caption').textContent=label
  }
  el('sub').hidden=false;
  el('sub').textContent='透明胶  '+done+' / '+tapes.length+
    (held?'':remaining.length>1?'  ·  横封任选顺序':'  ·  松手可续撕')
}
