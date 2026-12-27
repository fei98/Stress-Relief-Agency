const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const {webcrypto} = require('node:crypto');
const source = name => fs.readFileSync(path.join(__dirname,'../game',name),'utf8');
const code = ['parcels.js','campaign.js','savecheck.js','vault.js','platform.js','cloud.js'].map(source).join('\n');
const scope = {
  window:{addEventListener(){}}, crypto:webcrypto, TextEncoder, setTimeout, clearTimeout,
  BOOK:JSON.parse(source('levels.json'))
};
const {Vault,TapSession,accountError} = vm.runInNewContext(code+'\n;({Vault,TapSession,accountError})',scope);
const userA='a'.repeat(64),userB='b'.repeat(64);
const head=n=>({revision:n,at:1730000000000+n,fingerprint:String(n).padStart(64,'0')});
function game(name,count=0) {
  const d=Vault.fresh(name);
  for(let n=1;n<=count;n++)d.entries[n]={stars:[true,true,false,true,false],plays:1,done:true,lastTime:1};
  return d;
}
function createFixture() {
  const guest=game('Visitor',2);
  const profiles=new Map(),cloud=new Map();
  const calls=[];
  let selected=userA,active=guest,nextFailure=null,onWrite=null;
  const io={
    async request(op,payload){
      calls.push({op,payload});
      if(op===nextFailure?.op){
        const error=accountError(nextFailure.status);
        nextFailure=null;
        throw error;
      }
      if(op==='login'){
        assert.equal(payload.consent,true);
        return {player:selected};
      }
      if(op==='logout')return {};
      assert.equal(payload.player,selected);
      const state=cloud.get(selected)||{...Vault.emptyHead(),state:null};
      if(op==='read')return structuredClone(state);
      assert.equal(op,'write');
      if(!Vault.sameHead(payload,state))throw accountError(409);
      if(state.conflict&&!payload.resolve)throw accountError(409);
      if(onWrite)onWrite();
      const newHead=head(state.revision+1);
      cloud.set(selected,{...newHead,state:structuredClone(payload.state)});
      return newHead;
    },
    current:()=>active,
    changed:()=>{},
    readPlayer:id=>profiles.get(id),
    switchTo(id,d){active=d;profiles.set(id,d)},
    toGuest(){active=guest},
    updateSync(value){active.sync=value}
  };
  const account=new TapSession(io);
  return {
    account,guest,cloud,calls,profiles,active:()=>active,select:id=>selected=id,
    fail:(op,status)=>nextFailure={op,status},onWrite:fn=>onWrite=fn,
    setRemote:(revision,name,conflict=false)=>cloud.set(selected,{...head(revision),state:Vault.portable(game(name,2)),conflict}),
    writes:()=>calls.filter(c=>c.op==='write').length
  };
}
test('old v2 guest game migrates, portable files omit cloud identity and reject unknown games',()=>{
  const previous={...game('Old',3),v:2,sound:false,last:15,chapter:2};
  const fresh=Vault.firstVisit(JSON.stringify(previous));
  assert.equal(fresh.profile.name,'Old');
  assert.equal(fresh.sound,false);
  assert.equal(fresh.last,1);
  assert.equal(Vault.summarize(fresh).stars,0);
  assert.throws(()=>Vault.readLocal(JSON.stringify(previous)));
  assert.throws(()=>Vault.decode(JSON.stringify(Vault.legacyPacket(JSON.stringify(previous)))));
  const migrated=Vault.readLocal(JSON.stringify(game('Current',2)));
  assert.equal(Vault.summarize(migrated).stars,6);
  migrated.sync={base:head(1),dirty:true,syncedAt:123};
  const text=JSON.stringify(Vault.portable(migrated));
  assert(!text.includes('fingerprint')&&!text.includes('dirty')&&!text.includes('generation'));
  assert.equal(Vault.summarize(Vault.decode(text)).done,2);
  assert.throws(()=>Vault.decode(text.replace('sra-logbook','another-app')));
  assert.throws(()=>Vault.decode(text.replace('"version":2','"version":100')));
  assert.throws(()=>Vault.decode('x'.repeat(1048577)));
  assert.throws(()=>Vault.cleanName('<svg onload>'));
});
test('a failed backup, or another tab changing the slot, blocks replacement',()=>{
  const map=new Map([['key','first']]);
  const store={getItem:key=>map.get(key),setItem:(key,v)=>{if(key.endsWith('previous'))throw Error('full');map.set(key,v)}};
  assert.throws(()=>Vault.replace(store,'key',game('Next'),'old'));
  assert.throws(()=>Vault.replace(store,'key',game('Next'),'first'));
  assert.equal(map.get('key'),'first');
});
test('binding requires an explicit choice, creates an independent save and logout restores the guest',async()=>{
  const f=createFixture(),a=f.account;
  await a.login();
  assert(a.pending.guest);
  assert.equal(f.writes(),0);
  await a.choose('local');
  assert(a.bound);
  assert.equal(f.writes(),1);
  assert.notEqual(f.active(),f.guest);
  assert(!f.active().sync.dirty);
  f.active().profile.name='Signed in';
  assert.equal(f.guest.profile.name,'Visitor');
  await a.logout();
  assert.equal(f.active(),f.guest);
  assert.equal(a.player,'');
  f.select(userB);await a.login();
  assert(a.pending.guest);
  assert.equal(a.pending.local.profile.name,'Visitor');
  assert(!a.pending.remote.data);
  await a.choose('cancel');
  assert.equal(f.writes(),1);
  assert(!a.bound);
});
test('login cancellation, broken remote data and network failures cannot install a slot',async()=>{
  const f=createFixture(),a=f.account;
  for(const [action,status] of [['login',499],['read',503]]){
    f.fail(action,status);await a.login();
    assert.equal(f.active(),f.guest);assert(!a.player);assert(!a.pending);
  }
  f.cloud.set(userA,{...head(2),state:{version:200}});
  await a.login();assert(!a.player);assert(!a.pending);assert.equal(f.writes(),0);
});
test('cloud selected on first device does not overwrite the old guest or send a write',async()=>{
  const f=createFixture(),a=f.account;f.setRemote(5,'Other phone');
  await a.login();await a.choose('cloud');
  assert.equal(f.writes(),0);assert.equal(f.active().profile.name,'Other phone');
  assert.equal(f.active().sync.base.revision,5);
  await a.logout();assert.equal(f.guest.profile.name,'Visitor');
  await a.login();assert(a.bound);assert.equal(a.pending,null);
  await a.logout();
});
test('concurrent changes require a new comparison, and server replacement requires confirmation',async()=>{
  const f=createFixture(),a=f.account;f.setRemote(2,'Remote');
  await a.login();await a.choose('local');
  assert.equal(f.writes(),0);assert(a.pending);
  f.setRemote(3,'Other');
  await a.choose('local',true);
  assert.equal(f.writes(),0);assert.equal(a.pending.remote.head.revision,3);
  await a.choose('local',true);
  assert.equal(f.writes(),1);assert.equal(f.active().sync.base.revision,4);
  f.setRemote(5,'Fork',true);
  await a.sync();assert(a.pending);
  await a.choose('cloud');
  assert.equal(f.writes(),1);
  await a.choose('cloud',true);
  assert.equal(f.writes(),2);assert.equal(f.cloud.get(userA).revision,6);
  await a.logout()
});
test('unsent progress survives network failure and reauthorization, writes in flight stay dirty',async()=>{
  const f=createFixture(),a=f.account;
  await a.login();f.fail('write',503);await a.choose('local');
  assert(a.bound&&f.active().sync.dirty);
  await a.logout();await a.login();
  assert.equal(f.cloud.get(userA).revision,1);
  f.active().sync.dirty=true;
  f.onWrite(()=>f.active().profile.name='More progress');
  await a.sync();assert(f.active().sync.dirty);
  assert.equal(f.cloud.get(userA).state.profile.name,'Visitor');
  f.onWrite(null);await a.sync();
  assert.equal(f.cloud.get(userA).state.profile.name,'More progress');
  assert(!f.active().sync.dirty);await a.logout();
});
test('expired accounts keep their local save and stop background writes',async()=>{
  const f=createFixture(),a=f.account;await a.login();await a.choose('local');
  f.active().sync.dirty=true;f.fail('read',401);await a.sync();
  assert(a.paused&&f.active().sync.dirty);assert.equal(f.writes(),1);
  await a.logout();assert(f.profiles.get(userA).sync.dirty);
});
test('busy state suppresses duplicate authorization and upload requests',async()=>{
  const f=createFixture(),a=f.account;
  await Promise.all([a.login(),a.login()]);
  assert.equal(f.calls.filter(c=>c.op==='login').length,1);
  await Promise.all([a.choose('local'),a.choose('local')]);
  assert.equal(f.writes(),1);
  await a.logout()
});
test('an imported snapshot must be reviewed again after process restart',async()=>{
  const f=createFixture(),a=f.account;
  await a.login();await a.choose('local');
  const imported=f.active();
  imported.profile.name='Recovered';
  imported.sync={...imported.sync,dirty:true,review:true};
  f.profiles.set(userA,Vault.readLocal(JSON.stringify(imported),true));
  await a.logout();await a.login();
  assert(a.pending);
  assert.equal(a.pending.local.profile.name,'Recovered');
  assert.equal(a.pending.remote.data.profile.name,'Visitor');
  assert.equal(f.writes(),1);
  await a.choose('cancel');
  assert.equal(f.active(),f.guest);
});
