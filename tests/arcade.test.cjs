const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'../game/arcade.js'),'utf8');
const clone=value=>JSON.parse(JSON.stringify(value));
const LEFT=[190,213],RIGHT=[530,213],READER=[360,574];
const RED=[550,496],YELLOW=[456,555],RED_SLOT=[577,744],YELLOW_SLOT=[423,744];
const BLUE=[146,734],ORANGE=[352,734],OPENING=[360,62];
const A=[534,478],B=[448,532],PAD=[233,516],END=[580,735];

function station(kind) {
  const metrics=[],sounds=[];
  let solved=false;
  const context={GAMES:{},performance,
    beep:cue=>sounds.push(cue),note(){},
    moveCount(ok=true,first=ok,chain=0) {
      assert(Number.isInteger(chain) && chain>=0 && chain<=6);
      metrics.push({ok,first,chain});
    },
    solve() { assert(!solved);solved=true; }
  };
  vm.runInNewContext(code,context);
  const app=context.GAMES[kind];
  let state=app.init(3,kind);
  const read=()=>clone(state);
  function gesture(start,end=start,cancel=false) {
    assert(!solved);
    const snapshot=read(),q=app.down(state,start);
    if(!q)return;
    Object.assign(q,{start,prev:start,pos:start,moved:false});
    for(let t=1;t<=10;t++) {
      q.prev=q.pos;
      q.pos=start.map((x,i)=>x+(end[i]-x)*t/10);
      if(Math.hypot(...q.pos.map((x,i)=>x-start[i]))>6)q.moved=true;
      if(q.moved)app.move(state,q,q.pos);
    }
    assert.deepEqual(read(),snapshot,'No active pointer state may reach storage');
    if(cancel)app.restore(state);
    else if(q.moved)app.up(state,q,end);
    else app.tap?.(state,q,end);
    const before=read();
    state=app.validate(before,solved);
    assert.deepEqual(read(),before);
    assert.notEqual(state,before);
    app.restore(state);
    const hints=app.guide(state);
    assert.equal(hints.length,4);assert(hints.every(line=>line.length>0));
  }
  return {read,app,gesture,solved:()=>solved,metrics,sounds};
}

test('both original cartridges and the service bench register without a DOM',()=>{
  const registry={};
  vm.runInNewContext(code,{GAMES:registry});
  assert.deepEqual(Object.keys(registry),['contacts','buttons','arcade']);
  for(const game of Object.values(registry)) {
    const s=game.init();
    assert.deepEqual(clone(game.validate(s,false)),clone(s));
    assert.throws(()=>game.validate(s,true));
    assert.throws(()=>game.validate({...s,unknown:0},false));
    assert.throws(()=>game.validate(null,false));
  }
  assert.equal(typeof registry.arcade.portrait,'function');
});

test('two isolated oxidation groups, angled extraction and both electrical checks',()=>{
  const f=station('contacts'),drag=f.gesture;
  for(const x of [128,248])drag([x,336],[x,456]);
  drag([549,362],[654,490]);
  drag(LEFT,READER);
  assert(!f.solved());
  drag(RIGHT,READER);
  assert(f.solved());
  assert.deepEqual(f.read(),{polish:3,thread:100,checked:3});
  assert.equal(f.metrics.length,5);
  assert(f.metrics.every(m=>m.ok));
  assert.throws(()=>f.app.validate({...f.read(),polish:2},true));
  assert.throws(()=>f.app.validate({...f.read(),thread:61},true));
  assert.throws(()=>f.app.validate(f.read(),false));
});

test('the reader rejects dirt, taps and a single lateral wipe cannot clean either card',()=>{
  const f=station('contacts'),drag=f.gesture;
  for(const a of [LEFT,RIGHT,READER,[128,336],[549,362]])drag(a);
  drag([128,336],[323,339]);
  drag([248,336],[248,456],true);
  drag(LEFT,READER);drag(RIGHT,READER);
  assert.deepEqual(f.read(),{polish:0,thread:0,checked:0});
  drag([549,362],[591,413]);
  assert(f.read().thread>0 && f.read().thread<100);
  drag([591,413],[664,498]);drag(RIGHT,READER);
  assert.equal(f.read().checked,2);
  drag([128,336],[128,456]);drag([248,336],[248,456]);drag(LEFT,READER);
  assert(f.solved());
});

