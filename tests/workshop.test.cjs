const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {webcrypto} = require('node:crypto');
const source = name => fs.readFileSync(path.join(__dirname, '..', 'game', name),'utf8');
const BOOK = JSON.parse(source('levels.json'));
const code=['parcels','labels','tart','tea','arcade','rain','soap','ice','yarn','wax','clay','glass','campaign','savecheck','vault'].map(name=>source(name+'.js')).join('\n');
const {Campaign,SaveCheck,Vault,GAMES,Parcels}=vm.runInNewContext('const GAMES=Object.create(null);\n'+code+
  '\n;({Campaign,SaveCheck,Vault,GAMES,Parcels})',{BOOK,crypto:webcrypto,TextEncoder});
const base=()=>structuredClone(Vault.fresh());
const entry=()=>({plays:1,done:true,stars:[false,false,false,false,false]});
const run=(id,k,s=null)=>({
  k, s, metrics:BOOK.levels[id-1].steps.map((_,i)=>({moves:i<k?1:0,errors:0,first:null,chain:0})),
  stepTimes:BOOK.levels[id-1].steps.map(()=>0),assisted:false,variant:0,embedded:{},
  time:0,finished:false,solved:false
});
const parse=value=>structuredClone(SaveCheck.parse(value));
const packet=value=>structuredClone(Vault.decode(JSON.stringify(Vault.portable(value))));
const stateFor=kind=>structuredClone(GAMES[kind].init());
const fullBox=crate=>{
  const count=Parcels.boxes[crate].count;
  return {v:3,crate,variation:0,strokes:count,cleared:true,tapes:Array.from({length:count},()=>[1,1])};
};
const oldCarton=()=>({v:2,variation:3,cleared:false,strokes:3,tapes:[[0,0],[1,1],[.61,.62],[1,1],[0,0]]});
const flags={peel:true,precise:true,film:false,bright:false,photo:true};
const times=[6,18,12,36,4,7,28];
const work={
  jam:{style:1,ink:2,fill:[[71,0,0],[19,24,0],[0,51,4],[6,31,0],[54,0,3],[8,0,72]],closed:7},
  jelly:{style:2,loose:[7,15,31],plates:[2,0,1]},
  contacts:{polish:3,thread:100,checked:3},
  buttons:{phase:[5,5]}
};
const tart={rim:Array(60).fill(18),ink:1,served:true,
  art:[{ink:0,points:[[302,398,8],[317,401,13]]},{ink:1,points:[[370,366,13],[386,361,15]]}]};
