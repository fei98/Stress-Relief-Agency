const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const vm = require('node:vm');

const moduleCode = readFileSync(join(__dirname,'../game/labels.js'),'utf8');

// Tests use the same data-only boundary as replaying a step after app resume.
function fixture(name,round) {
  const metrics = {moves:0, errors:0, chain:0, solved:0};
  const messages = [],volume = [];
  const noop = () => {};
  const host = {
    GAMES:{},R:round,performance,feedback:noop,burst:noop,beep:noop,
    note:text=>messages.push(text),peelSound:rate=>volume.push(rate),
    moveCount(ok,first,chain=0) {
      metrics.moves++;
      if (!ok) metrics.errors++;
      metrics.chain = Math.max(metrics.chain,chain);
    },
    solve:()=>metrics.solved++
  };
  vm.runInNewContext(moduleCode,host);
  const game = host.GAMES[name];
  let state = game.init();
  function restore() {
    const raw = JSON.stringify(state);
    state = game.validate(JSON.parse(raw),metrics.solved===1);
    game.restore(state);
    assert.equal(JSON.stringify(state),raw);
  }
  function drag(a,b,steps=11,cancel=false) {
    const saved = structuredClone(state);
    const q = game.down(state,a);
    if (!q) return false;
    q.start=a; q.pos=a;
    q.moved=Math.hypot(b[0]-a[0],b[1]-a[1])>6;
    if (q.moved) {
      for(let i=1;i<=steps;i++) {
        q.prev=q.pos;
        q.pos=a.map((v,k)=>v+(b[k]-v)*i/steps);
        game.move(state,q,q.pos);
      }
    }
    if (cancel || !q.moved) state=saved;
    else game.up(state,q,b);
    restore();
    assert.equal(volume.at(-1),0);
    return true;
  }
  return {state:()=>structuredClone(state),game,drag,metrics,messages};
}

test('the bowl seal requires a grip, then credits a straight diagonal pull',()=>{
  const f=fixture('bowl');
  assert.equal(f.drag([35,45],[655,600]),false);
  for(let i=0;i<15;i++) f.drag([444,490],[447,493]);
  assert.equal(f.state().p,0);
  f.drag([481,526],[140,182]);
  assert.deepEqual(f.metrics,{moves:1,errors:0,chain:1,solved:1});
});
test('a canceled drag leaves the seal intact, a released drag resumes from its new edge',()=>{
  const f=fixture('bowl');
  f.drag([444,490],[181,213],7,true);
  assert.deepEqual(f.state(),{p:0,aligned:true});
  f.drag([444,490],[304,350]);
  assert.ok(f.state().p>.42 && f.state().p<.55);
  assert.equal(f.metrics.solved,0);
  assert.ok(f.drag([296,347],[80,140]));
  assert.deepEqual(f.metrics,{moves:2,errors:0,chain:1,solved:1});
});
test('pulling sideways loses only the secret steel stamp, not the order',()=>{
  const f=fixture('bowl');
  f.drag([481,526],[33,325]);
  assert.deepEqual(f.state(),{p:1,aligned:false});
  assert.equal(f.metrics.chain,0);
  assert.equal(f.metrics.solved,1);
});
test('turn, attach and rewind are separate gestures even with a single pointer sample',()=>{
  for(const steps of [1,2,10,33]) {
    const f=fixture('bottle');
    f.drag([496,440],[151,440],steps);
    assert.deepEqual(f.state(),{angle:0,pull:0,wind:0});
    assert.equal(f.metrics.solved,0);
    assert.equal(f.drag([207,440],[690,440]),false);
    f.drag([365,460],[655,460],steps);
    assert.deepEqual(f.state(),{angle:0,pull:1,wind:0});
    f.drag([227,430],[581,430],steps);
    assert.deepEqual(f.metrics,{moves:3,errors:0,chain:0,solved:1});
  }
});
test('the clip remembers partial pulls and the last stroke cannot be skipped',()=>{
  const f=fixture('bottle');
  f.drag([490,440],[319,440]);
  assert.ok(f.state().angle>0);
  f.drag([490,440],[308,440]);
  f.drag([365,460],[489,414]);
  assert.ok(f.state().pull>.4 && f.state().pull<.6);
  const held=f.state();
  f.drag([490,460],[640,455],4,true);
  assert.deepEqual(f.state(),held);
  f.drag([490,460],[640,455]);
  f.drag([326,440],[122,440]);
  assert.equal(f.metrics.errors,1);
  assert.equal(f.state().wind,0);
  f.drag([212,450],[387,450]);
  assert.ok(f.state().wind>0 && f.state().wind<1);
  assert.equal(f.metrics.solved,0);
  f.drag([205,439],[475,438]);
  assert.equal(f.metrics.solved,1);
});
test('only practice rotates the grip and varies the seam, with matching gesture directions',()=>{
  const cases=[
    ['右下','左上',1,1],['右上','左下',1,-1],['左上','右下',-1,-1],['左下','右上',-1,1]
  ];
  for(const [variant,[from,to,sx,sy]] of cases.entries()) {
    const round={variant,practice:true};
    const seal=fixture('bowl',round),jar=fixture('bottle',round);
    assert.ok(seal.game.guide(seal.state())[0].includes(from));
    assert.ok(seal.game.guide(seal.state())[0].includes(to));
    seal.drag([360+121*sx,411+115*sy],[360-220*sx,411-228*sy]);
    assert.deepEqual(seal.metrics,{moves:1,errors:0,chain:1,solved:1});
    if (variant%2) jar.drag([205,445],[560,445]);
    else jar.drag([496,440],[151,440]);
    assert.equal(jar.state().angle,0);
    jar.drag([365,460],[655,460]);jar.drag([227,430],[581,430]);
    assert.deepEqual(jar.metrics,{moves:3,errors:0,chain:0,solved:1});
    assert.equal(fixture('bottle',{variant,practice:false}).state().angle,2.28);
    const regular=fixture('bowl',{variant,practice:false});
    regular.drag([481,526],[140,182]);
    assert.equal(regular.metrics.chain,1);
  }
});
test('invalid progress, unknown fields, impossible stage order and premature completion are rejected',()=>{
  for(const name of ['bowl','bottle']) {
    const f=fixture(name),s=f.state();
    assert.throws(()=>f.game.validate(s,true));
    assert.throws(()=>f.game.validate({...s,secret:true},false));
    assert.throws(()=>f.game.validate(null,false));
  }
  const bowl=fixture('bowl').game,bottle=fixture('bottle').game;
  for(const p of [NaN,1,1.1,-.01,'0.5'])
    assert.throws(()=>bowl.validate({p,aligned:true},false));
  for(const [angle,pull,wind] of [[2,.4,0],[0,.4,.2],[0,0,1],[0,1,1],[Math.PI+.1,0,0],[0,1,-.01]])
    assert.throws(()=>bottle.validate({angle,pull,wind},false));
});