test('test, separate, repair, refit and retest both caps in ten gestures',()=>{
  const f=station('buttons'),act=f.gesture;
  act(RED);act(YELLOW);act(RED,RED_SLOT);act(YELLOW,YELLOW_SLOT);
  assert.deepEqual(f.read().phase,[2,2]);
  act(RED,[664,496]);act(YELLOW,[456,448]);
  assert.deepEqual(f.read().phase,[3,3]);
  act(RED_SLOT,RED);act(YELLOW_SLOT,YELLOW);
  act(RED);assert(!f.solved());
  act(YELLOW);assert(f.solved());
  assert.deepEqual(f.read().phase,[5,5]);
  assert.equal(f.metrics.length,10);
  assert(f.metrics.every(m=>m.ok));
  assert.throws(()=>f.app.validate({phase:[4,5]},true));
  assert.throws(()=>f.app.validate({phase:[6,5]},false));
  assert.throws(()=>f.app.validate({phase:[null,5]},false));
});

test('the wrong slot, obstruction direction and interrupted spring cannot pass self-test',()=>{
  const f=station('buttons'),act=f.gesture;
  for(let i=0;i<6;i++){act(RED);act(YELLOW);}
  act(YELLOW,RED_SLOT);act(RED,YELLOW_SLOT);
  assert.deepEqual(f.read().phase,[1,1]);
  act(YELLOW,YELLOW_SLOT);act(RED,RED_SLOT);
  act(RED,[550,389]);act(YELLOW,[566,555]);act(YELLOW,[456,448],true);
  assert.deepEqual(f.read().phase,[2,2]);
  act(YELLOW,[456,448]);act(YELLOW_SLOT,RED);
  assert.deepEqual(f.read().phase,[2,3]);
  act(YELLOW_SLOT,YELLOW);act(YELLOW);
  act(RED,[664,496]);act(RED_SLOT,RED);act(RED);
  assert(f.solved());
});

function pearls(act){
  for(const distance of [82,157,236])act(A,[A[0]-distance,A[1]]);
}
function birds(act) {
  act(A);act(PAD,[107,516]);act(A);act(PAD,[486,516]);act(A);
}
test('passing either cartridge permits delivery, never forces the other one',()=>{
  for(const [card,play] of [[BLUE,pearls],[ORANGE,birds]]) {
    const f=station('arcade'),act=f.gesture;
    act(card);act(card,[113,310]);act(card,OPENING,true);
    assert.equal(f.read().card,-1);
    act(card,OPENING);
    act(END);assert(!f.solved());
    play(act);
    assert(!f.solved());assert(!f.app.both(f.read()));
    act(END);assert(f.solved());
    assert.deepEqual(f.read().rounds,card===BLUE?[1,0]:[0,1]);
    assert.throws(()=>f.app.validate({...f.read(),rounds:[0,0]},true));
    assert.throws(()=>f.app.validate({...f.read(),tries:[0,0]},true));
    assert.throws(()=>f.app.validate({...f.read(),pan:500},true));
    assert.throws(()=>f.app.validate({...f.read(),card:2},true));
  }
});

test('cartridge switching, partial-round resume, replay and both achievements',()=>{
  const f=station('arcade'),act=f.gesture;
  act(BLUE,OPENING);
  for(let i=0;i<8;i++)act(A);
  assert.equal(f.read().mask[0],0);
  act(A,[452,478]);act(A,[452,478]);
  assert.equal(f.read().mask[0],1);
  act(ORANGE,OPENING);act(A);act(A);act(B);
  assert.deepEqual(f.read().mask,[1,2]);
  assert.equal(f.read().card,-1);
  act(BLUE,OPENING);act(A,[377,478]);act(A,[298,478]);
  assert.deepEqual(f.read().rounds,[1,0]);
  act(A);
  assert.deepEqual(f.read().mask,[0,2]);
  act(B);act(ORANGE,OPENING);
  act(PAD,[107,516]);act(A);act(PAD,[486,516]);act(A);
  assert.deepEqual(f.read().rounds,[1,1]);
  assert(f.app.both(f.read()));
  act(B);act(END);assert(f.solved());
  assert(f.sounds.includes('snap')&&f.sounds.includes('drip')&&f.sounds.includes('spark'));
});
