// Authentication lives in the native process. The web client coordinates user choices
// and keeps a recoverable per-player cache for interrupted uploads.
class TapSession {
  constructor(io) {
    this.io = io;
    this.player = '';
    this.bound = false;
    this.pending = null;
    this.busy = false;
    this.switching = false;
    this.paused = false;
    this.message = '';
    this.timer = 0;
  }

  async run(label, work, switching = false) {
    if (this.busy) return;
    this.busy = true;
    this.switching = switching;
    this.message = label;
    this.io.changed();
    try {
      await work();
    } catch (error) {
      this.message = accountMessage(error);
      if (!this.bound && this.player) await this.drop();
      if (this.bound && [401,409,422].includes(error.status)) this.paused = true;
    } finally {
      this.busy = false;
      this.switching = false;
      this.io.changed();
    }
  }

  async drop() {
    clearTimeout(this.timer);
    this.player = '';
    this.pending = null;
    this.paused = false;
    this.bound = false;
    try { await this.io.request('logout',{}); } catch { /* Local sign-out is authoritative. */ }
  }

  async remote() {
    const response = await this.io.request('read',{player:this.player});
    try {
      const head = Vault.head(response);
      if (!head.revision && response.state === null) return {head, data:null, conflict:false};
      if (!head.revision) throw accountError(422);
      return {head, data:Vault.fromPacket(response.state), conflict:response.conflict === true};
    } catch { throw accountError(422); }
  }

  compare(local, remote, guest) {
    clearTimeout(this.timer);
    this.pending = {local,remote,guest};
    this.paused = true;
    this.message = remote.conflict ? '有多台设备同时保存，请核对后选择。' :
      remote.data ? '请核对本机和云端的进度。' : '此账号还没有云存档，是否使用这份进度？';
  }

  async login() {
    if (this.bound || this.pending) return;
    return this.run('正在等待 TapTap 授权…',async () => {
      const result = await this.io.request('login',{consent:true});
      if (!/^[0-9a-f]{64}$/.test(result?.player)) throw accountError(401);
      this.player = result.player;
      const cached = this.io.readPlayer(this.player);
      const cloud = await this.remote();
      if (!cached || cached.sync.review || cloud.conflict || !Vault.sameHead(cached.sync.base,cloud.head)) {
        this.compare(cached || this.io.current(),cloud,!cached);
        return;
      }
      this.io.switchTo(this.player,cached,false);
      this.bound = true;
      if (cached.sync.dirty) await this.upload(cloud.head,false);
      else this.message = '已登录，进度与云端一致。';
    },true);
  }

  async choose(side, confirmed=false) {
    const choice = this.pending;
    if (!choice) return;
    if (side === 'cancel') {
      return this.run('正在取消…',async () => {
        this.pending = null;
        if (!this.bound) await this.drop();
        this.message = this.bound ? '自动同步已暂停，可点立即同步重新核对。' : '已取消绑定，继续使用游客进度。';
      });
    }
    const {local,remote} = choice;
    const upload = side === 'local' || remote.conflict;
    if (!['local','cloud'].includes(side) || (side === 'cloud' && !remote.data)) return;
    if (upload && remote.data && !confirmed) return;
    return this.run('正在切换存档…', async () => {
      const latest = await this.remote();
      if (!Vault.sameHead(latest.head,remote.head) || remote.conflict !== latest.conflict) {
        this.compare(this.bound ? this.io.current() : local,latest,choice.guest);
        this.message = '云端刚刚发生变化，请再核对一次。';
        return;
      }
      const selected = side === 'cloud' ? latest.data : local;
      // Copy before assigning sync metadata so the original guest slot stays independent.
      const next = Vault.fromPacket(Vault.portable(selected));
      next.sound = this.io.current().sound;
      next.sync = {base:latest.head,dirty:upload,syncedAt:upload?0:Date.now()};
      this.io.switchTo(this.player,next,true);
      this.pending = null;
      this.bound = true;
      this.paused = false;
      if (upload) await this.upload(latest.head,latest.conflict);
      else this.message = '已恢复云端进度。';
    },true);
  }

  async upload(expected,resolve) {
    const current = this.io.current();
    const sent = Vault.content(current);
    const state = Vault.portable(current);
    const reply = await this.io.request('write',{
      player:this.player,revision:expected.revision,fingerprint:expected.fingerprint,state,resolve
    });
    const next = Vault.head(reply);
    if (next.revision !== expected.revision+1) throw accountError(409);
    // Progress may have changed while the platform was writing the previous snapshot.
    const changed = sent !== Vault.content(this.io.current());
    this.io.updateSync({base:next,dirty:changed,syncedAt:Date.now()});
    this.message = changed ? '已同步，正在保存新进度。' : '同步成功。';
    if (changed) this.schedule();
  }

  sync() {
    if (!this.bound || this.pending || this.busy) return;
    clearTimeout(this.timer);
    return this.run('正在同步…',async () => {
      const remote = await this.remote();
      const current = this.io.current();
      if (current.sync.review || remote.conflict || !Vault.sameHead(current.sync.base,remote.head)) {
        this.compare(current,remote,false);
        return;
      }
      this.paused = false;
      if (current.sync.dirty) await this.upload(remote.head,false);
      else {
        this.io.updateSync({...current.sync,syncedAt:Date.now()});
        this.message = '进度与云端一致。';
      }
    });
  }

  schedule() {
    if (!this.bound || this.paused || this.pending) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(()=>{
      if (this.busy) this.schedule();
      else if (this.io.current().sync?.dirty) this.sync();
    },2500);
  }

  logout() {
    if (!this.bound) return;
    return this.run('正在退出…',async () => {
      const dirty = this.io.current().sync.dirty;
      this.io.toGuest();
      await this.drop();
      this.message = dirty ? '已回到游客，待上传的进度可用原账号续传。' : '已退出，回到原来的游客进度。';
    },true);
  }
}
