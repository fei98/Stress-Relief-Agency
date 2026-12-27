
// Campaign, progress and the integrated earlier scenes.
const app=$('app'),modal=$('sheet');
const canvas=$('board'),ctx=canvas.getContext('2d');
let db=Vault.fresh(), key=Vault.guestKey;
let lastRaw='',lastContent='',mobileMessage='',damagedRaw=null;
let storage=true,active=false,L=null,R=null,S=null,T='',engine=null,Q=null,child=null,advanceAt=0;
let clock=0,raf=0,screen='home',lastTime=0,shelved=0;
function loadBook(){
  let raw;
  try {
    raw=localStorage.getItem(key);
    db=raw?Vault.readLocal(raw):Vault.firstVisit(localStorage.getItem(Vault.legacyKey));
    if(raw && JSON.parse(raw)?.v===3 && !localStorage.getItem(key+'.beforeWorkshop')){
      localStorage.setItem(key+'.beforeWorkshop',raw);
    }
    lastRaw=raw;
    lastContent=Vault.content(db);
  }catch{
    storage=false;
    if(raw!=null){
      let newer=false;
      try{
        const other=JSON.parse(raw);
        newer=other?.v>4 || (other?.v===4 && other.keys?.length>Campaign.total)
      }catch{}
      if(!newer)damagedRaw=raw;
      mobileMessage=newer?'这里有更新版本的存档，已保留原件。请升级后再玩。':
        '存档无法读取，已保留原件。本次进度暂存内存，可在存档管理中恢复备份。'
    }else mobileMessage='本机存储不可用，请及时导出备份。'
  }
}
function elapsed(){
  if(lastTime&&active&&R&&!R.finished){
    const t=performance.now(),seconds=(t-lastTime)/1000;
    if(!R.solved){R.time+=seconds;if(R.stepTimes)R.stepTimes[R.k]+=seconds}
    lastTime=t
  }
}
// Merge independent commissions before writing a full snapshot from any tab.
function mergeProgress(other){
  if(other?.v!==4||!other.entries||!other.drafts)return;
  if(other.savedAt>db.savedAt){
    db.profile=other.profile;
    db.savedAt=other.savedAt;
  }
  for(let i=0;i<db.stock.length;i++){
    const a=db.stock[i],b=other.stock[i];
    if(!b)continue;
    if(!a || (b.cleared&&(!a.cleared||b.strokes<a.strokes)))db.stock[i]=b;
    else if(!a.cleared && !b.cleared && a.variation===b.variation){
      if(b.tapes.every(([p],j)=>p>=a.tapes[j][0]) && b.strokes>a.strokes)db.stock[i]=b
    }
  }
  for(const d of BOOK.levels){
    const id=d.id,e=other.entries[id],current=db.entries[id];
    if(e?.stars?.length===5){
      if(!current)db.entries[id]=e;
      else {
        current.stars=current.stars.map((v,j)=>v||e.stars[j]);
        current.done=current.done||e.done;
        if(e.plays>current.plays){
          current.lastTime=e.lastTime;current.plays=e.plays;
          if(e.art)current.art=e.art;
          if(e.work)current.work=e.work
        }
      }
    }
    const stored=other.drafts[id],open=active&&L?.id===id;
    const cleared=recordFor(id).plays;
    if(!open){
      if(stored&&stored.variant>=cleared)db.drafts[id]=stored;
      else delete db.drafts[id];
    }else if(R.finished||cleared>R.variant){
      if(stored&&stored.variant>=cleared)db.drafts[id]=stored;
      else delete db.drafts[id];
    }
  }
}
function persist(){
  elapsed();
  if(!storage)return;
  try{
    const raw=localStorage.getItem(key);
    if(raw && raw!==lastRaw && !receiveSlot(raw))return;
    const content=Vault.content(db);
    const changed=content!==lastContent;
    if(changed){
      db.savedAt=Date.now();
      if(db.sync)db.sync.dirty=true;
    }
    const next=JSON.stringify(db);
    if(next!==lastRaw){
      localStorage.setItem(key,next);
      lastRaw=next;
    }
    lastContent=content;
    if(changed&&db.sync)account.schedule()
  }catch{
    storage=false;
    mobileMessage='本机保存失败，请先导出备份。'
  }
}
function receiveSlot(raw){
  if(raw===lastRaw)return true;
  const snapshot=Vault.readLocal(raw,key!==Vault.guestKey);
  if(snapshot.generation!==db.generation){
    // An explicit restore in another tab supersedes the old draft.
    if(active){
      Q=null;
      active=false;
      clearTransition();
      dropScene();
      hideDialog();
      pageMode(false);
      screen='home';
    }
    db=snapshot;
    lastRaw=raw;
    lastContent=Vault.content(db);
    soundLabel();
    chapter(db.chapter,false);
    paintCover(Campaign.pages[db.chapter].chapter%climates.length);
    refreshProfileButton();
    return false;
  }
  mergeProgress(snapshot);
  return true
}
addEventListener('storage',ev=>{
  if(ev.key!==key||!ev.newValue)return;
  try{
    const latest=localStorage.getItem(key);
    if(!latest||!receiveSlot(latest))return;
  }catch{return}
  if(!active){refreshProfileButton();if(!modal.open)chapter(db.chapter,false)}
});
function recordFor(id){return db.entries[id]||{stars:[false,false,false,false,false],plays:0,done:false}}
function countOf(id){return recordFor(id).stars.filter(Boolean).length}
function currentDraft(id){return db.drafts[id]}
function stampRow(stars){
  return '<span class="rate" aria-label="'+stars.filter(Boolean).length+' 颗星">'+stars.map(v=>'<span class="'+(v?'hit':'')+'">'+icon('star')+'</span>').join('')+'</span>'
}
function photoFor(id){return pic(Campaign.level(id).icon)}
function highlight(){return Campaign.suggested(db)}
function chapter(n,write=true){
  const pages=Campaign.pages;
  db.chapter=mod(n,pages.length);
  const {chapter:ch,orders}=pages[db.chapter];
  $('chapterIndex').textContent='解压事务所　·　卷 '+zero(ch+1);
  $('chapterName').textContent=BOOK.chapters[ch];
  $('paging').hidden=$('jump').hidden=pages.length<=1;
  $('doneCount').textContent='完成 '+BOOK.levels.filter(d=>recordFor(d.id).done).length+' / '+Campaign.total;
  $('starCount').textContent=BOOK.levels.reduce((s,v)=>s+countOf(v.id),0);
  $('starLimit').textContent=Campaign.totalStars;
  const target=highlight();
  $('orders').classList.toggle('finalPage',orders.length===1&&orders[0].key==='glass');
  $('orders').innerHTML=orders.map(d=>{
    const e=recordFor(d.id),draft=currentDraft(d.id),locked=!Campaign.canEnter(db,d.id);
    const kept=d.batch&&(draft?.s||e.art);
    const view=kept?Campaign.status(d,kept):null;
    const state=locked?icon('lock'):draft?'继续':e.done?(view&&view.done<d.batch.total?'补做':'重玩'):d.id===target?'接单':'';
    const summary=view?'已做 '+view.done+' / '+d.batch.total+' '+d.batch.unit+' · '+d.focus:d.tag;
    return '<button class="job" data-order="'+d.id+'" '+(locked?'disabled aria-label="'+d.name+'，完成第 '+(d.id-1)+' 关后解锁"':'')+'>'+
      '<img alt="" class="pic" src="'+photoFor(d.id)+'"><span class="line"><span class="name"><small>'+zero(d.id)+'</small>'+d.name+
      '</span><span class="jobTag">'+summary+'</span>'+stampRow(e.stars)+'</span>'+
      '<span class="tail '+(d.id===target?'hot':'')+'">'+state+(locked?'':icon('right'))+'</span></button>'
  }).join('');
  if($('orders').classList.contains('finalPage'))endpaper(orders[0]);
  $('jump').innerHTML=pages.length<=1?'':pages.map((s,j)=>'<button class="'+(j===db.chapter?'on':'')+
    '" aria-label="切换到委托簿第 '+(j+1)+' 页" data-chapter="'+j+'"><i></i></button>').join('');
  $('resume').innerHTML=(currentDraft(target)?'继续委托':recordFor(target).done?'再玩一关':'开始委托')+' '+zero(target)+icon('right');
  if(write){paintCover(ch%climates.length);persist()}
}
function pageMode(show){
  $('leaveLoop').hidden=true;$('linger').hidden=true;
  if(!show){visitingWarehouse=false;hideWarehouse();$('batchDock').hidden=true;delete app.dataset.station}
  active=show;$('home').hidden=show;$('play').hidden=!show;
  for(const id of ['brand','stars','album','profile','settings'])$(id).hidden=show;
  for(const id of ['playTitle','back','help','reset'])$(id).hidden=!show;
  app.classList.toggle('playing',show);if(!show)app.classList.remove('onBench')
}
function home(){
  if(active){cancelDrag();persist();db.chapter=Campaign.pageOf(L.id);practiceSource=null}
  lastTime=0;clearTransition();hideDialog();pageMode(false);dropScene();
  Q=null;advanceAt=0;screen='home';
  app.style.removeProperty('background-color');chapter(db.chapter);refreshProfileButton()
}
function popDialog(head,small,html,wide=false){
  if(active){elapsed();lastTime=0;send('pause')}
  $('inner').className=wide?'wide':'';
  $('inner').innerHTML='<div class="letter"><div class="dHead"><div><small>'+small+'</small><h2 id="dialogTitle">'+head+'</h2></div><button class="cap" data-action="close" aria-label="关闭">'+icon('close')+'</button></div>'+html+'</div>';
  if(!modal.open)modal.showModal();modal.scrollTop=0
}
function hideDialog(){if(modal.open)modal.close();if(active)lastTime=performance.now()}

