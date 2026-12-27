const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../game/soap.js'),'utf8');
const clone=v=>JSON.parse(JSON.stringify(v));
function session() {
  const events=[];
  const GAMES={};
  vm.runInNewContext(source,{GAMES,performance,beep(){},note(){},
    moveCount(ok=true,qualified=true,chain=0) {assert(chain<=6);events.push({ok,qualified,chain});}
  });
  const engine=GAMES.soap;
  let s=engine.init();
  function reopen(){
    const next=engine.validate(clone(s),false);
    assert.deepEqual(clone(next),clone(s));
    assert(JSON.stringify(next).length<45000);
    engine.restore(next);s=next;
  }
  function gesture(points,cancel=false){
    const p=points[0],q=engine.down(s,p);
    if(!q)return;
    Object.assign(q,{start:p,pos:p,prev:p});
    for(const u of points.slice(1)) {
      q.prev=q.pos;q.pos=u;engine.move(s,q,u);
    }
    if(!cancel){
      if(points.length>1)engine.up(s,q,q.pos);
      else engine.tap(s,q,q.pos);
    }
    reopen();
  }
  return {gesture,events,engine,job:()=>clone(s.jobs[s.at]),state:()=>clone(s),
    switch:i=>gesture([[132+228*i,60]]),restart(){engine.restart(s);reopen();},
    badges:()=>clone(engine.badges(s)),progress:()=>clone(engine.progress(s))};
}
const pathFor=i=>i===1?[[579,362],[118,362]]:[[141,264+98*i],[605,264+98*i]];
const wind=(dir=1)=>Array.from({length:33},(_,j)=>[360+145*Math.cos(j*.33),397+dir*145*Math.sin(j*.33)]);
function rose(f){
  f.switch(0);
  for(let i=0;i<3;i++)f.gesture(pathFor(i));
  f.gesture([[557,184],[360,397]]);
  f.gesture(wind());
}
function jade(f,w=58){
  f.switch(1);
  for(let i=1;i<=4;i++)f.gesture([[615-w*i,221],[615-w*i,543]]);
  const slots=[[360,266],[491,397],[360,528],[229,397]];
  for(let i=0;i<4;i++)f.gesture([[132+152*i,682],slots[i]]);
}
function crumbs(f,mixed=true){
  f.switch(2);
  for(const x of [232,mixed?488:232])f.gesture([[x,182],[x,431],[x,170]]);
  f.gesture([[360,222],[436,566]]);
}
test('registration is DOM-free, and no tap or cancellation consumes a shaving',()=>{
  const engines={};
  vm.runInNewContext(source,{GAMES:engines});
  const engine=engines.soap,blank=engine.init();
  assert.deepEqual(clone(engine.validate(blank,false)),clone(blank));
  assert.throws(()=>engine.validate(blank,true));
  const f=session();
  f.gesture([[141,264]]);f.gesture(pathFor(0),true);
  assert.deepEqual(f.state(),clone(blank));
  assert.equal(f.events.length,0);
});
test('partial rolls, slices, loose chips and compression persist across object changes',()=>{
  const f=session();
  f.gesture([[141,264],[316,264]]);
  const first=f.job();
  assert(first.cuts[0][0]>0 && first.cuts[0][0]<1000);
  f.switch(1);f.gesture([[556,221],[556,362]]);
  const second=f.job();
  f.switch(2);f.gesture([[232,182],[232,335]]);
  const third=f.job();
  assert.equal(third.chips.length,2);
  f.switch(0);assert.deepEqual(f.job(),first);
  f.gesture([[316,264],[630,264]]);
  assert.equal(f.job().cuts[0][1],2);
  f.switch(1);assert.deepEqual(f.job(),second);
  f.gesture([[556,362],[556,559]]);
  assert.equal(f.job().cuts[0][1],1000);
  f.switch(2);assert.deepEqual(f.job(),third);
  for(const x of [232,488])f.gesture([[x,182],[x,431],[x,170]]);
  f.gesture([[360,222],[360,340]]);
  assert(f.job().press>0 && f.job().press<1000);
  f.gesture([[360,340],[360,550]]);
  assert.equal(f.job().press,1000);
});
test('three distinct techniques permit optional completion and cumulative discovery',()=>{
  const f=session();
  rose(f);
  assert.deepEqual(f.progress(),[true,false,false]);
  assert.throws(()=>f.engine.validate(f.state(),true));
  jade(f);
  assert.deepEqual(f.badges(),[true,true,false,true,false]);
  assert.deepEqual(clone(f.engine.validate(f.state(),true)),f.state());
  crumbs(f);
  assert.deepEqual(f.badges(),Array(5).fill(true));
  const stable=f.state().jobs.slice(0,2);
  f.restart();
  assert.deepEqual(f.state().jobs.slice(0,2),stable);
  assert.deepEqual(f.progress(),[true,true,false]);
  assert.deepEqual(f.badges(),[true,true,true,true,false]);
  crumbs(f,false);
  assert.deepEqual(f.badges(),Array(5).fill(true));
  assert(f.events.length>12);
});
test('blade angle, reverse winding, thick petals and single-color offcuts differ',()=>{
  const f=session();
  for(let i=0;i<3;i++){
    const [p,q]=pathFor(i);
    f.gesture([p,[q[0],q[1]+95]]);
  }
  f.gesture(wind(-1));
  assert.equal(f.job().turn,-540);
  jade(f,95);crumbs(f,false);
  assert.deepEqual(f.badges(),[false,false,false,false,true]);
});
test('validation rejects missing material, duplicate petals and unearned records',()=>{
  const f=session();rose(f);jade(f);crumbs(f);
  function invalid(change){
    const data=f.state();change(data);assert.throws(()=>f.engine.validate(data,false));
  }
  invalid(o=>o.jobs[0].cuts[0][0]=2);
  invalid(o=>o.jobs[1].placed=[0,0,1,3]);
  invalid(o=>o.jobs[2].chips.pop());
  invalid(o=>o.records[0]={cuts:[],seal:false,turn:0});
  invalid(o=>o.jobs[1].image='no bitmap');
  invalid(o=>o.at=3);
});
