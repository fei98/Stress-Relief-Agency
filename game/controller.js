// Input and state transitions for both embedded scenes and workbench steps.
let effects=[],vistaFrame='',practiceSource=null;
const stat=()=>R.metrics[R.k];
function metric(){return {moves:0,errors:0,first:null,chain:0}}
function moveCount(ok=true,qualifies=ok,chain=0){
  const m=stat();m.moves++;if(!ok){m.errors++;beep('wrong')}
  if(m.first===null)m.first=qualifies;
  m.chain=max(m.chain,chain)
}
function burst(x,y,n=15,color=GOLD){
  if(reduced)return;
  for(let i=0;i<n;i++){
    const a=Math.random()*TAU;
    effects.push({x,y,dx:cos(a)*(1+Math.random()*3.8),dy:sin(a)*3-1.8,size:4+Math.random()*9,born:performance.now(),color:i%2?color:WHITE})
  }
  if(effects.length>110)effects.splice(0,effects.length-110);wake()
}
function solve(){
  if(advanceAt||R.finished)return;
  elapsed();R.solved=true;advanceAt=performance.now()+(reduced?600:T==='frost'?1950:1410);
  burst(360,366,28);beep('collect');
  feedback();persist();wake()
}

function enter(id,replay=false,route=''){
  if(!Campaign.canEnter(db,id) || account.switching)return;
  unlockAudio();
  if(active){cancelDrag();persist()}
  hideDialog();clearTransition();dropScene();pageMode(true);screen='play';
  const order=Campaign.level(id);
  visitingWarehouse=!!(route==='warehouse'&&order.minimum&&recordFor(id).done);
  const previous=recordFor(id);
  const cards=!!(route==='cards' && order.artwork==='arcade' && previous.art &&
    previous.work?.contacts && previous.work?.buttons);
  const extra=!!((route==='extra'||cards) && order.extra && previous.done && !currentDraft(id) &&
    (order.key!=='lemon-tart'||recordFor(id).art));
  practiceSource=null;L=order;db.last=L.id;db.chapter=Campaign.pageOf(id);
  const saved=replay||visitingWarehouse||extra?null:currentDraft(id);
  R=saved||{k:extra?L.steps.indexOf(L.extra.start):0,s:null,crate:-1,work:{},extra,
    metrics:L.steps.map(metric),assisted:false,
    time:0,variant:recordFor(id).plays,embedded:{},finished:false,solved:false,stepTimes:L.steps.map(()=>0)};
  if(!saved&&route==='extend'&&order.batch&&previous.art&&previous.done){
    R.s=GAMES[order.artwork].validate(previous.art,false);
  }
  if(cards && extra){
    R.k=order.steps.indexOf('arcade');
    R.work=JSON.parse(JSON.stringify(previous.work));
    for(let i=order.steps.indexOf(order.extra.start);i<R.k;i++)R.metrics[i].moves=1;
    R.s=GAMES.arcade.validate(previous.art,true);
    R.s.delivered=false;R.s.card=-1;
    R.s.mask=R.s.mask.map(value=>value===7?0:value);
  }
  if(!visitingWarehouse)db.drafts[id]=R;
  $('num').textContent=zero(L.id);$('levelName').textContent=L.name;
  lastTime=performance.now();startStep()
}

