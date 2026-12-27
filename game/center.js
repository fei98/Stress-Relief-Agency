// Player data, guest backups and the native account share the same validated book.
let panel = '';
let panelStatus = '';
let candidate = null;
let transferBusy = false;
let editingAvatar = 0;
const motionKey = 'sra.device.motion';
const account = new TapSession({
  request: Platform.request,
  current: () => db,
  readPlayer(player) {
    const raw = localStorage.getItem(Vault.playerKey(player));
    if (!raw) return null;
    try { return Vault.readLocal(raw,true); } catch { throw accountError(422); }
  },
  switchTo(player,data,replace) {
    const target = Vault.playerKey(player);
    try {
      if (replace) Vault.replace(localStorage,target,data);
      else Vault.write(localStorage,target,data);
    } catch { throw accountError(507); }
    displayBook(target,data);
  },
  toGuest() {
    try {
      const raw = localStorage.getItem(Vault.guestKey);
      displayBook(Vault.guestKey,raw ? Vault.readLocal(raw) : Vault.fresh());
    } catch {
      storage=false;
      key=Vault.guestKey;
      db=Vault.fresh();
      mobileMessage='无法加载本机游客存档。请先检查备份。';
      lastContent=Vault.content(db);
      lastRaw='';
      R=L=S=null;
      soundLabel();
      chapter(0,false);
      paintCover(0);
    }
  },
  updateSync(sync) {
    if (!db.sync || key === Vault.guestKey) throw accountError(401);
    db.sync = sync;
    persist();
    if (!storage) throw accountError(507);
  },
  changed() {
    refreshProfileButton();
    if (!active && modal.open && ['profile','sync','consent','compare','confirmCloud','logout'].includes(panel)) {
      if (account.pending && !account.busy) renderComparison();
      else showProfile();
    }
  }
});

function displayBook(target,data) {
  key = target;
  db = data;
  lastContent = Vault.content(db);
  lastRaw = localStorage.getItem(target);
  storage = true;
  damagedRaw=null;
  mobileMessage = '';
  R = L = S = null;
  soundLabel();
  refreshProfileButton();
  chapter(db.chapter,false);
  paintCover(Campaign.pages[db.chapter].chapter%climates.length);
}

function refreshProfileButton() {
  const image = $('portrait');
  const url = pic(Vault.avatars[db.profile.avatar],false);
  if (image.getAttribute('src') !== url) image.src = url;
  $('profileHint').textContent = account.pending ? '待核对进度' :
    account.bound ? 'TapTap · 个人中心' : '游客 · 个人中心';
  $('profile').classList.toggle('waiting',Boolean(account.pending || db.sync?.dirty));
}

function displayTime(at) {
  return at ? new Date(at).toLocaleString('zh-CN',{hour12:false}) : '尚未同步';
}

function safeText(value) {
  const node = document.createElement('span');
  node.textContent = String(value);
  return node.innerHTML;
}

function control(label,op,style='actionBtn',disabled=false) {
  return '<button type="button" data-center="'+op+'" class="'+style+'"'+
    (disabled?' disabled':'')+'>'+label+'</button>';
}

function row(label,op,sub='') {
  return '<button class="menuLine" data-center="'+op+'"><span>'+label+
    '</span><small>'+sub+'</small>'+icon('right')+'</button>';
}

function showCenter(view,title,content) {
  panel = view;
  screen = 'center';
  popDialog(title,'解压事务所', '<section class="center">'+content+'</section>');
  if (account.switching) $('inner').querySelector('[data-action="close"]').disabled=true;
}

function saveSummary(title,data) {
  const stats = Vault.summarize(data);
  const last = BOOK.levels[data.last-1];
  return '<div class="saveSummary"><b>'+title+' · '+safeText(data.profile.name)+'</b>'+
    '<p>已完成 '+stats.done+' 关 · '+stats.stars+' 颗星 · '+stats.relics+' 件纪念物</p>'+
    '<small>最近 '+zero(last.id)+' '+last.name+'　进行中 '+stats.drafts+' 关</small>'+
    '<small>'+displayTime(data.savedAt)+'</small></div>';
}

