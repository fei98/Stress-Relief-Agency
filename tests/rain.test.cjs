const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const src=fs.readFileSync(path.join(__dirname,'../game/rain.js'),'utf8');
const stub=()=>{};
const game=vm.runInNewContext(src+'\nGAMES.rain',{
  GAMES:{},performance,beep:stub,burst:stub,moveCount:stub,note:stub
});
const copy=v=>JSON.parse(JSON.stringify(v));

function setup(){
  let s=game.init();
  const snap=()=>copy(s);
  function reload(){
    const before=snap();
    s=game.validate(before,false);
    game.restore(s);
    assert.deepEqual(snap(),before);
  }
  function act(points,cancel=false){
    const q=game.down(s,points[0]);
    if(!q)return;
    q.start=q.prev=q.pos=points[0];
    for(const p of points.slice(1)){
      q.prev=q.pos;q.pos=p;q.moved=true;
      game.move(s,q,p);
    }
    if(cancel)game.restore(s);
    else if(q.moved)game.up(s,q,q.pos);
    else game.tap(s,q,q.pos);
    reload();
  }
  const where=i=>act([[152+208*i,72]]);
  const tool=i=>act([[152+208*i,720]]);
  const sweep=x=>act([[x,178],[x,636]]);
  function dry(){
    tool(2);for(const x of [168,360,552])sweep(x);
  }
  function harbor(){
    where(0);tool(0);
    act([[202,203],[196,557]]);act([[482,228],[483,561]]);dry();
  }
  function garden(){
    where(1);tool(1);act([[137,419],[163,329],[222,268],[299,248],
      [367,290],[422,349],[501,368],[570,310]]);dry();
  }
  function valley(){
    where(2);tool(0);act([[315,190],[347,263],[341,558]]);
    tool(1);act([[574,491],[508,433],[441,377],[366,348],[282,361],[210,411],[139,464]]);
    dry();
  }
  return {snap,act,where,tool,sweep,dry,harbor,garden,valley,
    progress:()=>copy(game.progress(s)),badges:()=>copy(game.badges(s)),
    restart(){game.restart(s);reload()}};
}
test('taps, a reverse pull, the wrong tool and a single blind sweep cannot clean the glass',()=>{
  const f=setup(),before=f.snap().glass;
  for(let k=0;k<8;k++)f.act([[202,208]]);
  f.act([[190,559],[210,178]]);
  f.tool(1);f.act([[202,208],[190,555]]);
  f.dry();
  assert.deepEqual(f.snap().glass,before);
  f.tool(0);f.act([[202,208],[195,560],[490,220],[490,550]]);
  const a=f.snap().glass[0];
  assert.ok(a.mud[0]>0&&a.mud[1]===0);
  assert.deepEqual(f.progress(),[false,false,false]);
});
test('mid-stroke cancellation is safe; each window resumes exactly at the remaining dirt',()=>{
  const f=setup(),before=f.snap();
  f.act([[202,208],[195,467]],true);
  assert.deepEqual(f.snap(),before);
  f.act([[202,208],[206,337]]);
  const first=f.snap().glass[0];
  assert.ok(first.mud[0]>0&&first.mud[0]<5);
  f.garden();f.where(0);
  assert.deepEqual(f.snap().glass[0],first);
  f.tool(0);f.act([[185,334],[192,557]]);
  assert.equal(f.snap().glass[0].mud[0],5);
  f.restart();
  assert.deepEqual(f.progress(),[false,true,false]);
  assert.deepEqual(f.snap().glass[0].mud,[0,0]);
});
test('a partial restart preserves the stroke achievement without pretending the window is clean',()=>{
  const f=setup();
  f.act([[202,208],[192,562]]);
  f.restart();
  assert.equal(f.badges()[0],true);
  assert.deepEqual(f.snap().glass[0].mud,[0,0]);
  f.where(1);
  f.act([[360,720],[137,419],[163,329],[222,268],[299,248],[367,290],[422,349],[501,368],[570,310]]);
  f.restart();
  assert.equal(f.badges()[1],true);
  assert.equal(f.snap().glass[1].foam,0);
  assert.deepEqual(f.progress(),[false,false,false]);
});
test('the blade must catch the existing water line, and leaves unfinished drops on a partial pass',()=>{
  const f=setup();
  f.act([[205,202],[200,557]]);f.act([[487,229],[484,554]]);
  f.tool(2);f.act([[166,373],[167,640]]);
  assert.ok(f.snap().glass[0].edge.every(v=>v===0));
  f.act([[170,177],[168,395]]);
  const first=f.snap().glass[0].edge;
  assert.ok(first.some(v=>v>0&&v<480)&&first.some(v=>v===0));
  f.act([[168,387],[169,627]]);f.sweep(360);f.sweep(552);
  assert.equal(f.progress()[0],true);
  assert.equal(f.badges()[2],false);
  f.restart();
  assert.equal(f.progress()[0],true);
  f.harbor();
  assert.equal(f.badges()[2],true);
});
test('any two panes can be delivered. The harbor boat requires a separate drag into the sea',()=>{
  for(const pair of [['harbor','garden'],['harbor','valley'],['garden','valley']]){
    const f=setup();
    f[pair[0]]();assert.throws(()=>game.validate(f.snap(),true));
    f[pair[1]]();assert.equal(f.progress().filter(Boolean).length,2);
    assert.doesNotThrow(()=>game.validate(f.snap(),true));
  }
  const f=setup();
  f.valley();f.garden();f.harbor();
  assert.deepEqual(f.badges(),[true,true,true,true,false]);
  f.act([[160,584],[211,545]]);
  assert.equal(f.snap().boat,false);
  f.act([[160,584],[430,454]]);
  assert.ok(f.badges().every(Boolean));
  f.restart();
  assert.ok(f.badges().every(Boolean));
});
test('bad dimensions, invalid fluid levels, impossible ordering and extraneous fields are rejected',()=>{
  const mutate=fn=>{const s=game.init();fn(s);assert.throws(()=>game.validate(s,false))};
  mutate(s=>s.glass.length--);
  mutate(s=>s.pane=42);
  mutate(s=>s.boat=true);
  mutate(s=>s.override=true);
  mutate(s=>s.glass[0].edge.pop());
  mutate(s=>s.glass[0].edge[2]=Infinity);
  mutate(s=>s.glass[0].edge.fill(480));
  mutate(s=>s.glass[2].foam=1);
  mutate(s=>s.glass[1].foam=-8);
  mutate(s=>s.glass[2].mud[0]=.3);
  mutate(s=>s.glass[0].rinsed=true);
  mutate(s=>s.glass[0].soaped=true);
  mutate(s=>s.glass[1].best=3);
});
