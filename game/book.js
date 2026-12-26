
// Campaign, progress and the integrated earlier scenes.
const key='sra.logbook.v2',app=$('app'),modal=$('sheet');
const canvas=$('board'),ctx=canvas.getContext('2d');
let db={v:2,chapter:0,last:1,entries:{},drafts:{},sound:false};
let storage=true,active=false,L=null,R=null,S=null,T='',engine=null,Q=null,child=null,advanceAt=0;
let clock=0,raf=0,screen='home',lastTime=0,shelved=0;
function loadBook(){
  try{
    const v=JSON.parse(localStorage.getItem(key));
    if(v?.v===2&&v.entries&&v.drafts)db=v
  }catch{storage=false}
  db.chapter=clamp(floor(db.chapter)||0,0,5);db.last=clamp(floor(db.last)||1,1,30)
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
  if(other?.v!==2||!other.entries||!other.drafts)return;
  for(const d of BOOK.levels){
    const id=d.id,e=other.entries[id],current=db.entries[id];
    if(e?.stars?.length===5){
      if(!current)db.entries[id]=e;
      else {
        current.stars=current.stars.map((v,j)=>v||e.stars[j]);
        current.done=current.done||e.done;
        if(e.plays>current.plays){current.lastTime=e.lastTime;current.plays=e.plays}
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
    const snapshot=JSON.parse(localStorage.getItem(key));
    mergeProgress(snapshot);
    localStorage.setItem(key,JSON.stringify(db))
  }catch{storage=false}
}
addEventListener('storage',ev=>{
  if(ev.key!==key||!ev.newValue)return;
  try{mergeProgress(JSON.parse(ev.newValue))}catch{return}
  if(!active&&!modal.open)chapter(db.chapter,false)
});
function recordFor(id){return db.entries[id]||{stars:[false,false,false,false,false],plays:0,done:false}}
function countOf(id){return recordFor(id).stars.filter(Boolean).length}
function currentDraft(id){return db.drafts[id]}
function stampRow(stars){
  return '<span class="rate" aria-label="'+stars.filter(Boolean).length+' 颗星">'+stars.map(v=>'<span class="'+(v?'hit':'')+'">'+icon('star')+'</span>').join('')+'</span>'
}
function photoFor(id){return pic(ticketIcon(id))}
function titleFor(v){return zero(v.id)+'　'+v.name}
function highlight(){
  if(currentDraft(db.last))return db.last;
  const first=BOOK.levels.find(d=>!recordFor(d.id).done);
  return first?.id||db.last
}
function chapter(n,write=true){
  db.chapter=mod(n,6);const a=db.chapter;
  $('chapterIndex').textContent='第'+'一二三四五六'[a]+'章';
  $('chapterName').textContent=BOOK.chapters[a];
  const orders=BOOK.levels.slice(a*5,a*5+5);
  $('doneCount').textContent='完成 '+orders.filter(v=>recordFor(v.id).done).length+' / 5';
  $('starCount').textContent=BOOK.levels.reduce((s,v)=>s+countOf(v.id),0);
  const target=highlight();
  $('orders').innerHTML=orders.map(d=>{
    const e=recordFor(d.id),draft=currentDraft(d.id);
    const state=draft?'继续':e.done?'重玩':d.id===target?'接单':'';
    return '<button class="job" data-order="'+d.id+'"><img alt="" class="pic" src="'+photoFor(d.id)+'"><span class="line"><span class="name"><small>'+zero(d.id)+'</small>'+d.name+'</span>'+stampRow(e.stars)+'</span><span class="tail '+(d.id===target?'hot':'')+'">'+state+icon('right')+'</span></button>'
  }).join('');
  $('jump').innerHTML=BOOK.chapters.map((s,j)=>'<button class="'+(j===a?'on':'')+'" aria-label="切换到'+s+'" data-chapter="'+j+'"><i></i></button>').join('');
  $('resume').innerHTML=(currentDraft(target)?'继续委托':recordFor(target).done?'再玩一关':'开始委托')+' '+zero(target)+icon('right');
  if(write){paintCover(a);persist()}
}
function pageMode(show){
  active=show;$('home').hidden=show;$('play').hidden=!show;
  for(const id of ['brand','stars','album'])$(id).hidden=show;
  for(const id of ['playTitle','back','help','reset'])$(id).hidden=!show;
  app.classList.toggle('playing',show)
}
function home(){
  if(active){cancelDrag();persist();db.chapter=floor((L.id-1)/5)}
  lastTime=0;clearTransition();hideDialog();pageMode(false);dropScene();
  Q=null;advanceAt=0;screen='home';
  app.style.removeProperty('background-color');chapter(db.chapter)
}
function popDialog(head,small,html,wide=false){
  if(active){elapsed();lastTime=0;send('pause')}
  $('inner').className=wide?'wide':'';
  $('inner').innerHTML='<div class="letter"><div class="dHead"><div><small>'+small+'</small><h2 id="dialogTitle">'+head+'</h2></div><button class="cap" data-action="close" aria-label="关闭">'+icon('close')+'</button></div>'+html+'</div>';
  if(!modal.open)modal.showModal();modal.scrollTop=0
}
function hideDialog(){if(modal.open)modal.close();if(active)lastTime=performance.now()}
function goals(d){
  const e=recordFor(d.id);
  return '<div class="goals">'+d.goals.map((s,i)=>'<div class="goalLine '+(e.stars[i]?'hit':'')+'">'+icon('star')+(i===4&&d.id!==15&&!e.stars[i]?'选对委托人想要的邮戳':s)+'</div>').join('')+'</div>'
}
function btn(label,id,style='yellow'){return '<button class="'+style+'" data-action="'+id+'">'+label+'</button>'}
function actions(...buttons){return '<div class="actions">'+buttons.join('')+'</div>'}
let inspecting=null,showingAll=false;
function shelf(album=false){
  showingAll=true;
  popDialog(album?'航程纪念册':'全部委托',album?'已找回 '+BOOK.levels.filter(d=>recordFor(d.id).stars[d.id===15?4:2]).length+' / 30':'六章 · 任选一关试玩',
    '<div class="shelf">'+BOOK.levels.map(d=>{
      const e=recordFor(d.id),found=e.stars[d.id===15?4:2];
      return '<button data-order="'+d.id+'" class="'+(album&&!found?'off':'')+'"><img alt="" src="'+pic(album?d.seal:ticketIcon(d.id))+'"><strong>'+zero(d.id)+'</strong><span>'+(album?found?d.keepsake:'待发现':d.name)+'</span>'+stampRow(e.stars)+'</button>'
    }).join('')+'</div>',true)
}
function briefing(id,ingame=false){
  const d=BOOK.levels[id-1];inspecting=id;
  screen=ingame?'letter':'brief';
  const e=recordFor(id),run=currentDraft(id);
  const memo=e.stars[id===15?4:2]?relic(d):'';
  const wish=id===15?'七步修复 · 可选奖励不影响通关':'回信心愿 · '+d.wish;
  const footer=ingame?actions(btn('回到委托','close')):actions(...(run?[btn('从头再来','fresh','pale')]:[]),btn(run?'继续委托':e.done?'再次挑战':'接受委托','start'));
  popDialog(d.name,BOOK.chapters[floor((id-1)/5)]+'　·　第 '+zero(id)+' 号委托　·　难度 '+d.difficulty+'/5',
    '<img class="introImg" alt="" src="'+photoFor(id)+'"><p class="intro">'+d.ask+'</p><div class="cueTag">'+wish+'</div>'+
    goals(d)+memo+'<aside>普通通关就能继续，星星可以分次拿齐。'+(!storage?' 此浏览器仅保留本次进度。':'')+'</aside>'+footer)
}
function graded(){
  if(L.id===15)return R.special.slice();
  const ms=R.metrics;
  const rates={
    1:[0,0,1,'first'],2:[0,0,2,'first'],3:[0,0,2,'chain'],4:[1,1,4],5:[1,1,1],
    6:[0,0,3],7:[0,0,4,'first'],8:[0,0,2],9:[0,0,3],10:[2,0,4],
    11:[1,1,4],12:[0,0,3],13:[0,1,3],14:[1,1,3,'first'],
    16:[0,0,3,'first'],17:[0,0,5,'first'],18:[0,1,6],19:[1,1,3,'first'],20:[0,2,6,'first'],
    21:[0,0,1],22:[0,1,3],23:[0,0,4],24:[1,0,4],25:[1,2,4],
    26:[1,1,2,'chain'],27:[0,1,6],28:[0,1,5,'first'],29:[1,2,1],30:[0,3,1]
  };
  const [a,b,limit,what]=rates[L.id],m=ms[a];
  const skill=what==='first'?!!m.first:what==='chain'?m.chain>=3:m.errors===0;
  return [skill,ms[b].moves>0&&ms[b].moves<=limit,!!R.found,!R.assisted,!!R.seal]
}
function credit(){
  const e=recordFor(L.id),newStars=graded();
  e.stars=e.stars.map((v,i)=>v||newStars[i]);db.entries[L.id]=e;
  return e
}
function completed(){
  elapsed();lastTime=0;R.finished=true;
  const e=credit();e.plays++;e.done=true;e.lastTime=R.time;
  R.before=R.previous||0;delete db.drafts[L.id];
  persist();dropScene();result()
}
function relic(d){
  return '<div class="ribbon"><img alt="" src="'+pic(d.seal)+'"><div><b>纪念物 · '+d.keepsake+'</b><span>'+d.extra+'</span></div></div>'
}
function result(){
  screen='result';
  const e=recordFor(L.id),has=L.id===15?R.special[4]:R.found;
  const letters=L.id===15?'':e.stars[4]?'<p class="cueTag">已盖上'+L.seal+'邮戳</p>':
    '<div class="tips">挑一枚邮戳寄出回信 · '+L.wish+'<div class="choices">'+sealChoices(L).map(k=>'<button data-seal="'+k+'"><img alt="" src="'+pic(k,false)+'">'+k+'</button>').join('')+'</div><span id="stampHint"></span></div>';
  const ending=L.id===30?'<p class="tips">纸船已靠岸。'+BOOK.levels.filter(d=>recordFor(d.id).done).length+' / 30 份委托完成，还能回到小镇找遗漏的纪念物。</p>':'';
  let times='';
  const spans=R.times||R.stepTimes||[R.time];
  const total=spans.reduce((a,b)=>a+b,0);
  times='<details class="times"><summary>本次用时 '+total.toFixed(1)+' 秒</summary>'+spans.map((t,i)=>'<div class="goalLine">'+L.actions.split('／')[i]+'　'+Number(t).toFixed(1)+' 秒</div>').join('')+'<aside>仅本机记录，供比较各步节奏。展开提示和转场不计入普通步骤。</aside></details>';
  popDialog(L.id===30?'欢迎回家':'委托人的回信','第 '+zero(L.id)+' 关 · '+L.name+'　'+countOf(L.id)+' / 5 星',
    '<p class="intro">'+L.reply+'</p>'+(has?relic(L):'')+letters+goals(L)+times+ending+
    actions(btn('重玩','retry','pale'),btn('委托簿','home','pale'),L.id<30?btn('下一关 →','next'):btn('回顾旅程','collection')))
}
function sealChoices(d){
  const seals=[...new Set(BOOK.levels.map(x=>x.seal))].filter(k=>k!==d.seal);
  const a=[seals[(d.id*3)%seals.length],seals[(d.id*3+5)%seals.length]];a.splice((d.id*7+floor(d.id/4))%3,0,d.seal);return a
}
function collect(){
  if(!R||R.found||R.finished)return;
  R.found=true;$('find').hidden=true;beep('collect');persist();note('找到「'+L.keepsake+'」· 回信有了新内容',2100)
}
function note(s,duration=1550){
  clearTimeout(shelved);$('note').textContent=s;$('note').hidden=false;
  shelved=setTimeout(()=>$('note').hidden=true,duration)
}
function clearTransition(){
  advanceAt=0;clearTimeout(shelved);$('note').hidden=true
}
function closeSheet(){
  if(screen==='result')return home();
  hideDialog();screen=active?'play':'home'
}
$('inner').addEventListener('click',ev=>{
  const b=ev.target.closest('button');if(!b)return;
  if(b.dataset.order){const n=Number(b.dataset.order);home();briefing(n);return}
  if(b.dataset.seal){
    if(b.dataset.seal!==L.seal){$('stampHint').textContent='再读读心愿，换一枚就好。';return}
    R.seal=true;credit();beep('collect');persist();result();return
  }
  const fns={
    close:closeSheet,home,start:()=>enter(inspecting),retry:()=>enter(L.id,true),
    fresh:()=>enter(inspecting,true),next:()=>{const n=L.id+1;home();briefing(n)},
    collection:()=>{home();shelf(true)},answer:()=>hint(true),reset:()=>{hideDialog();resetStep()}
  };fns[b.dataset.action]?.()
});
modal.addEventListener('cancel',e=>{e.preventDefault();closeSheet()});
modal.addEventListener('click',e=>{if(e.target===modal)closeSheet()});
$('orders').onclick=e=>{const b=e.target.closest('[data-order]');if(b)briefing(+b.dataset.order)};
$('jump').onclick=e=>{const b=e.target.closest('button');if(b)chapter(+b.dataset.chapter)};
$('prevChapter').onclick=()=>chapter(db.chapter-1);$('nextChapter').onclick=()=>chapter(db.chapter+1);
$('resume').onclick=()=>briefing(highlight());$('all').onclick=()=>shelf(false);$('album').onclick=()=>shelf(true);
$('back').onclick=home;$('help').onclick=()=>briefing(L.id,true);$('hint').onclick=()=>hint(false);
$('reset').onclick=()=>{screen='reset';popDialog('重试这一步？',L.name,'<p>这一步会恢复到开始状态。前面的步骤、已获星星和已找到的纪念物会保留。</p>'+actions(btn('继续玩','close','pale'),btn('重试','reset')))};
let swipeStart=null;
$('land').addEventListener('pointerdown',e=>{swipeStart=e.clientX});
$('land').addEventListener('pointerup',e=>{if(swipeStart!==null&&abs(e.clientX-swipeStart)>48)chapter(db.chapter+(e.clientX<swipeStart?1:-1));swipeStart=null});