function cloudActions() {
  if (account.busy) return '';
  if (account.pending) {
    return control('核对进度','compare','yellow');
  }
  if (account.bound) {
    return '<div class="accountActions">'+control('立即同步','sync','yellow')+
      control('退出账号','logout','pale')+'</div>';
  }
  const caps = Platform.capabilities;
  if (!caps.android) return '<p>在安卓账号版中可使用 TapTap 登录与云存档。</p>';
  if (!caps.configured) return '<p>试玩版使用本机存档。TapTap 登录与云存档待开通。</p>'+
    control('TapTap 登录','consent','pale',true);
  return control('TapTap 登录','consent','yellow',!storage);
}

function showProfile() {
  const p = db.profile, stats = Vault.summarize(db);
  const identity = account.bound ? 'TapTap 玩家 · '+account.player.slice(0,8) : '游客 · '+p.id.slice(0,8);
  const syncNote = db.sync ? '<small>'+(db.sync.dirty?'本机有进度待上传。':'')+
    '上次同步　'+displayTime(db.sync.syncedAt)+'</small>' : '';
  const status = mobileMessage || account.message;
  const body = '<div class="who"><img src="'+pic(Vault.avatars[p.avatar],false)+'" alt="">'+
    '<div><strong>'+safeText(p.name)+'</strong><small>'+identity+'</small></div>'+
    control('编辑','edit','editLink',account.busy||!!account.pending)+'</div>'+
    '<div class="totals"><div><b>'+stats.done+' / '+Campaign.total+'</b>完成委托</div>'+
    '<div><b>'+stats.stars+' / '+Campaign.totalStars+'</b>累计星星</div><div><b>'+stats.relics+'</b>纪念物</div></div>'+
    '<div class="cloudPanel"><strong>'+(account.bound?'TapTap 云存档':'本机游客存档')+'</strong>'+
    (status?'<p role="status">'+safeText(status)+'</p>':'')+syncNote+cloudActions()+'</div>'+
    (account.switching ? '' : row('存档管理','files',stats.drafts+' 关进行中')+row('设置','settings'));
  showCenter('profile','个人中心',body);
}

function showEdit() {
  if (account.busy || account.pending) return;
  editingAvatar = db.profile.avatar;
  const choices = Vault.avatars.map((name,i)=>
    '<button class="avatar" aria-label="'+name+'" data-avatar="'+i+'" aria-pressed="'+(i===editingAvatar)+'">'+
    '<img src="'+pic(name,false)+'" alt=""></button>').join('');
  showCenter('edit','编辑资料',
    '<label for="playerName">昵称</label><input id="playerName" type="text" maxlength="32" autocomplete="off">'+
    '<small>输入 1 至 16 个字，使用本游戏的昵称。</small>'+
    '<div class="avatars">'+choices+'</div><p role="status" id="editStatus"></p>'+
    actions(control('取消','profile','pale'),control('保存资料','saveName','yellow')));
  $('playerName').value = db.profile.name;
}

function saveName() {
  try {
    const name = Vault.cleanName($('playerName').value);
    db.profile = {...db.profile,name,avatar:editingAvatar};
    db.savedAt = Date.now();
    persist();
    refreshProfileButton();
    showProfile();
  } catch {
    $('editStatus').textContent = '请输入 1 至 16 个字，请移除尖括号或特殊控制字符。';
  }
}

function switchRow(label,op,on) {
  return '<button role="switch" class="menuLine" data-center="'+op+'" aria-checked="'+on+'">'+
    '<span>'+label+'</span><i></i></button>';
}

function showSettings() {
  const caps = Platform.capabilities;
  const volume=getEffectVolume();
  showCenter('settings','设置',switchRow('游戏音效','sound',db.sound)+
    '<label class="volumeControl" for="volume"><span>音效音量</span><output id="volumeText">'+volume+'%</output>'+
    '<input id="volume" type="range" min="0" max="100" step="1" value="'+volume+'" aria-label="音效音量"></label>'+
    switchRow('减少动态效果','motion',reduced)+
    row('个人中心','profile',safeText(db.profile.name))+
    row('存档管理','files','备份与恢复')+row('隐私与云存档说明','privacy')+
    '<p class="smallPrint">解压事务所　'+(caps.android?'安卓版 ':'网页版 ')+safeText(caps.version)+'</p>');
}

