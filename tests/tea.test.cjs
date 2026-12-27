const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');

const src=fs.readFileSync(path.join(__dirname,'../game/tea.js'),'utf8');
const clone=v=>JSON.parse(JSON.stringify(v));
const bases=[[194,150],[194,369],[194,588]];
const caps=[[526,150],[526,369],[526,588]];
const rows=[
  [[111,150],[277,150]],
  [[111,354],[277,354]],
  [[128,622],[194,550],[260,622]]
];
const molds=[[219,190],[501,190],[360,417]];
const plates=[[151,658],[360,658],[569,658]];
const edge=(i,reverse=false)=>{
  const points=Array.from({length:25},(_,j)=>[
    molds[i][0]+79*Math.cos(j*Math.PI/12),molds[i][1]+79*Math.sin(j*Math.PI/12)
  ]);
  return reverse?points.reverse():points;
};
function session(kind,variant=0) {
  let clock=1000,done=false;
  const metrics=[];
  const scope={
    GAMES:{},R:{practice:variant>0,variant},
    performance:{now:()=>clock},
    beep(){},note(){},
    solve(){assert.equal(done,false);done=true;},
    moveCount(ok=true,first=ok,chain=0) {
      assert(chain<=6);metrics.push({ok,first,chain});
    }
  };
  vm.runInNewContext(src,scope);
  const engine=scope.GAMES[kind];
  let s=engine.init();
  function stroke(points,interval=12,cancel=false) {
    assert(!done);
    const first=points[0],q=engine.down(s,first);
    if(!q)return;
    Object.assign(q,{start:first,pos:first,prev:first,moved:false});
    for(const p of points.slice(1)) {
      q.prev=q.pos;q.pos=p;clock+=interval;
      if(Math.hypot(p[0]-first[0],p[1]-first[1])>6)q.moved=true;
      if(q.moved)engine.move(s,q,p);
    }
    if(!cancel) {
      if(q.moved)engine.up(s,q,q.pos);
      else engine.tap?.(s,q,q.pos);
    }
    const check=engine.validate(clone(s),done);
    assert.deepEqual(clone(check),clone(s));
    // Simulate reopening the application after every gesture.
    s=check;
    engine.restore(s);
  }
  return {engine,stroke,metrics,state:()=>clone(s),done:()=>done};
}

test('the pastry modules can validate saves without a browser',()=>{
  const engines={};
  vm.runInNewContext(src,{GAMES:engines});
  assert.deepEqual(Object.keys(engines),['jam','jelly']);
  assert.equal(typeof engines.jam.tray,'function');
  for(const game of Object.values(engines)) {
    const s=game.init();
    assert.deepEqual(clone(game.validate(s,false)),clone(s));
    assert.throws(()=>game.validate(s,true));
    assert.throws(()=>game.validate({...s,image:'x'},false));
    assert.throws(()=>game.validate(null,false));
  }
});
test('cookie filling follows speed and position, not taps or canceled gestures',()=>{
  const a=session('jam'),b=session('jam');
  const blank=a.state();
  a.stroke([bases[0]]);
  a.stroke(rows[0],40,true);
  a.stroke([caps[2],bases[0]]);
  assert.deepEqual(a.state(),blank);
  const across=[[125,150],[170,150],[209,150]];
  a.stroke(across,7);
  b.stroke(across,120);
  assert(b.state().fill[0][0]>a.state().fill[0][0]);
  a.stroke([[360,741]]);
  a.stroke([[201,150],[242,150]],80);
  assert(a.state().fill[0][0]>0 && a.state().fill[0][1]>0);
  assert.equal(a.state().fill[0][2],0);
  assert(a.state().fill[0].reduce((x,y)=>x+y,0)<=120);
});
test('each cutter needs all its wells and the right lid before plating',()=>{
  const a=session('jam');
  a.stroke([[117,354],[160,354]]);
  a.stroke([caps[0],bases[1]]);
  assert.equal(a.state().closed,0);
  for(let i=0;i<3;i++) {
    a.stroke([[150+210*i,741]]);
    a.stroke(rows[i]);
  }
  a.stroke([caps[1],bases[0]]);
  assert.equal(a.state().closed,0);
  a.stroke([caps[1],bases[2]]);
  assert.equal(a.state().closed,4);
  a.stroke([caps[0],bases[1]]);
  assert(!a.done());
  a.stroke([caps[2],bases[0]]);
  assert(a.done() && a.metrics.length>=6);
  const packet=a.state();
  assert.equal(packet.closed,7);
  packet.fill[5]=[0,0,0];
  assert.throws(()=>a.engine.validate(packet,true));
  packet.fill[5]=[100,30,0];
  assert.throws(()=>a.engine.validate(packet,true));
});
test('free rounds rearrange the lids but keep all cutters solvable',()=>{
  for(const [v,order] of [[1,[2,0,1]],[2,[2,1,0]],[3,[1,2,0]]]) {
    const f=session('jam',v);
    for(const row of rows)f.stroke(row.slice().reverse());
    for(let j=0;j<3;j++)f.stroke([caps[j],bases[order[j]]]);
    assert(f.done());
    assert.equal(f.state().style,v%3);
  }
});
test('each silicone mold releases at its own lobes and stays put on cancellation',()=>{
  const a=session('jelly');
  const empty=a.state();
  a.stroke([molds[0]]);a.stroke(edge(0),14,true);
  assert.deepEqual(a.state(),empty);
  a.stroke([molds[0],plates[0]]);
  assert.equal(a.state().plates[0],-1);
  a.stroke(edge(1).slice(0,14));
  assert(a.state().loose[1]>0 && a.state().loose[1]<15);
  for(const i of [0,2,1])a.stroke(edge(i,i===1));
  assert.deepEqual(a.state().loose,[7,15,31]);
  a.stroke([molds[0],plates[0]],18,true);
  assert.deepEqual(a.state().plates,[-1,-1,-1]);
});
test('jellies cannot replace each other accidentally and choices persist',()=>{
  const a=session('jelly',1);
  for(let j=0;j<3;j++)a.stroke(edge(j));
  a.stroke([molds[1],plates[2]]);
  a.stroke([molds[0],plates[2]]);
  assert.deepEqual(a.state().plates,[-1,-1,1]);
  a.stroke([molds[0],plates[0]]);
  a.stroke([plates[2],plates[0]]);
  assert.deepEqual(a.state().plates,[1,-1,0]);
  a.stroke([molds[2],plates[1]]);
  assert.deepEqual(a.state().plates,[1,2,0]);
  assert(a.done() && a.metrics.length>=6);
  const packet=a.state();
  assert.throws(()=>a.engine.validate({...packet,plates:[1,1,0]},true));
  assert.throws(()=>a.engine.validate({...packet,plates:[1,-1,0]},true));
  assert.throws(()=>a.engine.validate({...packet,loose:[7,14,31]},true));
  assert.throws(()=>a.engine.validate({...packet,loose:[8,15,31]},true));
  assert.throws(()=>a.engine.validate(packet,false));
});
