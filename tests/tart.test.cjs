const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');

const source=fs.readFileSync(path.join(__dirname,'../game/tart.js'),'utf8');
const clone=value=>JSON.parse(JSON.stringify(value));
const center=[360,270];
const wedge=i=>[360+156*Math.sin(i*Math.PI/3),270-156*Math.cos(i*Math.PI/3)];
function loop(start=0,end=72) {
  return Array.from({length:end-start+1},(_,n)=>{
    const a=(n+start)*Math.PI/36;
    return [360+185*Math.cos(a),407+185*Math.sin(a)];
  });
}
function fixture(kind,practice=false) {
  const metrics=[],sounds=[];
  let state,solved=false;
  const scope={
    GAMES:{},R:{practice},performance,
    clamp:(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),
    lerp:(x,y,t)=>x+(y-x)*t,
    moveCount:(ok=true,first=ok,chain=0)=>metrics.push({ok,first,chain}),
    beep:k=>sounds.push(k),note(){},
    solve(){assert.equal(solved,false);solved=true;}
  };
  vm.runInNewContext(source,scope);
  const game=scope.GAMES[kind];
  state=game.init();
  function drag(points,cancel=false) {
    assert(!solved);
    const p=points[0],q=game.down(state,p);
    if (!q) return;
    Object.assign(q,{start:p,pos:p,prev:p,moved:false});
    for(const next of points.slice(1)){
      q.prev=q.pos;q.pos=next;
      if(Math.hypot(next[0]-p[0],next[1]-p[1])>6) q.moved=true;
      if(q.moved)game.move(state,q,next);
    }
    if(cancel)game.restore(state);
    else if(!q.moved)game.tap?.(state,q,q.pos);
    else game.up(state,q,q.pos);
    const next=game.validate(clone(state),solved);
    assert.deepEqual(clone(next),clone(state));
    state=next;
  }
  return {game,state:()=>clone(state),solved:()=>solved,drag,metrics,sounds};
}

test('the baking stations register without a browser or active session',()=>{
  const engines={};
  vm.runInNewContext(source,{GAMES:engines});
  assert.deepEqual(Object.keys(engines),['wrap','lemon','frost']);
  for(const game of Object.values(engines)) {
    const clean=game.init();
    assert.deepEqual(clone(game.validate(clean,false)),clone(clean));
    assert.throws(()=>game.validate(clean,true));
    assert.throws(()=>game.validate({},false));
  }
});
test('packaging needs deliberate travel and one release per strip',()=>{
  const a=fixture('wrap');
  for(const y of [208,338,468,598])for(const x of [128,244,360,476,592])a.drag([[x,y]]);
  assert.deepEqual(a.state().rows,[0,0,0,0]);
  a.drag([[89,208],[631,208]],true);
  assert.deepEqual(a.state().rows,[0,0,0,0]);
  const before=a.sounds.length;
  a.drag([[89,208],[631,208],[631,338],[89,338],[89,468],[631,468]]);
  assert.deepEqual(a.state().rows,[31,0,0,0]);
  for(const y of [338,468,598])a.drag([[631,y],[89,y]]);
  assert.equal(a.solved(),true);
  assert.equal(a.sounds.slice(before).filter(k=>k==='pop').length,20);
  assert.deepEqual(a.metrics.map(m=>m.chain),[5,5,5,5]);
  assert.throws(()=>a.game.validate({rows:[15,0,31,32]},false));
  assert.throws(()=>a.game.validate(a.state(),false));
});
test('unwrapped free play accepts individual presses and a single continuous zigzag',()=>{
  const a=fixture('wrap',true);
  a.drag([[128,208]]);
  assert.deepEqual(a.state().rows,[1,0,0,0]);
  a.drag([[128,208]]);
  assert.equal(a.sounds.length,1);
  a.drag([[89,208],[631,208],[631,338],[89,338],[89,468],[631,468],[631,598],[89,598]]);
  assert(a.solved());
  assert.equal(a.sounds.length,20);
  assert.equal(a.metrics.length,0);
});
test('full squeezes, partial presses, overshooting and depleted segments are distinct',()=>{
  const a=fixture('lemon');
  a.drag([wedge(0)]);
  a.drag([wedge(1),center],true);
  for(let i=0;i<4;i++)a.drag([wedge(i),center]);
  assert(a.solved());
  assert.deepEqual(a.state().pulp,[4,4,4,4,0,0]);
  assert.equal(a.metrics.length,4);
  assert(a.metrics.every(m=>m.ok));
  const b=fixture('lemon');
  b.drag([wedge(0),[360,172]]);
  assert.equal(b.state().pulp[0],2);
  b.drag([wedge(0),center]);
  b.drag([wedge(0),center]);
  assert.equal(b.metrics.length,2);
  b.drag([wedge(3),[360,180]]);
  assert.equal(b.state().pulp[3],3);
  assert.equal(b.metrics[2].ok,false);
  for(const i of [1,4,5])b.drag([wedge(i),center]);
  assert(b.solved());
  assert.throws(()=>a.game.validate({pulp:[4,4,4,4,4,4]},true));
  assert.throws(()=>a.game.validate({pulp:[4,-1,4,4,4,1]},true));
});
test('a continuous edge, two icing colors, undo and plating preserve the actual drawing',()=>{
  const a=fixture('frost');
  a.drag([[578,740]]);
  a.drag([[360,408],[360,443]]);
  assert(!a.solved());
  assert.equal(a.state().art.length,0);
  a.drag(loop());
  assert.equal(a.metrics[0].chain,6);
  a.drag([[578,740]]);
  assert(!a.solved());
  a.drag([[360,378],[305,340],[266,387],[360,490]]);
  assert(!a.game.twoTone(a.state()));
  a.drag([[251,740]]);
  a.drag([[360,378],[415,340],[454,387],[360,490]]);
  assert(a.game.twoTone(a.state()));
  a.drag([[404,740]]);
  assert(!a.game.twoTone(a.state()));
  a.drag([[360,378],[415,340],[454,387],[360,490]]);
  const picture=a.state();
  a.drag([[578,740]]);
  assert(a.solved());
  assert.deepEqual(a.state().art,picture.art);
  assert(a.game.twoTone(a.state()));
  assert.throws(()=>a.game.validate(picture,true));
  const damaged=a.state();
  damaged.art[0].points[0][0]=710;
  assert.throws(()=>a.game.validate(damaged,true));
  assert.throws(()=>a.game.validate({...a.state(),art:[]},true));
  assert.throws(()=>a.game.validate({...a.state(),rim:Array(60).fill(0)},true));
});
test('several short arcs and a monochrome picture allow a normal finish',()=>{
  const a=fixture('frost');
  for(const i of [0,18,36,54])a.drag(loop(i,i+18).reverse());
  assert(a.metrics.every(m=>m.chain<6));
  a.drag([[280,336],[360,437],[462,366]]);
  a.drag([[578,740]]);
  assert(a.solved());
  assert(!a.game.twoTone(a.state()));
});
test('long swirls stay inside the tart and bounded on disk',()=>{
  const a=fixture('frost');
  a.drag(loop());
  const swirl=Array.from({length:1440},(_,i)=>[360+142*Math.cos(i/8),407+142*Math.sin(i/8)]);
  a.drag(swirl);
  a.drag([[578,740]]);
  assert(a.solved());
  const state=a.state();
  assert.equal(state.art[0].points.length,640);
  assert(JSON.stringify(state).length<12000);
  const overflow=clone(state);
  overflow.art.push(state.art[0]);
  assert.throws(()=>a.game.validate(overflow,true));
});