function changeVolume(event,preview){
  if(event.target.id!=='volume')return;
  setEffectVolume(Number(event.target.value),preview);
  $('volumeText').textContent=getEffectVolume()+'%';
  $('inner').querySelector('[data-center="sound"]')?.setAttribute('aria-checked',String(db.sound));
}

function showPrivacy() {
  const info = '<p>游客进度保存在当前设备上。卸载应用或清理浏览器数据前，请先导出备份。</p>'+
    '<p>在开通登录的安卓版本中，选择授权后，TapTap 提供账号标识和基本资料，用于识别玩家和访问对应的官方云存档。</p>'+
    '<p>绑定后会上传本游戏的昵称、头像选项、委托进度、成就和存档时间。账号与游客进度分开保存。退出后回到原游客存档。</p>'+
    '<p>备份文件包含游戏资料，请自行保管。换机前请在原设备点「立即同步」，确认成功后再切换。</p>';
  showCenter('privacy','隐私与云存档说明',info+
    '<a class="providerLink" href="https://developer.taptap.cn/docs/sdk/start/agreement/" target="_blank" rel="noopener noreferrer">TapTap SDK 相关说明 ↗</a>'+
    actions(control('返回设置','settings','yellow')));
}

function showConsent() {
  if (!Platform.capabilities.configured || account.bound || account.busy) return;
  showCenter('consent','使用 TapTap 登录',
    '<p>同意后将打开 TapTap 授权，使用账号标识与基本资料登录。首次登录会先核对本机与云端进度。</p>'+
    '<p>确认绑定后，昵称、头像、委托进度、成就和保存时间会同步到 TapTap 官方云存档。原游客进度保存在本机。</p>'+
    row('查看隐私与云存档说明','privacy')+
    actions(control('继续游客','profile','pale'),control('同意并登录','login','yellow')));
}

function renderComparison() {
  const c = account.pending;
  if (!c) return showProfile();
  const first = c.guest ? '游客进度' : '本机账号进度';
  const choices = c.remote.data ? control('用云端进度','cloud','yellow') : '';
  const useLocal = c.remote.data ? '用本机进度' : c.guest ? '绑定这份游客进度' : '上传本机进度';
  const info = c.remote.data ? '选用云端时会先备份已有的本机账号进度。' : '绑定后可在个人中心手动同步。';
  showCenter('compare','选择继续的进度',
    '<p>'+safeText(account.message)+'</p>'+saveSummary(first,c.local)+
    (c.remote.data ? saveSummary('云端进度',c.remote.data) : '')+
    '<p>'+info+'原游客存档会保留。</p>'+
    '<div class="accountActions">'+control(useLocal,'local',choices?'pale':'yellow')+choices+'</div>'+
    actions(control('暂不切换','cancelChoice','editLink')));
}

function selectProgress(side) {
  const choice = account.pending;
  if (!choice || account.busy) return;
  if (choice.remote.data && (side === 'local' || choice.remote.conflict)) {
    const state = side==='local' ? choice.local : choice.remote.data;
    showCenter('confirmCloud','确认替换云端进度',
      '<p>这份存档将成为账号的最新云端进度。请先核对关卡和星星。</p>'+
      saveSummary('即将使用',state)+actions(control('返回核对','compare','pale'),
      control('确认替换','confirm-'+side,'yellow')));
  } else account.choose(side);
}

function askLogout() {
  if (account.busy || !account.bound) return;
  showCenter('logout','退出 TapTap 账号',
    '<p>退出后将回到这台设备原来的游客进度。</p>'+
    (db.sync.dirty?'<p>还有进度待上传。退出后需用原账号登录才能续传。</p>':'')+
    actions(control('取消','profile','pale'),control('确认退出','signOut','yellow')));
}

