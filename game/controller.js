
// Shared input, persistence and scene transitions. A tap never counts as a drag.
let audio=null,effects=[],vistaFrame='';
const frameLevel=()=>[1,2,3,15].includes(L.id);
const stat=()=>R.metrics[R.k];
function metric(){return {moves:0,errors:0,first:null,chain:0}}
function moveCount(ok=true,qualifies=ok,chain=0){
  const m=stat();m.moves++;if(!ok)m.errors++;
  if(m.first===null)m.first=qualifies;
  m.chain=max(m.chain,chain);
  beep(ok?'move':'wrong')
}
function soundLabel(){
  $('sound').innerHTML=icon(db.sound?'sound':'mute');
  $('sound').title=db.sound?'关闭音效':'开启音效';
  $('sound').setAttribute('aria-label',$('sound').title);
  $('sound').setAttribute('aria-pressed',String(!!db.sound))
}
function beep(type){
  if(!db.sound)return;
  try{
    const Context=window.AudioContext||window.webkitAudioContext;
    if(!Context)return;
    audio=audio||new Context();
    if(audio.state==='suspended')audio.resume().catch(()=>{});
    const a=audio,f=a.createOscillator(),v=a.createGain();
    const [b,e,t,vol]={move:[570,186,.066,.055],wrong:[181,89,.12,.061],collect:[550,1760,.127,.045],pop:[720,283,.05,.047],snap:[1250,320,.126,.08]}[type]||[550,220,.062,.056];
    const when=a.currentTime;f.type='sine';f.frequency.setValueAtTime(b,when);f.frequency.exponentialRampToValueAtTime(e,when+t);
    v.gain.setValueAtTime(.0001,when);v.gain.exponentialRampToValueAtTime(vol,when+.004);
    v.gain.exponentialRampToValueAtTime(.0001,when+t);f.connect(v);v.connect(a.destination);f.start();f.stop(when+t+.02)
  }catch{}
}
$('sound').onclick=()=>{db.sound=!db.sound;soundLabel();beep('move');send('sound');persist()};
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
  elapsed();R.solved=true;advanceAt=performance.now()+(reduced?520:1350);
  burst(360,366,28);beep('collect');
  feedback();persist();wake()
}
function enter(id,replay=false){
  if(!BOOK.levels[id-1])return;
  if(active){cancelDrag();persist()}
  hideDialog();clearTransition();dropScene();pageMode(true);screen='play';
  L=BOOK.levels[id-1];db.last=L.id;db.chapter=floor((L.id-1)/5);
  const e=recordFor(L.id);
  const saved=replay?null:currentDraft(id);
  R=saved||{k:0,s:null,metrics:L.steps.map(metric),found:false,assisted:false,seal:false,
    time:0,variant:e.plays,previous:countOf(L.id),embedded:{},finished:false,solved:false};
  if(!R.stepTimes)R.stepTimes=L.steps.map((_,i)=>i===R.k?R.time:0);
  if(R.assisted&&!R.metrics.some(m=>m.helped))R.metrics[R.k].helped=true;
  db.drafts[id]=R;
  $('num').textContent=zero(L.id);$('levelName').textContent=L.name;
  app.style.backgroundColor=climates[db.chapter][6];lastTime=performance.now();
  startStep()
}
function startStep(){
  clearTransition();Q=null;effects=[];dropScene();
  T=L.steps[R.k].split('.')[0];
  const legacy=frameLevel();
  $('hint').disabled=false;
  $('embed').hidden=!legacy;canvas.hidden=legacy;$('vista').hidden=legacy;
  $('progress').innerHTML=L.steps.map((v,i)=>'<i class="'+(i<R.k?'past':i===R.k?'now':'')+'"></i>').join('');
  $('find').hidden=R.found||L.id===15;
  $('playFoot').classList.toggle('embedded',legacy);
  initTreasure();
  if(legacy){
    engine=null;S=null;
    $('playFoot').hidden=L.id===15;
    if(!R.solved)loadScene();
    else {completed();return}
  }else{
    engine=GAMES[T];
    if(!engine)throw new Error('Unknown game type '+T);
    S=R.s||engine.init(L.id,L.steps[R.k]);R.s=S;engine.restore?.(S);
    $('playFoot').hidden=false;
    if(R.solved)advanceAt=performance.now()+450;
    feedback();sizeBoard();wake()
  }
  persist()
}
function resetStep(){
  cancelDrag();clearTransition();R.s=null;R.solved=false;R.metrics[R.k]=metric();
  screen='play';R.assisted=R.metrics.some(m=>!!m.helped);
  if(L.id===15){send('reset');return}
  if(frameLevel())R.embedded={};
  startStep()
}
function stepForward(){
  advanceAt=0;R.solved=false;
  if(R.k===L.steps.length-1){completed();return}
  R.k++;R.s=null;lastTime=performance.now();startStep()
}
function feedback(){
  if(!engine||!active||!R)return;
  $('hint').disabled=!!R.solved;
  const a=engine.guide(S);
  const act=L.actions.split('／')[R.k];
  $('goal').textContent=R.solved?'✓ '+act+'完成':a[0];
  $('detail').textContent=R.solved?(L.actions.split('／')[R.k+1]?'接下来 · '+L.actions.split('／')[R.k+1]:'委托完成，正在收信'):a[1];
  canvas.setAttribute('aria-label',act+'。'+a[0]+'。'+a[1])
}
function hint(answer=false){
  if(L.id===15||R.solved||R.finished)return;
  const tips=[
    ['黄色拉片能让胶带先翘起。','从黄色拉片按住不松，顺着纸箱中缝一直往上拉到另一端。'],
    ['看交叉处完整连续的是哪一层。','先拉交叉处压在上面的那条，沿箭头方向揭到底。红条是横拉，透明条是向上拉。'],
    ['气泡相碰能合为一团。','找出能串起来的三颗，拖第一颗穿过后两颗直到离开卡片边缘。余下两颗再一起推出去。']
  ];
  const [a,b,c,d]=frameLevel()?['','',...tips[L.id-1]]:engine.guide(S);
  if(answer){R.assisted=true;stat().helped=true;persist()}
  screen='hint';
  popDialog(answer?'分步解法':'观察线索',L.name+' · '+L.actions.split('／')[R.k],
    '<p class="intro">'+(answer?d:c)+'</p><p class="tips">'+(answer?'解法以本步初始状态为准。可以重置这一步，前面的进度会保留。':'查看分步解法只会影响本次独立解谜星，其他目标仍可获得。')+'</p>'+
    actions(answer?btn('重试这步','reset','pale'):btn('看分步解法','answer','pale'),btn('继续玩','close')))
}
function dropScene(){
  if(child)child.remove();child=null;$('embed').replaceChildren()
}
function send(action){child?.contentWindow?.postMessage({channel:'sra-v2',action,on:!!db.sound},'*')}
function loadScene(){
  const f=document.createElement('iframe');child=f;
  const pack=L.id===15?SCENES.repair:SCENES.parcel;
  const config=JSON.stringify({...R.embedded,id:L.id,sound:db.sound,variant:R.variant}).replaceAll('<','\\u003c');
  f.title=L.name;f.setAttribute('sandbox','allow-scripts');
  f.srcdoc=pack.replace('__AGENCY_SCENE_BOOT__',()=>config);$('embed').append(f);
  note('正在铺好工作台…',4600)
}
addEventListener('message',ev=>{
  const d=ev.data;
  if(!active||!child||ev.source!==child.contentWindow||d?.channel!=='sra-v2'||d.id!==L.id||R.finished)return;
  if(d.ready){$('note').hidden=true;return}
  if(d.raw&&typeof d.raw==='string'&&d.raw.length<75000){
    R.embedded={raw:d.raw,first:d.first,chain:d.chain};
    persist()
  }
  if(d.finished&&!R.solved){
    if(L.id===15){
      const f=d.flags;R.special=[f.peel,f.precise,f.film,f.bright,f.photo].map(Boolean);R.times=d.times
    }else R.metrics[0]={moves:d.strokes,errors:0,first:!!d.quality,chain:d.quality?3:0};
    elapsed();R.solved=true;$('hint').disabled=true;persist();advanceAt=performance.now()+(L.id===15?2000:1430);wake()
  }
});
function sizeBoard(){
  if(!active||!engine)return;
  const a=$('stageArea').getBoundingClientRect(),k=min(a.width/720,a.height/810);
  if(k<=0)return;
  const key=[db.chapter,a.width,a.height].join(',');
  if(key!==vistaFrame){paintCover(db.chapter,$('vista'));vistaFrame=key}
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
  if(due){stepForward();return}
  if(engine)paint();
  if(advanceAt||effects.length||(!reduced&&engine?.live?.(S)))wake()
}
function wake(){if(!raf)raf=requestAnimationFrame(tick)}
canvas.addEventListener('pointerdown',ev=>{
  if(!engine||Q||R.finished||R.solved||ev.button!==0||!ev.isPrimary)return;
  ev.preventDefault();const p=coords(ev),snapshot=JSON.stringify(S),m=JSON.stringify(stat());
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
    S=JSON.parse(q.snapshot);R.s=S;R.metrics[R.k]=JSON.parse(q.ms);
    engine.restore?.(S)
  }
  canvas.style.cursor='grab';
  if(canvas.hasPointerCapture(q.pointer))canvas.releasePointerCapture(q.pointer);
  if(save)persist();feedback();wake()
}
function endDrag(ev){
  if(!Q||ev.pointerId!==Q.pointer)return;
  dragAt(ev);
  if(!Q.moved){cancelDrag();note('按住物件拖动试试');return}
  const q=Q;
  if(!R.solved)engine.up?.(S,q,q.pos);
  Q=null;canvas.style.cursor='grab';feedback();persist();wake()
}
canvas.addEventListener('pointerup',endDrag);
for(const name of ['pointercancel','lostpointercapture'])canvas.addEventListener(name,e=>{if(Q?.pointer===e.pointerId)cancelDrag()});
function initTreasure(){
  const el=$('find');if(el.hidden)return;
  const left=(L.id+R.k)%2===0,side=left?'left':'right';
  el.style.left=el.style.right='';el.style[side]='-12px';el.style.top=(14+((L.id*13+R.k*9)%56))+'%';
  const g=el.querySelector('canvas').getContext('2d');g.clearRect(0,0,110,116);
  turn(g,55,58,1,left?-.11:.11,()=>{
    box(g,-48,-43,96,86,9,'#fce4ae');box(g,-39,-34,78,68,6,'#e7824e');
    paw(g,left?13:-13,4,.8,'#fff4d6')
  });
  let grab=null;
  el.onpointerdown=e=>{
    if(grab||e.button!==0)return;e.preventDefault();el.setPointerCapture(e.pointerId);
    grab={x:e.clientX,y:e.clientY,id:e.pointerId};
  };
  el.onpointermove=e=>{
    if(!grab||grab.id!==e.pointerId)return;
    const dx=clamp((e.clientX-grab.x)*(left?1:-1),0,90);
    el.style[side]=(-12+dx)+'px'
  };
  el.onpointerup=e=>{
    if(!grab||grab.id!==e.pointerId)return;
    const drawn=(e.clientX-grab.x)*(left?1:-1);grab=null;el.style[side]='-12px';
    if(drawn>=26)collect();else note('把爪印纸签往画面里抽')
  };
  el.onpointercancel=()=>{grab=null;el.style[side]='-12px'};
  el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();collect()}}
}
function suspend(){cancelDrag();persist();lastTime=0;send('pause')}
addEventListener('pagehide',suspend);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)suspend();else{if(active)lastTime=performance.now();wake()}
});
addEventListener('resize',()=>{if(active){cancelDrag();sizeBoard()}else paintCover(db.chapter)});
modal.addEventListener('close',()=>{if(active&&!modal.open)wake()});
addEventListener('keydown',e=>{
  if(modal.open)return;
  if(active){
    if(e.code==='Escape')home();if(e.key==='h')$('hint').click();
  }else if(e.code==='ArrowRight'||e.code==='ArrowLeft')chapter(db.chapter+(e.code==='ArrowRight'?1:-1))
});
loadBook();soundLabel();pageMode(false);chapter(db.chapter);