function startStep(){
  clearTransition();Q=null;effects=[];dropScene();
  T=L.steps[R.k];
  hideWarehouse();
  $('batchDock').hidden=!L.batch;
  $('batchDock').dataset.marker='';
  $('deliver').hidden=true;
  $('reset').title=L.batch?'只重做当前物件':'重置这一步';
  $('reset').hidden=false;
  $('levelName').textContent=L.name;
  if(T==='box'){
    if(R.crate===-1){showWarehouse();return}
    $('rack').hidden=false;
    $('levelName').textContent=Parcels.boxes[R.crate].name+'箱';
  }
  if(L.key==='lemon-tart' && (R.k>=2 || R.extra))$('previewTray').hidden=false;
  const frame=!!Campaign.embedded[T];
  $('linger').hidden=true;
  $('leaveLoop').hidden=!R.practice;
  $('help').hidden=!!R.practice;
  $('reset').disabled=false;
  $('hint').disabled=false;
  $('embed').hidden=!frame;canvas.hidden=frame;$('vista').hidden=frame;
  app.classList.toggle('onBench',!frame);
  app.dataset.station=T;
  $('progress').innerHTML=L.steps.map((_,i)=>'<i class="'+(i<R.k?'past':i===R.k?'now':'')+'"></i>').join('');
  $('progress').hidden=L.steps.length===1;
  $('playFoot').classList.toggle('embedded',frame);
  $('playFoot').hidden=T==='console';
  if(frame){
    engine=null;S=null;
    if(!R.solved || L.pauses?.[R.k])loadScene();
    else{stepForward();return}
  }else{
    engine=GAMES[T];
    if(!engine)throw new Error('Unknown game type '+T);
    S=R.s||engine.init(L.id,T);R.s=S;engine.restore?.(S);
    feedback();sizeBoard();wake()
  }
  if(R.solved)restOrProceed();
  persist()
}
// Keep the successful attempt in the durable slot. Extra rounds run independently,
// so on a phone the player can leave at any moment without losing their score.
function restOrProceed(){
  advanceAt=0;
  const pause=L.pauses?.[R.k];
  if(!pause){stepForward();return}
  $('againStep').hidden=!pause[0];
  if(L.key==='lemon-tart'&&R.k>=2)$('previewTray').hidden=false;
  $('playFoot').hidden=true;
  $('leaveLoop').hidden=true;
  $('help').hidden=false;
  $('linger').hidden=false;
  $('againStep').textContent=pause[0];
  const next=R.extra&&L.steps[R.k]===L.extra.end?'摆盘上桌':pause[1];
  $('proceed').innerHTML=next+icon('right');
  $('reset').disabled=true;
  $('linger').classList.toggle('overBox',!!Campaign.embedded[T]);
  if(!Campaign.embedded[T])sizeBoard()
}
function againStep(){
  if(!active || !R.solved || !L.pauses?.[R.k]?.[0])return;
  unlockAudio();
  if(!R.practice)practiceSource=R;
  const variant=R.variant+1,crate=R.crate;
  R={...practiceSource,practice:true,variant,crate,s:null,solved:false,embedded:{},
     stepTimes:practiceSource.stepTimes.slice(),metrics:practiceSource.metrics.map(m=>({...m}))};
  R.metrics[R.k]=metric();
  if(T==='console'){
    // Replay just the repaired handheld, leaving the customer's seven-step job intact.
    const session=JSON.parse(practiceSource.embedded.raw);
    session.variation=variant%4;
    session.finished=false;session.powerOn=false;session.powerSlide=0;
    session.mini=[0,0,.5];session.stepTimes[6]=0;
    R.embedded={raw:JSON.stringify(session)};
  }
  lastTime=performance.now();
  startStep();
  note(T==='jam'||T==='jelly'?'做好后点继续，换成这一份':'自由玩 · 这次不计分，随时可继续',2100)
}
function proceed(){
  if(!active||R.finished||(!R.solved&&!R.practice)||!L.pauses?.[R.k])return;
  cancelDrag(false);unlockAudio();
  if(T==='box'){rackReturn();return}
  if(R.practice){
    const selected=R.solved && (T==='jam'||T==='jelly') ? S : practiceSource.s;
    R=practiceSource;practiceSource=null;S=R.s=selected
  }
  $('linger').hidden=true;
  $('leaveLoop').hidden=true;$('help').hidden=false;$('reset').disabled=false;
  stepForward()
}
$('againStep').onclick=againStep;
$('proceed').onclick=$('leaveLoop').onclick=proceed;
function resetStep(){
  if(!active||R.finished||R.solved)return;
  cancelDrag();clearTransition();
  if(L.batch){
    screen='play';engine.restart(S);engine.restore?.(S);feedback();persist();wake();return
  }
  R.s=null;R.solved=false;R.metrics[R.k]=metric();
  screen='play';R.assisted=R.metrics.some(m=>!!m.helped);
  if(T==='console'){send('reset');return}
  if(T==='box'&&!R.practice&&R.crate>=0&&!db.stock[R.crate]?.cleared)db.stock[R.crate]=null;
  R.embedded={};
  startStep()
}
function stepForward(){
  advanceAt=0;R.solved=false;
  if(['jam','jelly','contacts','buttons'].includes(T))R.work[T]=GAMES[T].validate(S,true);
  if(R.extra&&T===L.extra.end){completed();return}
  if(R.k===L.steps.length-1){completed();return}
  R.k++;R.s=null;R.embedded={};lastTime=performance.now();startStep()
}
// The player decides when to deliver. Reaching the minimum never changes scenes.
function updateBatch(){
  const batch=L.batch;
  const {done,parts,ready}=Campaign.status(L,S);
  const marker=parts.map(Number).join('')+Number(ready)+Number(R.solved);
  if($('batchDock').dataset.marker===T+marker)return;
  $('batchDock').dataset.marker=T+marker;
  $('batchCount').textContent=done+' / '+batch.total+' '+batch.unit;
  $('batchSlots').innerHTML=parts.map(on=>'<i class="'+(on?'full':'')+'"></i>').join('');
  $('batchHint').textContent=R.solved?'正在收好作品…':
    ready?(done===batch.total?'全部完成':'可继续玩，也可交付'):
    done>=batch.need?'还需要不同的器形':
    T==='clay'?'做出两种器形可交付':'再做 '+(batch.need-done)+' '+batch.unit+'可交付';
  $('deliver').hidden=R.solved||!ready;
}
$('deliver').onclick=()=>{
  if(!active||!L?.batch||R.solved||R.finished||Q||modal.open||!Campaign.status(L,S).ready)return;
  S=R.s=engine.validate(S,true);
  engine.restore?.(S);
  unlockAudio();solve()
};
function feedback(){
  if(!engine||!active||!R)return;
  if(L.batch)updateBatch();
  $('hint').disabled=!!R.solved;
  const a=engine.guide(S),act=L.actions[R.k];
  $('goal').textContent=R.solved?'✓ '+act+'完成':a[0];
  $('detail').textContent=R.solved?(L.actions[R.k+1]?'接下来 · '+L.actions[R.k+1]:'委托完成，正在收信'):a[1];
  canvas.setAttribute('aria-label',act+'。'+a[0]+'。'+a[1])
}
function hint(answer=false){
  if(T==='console'||R.solved||R.finished)return;
  if(T==='box'&&R.crate===-1)return;
  const detail=T==='box'?Parcels.boxes[R.crate]:null;
  const tips=detail?['','',detail.guide,detail.answer]:engine.guide(S);
  if(answer){R.assisted=true;stat().helped=true;persist()}
  screen='hint';
  popDialog(answer?'分步解法':'观察线索',L.name+' · '+L.actions[R.k],
    '<p class="intro">'+(answer?tips[3]:tips[2])+'</p><p class="tips">'+(answer?'解法以这一步的初始状态为准。重试会保留前面的进度。':
      L.goals.some(g=>g.unassisted)?'看分步解法会影响本次独立完成的星。重试这一步可以重新争取。':'使用提示不影响本关星星。')+'</p>'+
    actions(answer?btn('重试这步','reset','pale'):btn('看分步解法','answer','pale'),btn('继续玩','close')))
}
function dropScene(){
  stopPeelAudio();
  if(child)child.remove();child=null;$('embed').replaceChildren()
}
function send(action){child?.contentWindow?.postMessage({channel:'sra-v2',action,on:!!db.sound},'*')}
function loadScene(){
  const f=document.createElement('iframe');child=f;
  const pack=SCENES[Campaign.embedded[T]];
  const config=JSON.stringify({...R.embedded,id:L.id,sound:db.sound,variant:R.variant,reduced,crate:R.crate,cargo:T==='box'?Depot.image(R.crate):null}).replace(/</g,'\\u003c');
  f.title=L.name;f.setAttribute('aria-busy','true');f.setAttribute('sandbox','allow-scripts');
  f.srcdoc=pack.replace('__AGENCY_REDUCED__',String(!!reduced)).replace('__AGENCY_SCENE_BOOT__',()=>config);
  $('embed').append(f);
  note('正在铺好工作台…',4600)
}
addEventListener('message',ev=>{
  const d=ev.data;
  if(!active||!child||ev.source!==child.contentWindow||d?.channel!=='sra-v2'||d.id!==L.id||R.finished)return;
  if(d.fx==='peel'){
    if(Number.isFinite(d.rate)&&Number.isFinite(d.strain))peelSound(clamp(d.rate,0,4),clamp(d.strain));
    return
  }
  if(['pop','snap','tick','spark'].includes(d.fx)){beep(d.fx);return}
  if(d.restart){resetStep();return}
  if(d.ready){child.setAttribute('aria-busy','false');send('sound');if(!R.practice)$('note').hidden=true;return}
  if(d.raw&&typeof d.raw==='string'&&d.raw.length<75000){
    if(T==='box'){
      try{storeCrate(d.raw)}catch{return}
    }
    R.embedded={raw:d.raw,first:d.first,chain:d.chain};
    persist()
  }
  if(d.finished&&!R.solved){
    if(T==='console'){R.special=d.flags;R.times=d.times;stat().moves=1}
    else if(!R.practice)updateInventory()
    else if(R.retryBox&&d.quality&&practiceSource){
      practiceSource.metrics[0].first=true;
      note('整箱一次揭完，补星挑战成功')
    }
    elapsed();R.solved=true;$('hint').disabled=true;persist();
    advanceAt=performance.now()+(reduced?480:T==='console'?1780:1130);wake()
  }
});
function sizeBoard(){
  if(!active||!engine)return;
  const a=$('stageArea').getBoundingClientRect(),k=min(a.width/720,a.height/810);
  if(k<=0)return;
  const key=[T,a.width,a.height,devicePixelRatio].join(',');
  if(key!==vistaFrame){paintBench($('vista'),T);vistaFrame=key}
  const px=min(2.7,devicePixelRatio||1);
  canvas.style.width=720*k+'px';canvas.style.height=810*k+'px';
  canvas.width=round(720*k*px);canvas.height=round(810*k*px);wake()
}
function coords(ev){
  const b=canvas.getBoundingClientRect();
  return [(ev.clientX-b.x)*720/b.width,(ev.clientY-b.y)*810/b.height]
}
function paint(){
  if(!engine||!active||!S||R.finished)return;
  const g=ctx;
  g.setTransform(canvas.width/720,0,0,canvas.height/810,0,0);
  g.clearRect(0,0,720,810);
  g.save();engine.draw(g,S,Q);g.restore();
  const time=performance.now();
  effects=effects.filter(s=>time-s.born<580);
  for(const p of effects){
    const t=(time-p.born)/580;
    g.globalAlpha=clamp(1-t);star(g,p.x+p.dx*t*48,p.y+p.dy*t*64+t*t*87,p.size*(1-t*.45),p.color,4,t*2)
  }
  g.globalAlpha=1
}
function tick(time){
  raf=0;
  if(!active||document.hidden||modal.open||R.finished)return;
  clock=time/1000;
  const due=advanceAt&&time>=advanceAt;
  if(due){restOrProceed();return}
  if(engine)paint();
  if(advanceAt||effects.length||(!reduced&&engine?.live?.(S)))wake()
}
function wake(){if(!raf)raf=requestAnimationFrame(tick)}
canvas.addEventListener('pointerdown',ev=>{
  if(!engine||Q||R.finished||R.solved||ev.button!==0||!ev.isPrimary)return;
  unlockAudio();ev.preventDefault();const p=coords(ev),snapshot=JSON.stringify(S),m=JSON.stringify(stat());
  const q=engine.down(S,p);
  if(!q){wake();return}
  Q=Object.assign(q,{pointer:ev.pointerId,start:p,pos:p,prev:p,snapshot,ms:m,moved:false});
  canvas.setPointerCapture(ev.pointerId);canvas.style.cursor='grabbing';wake()
});
function dragAt(ev){
  if(!Q||ev.pointerId!==Q.pointer||R.solved)return;
  const p=coords(ev);
  Q.prev=Q.pos;Q.pos=p;
  if(dist(p,Q.start)>6)Q.moved=true;
  if(Q.moved){engine.move?.(S,Q,p);wake()}
}
canvas.addEventListener('pointermove',ev=>{
  if(!Q)return;
  for(const it of ev.getCoalescedEvents?.()||[])dragAt(it);
  dragAt(ev)
});
function cancelDrag(save=true){
  if(!Q)return;
  const q=Q;Q=null;
  if(!R.solved){
    stopPeelAudio();S=JSON.parse(q.snapshot);R.s=S;R.metrics[R.k]=JSON.parse(q.ms);
    engine.restore?.(S)
  }
  canvas.style.cursor='grab';
  if(canvas.hasPointerCapture(q.pointer))canvas.releasePointerCapture(q.pointer);
  if(save)persist();feedback();wake()
}
function endDrag(ev){
  if(!Q||ev.pointerId!==Q.pointer)return;
  dragAt(ev);
  const q=Q;
  if(!q.moved){
    if(!engine.tap?.(S,q,q.pos)){cancelDrag();note('按住物件拖动试试');return}
  }else if(!R.solved)engine.up?.(S,q,q.pos);
  Q=null;canvas.style.cursor='grab';feedback();persist();wake()
}
canvas.addEventListener('pointerup',endDrag);
for(const name of ['pointercancel','lostpointercapture'])canvas.addEventListener(name,e=>{if(Q?.pointer===e.pointerId)cancelDrag()});
function suspend(){
  cancelDrag();persist();lastTime=0;send('pause');
  if(account.bound && !account.paused && db.sync?.dirty)account.sync()
}
addEventListener('pagehide',suspend);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)suspend();else{if(active)lastTime=performance.now();wake()}
});
addEventListener('resize',()=>{if(active){cancelDrag();if(!$('stockroom').hidden)sizeWarehouse();else sizeBoard()}else paintCover(Campaign.pages[db.chapter].chapter%climates.length)});
modal.addEventListener('close',()=>{if(active&&!modal.open)wake()});
addEventListener('keydown',e=>{
  if(modal.open)return;
  if(active){
    if(e.code==='Escape')home();if(e.key==='h')$('hint').click();
  }else if(e.code==='ArrowRight'||e.code==='ArrowLeft')chapter(db.chapter+(e.code==='ArrowRight'?1:-1))
});
loadBook();initCenter();soundLabel();pageMode(false);chapter(db.chapter);
app.setAttribute('aria-busy','false');