function previousRaw(suffix) {
  try {return localStorage.getItem(key+suffix);} catch {return null;}
}

function setFileStatus(message) {
  panelStatus = message;
  if (panel==='files' && $('fileStatus')) $('fileStatus').textContent=message;
}

function allowRestore(){
  return storage || (damagedRaw!==null && key===Vault.guestKey);
}
function showFiles() {
  candidate=null;
  const allowed = allowRestore() && !account.busy && !account.pending && !transferBusy;
  const line = previousRaw('.previous') ? row('恢复上次替换前的进度','rollback') : '';
  let original = '';
  try{
    if(key===Vault.guestKey && localStorage.getItem(Vault.legacyKey)){
      original=row('导出旧版 30 关备份','original','仅供旧版恢复');
    }
  }catch{}
  showCenter('files','存档管理',saveSummary('当前',db)+
    '<p>备份含星星、纪念物和未完成的委托。更换设备前，请把文件保存到设备以外的位置。</p>'+
    '<div class="accountActions">'+control(storage?'导出备份':'仅导出本次进度','export','yellow',transferBusy)+
    control('导入备份','import','pale',!allowed)+'</div>'+
    '<p id="fileStatus" role="status">'+safeText(panelStatus||mobileMessage)+'</p>'+line+original+
    actions(control('返回个人中心','profile','pale')));
}

function browserDownload(name,text) {
  const url=URL.createObjectURL(new Blob([text],{type:'application/json'}));
  const a=document.createElement('a');
  a.download=name; a.href=url;
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}

async function exportBackup(original=false) {
  if(transferBusy)return;
  transferBusy=true;
  try{
    const text=JSON.stringify(original ? Vault.legacyPacket(localStorage.getItem(Vault.legacyKey)) : Vault.portable(db));
    const name='sra-'+(original?'legacy-30-':'')+Date.now()+'.json';
    if(Platform.capabilities.files)await Platform.request('export',{name,text});
    else browserDownload(name,text);
    setFileStatus(Platform.capabilities.files?'备份已保存。':'备份已生成，请查看下载文件。');
  }catch(e){
    setFileStatus(e.status?accountMessage(e):'无法导出，请检查存储空间和进度。');
  }finally{transferBusy=false}
}

function previewImport(data) {
  const local=localStorage.getItem(key);
  candidate={data,key,local};
  showCenter('restore','核对存档',(damagedRaw!==null?'<p>原存档无法读取。恢复后会单独保留原件。</p>':saveSummary('正在使用',db))+saveSummary('准备恢复',data)+
    '<p>'+(damagedRaw!==null?'本次内存中的临时进度会被替换。':'恢复后会保留当前进度的一份备份。')+(account.bound?'恢复到账号后，请核对并确认云端同步。':'')+'</p>'+
    actions(control('取消','files','pale'),control('确认恢复','apply','yellow')));
}

function parseImport(text) {
  try{
    const envelope=JSON.parse(text.replace(/^\uFEFF/,''));
    if(envelope?.format==='sra-logbook' && envelope?.progress?.v===2){
      setFileStatus('这是旧版 30 关的备份，请在旧版中恢复。新版进度未改变。');
      return
    }
    previewImport(Vault.decode(text))
  }
  catch{setFileStatus('存档损坏、版本不兼容或来自其他游戏。当前进度已保留。')}
}

async function importBackup() {
  if(transferBusy||account.busy||account.pending||!allowRestore())return;
  if(!Platform.capabilities.files){
    $('readBackup').value='';
    $('readBackup').click();return
  }
  transferBusy=true;
  try{
    const result=await Platform.request('import');
    if(panel==='files')parseImport(result.text)
  }catch(e){setFileStatus(accountMessage(e))}
  finally{transferBusy=false}
}

function rollback() {
  if(account.busy||account.pending||!allowRestore())return;
  try{
    const before=Vault.readLocal(previousRaw('.previous'),!!db.sync);
    previewImport(Vault.fromPacket(Vault.portable(before)));
  }catch{setFileStatus('这份恢复点暂时无法读取。')}
}

