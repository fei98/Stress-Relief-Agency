const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../game/yarn.js'),'utf8');
const copy=v=>JSON.parse(JSON.stringify(v));
function fixture() {
  const metrics=[],sounds=[],scope={GAMES:{},performance,
    moveCount:(ok=true,_,chain=0)=>{assert(chain>=0 && chain<=6);metrics.push(ok);},
    beep:k=>sounds.push(k),note(){}};
  vm.runInNewContext(source,scope);
  const g=scope.GAMES.yarn;
  let s=g.init();
  function save(){
    const v=g.validate(copy(s),false);
    assert.deepEqual(copy(s),copy(v));
    assert.equal(g.guide(v).length,4);
    assert.equal(g.canDeliver(v),g.progress(v).filter(Boolean).length>=2);
    assert(g.badges(v).length===5 && g.badges(v).every(x=>typeof x==='boolean'));
    if(g.canDeliver(v))assert.deepEqual(copy(v),copy(g.validate(v,true)));
    else assert.throws(()=>g.validate(v,true));
    s=v;g.restore(s);
  }
  function act(points,cancel=false){
    const state=copy(s),p=points[0],q=g.down(s,p);
    if(!q)return;
    Object.assign(q,{pos:p,start:p,prev:p,moved:false});
    for(const dest of points.slice(1)){
      q.prev=q.pos;q.pos=dest;q.moved=true;g.move(s,q,dest);
    }
    assert.deepEqual(copy(s),state);
    if(!cancel) {
      if(q.moved)g.up(s,q,q.pos);
      else g.tap(s,q,p);
    }
    save();
  }
  const select=n=>act([[108+n*168,80]]);
  const wind=(turns,cancel=false)=>{
    const offset=s.balls[s.pick].reel/1000,steps=Math.ceil(Math.abs(turns)*20);
    act(Array.from({length:steps+1},(_,i)=>{
      const a=2*Math.PI*(offset+turns*i/steps);
      return [566+82*Math.cos(a),672+82*Math.sin(a)];
    }),cancel);
  };
  return {act,select,wind,g,metrics,sounds,read:()=>copy(s),badges:()=>copy(g.badges(s)),
    restart:()=>{g.restart(s);save();}};
}
function red(f){
  f.select(0);
  f.act([[151,354],[295,355]]);
  f.act([[495,373],[637,373]]);
}
function green(f){
  f.select(1);
  f.act([[572,302],[445,349]]);
  f.act([[147,302],[275,349]]);
  f.act([[360,441],[360,565]]);
}
test('registration, initialization and save validation are independent of the DOM',()=>{
  const scope={GAMES:{}};
  vm.runInNewContext(source,scope);
  assert.deepEqual(Object.keys(scope.GAMES),['yarn']);
  const g=scope.GAMES.yarn,s=g.init();
  assert.deepEqual(copy(g.progress(g.validate(s,false))),[false,false,false,false]);
  for(const mutate of [
    d=>d.pick=4, d=>d.fish=1, d=>d.balls.pop(), d=>d.balls[0].parts[1]=10,
    d=>d.balls[2].parts=[1001,0,0],d=>d.balls[1].reel=900,d=>d.balls[3].longest=3400,
    d=>d.balls[0].record={clean:true,longest:0}, d=>d.balls[0].x='bad'
  ]){
    const data=copy(s);mutate(data);assert.throws(()=>g.validate(data,false));
  }
});
test('stuck ends cannot advance and incomplete movement resumes from the bent loop',()=>{
  const f=fixture();
  for(let i=0;i<10;i++)f.act([[151,354]]);
  f.act([[151,354],[295,355]],true);
  f.act([[495,373],[620,373]]);
  assert(f.read().balls[0].tight);
  assert.deepEqual(f.read().balls[0].parts,[0,0]);
  f.act([[151,354],[223,354]]);
  const partial=f.read().balls[0];
  assert(partial.parts[0]>=490 && partial.parts[0]<=510);
  f.select(1);f.select(0);
  assert.deepEqual(f.read().balls[0],partial);
  f.act([[223,354],[297,354]]);f.act([[495,373],[637,373]]);
  f.wind(2.25);
  assert.deepEqual(f.badges(),[false,false,true,false,false]);
  f.act([[164,443],[60,443]]);
  assert.equal(f.read().balls[0].reel,0);
  red(f);f.wind(2.25);
  assert.deepEqual(f.badges(),[true,false,true,false,false]);
});
test('real crank travel, direction, pickup, interruption and per-ball restart',()=>{
  const f=fixture();
  red(f);
  f.act([[648,672],[566,672],[484,672]]);
  f.wind(-1);
  f.wind(1,true);
  assert.equal(f.read().balls[0].reel,0);
  f.wind(.7);
  assert.equal(f.read().balls[0].reel,700);
  f.act([[648,672],[566,754]]);
  assert.equal(f.read().balls[0].reel,700);
  f.wind(1.5);green(f);f.wind(1);
  assert(!f.g.canDeliver(f.read()));
  const redBall=f.read().balls[0];
  f.restart();
  assert.deepEqual(f.read().balls[0],redBall);
  assert.equal(f.read().balls[1].reel,0);
  green(f);f.wind(2.6);
  assert(f.g.canDeliver(f.read()));
  f.restart();
  assert(f.g.canDeliver(f.read()));
  assert.deepEqual(f.badges(),[true,true,true,false,false]);
});
test('the peg must be circled, the nested loop must open in order, all four can be kept',()=>{
  const f=fixture();
  f.act([[186,726],[309,726]]);
  red(f);f.wind(2.2);green(f);f.wind(2.6);
  f.select(2);
  f.act([[373,234],[373,328]]);
  f.act([[555,417],[491,374],[414,369]]);
  assert.deepEqual(f.read().balls[2].parts,[1000,0,0]);
  f.act(Array.from({length:16},(_,i)=>{
    const a=(.19-i*1.17/15)*Math.PI;
    return [491+77*Math.cos(a),374+77*Math.sin(a)];
  }));
  f.act([[200,417],[73,417]]);f.wind(2.95);
  assert(f.read().balls[2].record);
  f.select(3);
  f.act([[189,501],[197,394]]);
  assert.deepEqual(f.read().balls[3].parts,[0,0,0,0]);
  f.act([[570,362],[455,366]]);f.act([[418,331],[522,236]]);
  f.act([[189,501],[197,394]]);f.act([[277,257],[147,220]]);f.wind(3.5);
  assert.deepEqual(f.badges(),[true,true,true,true,true]);
  assert(f.sounds.includes('reel') && f.sounds.includes('thread'));
  assert(Buffer.byteLength(JSON.stringify(f.read()))<45000);
});