const arcade={card:1,mask:[7,7],rounds:[2,1],tries:[7,3],pan:316,delivered:true};
function unlocked(id){
  const b=base();
  for(let i=1;i<id;i++)b.entries[i]=entry();
  b.last=id;
  return b;
}
function legacy(id){
  const b=unlocked(id);
  delete b.stock;
  b.v=3;
  return b;
}
function oldRun(id,k,state){
  const d=run(id,k,state);
  const size=[3,3,1][id-1];
  d.metrics.length=d.stepTimes.length=size;
  return d;
}
function draft(id,k,extra=false){
  const b=unlocked(id);
  const {steps}=BOOK.levels[id-1];
  const d=b.drafts[id]=run(id,k,GAMES[steps[k]]?stateFor(steps[k]):null);
  d.work={};
  if(extra){
    b.entries[id]=entry();
    if(id===2)b.entries[id].art=structuredClone(tart);
    d.extra=true;
    const first=steps.indexOf(BOOK.levels[id-1].extra.start);
    d.metrics.slice(0,first).forEach(m=>m.moves=0);
  }
  if(id===1 && k>0)for(const i of [0,2,5])b.stock[i]=fullBox(i);
  if(id===3 && k>0 && !extra)Object.assign(d,{special:{...flags},times:[...times]});
  for(const step of steps.slice(0,k))if(work[step])d.work[step]=structuredClone(work[step]);
  return b;
}
test('a live commission has a distinct focus, steps, five goals and real handlers',()=>{
  assert.ok(Campaign.checkBook(BOOK,GAMES));
  assert.equal(Campaign.totalStars,BOOK.levels.length*5);
  const edited=structuredClone(BOOK);
  edited.levels[1].focus=edited.levels[0].focus;
  assert.throws(()=>Campaign.checkBook(edited,GAMES),/focus/);
  edited.levels[1].focus='Different';
  edited.levels[1].steps=edited.levels[0].steps;
  assert.throws(()=>Campaign.checkBook(edited,GAMES),/sequence/);
  const missing=structuredClone(BOOK);
  missing.levels[1].steps[0]='unknown';
  assert.throws(()=>Campaign.checkBook(missing,GAMES),/missing engine/);
  for(const [id,field,value] of [[1,'minimum',0],[1,'minimum',Parcels.boxes.length+1],[2,'extra',{start:'frost',end:'jam'}],
      [3,'substeps',['boot']],[3,'artwork','buttons']]){
    const changed=structuredClone(BOOK);
    changed.levels[id-1][field]=value;
    assert.throws(()=>Campaign.checkBook(changed,GAMES));
  }
});
test('a save cannot jump by changing last, skipping a result, inventing a draft or reordering keys',()=>{
  for(const alter of [
    b=>b.last=2, b=>b.entries[2]=entry(),
    b=>b.drafts[3]=run(3,0), b=>b.keys.reverse(), b=>b.keys.push('future'),
    b=>b.entries[1]={...entry(),plays:0}, b=>b.entries[1]={...entry(),done:false},
    b=>b.entries[1]={...entry(),art:{}}
  ]){
    const b=base();alter(b);assert.throws(()=>parse(b));
  }
  const b=base();
  assert.equal(Campaign.canEnter(b,0),false);
  assert.equal(Campaign.canEnter(b,2),false);
  assert.equal(Campaign.canEnter(b,1),true);
  b.entries[1]=entry();
  assert.equal(Campaign.suggested(packet(b)),2);
  assert.equal(Campaign.canEnter(packet(b),2),true);
  assert.equal(Campaign.canEnter(packet(b),3),false);
});
test('a partially peeled carton round-trips all five strips; incomplete seals cannot be declared finished',()=>{
  const b=base(),d=b.drafts[1]=run(1,0);
  const p=oldCarton();
  d.embedded.raw=JSON.stringify(p);
  const unpacked=packet(b);
  assert.deepEqual(JSON.parse(unpacked.drafts[1].embedded.raw),p);
  d.solved=true;
  assert.throws(()=>parse(b));
  p.cleared=true;p.strokes=6;
  d.embedded.raw=JSON.stringify(p);
  assert.throws(()=>parse(b));
  p.tapes=p.tapes.map(()=>[1,1]);
  d.embedded.raw=JSON.stringify(p);
  d.metrics[0].moves=6;
  assert.ok(packet(b).drafts[1].solved);
  p.tapes.pop();
  d.embedded.raw=JSON.stringify(p);
  assert.throws(()=>parse(b));
});
test('a replay cannot change earned stars, and each in-progress workshop scene survives backup',()=>{
  for(const level of BOOK.levels.slice(0,3)){
    for(const [k,kind] of level.steps.entries()){
      const b=draft(level.id,k);
      b.entries[level.id]=entry();
      b.entries[level.id].stars[level.souvenir.goal]=true;
      const reloaded=packet(b);
      assert.equal(Vault.summarize(reloaded).relics,1);
      for(const name of ['s','work','metrics','stepTimes','special','times']){
        assert.deepEqual(reloaded.drafts[level.id][name],b.drafts[level.id][name],kind+' '+name);
      }
      b.drafts[level.id].solved=true;
      assert.throws(()=>parse(b));
    }
  }
});
test('the warehouse accepts any three different full boxes, never two or a partial third',()=>{
  const b=draft(1,1);
  assert.equal(b.v,4);
  assert.equal(b.stock.length,6);
  assert.equal(BOOK.levels[0].minimum,3);
  const partialBox={...fullBox(5),cleared:false,strokes:1,tapes:[[0,0],[0,0],[0,0],[0,0],[.41,.5]]};
  b.stock[5]=partialBox;
  assert.throws(()=>packet(b));
  b.stock[4]=fullBox(4);
  assert.deepEqual(packet(b).stock,b.stock);
  for(let a=0;a<4;a++)for(let c=a+1;c<5;c++)for(let d=c+1;d<6;d++){
    b.stock=b.stock.map((_,i)=>[a,c,d].includes(i)?fullBox(i):null);
    assert.deepEqual(packet(b).stock,b.stock);
  }
  b.stock[4]=fullBox(5);
  assert.throws(()=>packet(b));
  b.stock=b.stock.slice(0,4);
  assert.throws(()=>parse(b));
  const fresh=base();
  fresh.stock=Array.from({length:6},(_,i)=>fullBox(i));
  assert.equal(Campaign.canEnter(packet(fresh),2),false);
});
test('v0.2 carton progress imports into slot zero and later kitchen steps remain reachable',()=>{
  const old=legacy(1),p=oldCarton();
  const d=old.drafts[1]=oldRun(1,0,null);
  d.embedded.raw=JSON.stringify(p);
  const migrated=packet(old);
  assert.equal(migrated.v,4);
  assert.equal(migrated.drafts[1].crate,0);
  assert.deepEqual(migrated.stock,[p,null,null,null,null,null]);
  assert.equal(old.v,3);
  assert(!('stock' in old));
  for(const [k,kind] of [[1,'bowl'],[2,'bottle']]){
    const run=old.drafts[1]=oldRun(1,k,stateFor(kind));
    run.metrics[0].moves=5;
    const upgraded=packet(old);
    assert.equal(upgraded.drafts[1].metrics[0].first,true);
    assert.equal(upgraded.drafts[1].imported,true);
    assert.deepEqual(upgraded.drafts[1].s,run.s);
    assert.equal(Campaign.canEnter(upgraded,2),false);
  }
});
test('v0.2 tart art, per-step times and uncompleted piping survive insertion of two new recipes',()=>{
  const old=legacy(2);
  old.entries[2]={...entry(),stars:[false,true,true,false,true],art:structuredClone(tart)};
  const partial={...structuredClone(tart),served:false};
  const d=old.drafts[2]=oldRun(2,2,partial);
  d.metrics[2]={moves:3,errors:0,first:true,chain:6};
  d.stepTimes=[13,22,41];d.time=76;
  const raw=JSON.stringify(old);
  const upgraded=structuredClone(Vault.readLocal(raw));
  assert.equal(upgraded.v,4);
  assert.deepEqual(upgraded.entries,old.entries);
  assert.equal(upgraded.drafts[2].k,4);
  assert.equal(upgraded.drafts[2].imported,true);
  assert.deepEqual(upgraded.drafts[2].stepTimes,[13,22,0,0,41]);
  assert.deepEqual(upgraded.drafts[2].metrics[4],d.metrics[2]);
  assert.deepEqual(upgraded.drafts[2].s,partial);
  assert.deepEqual(packet(upgraded).drafts,upgraded.drafts);
  assert.equal(JSON.stringify(old),raw);
});
test('a v0.2 console saved during the final animation stays writable after opening the case',()=>{
  const old=legacy(3),d=old.drafts[3]=oldRun(3,0,null);
  const raw={phase:6,variation:0,flags,tool:1,strokes:2,partStatus:[],fitted:[],filmLay:1,
    powerOn:true,powerSlide:1,finished:true,stepTimes:times,tapes:[],masks:null,screws:[0,0,0,0],
    film:{bubbles:[],escaped:5,merges:1,strokes:3},mini:[6,1,.5]};
  d.embedded.raw=JSON.stringify(raw);d.solved=true;
  // v0.2 stored its own seven timers; the outer step did not count a gesture.
  assert.equal(d.metrics[0].moves,0);
  const upgraded=packet(old);
  assert.deepEqual(upgraded.drafts[3].times,times);
  assert.deepEqual(upgraded.drafts[3].special,flags);
  Object.assign(upgraded.drafts[3],{k:1,s:stateFor('contacts'),solved:false,embedded:{}});
  assert.deepEqual(packet(upgraded).drafts,upgraded.drafts);
  raw.mini[0]=5;d.embedded.raw=JSON.stringify(raw);
  assert.throws(()=>packet(old));
});
test('a saved workbench only accepts finished products from preceding steps of that commission',()=>{
  for(const [id,k,kind] of [[2,3,'jam'],[2,4,'jelly'],[3,2,'contacts'],[3,3,'buttons']]){
    const b=draft(id,k),d=b.drafts[id];
    assert.deepEqual(packet(b).drafts[id].work,d.work);
    for(const replacement of [undefined,stateFor(kind)]){
      const invalid=structuredClone(b);
      if(replacement)invalid.drafts[id].work[kind]=replacement;
      else delete invalid.drafts[id].work[kind];
      assert.throws(()=>packet(invalid));
    }
    d.work[id===2?'contacts':'jam']=id===2?work.contacts:work.jam;
    assert.throws(()=>parse(b));
  }
  const finished=unlocked(3);
  finished.entries[2]={...entry(),art:tart,work:{jam:work.jam,jelly:work.jelly}};
  finished.entries[3]={...entry(),art:arcade,work:{contacts:work.contacts,buttons:work.buttons}};
  assert.deepEqual(packet(finished).entries,finished.entries);
  finished.entries[3].work.buttons={phase:[5,3]};
  assert.throws(()=>packet(finished));
});
test('a side visit must have a completed order, its own route and its own intermediate work',()=>{
  for(const [id,first,last] of [[2,2,3],[3,1,3]]){
    for(let k=first;k<=last;k++){
      const b=draft(id,k,true);
      assert.equal(packet(b).drafts[id].extra,true);
      delete b.entries[id];
      assert.throws(()=>parse(b));
    }
    const early=draft(id,first-1,true);
    assert.throws(()=>parse(early));
  }
  const late=draft(2,4,true);
  assert.throws(()=>parse(late));
  const noTart=draft(2,2,true);
  delete noTart.entries[2].art;
  assert.throws(()=>packet(noTart));
});
test('the 30-order legacy slot remains exportable, isolated and unable to unlock the workshop',()=>{
  const profile=base().profile;
  const raw=JSON.stringify({v:2,profile,chapter:5,last:30,sound:false,drafts:{},entries:{30:entry()}});
  const first=Vault.firstVisit(raw);
  assert.equal(first.v,4);
  assert.equal(first.sound,false);
  assert.deepEqual(structuredClone(first.profile),profile);
  assert.deepEqual(structuredClone(first.entries),{});
  assert.equal(Campaign.suggested(first),1);
  const archived=Vault.legacyPacket(raw);
  assert.deepEqual(structuredClone(archived.progress.entries),{30:entry()});
  assert.throws(()=>Vault.fromPacket(archived));
});
test('invalid local data is retained separately from a valid rollback point',()=>{
  const map=new Map([['current','{broken'],['current.previous','good']]);
  const store={getItem:key=>map.get(key),setItem:(key,v)=>map.set(key,v)};
  Vault.replace(store,'current',base(),'{broken',true);
  assert.equal(map.get('current.previous'),'good');
  assert.equal(map.get('current.damaged'),'{broken');
  assert.equal(Vault.readLocal(map.get('current')).v,4);
});
