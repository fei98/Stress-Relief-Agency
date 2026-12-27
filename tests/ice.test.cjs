const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const src=fs.readFileSync(path.join(__dirname,'../game/ice.js'),'utf8');
const noop=()=>{};
const game=vm.runInNewContext(src+'\nGAMES.ice',{
  GAMES:{},performance,beep:noop,burst:noop,note:noop,moveCount:noop
});
const copy=v=>JSON.parse(JSON.stringify(v));
const joints=[
  [[235,369,78],[473,484,103]],
  [[477,359,118],[252,402,76],[421,540,95]],
  [[498,371,132],[204,441,88],[338,538,114]],
  [[432,327,86],[261,392,126],[466,493,95],[320,542,133]],
  [[490,379,82],[203,377,115],[233,510,98],[474,512,138]]
];
const mounts=[360,132,588,246,474];

function setup(){
  let s=game.init();
  const snap=()=>copy(s);
  function reload(){
    const before=snap();
    s=game.validate(before,false);
    game.restore(s);
    assert.deepEqual(snap(),before);
  }
  function drag(start,end,cancel=false){
    const q=game.down(s,start);
    if(!q)return;
    q.start=q.prev=start;q.pos=end||start;q.moved=!!end;
    if(end)game.move(s,q,end);
    if(cancel)game.restore(s);
    else if(end)game.up(s,q,end);
    else game.tap(s,q,start);
    reload();
  }
  const select=i=>drag([108+i*126,729]);
  const strike=([x,y,v])=>drag([x,y],[x,y-v]);
  function chip(i){
    select(i);
    for(const point of joints[i])strike(point);
  }
  const hang=i=>drag([360,448],[mounts[i],106]);
  const finish=i=>{chip(i);hang(i)};
  return {snap,select,drag,strike,chip,hang,finish,
    progress:()=>copy(game.progress(s)),badges:()=>copy(game.badges(s)),
    restart(){game.restart(s);reload()}};
}
test('taps, lifting too little, striking a hidden seam and canceling a charged hit do nothing',()=>{
  const f=setup(),start=f.snap();
  for(let j=0;j<10;j++)f.drag([235,369]);
  f.drag([235,369],[235,333]);
  f.strike(joints[0][1]);
  f.drag([235,369],[235,281],true);
  f.drag([360,448],[360,106]);
  assert.deepEqual(f.snap(),start);
});
test('a heavy blow fractures the ice, leaving the accurate release challenge for replay',()=>{
  const f=setup();
  f.strike([235,369,155]);f.strike(joints[0][1]);
  f.hang(0);
  assert.deepEqual(f.badges(),[false,true,false,false,false]);
  f.restart();
  assert.equal(f.progress()[0],true);
  f.finish(0);
  assert.equal(f.badges()[0],true);
  assert.equal(f.progress().filter(Boolean).length,1);
});
test('cracks persist across selection, wrong hooks return the piece, and only mounted bells count',()=>{
  const f=setup();
  f.strike(joints[0][0]);f.chip(2);f.select(0);
  assert.equal(f.snap().blocks[0].hit,1);
  f.strike(joints[0][1]);f.hang(4);
  assert.equal(f.snap().blocks[0].wrong,true);
  assert.equal(f.progress().filter(Boolean).length,0);
  f.hang(0);assert.equal(f.badges()[1],false);
  f.select(2);f.hang(2);
  assert.equal(f.badges()[1],true);
  assert.throws(()=>game.validate(f.snap(),true));
  f.finish(4);
  assert.doesNotThrow(()=>game.validate(f.snap(),true));
  f.drag([72,165],[631,165]);
  assert.deepEqual(f.badges(),[true,true,true,false,false]);
});
test('every three-of-five combination can be delivered, the last pair and hidden leaf are optional',()=>{
  for(let i=0;i<3;i++)for(let j=i+1;j<4;j++)for(let k=j+1;k<5;k++){
    const f=setup();
    f.finish(i);f.finish(j);f.finish(k);
    assert.equal(f.progress().filter(Boolean).length,3);
    assert.doesNotThrow(()=>game.validate(f.snap(),true));
  }
  const f=setup();
  for(let i=0;i<5;i++)f.finish(i);
  f.drag([75,396],[641,396]);
  assert.equal(f.snap().rung,5);
  f.select(1);f.drag([218,533],[175,557]);
  assert.equal(f.snap().leaf,false);
  f.drag([218,533],[68,552]);
  assert.ok(f.badges().every(Boolean));
  const keep=f.snap().blocks[4];
  f.restart();
  assert.deepEqual(f.snap().blocks[4],keep);
  assert.ok(f.badges().every(Boolean));
});
test('a leaf and precise strikes survive an early restart before mounting',()=>{
  const f=setup();f.chip(1);
  f.drag([218,533],[58,542]);f.restart();
  assert.deepEqual(f.badges(),[true,false,false,false,true]);
  assert.equal(f.progress()[1],false);
});
test('the parser rejects impossible fractures, early mounting and false completion',()=>{
  const mutate=fn=>{const s=game.init();fn(s);assert.throws(()=>game.validate(s,false))};
  mutate(s=>s.blocks.pop());
  mutate(s=>s.blocks[3].hit=4);
  mutate(s=>s.blocks[0].exact=1);
  mutate(s=>s.blocks[0].hung=true);
  mutate(s=>s.blocks[0].matched=true);
  mutate(s=>s.blocks[0].kept=true);
  mutate(s=>s.blocks[1].hit=9);
  mutate(s=>s.rung=1);
  mutate(s=>s.score=5);
  mutate(s=>s.leaf=true);
  assert.throws(()=>game.validate(game.init(),true));
});