function goals(d,earned){
  const e=recordFor(d.id);
  return '<div class="goals">'+d.goals.map((goal,i)=>'<div class="goalLine '+(e.stars[i]?'hit':'')+'">'+
    icon('star')+goal.label+(earned?.[i]?'<small>新</small>':'')+'</div>').join('')+'</div>'
}
function btn(label,id,style='yellow'){return '<button class="'+style+'" data-action="'+id+'">'+label+'</button>'}
function actions(...buttons){return '<div class="actions">'+buttons.join('')+'</div>'}
let inspecting=null;
function shelf(album=false){
  const count=BOOK.levels.filter(d=>Campaign.collected(db,d.id)).length;
  const art=album?BOOK.levels.filter(d=>d.artwork&&db.entries[d.id]?.art):[];
  screen=album?'album':'shelf';
  popDialog(album?'我的纪念册':'全部委托',album?'已收集 '+count+' / '+Campaign.total:'前一关完成后解锁下一关',
    '<div class="shelf">'+BOOK.levels.map(d=>{
      const found=Campaign.collected(db,d.id),locked=!Campaign.canEnter(db,d.id);
      return '<button data-order="'+d.id+'" class="'+(album&&!found?'off':'')+'"'+(locked?' disabled':'')+'>'+
        '<img alt="" src="'+pic(album?d.souvenir.icon:d.icon)+'"><strong>'+zero(d.id)+'</strong>'+
        '<span>'+(album?(found?d.souvenir.name:'待发现'):d.name)+'</span>'+(locked?icon('lock'):stampRow(recordFor(d.id).stars))+'</button>'
    }).join('')+'</div>'+
    gallery(art)+
    (album?'<aside>重玩可以补星。完成新的作品后，纪念册会展示最新的一件。</aside>':''),Campaign.total>6);
  for(const d of art)drawArtwork(d)
}
function briefing(id,ingame=false){
  if(!Campaign.canEnter(db,id)||account.switching)return;
  const d=Campaign.level(id);inspecting=id;
  screen=ingame?'letter':'brief';
  const e=recordFor(id),run=currentDraft(id),index=stageIndex(d,run);
  const extra=e.done&&d.extra&&!run&&(d.key!=='lemon-tart'||e.art);
  const batchState=d.batch&&(run?.s||e.art);
  const count=batchState?Campaign.status(d,batchState).done:0;
  const location=d.batch?'<div class="roomLine">'+(batchState?'已做 '+count+' / '+d.batch.total+' '+d.batch.unit+' · ':'')+
    (d.key==='clay'?'做出两种器形就能交付':'完成 '+d.batch.need+' '+d.batch.unit+'就能交付')+
    (count<d.batch.total?'，剩下的可以回来做。':'。')+'</div>':d.minimum?'<div class="roomLine">仓库已拆 '+readyBoxes()+' / '+db.stock.length+' 箱 · 进度分别保存</div>':'';
  const memo=Campaign.collected(db,id)?relic(d):'';
  const footer=ingame?actions(btn('回到委托','close')):actions(
    ...(d.batch&&e.done&&!run&&e.art?[btn('接着做','extend','yellow')]:[]),
    ...(d.minimum&&e.done?[btn('回仓库','warehouse','warehouseLink')]:[]),
    ...(extra&&d.artwork==='arcade'&&e.art&&e.work?.buttons&&e.work?.contacts?[btn('直接玩卡带','cards','warehouseLink')]:[]),
    ...(extra?[btn(d.extra.label,'extra','warehouseLink')]:[]),
    ...(run?[btn('从头再来','fresh','pale')]:[]),btn(run?'继续委托':e.done&&d.batch?'重新做一批':e.done?'再次挑战':'接受委托','start',!run&&e.done&&d.batch&&e.art?'pale':'yellow'));
  const route=(d.batch?.items||d.actions).map((act,i)=>'<span class="'+(d.batch?(d.key!=='clay'&&batchState&&Campaign.status(d,batchState).parts[i]?'past':''):(run&&i===index?'current':i<index?'past':''))+'">'+act+'</span>').join('<i>›</i>');
  popDialog(d.name,BOOK.chapters[d.chapter]+'　·　第 '+zero(id)+' 号委托',
    '<img class="introImg" alt="" src="'+photoFor(id)+'"><p class="intro">'+d.ask+'</p><div class="itinerary">'+route+'</div>'+
    location+goals(d)+memo+'<aside>完成委托就能继续。星星可以分次拿齐。'+(!storage?' 本次进度请及时导出备份。':'')+'</aside>'+footer)
}
function stageIndex(d,run){
  if(!run)return 0;
  return run.k
}
function completed(){
  elapsed();lastTime=0;
  if(!R || R.finished || !Campaign.canEnter(db,L.id))return;
  R.finished=true;
  const e=recordFor(L.id),won=R.extra?e.stars:Campaign.evaluate(L,R);
  const fresh=won.map((v,i)=>v&&!e.stars[i]);
  e.stars=e.stars.map((v,i)=>v||won[i]);e.plays++;e.done=true;e.lastTime=R.time;
  if(L.artwork && T===L.artwork)e.art=GAMES[L.artwork].validate(R.s,true);
  if(R.work&&Object.keys(R.work).length)e.work=R.work;
  db.entries[L.id]=e;delete db.drafts[L.id];
  hideWarehouse();persist();dropScene();result(fresh)
}
function relic(d){
  const item=d.souvenir;
  return '<div class="ribbon"><img alt="" src="'+pic(item.icon)+'"><div><b>纪念物 · '+item.name+'</b><span>'+item.note+'</span></div></div>'
}
function drawArtwork(d) {
  const canvas=$('inner').querySelector('[data-art="'+d.id+'"]');
  if(!canvas)return;
  const scale=canvas.closest('.gallery') ? .5 : 1;
  canvas.width=720*scale;canvas.height=810*scale;
  const g=canvas.getContext('2d');
  g.scale(scale,scale);
  drawTimber(g,720,810,d.artwork);
  const e=recordFor(d.id);
  if(d.artwork==='frost' && e.work?.jam && e.work?.jelly)GAMES.jam.tray(g,{...e.work,frost:e.art});
  else GAMES[d.artwork].portrait(g,e.art);
}
function result(fresh){
  screen='result';
  const e=recordFor(L.id),has=Campaign.collected(db,L.id),last=L.id===Campaign.total;
  const spans=R.times?[...R.times,...R.stepTimes.slice(1)]:R.stepTimes;
  const names=R.times?[...L.substeps,...L.actions.slice(1)]:L.actions;
  const total=spans.reduce((a,b)=>a+b,0);
  const times='<details class="times"><summary>回看这次委托</summary><div class="goalLine">总用时　'+total.toFixed(1)+' 秒</div>'+spans.map((t,i)=>
    !t?'':'<div class="goalLine">'+names[i]+'　'+Number(t).toFixed(1)+' 秒</div>').join('')+'</details>';
  const poster=e.art?'<figure class="workPhoto"><canvas data-art="'+L.id+'"></canvas><figcaption>你的作品已收入纪念册</figcaption></figure>':'';
  const batchRecap=L.batch?'<p class="roomLine">已做 '+Campaign.status(L,e.art).done+' / '+L.batch.total+' '+L.batch.unit+
    ' · '+(Campaign.status(L,e.art).done===L.batch.total?'全部完成':'随时可以回来补做')+'</p>':'';
  const end=R.extra?'新回忆已收好':last?'委托全部完成':e.plays>1?'委托完成':'已解锁 · '+Campaign.level(L.id+1).name;
  popDialog(end,'第 '+zero(L.id)+' 关 · '+L.name+' · '+countOf(L.id)+'/5 星',
    poster+'<p class="intro">'+L.reply+'</p>'+batchRecap+(has?relic(L):'')+goals(L,fresh)+times+
    actions(L.batch&&Campaign.status(L,e.art).done<L.batch.total?btn('接着做','more','pale'):btn('重玩','retry','pale'),btn('委托簿','home','pale'),last?btn('看纪念册','collection'):btn('下一关 →','next')));
  if(e.art)drawArtwork(L)
}
function note(s,duration=1550){
  clearTimeout(shelved);$('note').textContent=s;$('note').hidden=false;
  shelved=setTimeout(()=>$('note').hidden=true,duration)
}
function clearTransition(){
  advanceAt=0;clearTimeout(shelved);$('note').hidden=true
}
function closeSheet(){
  if(accountBack())return;
  if(screen==='art')return shelf(true);
  if(screen==='result')return home();
  hideDialog();screen=active?'play':'home'
}
$('inner').addEventListener('click',ev=>{
  const b=ev.target.closest('button');if(!b)return;
  if(b.disabled)return;
  if(b.dataset.view){visitArt(Number(b.dataset.view));return}
  if(b.dataset.order){
    const n=Number(b.dataset.order);
    if(Campaign.canEnter(db,n))briefing(n);
    return
  }
  const fns={
    warehouse:()=>enter(inspecting,false,'warehouse'),extra:()=>enter(inspecting,false,'extra'),
    cards:()=>enter(inspecting,false,'cards'),
    extend:()=>enter(inspecting,false,'extend'),more:()=>enter(L.id,false,'extend'),
    close:closeSheet,home,start:()=>enter(inspecting),retry:()=>enter(L.id,true),
    fresh:()=>enter(inspecting,true),next:()=>{
      if(screen!=='result'||!L)return;
      const n=L.id+1;
      if(!Campaign.canEnter(db,n))return;
      home();chapter(Campaign.pageOf(n));briefing(n)
    },
    collection:()=>{home();shelf(true)},answer:()=>hint(true),reset:()=>{hideDialog();resetStep()}
  };fns[b.dataset.action]?.()
});
modal.addEventListener('cancel',e=>{e.preventDefault();closeSheet()});
modal.addEventListener('click',e=>{if(e.target===modal)closeSheet()});
$('orders').onclick=e=>{const b=e.target.closest('[data-order]');if(b&&!b.disabled)briefing(+b.dataset.order)};
$('jump').onclick=e=>{const b=e.target.closest('button');if(b)chapter(+b.dataset.chapter)};
$('prevChapter').onclick=()=>chapter(db.chapter-1);$('nextChapter').onclick=()=>chapter(db.chapter+1);
$('resume').onclick=()=>briefing(highlight());$('all').onclick=()=>shelf(false);$('album').onclick=()=>shelf(true);
$('back').onclick=home;$('help').onclick=()=>briefing(L.id,true);$('hint').onclick=()=>hint(false);
$('reset').onclick=()=>{screen='reset';popDialog(L.batch?'重做当前这件？':'重试这一步？',L.name,(L.batch?'<p>只重做手上这件。其他物件、已经拿到的星和纪念物会保留。</p>':'<p>这一步会恢复到开始状态。前面的步骤、已获星星和已找到的纪念物会保留。</p>')+actions(btn('继续玩','close','pale'),btn('重试','reset')))};
let swipeStart=null;
$('land').addEventListener('pointerdown',e=>{swipeStart=e.clientX});
$('land').addEventListener('pointerup',e=>{if(Campaign.pages.length>1&&swipeStart!==null&&abs(e.clientX-swipeStart)>48)chapter(db.chapter+(e.clientX<swipeStart?1:-1));swipeStart=null});
