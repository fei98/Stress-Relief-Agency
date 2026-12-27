const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {webcrypto} = require('node:crypto');
const source = name => fs.readFileSync(path.join(__dirname, '..', 'game', name),'utf8');
const BOOK = JSON.parse(source('levels.json'));
const code=['labels','tart','campaign','savecheck','vault'].map(name=>source(name+'.js')).join('\n');
const {Campaign,SaveCheck,Vault,GAMES}=vm.runInNewContext('const GAMES=Object.create(null);\n'+code+
  '\n;({Campaign,SaveCheck,Vault,GAMES})',{BOOK,crypto:webcrypto,TextEncoder});
const base=()=>structuredClone(Vault.fresh());
const entry=()=>({plays:1,done:true,stars:[false,false,false,false,false]});
const run=(id,k,s=null)=>({
  k, s, metrics:BOOK.levels[id-1].steps.map((_,i)=>({moves:i<k?1:0,errors:0,first:null,chain:0})),
  stepTimes:BOOK.levels[id-1].steps.map(()=>0),assisted:false,variant:0,embedded:{},
  time:0,finished:false,solved:false
});
const parse=value=>structuredClone(SaveCheck.parse(value));
const packet=value=>structuredClone(Vault.decode(JSON.stringify(Vault.portable(value))));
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
  const p={v:2,variation:3,cleared:false,strokes:3,tapes:[[0,0],[1,1],[.61,.62],[1,1],[0,0]]};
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
  for(const level of BOOK.levels.slice(0,2)){
    const b=base();
    for(let i=1;i<=level.id;i++)b.entries[i]=entry();
    b.entries[level.id].stars[level.souvenir.goal]=true;
    b.last=level.id;
    for(const [k,kind] of level.steps.entries()){
      if(!GAMES[kind])continue;
      const state=structuredClone(GAMES[kind].init(level.id,kind));
      b.drafts[level.id]=run(level.id,k,state);
      const reloaded=packet(b);
      assert.equal(Vault.summarize(reloaded).relics,1);
      assert.deepEqual(reloaded.drafts[level.id].s,state);
      b.drafts[level.id].solved=true;
      assert.throws(()=>parse(b));
    }
  }
});
test('invalid local data is retained separately from a valid rollback point',()=>{
  const map=new Map([['current','{broken'],['current.previous','good']]);
  const store={getItem:key=>map.get(key),setItem:(key,v)=>map.set(key,v)};
  Vault.replace(store,'current',base(),'{broken',true);
  assert.equal(map.get('current.previous'),'good');
  assert.equal(map.get('current.damaged'),'{broken');
  assert.equal(Vault.readLocal(map.get('current')).v,3);
});
