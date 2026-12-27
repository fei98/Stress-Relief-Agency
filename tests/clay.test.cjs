const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../game/clay.js'),'utf8');
const copy=v=>JSON.parse(JSON.stringify(v));
const fire=[586,724];
function fixture() {
  const metrics=[],sounds=[],scope={GAMES:{},performance,
    moveCount:(ok=true,_,chain=0)=>{assert(chain>=0 && chain<=6);metrics.push(ok);},
    beep:k=>sounds.push(k),note(){}};
  vm.runInNewContext(source,scope);
  const g=scope.GAMES.clay;
  let s=g.init();
  function save(){
    const v=g.validate(copy(s),false);
    assert.deepEqual(copy(s),copy(v));
    assert.equal(g.guide(v).length,4);
    assert(g.badges(v).length===5 && g.badges(v).every(x=>typeof x==='boolean'));
    if(g.canDeliver(v))assert.deepEqual(copy(v),copy(g.validate(v,true)));
    else assert.throws(()=>g.validate(v,true));
    s=v;g.restore(s);
  }
  function act(start,end=start,cancel=false){
    const before=copy(s),q=g.down(s,start);
    if(!q)return;
    Object.assign(q,{start,pos:start,prev:start,moved:false});
    if(start!==end)for(let n=1;n<=11;n++) {
      q.prev=q.pos;q.pos=start.map((v,k)=>v+(end[k]-v)*n/11);
      if(Math.hypot(q.pos[0]-start[0],q.pos[1]-start[1])>6)q.moved=true;
      if(q.moved)g.move(s,q,q.pos);
    }
    assert.deepEqual(copy(s),before,'Geometry must only commit after pointer release');
    if(!cancel){
      if(q.moved)g.up(s,q,q.pos);
      else g.tap(s,q,q.pos);
    }
    save();
  }
  return {
    act,g,metrics,sounds,select:i=>act([139+i*221,65]),spin:()=>act([185,583],[535,583]),
    restart:()=>{g.restart(s);save();},read:()=>copy(s),badges:()=>copy(g.badges(s)),
    progress:()=>copy(g.progress(s)),current:()=>copy(s.pieces[s.pick]),
    glaze(j,a=[344,452],b=[378,302]){act([71+90*j,710]);act(a,b);}
  };
}
function bowl(f,decorated=false) {
  f.spin();f.act([360,437],[360,327]);f.act([449,295],[548,295]);
  if(decorated){
    f.act([71,426],[361,454]);
    f.glaze(0,[336,452],[383,429]);
    f.glaze(1,[334,390],[385,370]);
    f.glaze(2,[349,322],[386,302]);
  }else f.glaze(0);
  f.act(fire);
}
function cup(f){
  f.spin();f.act([360,437],[360,270]);f.act([450,352],[425,352]);
  f.glaze(4,[365,470],[365,252]);f.act(fire);
}
function bottle(f){
  f.spin();f.act([360,442],[360,232]);f.act([450,247],[387,247]);
  f.glaze(0,[365,450],[365,240]);f.glaze(3,[361,283],[364,260]);f.act(fire);
}
test('the wet profile, slip and fired state have strict bounds and no browser dependency',()=>{
  const scope={GAMES:{}};
  vm.runInNewContext(source,scope);
  assert.deepEqual(Object.keys(scope.GAMES),['clay']);
  const g=scope.GAMES.clay,s=g.init();
  assert.deepEqual(copy(g.progress(g.validate(s,false))),[false,false,false]);
  assert.throws(()=>g.validate(s,true));
  for(const mutate of [
    d=>d.pick=-1,d=>d.pieces.pop(),d=>d.pieces[0].wet=null,
    d=>d.pieces[0].fired=d.pieces[0].wet,d=>d.pieces[0].wet.turn=101,
    d=>d.pieces[2].wet.angle=360,d=>d.pieces[0].wet.stamp=41,d=>d.pieces[1].wet.h=271,
    d=>d.pieces[1].wet.profile[1]=200,d=>d.pieces[1].wet.profile.pop(),
    d=>d.pieces[2].wet.slip[9]=7,d=>d.pieces[2].wet.ink=3,
    d=>d.pieces[0].wet.grooves=5,d=>d.pieces[0].wet.untrusted=[]
  ]){
    const data=copy(s);mutate(data);assert.throws(()=>g.validate(data,false));
  }
});
test('turning, throwing, local shaping and an actual brush stroke are separate gates',()=>{
  const f=fixture();
  for(let j=0;j<6;j++){
    f.act(fire);f.act([360,437],[360,227]);f.act([161,710]);f.act([361,438]);
  }
  assert.deepEqual(f.read(),copy(f.g.init()));
  f.act([185,583],[535,583],true);
  assert.equal(f.current().wet.turn,0);
  f.spin();assert.equal(f.current().wet.turn,100);
  f.act([360,437],[360,277]);
  f.act(fire);assert(!f.current().fired);
  f.act([438,321],[399,321],true);
  assert(!f.current().wet.profile.some(Boolean));
  f.act([438,321],[399,321]);
  const wet=f.current().wet;
  assert(wet.profile[12]<wet.profile[1]);
  assert(wet.grooves>0);
  f.act([71,710]);f.act([360,341]);f.act(fire);assert(!f.current().fired);
  f.act([360,341],[360,433],true);assert(f.current().wet.slip.every(v=>v===-1));
  f.act([360,341],[360,433]);f.act(fire);assert(f.current().fired);
  assert(!f.g.canDeliver(f.read()));
});
test('matching silhouettes cannot count twice; reworking one does not erase the other',()=>{
  const f=fixture();
  bowl(f,true);const original=f.current();
  f.select(1);bowl(f);
  assert.deepEqual(f.progress(),[true,true,false]);
  assert(!f.g.canDeliver(f.read()));
  assert.throws(()=>f.g.validate(f.read(),true));
  f.act(fire);assert(f.current().wet&&f.current().fired);
  f.restart();assert(f.current().fired);
  cup(f);
  assert(f.g.canDeliver(f.read()));
  assert.deepEqual(f.read().pieces[0],original);
  f.select(0);f.restart();
  assert.deepEqual(f.current().fired,original.fired);
  assert.deepEqual(f.badges(),[true,false,true,true,false]);
  assert(f.g.canDeliver(f.read()));
});
test('three independent finished objects preserve shape, grooves, overlapping glazes and the shell imprint',()=>{
  const f=fixture();
  bowl(f,true);f.select(1);cup(f);f.select(2);bottle(f);
  const saved=f.read();
  assert.deepEqual(f.badges(),Array(5).fill(true));
  assert.deepEqual(f.progress(),[true,true,true]);
  assert(saved.pieces[0].fired.stamp>0);
  assert.equal(new Set(saved.pieces[0].fired.slip.filter(v=>v>=0)).size,3);
  assert.equal(new Set(saved.pieces.map(p=>p.fired.h)).size,3);
  assert(saved.pieces.every(p=>p.fired.grooves&&!p.wet));
  assert(f.sounds.includes('wheel')&&f.sounds.includes('glaze'));
  assert(Buffer.byteLength(JSON.stringify(saved))<45000);
  saved.pieces[2].fired.slip.fill(-1);
  assert.throws(()=>f.g.validate(saved,true));
});
test('switching unfinished clay, reloading and resetting another block preserve individual progress',()=>{
  const f=fixture();
  f.spin();f.act([360,437],[360,295]);f.act([455,397],[511,397]);f.glaze(3);
  const previous=f.current();
  f.select(1);f.spin();f.select(2);f.restart();f.select(0);
  assert.deepEqual(f.current(),previous);
  f.act(fire);assert(f.current().fired);
  assert.equal(f.read().pieces[1].wet.turn,100);
  assert.equal(f.read().pieces[2].wet.turn,0);
});
