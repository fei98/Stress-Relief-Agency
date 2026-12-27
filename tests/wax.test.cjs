const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../game/wax.js'),'utf8');
const clone=v=>JSON.parse(JSON.stringify(v));
function session() {
  const events=[],GAMES={};
  vm.runInNewContext(source,{GAMES,performance,beep(){},note(){},
    moveCount(ok=true,qualified=true,chain=0) {assert(chain<=6);events.push({ok,qualified,chain});}
  });
  const engine=GAMES.wax;
  let s=engine.init();
  function reopen() {
    const data=engine.validate(clone(s),false);
    assert.deepEqual(clone(data),clone(s));
    assert(JSON.stringify(data).length<45000);
    s=data;engine.restore(s);
  }
  function stroke(points,cancel=false) {
    const start=points[0],q=engine.down(s,start);
    if(!q)return;
    Object.assign(q,{start,pos:start,prev:start});
    for(const p of points.slice(1)) {
      q.prev=q.pos;q.pos=p;
      engine.move(s,q,p);
    }
    if(!cancel){
      if(points.length===1)engine.tap(s,q,q.pos);
      else engine.up(s,q,q.pos);
    }
    reopen();
  }
  return {engine,stroke,events,job:()=>clone(s.jobs[s.at]),state:()=>clone(s),
    switch:i=>stroke([[132+228*i,60]]),restart(){engine.restart(s);reopen();},
    badges:()=>clone(engine.badges(s)),progress:()=>clone(engine.progress(s))};
}
const fan=[[116,506],[379,467]];
const stir=[[381,238],[452,189],[519,240],[453,290],[381,238]];
const pour=[[597,285],[521,123]];
const dye=i=>[[132+152*i,730],[450,240]];
const unmold=[[[360,466],[360,663]],[[360,315],[360,134]],[[205,421],[508,421]]];
const strike=[[126,687],[312,687],[360,235]];
function light(f,i,compact=false){
  f.switch(i);
  const colors=[[0,2],[3,1,0],[1,3]][i];
  for(let n=0;n<colors.length;n++) {
    if(i===1&&n&&!compact)f.stroke(fan);
    f.stroke(dye(compact?0:colors[n]));
    if(i===2&&!n&&!compact)f.stroke(dye(0));
    f.stroke(stir);
    if(i===1&&n<2&&!compact)f.stroke([[360,511],[n?212:509,511]]);
    f.stroke(pour);
  }
  f.stroke(fan);f.stroke(unmold[i]);f.stroke(strike);
}
test('no browser required to initialize, reject empty deliveries and cancel pours',()=>{
  const engines={};
  vm.runInNewContext(source,{GAMES:engines});
  const engine=engines.wax,blank=engine.init();
  assert.deepEqual(clone(engine.validate(blank,false)),clone(blank));
  assert.throws(()=>engine.validate(blank,true));
  const f=session();
  f.stroke([dye(1)[0]]);f.stroke(dye(0),true);f.stroke(pour);
  assert.deepEqual(f.state(),clone(blank));
  f.stroke(dye(1));f.stroke(stir);f.stroke(pour,true);
  assert.equal(f.job().poured,0);
  assert.equal(f.job().layers.length,0);
});
test('partially melted, poured or cooled layers are independent and reloadable',()=>{
  const f=session();
  f.stroke(dye(1));f.stroke(stir.slice(0,2));
  const a=f.job();assert(a.melt>0&&a.melt<1000);
  f.switch(1);f.stroke(dye(2));f.stroke(stir);
  f.stroke([[597,285],[555,204]]);
  const b=f.job();assert(b.poured>0&&b.poured<1000);
  f.switch(0);assert.deepEqual(f.job(),a);
  f.stroke(stir);f.stroke(pour);
  f.stroke([[116,506],[221,500]]);
  const c=f.job();assert(c.cool>0&&c.cool<1000);
  f.switch(1);assert.deepEqual(f.job(),b);
  f.stroke(pour);assert.equal(f.job().layers.length,1);
  f.switch(0);assert.deepEqual(f.job(),c);
  f.stroke(dye(3));f.stroke(stir);f.stroke(pour);
  assert.equal(f.job().layers[1].warmth,1000-c.cool);
  f.stroke(fan);f.stroke([[360,470],[360,547]]);
  assert(f.job().open>0&&f.job().open<1000);
  f.stroke(unmold[0]);f.stroke(strike.slice(0,2));
  assert.equal(f.job().lit,1);
  f.stroke([[260,628],[360,235]]);assert.equal(f.job().lit,2);
});
test('two vessels suffice and a personal layered composition survives reopening',()=>{
  const f=session();light(f,0);
  assert.throws(()=>f.engine.validate(f.state(),true));
  light(f,1);
  assert.deepEqual(f.progress(),[true,true,false]);
  assert.deepEqual(f.badges(),[true,true,true,false,false]);
  assert.deepEqual(clone(f.engine.validate(f.state(),true)),f.state());
  const previous=f.state().jobs.slice(0,2);
  light(f,2);
  assert.deepEqual(f.job().layers[0].chips,[1,0]);
  assert.deepEqual(f.badges(),Array(5).fill(true));
  f.restart();
  assert.deepEqual(f.state().jobs.slice(0,2),previous);
  assert.deepEqual(f.badges(),[true,true,true,true,false]);
  assert(f.events.length>20);
});
test('equal colors and flat layers can be lit without earning technique stars',()=>{
  const f=session();for(let i=0;i<3;i++)light(f,i,true);
  assert.deepEqual(f.progress(),[true,true,true]);
  assert.deepEqual(f.badges(),[false,false,false,true,true]);
});
test('invalid layer histories, cast states and discoveries are rejected',()=>{
  const f=session();for(let i=0;i<3;i++)light(f,i);
  function invalid(mutate) {
    const o=f.state();mutate(o);
    assert.throws(()=>f.engine.validate(o,false));
  }
  invalid(o=>o.jobs[0].layers[0].warmth=100);
  invalid(o=>o.jobs[1].layers[1].tilt=91);
  invalid(o=>o.jobs[2].layers[0].chips=[0,1,2,3]);
  invalid(o=>o.jobs[1].open=0);
  invalid(o=>o.jobs[2].cool=700);
  invalid(o=>o.jobs[2].lit=5);
  invalid(o=>o.records[3]={i:0,job:o.jobs[0]});
  invalid(o=>o.at=-1);
});