function applyImport() {
  if(!candidate || candidate.key!==key || account.busy || account.pending)return;
  try{
    const next=candidate.data;
    if(account.bound)next.sync={...db.sync,dirty:true,review:true};
    if(!allowRestore() || (damagedRaw!==null && candidate.local!==damagedRaw))throw accountError(409);
    const repairing=damagedRaw!==null;
    Vault.replace(localStorage,key,next,candidate.local,repairing);
    displayBook(key,next);
    if(account.bound){
      account.message='已在本机恢复。请点立即同步，确认要使用的进度。';
      account.paused=true;
    }
    panelStatus=repairing?'恢复完成。损坏的原文件已单独保留。':'恢复完成。可在此页回到替换前的进度。';
    showFiles();
  }catch{
    panelStatus='本机进度已变化或空间不足。已停止恢复，请重新核对。';
    showFiles()
  }
}

function accountBack() {
  if(!panel)return false;
  if(account.switching)return true;
  if(panel==='restore'){showFiles();return true}
  if(panel==='confirmCloud'){renderComparison();return true}
  if(panel==='compare'){account.choose('cancel');return true}
  if(['consent','edit','logout','files'].includes(panel)){showProfile();return true}
  if(panel==='privacy'){showSettings();return true}
  panel='';candidate=null;panelStatus='';return false
}

function initCenter() {
  try{
    const motion=localStorage.getItem(motionKey);
    if(motion!==null)reduced=motion==='1'
  }catch{}
  refreshProfileButton();
  $('inner').addEventListener('input',event=>changeVolume(event,false));
  $('inner').addEventListener('change',event=>changeVolume(event,true));
  $('profile').onclick=showProfile;
  $('settings').onclick=showSettings;
  $('readBackup').onchange=async event=>{
    const file=event.target.files[0];
    if(!file||panel!=='files')return;
    if(file.size>Vault.maxBytes){setFileStatus('请选择 1 MB 以内的存档文件。');return}
    try{
      const text=await file.text();
      if(panel==='files')parseImport(text)
    }catch{setFileStatus('文件读取失败，请重新选择。')}
  };
  const handlers={
    profile:showProfile,settings:showSettings,edit:showEdit,saveName,files:showFiles,
    consent:showConsent,privacy:showPrivacy,login:()=>account.login(),
    logout:askLogout,signOut:()=>account.logout(),sync:()=>account.sync(),compare:renderComparison,
    cloud:()=>selectProgress('cloud'),local:()=>selectProgress('local'),
    'confirm-local':()=>account.choose('local',true),'confirm-cloud':()=>account.choose('cloud',true),
    cancelChoice:()=>account.choose('cancel'),export:()=>exportBackup(),original:()=>exportBackup(true),
    import:importBackup,apply:applyImport,rollback,
    sound:()=>{$('sound').click();showSettings()},
    motion:()=>{
      reduced=!reduced;
      try{localStorage.setItem(motionKey,reduced?'1':'0')}catch{}
      showSettings()
    }
  };
  $('inner').addEventListener('click',event=>{
    const avatar=event.target.closest('[data-avatar]');
    if(avatar){
      editingAvatar=Number(avatar.dataset.avatar);
      $('inner').querySelectorAll('[data-avatar]').forEach(a=>a.setAttribute('aria-pressed',String(a===avatar)));
      return;
    }
    const action=event.target.closest('[data-center]')?.dataset.center;
    if(action&&Object.prototype.hasOwnProperty.call(handlers,action))handlers[action]()
  });
  window.addEventListener('agency-platform',()=>{
    if(panel==='profile')showProfile();
    if(panel==='settings')showSettings()
  });
  window.addEventListener('online',()=>{
    if(account.bound&&!account.paused&&db.sync?.dirty)account.schedule()
  });
  window.sraBack=()=>{
    if(modal.open){closeSheet();return true}
    if(active){home();return true}
    return false
  };
}
