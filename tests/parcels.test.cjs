const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');
const read=name=>readFileSync(join(__dirname,'..',name),'utf8').replace(/\r\n/g,'\n');
const data=read('game/parcels.js');
const Parcels=vm.runInNewContext(data+';Parcels');
const original=read('demo/parcel-trio.html');
const motion=original.slice(original.indexOf('class PeelMotion {'),original.indexOf('// Each route has'));
const scene=read('game/carton.js');
const normalize=value=>JSON.parse(JSON.stringify(value));

// Exercise the same contact, tension and persistence code as the WebGL scene.
// A front-facing test camera makes each drag independent of viewport size.
const setup=vm.runInNewContext(data+'\n'+motion+'\n'+scene+`
const {max,min,abs,hypot}=Math;
const clamp=(n,l=0,h=1)=>max(l,min(h,n));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0);
let tapes=[],variation=0,w=1.58,HALF=2.09,HEIGHT=1.12,grabbed=null;
const right=[1,0,0],up=[0,1,0],width=1200,height=1200,scale=100,soundOn=false;
let firstTouch=null,revealed=false,result;
function sendToBook(msg){result=JSON.parse(msg.raw)}
function reset(id,v,wide){
  crate=id;variation=v;strokes=0;revealed=false;sleeve=0;
  const {seals,order}=fitCarton(wide);
  tapes=seals.map((s,index)=>{
    const item={index,sim:new PeelMotion(),fly:0};
    setupAxes(item);
    return item;
  });
  return order
}
function save(){
  revealed=tapes.every(t=>t.sim.done);
  persist();
  return Parcels.validate(result,crate);
}
function pull(index,amount=1){
  const t=tapes[index];
  if(!exposed(t)||t.sim.done)return false;
  firstPos=[600,600];strokeCounted=false;t.attempt=0;
  t.sim.grab();
  measureStroke(t,600,600,[0,0],[t.run*scale*t.b[0],-t.run*scale*t.b[1]]);
  const delta=stroke*amount;
  pullStrip(t,t.axis[0]*delta,t.axis[1]*delta);
  t.sim.step(1/60);
  t.sim.release();
  if(crate===5)sleeve=Number(tapes[3].sim.done&&tapes[4].sim.done);
  return t.sim.done;
}
({reset,save,pull})`);

test('six parcel layouts have identifiable objects, gestures and load-bearing seals',()=>{
  assert.deepEqual(normalize(Parcels.boxes.map(v=>v.count)),[5,3,4,3,5,5]);
  assert.equal(new Set(Parcels.boxes.map(v=>v.name)).size,6);
  for(const [crate,box] of Parcels.boxes.entries()){
    assert.ok(box.guide && box.answer);
    const designs=new Set();
    for(let v=0;v<4;v++){
      const {width,half,height,seals,order}=Parcels.layout(crate,v);
      designs.add(JSON.stringify(seals));
      assert.equal(seals.length,box.count);
      assert.equal(new Set(order).size,box.count);
      for(const [i,seal] of seals.entries()){
        assert.ok(order.includes(i));
        for(const k of seal.wait)assert.ok(order.indexOf(k)<order.indexOf(i));
        for(const [x,y] of [seal.from,seal.to]){
          assert.ok(Math.abs(x)<=width+.1 && Math.abs(y)<=half+.1);
        }
      }
      if(crate===1)assert.ok(half>width*2);
      if(crate===2)assert.ok(height<.5 && width>half);
      if(crate===3)assert.ok(seals[2].ink && seals[1].wait.includes(2));
      if(crate===4)for(let i=1;i<5;i++)assert.deepEqual(seals[i-1].to,seals[i].from);
      if(crate===5)assert.equal(seals.filter(s=>s.ink).length,2);
    }
    assert.equal(designs.size,4);
  }
});
test('all six boxes open in the minimum strokes in all four variants on narrow and wide screens',()=>{
  for(let i=0;i<6;i++)for(let variant=0;variant<4;variant++)for(const wide of [0,1]){
    const order=setup.reset(i,variant,wide);
    assert.equal(setup.save().strokes,0);
    for(const id of order){
      assert.ok(setup.pull(id),[i,variant,wide,id].join('/'));
      assert.deepEqual(normalize(setup.save().tapes[id]),[1,1],
        'The tape should reach the end of its adhesive');
    }
    assert.equal(setup.save().cleared,true);
    assert.equal(setup.save().strokes,Parcels.boxes[i].count);
  }
});
test('overlapping strips stop the lower tape, including both coffee diagonals',()=>{
  for(const [crate,lower,upper] of [[0,0,4],[3,1,2],[5,3,4]]){
    setup.reset(crate,0,0);
    assert.equal(setup.pull(lower),false);
    const p=setup.save().tapes[lower][0];
    assert.ok(p>0 && p<.5);
    assert.ok(setup.pull(upper));
    if(crate===0)for(const i of [3,2,1])assert.ok(setup.pull(i));
    assert.ok(setup.pull(lower));
  }
});
test('hidden grips are unavailable until both reinforcements, the previous corner or the wrapper release',()=>{
  for(const [crate,locked,unlock] of [[1,0,[1,2]],[4,2,[0,1]],[5,1,[4,3]]]){
    setup.reset(crate,2,0);
    for(const i of unlock){
      assert.equal(setup.pull(locked),false);
      assert.equal(setup.save().tapes[locked][0],0);
      assert.ok(setup.pull(i));
    }
    assert.ok(setup.pull(locked));
  }
});
test('partial progress survives release, while taps and reverse drags make no progress',()=>{
  for(let i=0;i<6;i++){
    const first=setup.reset(i,1,0)[0];
    setup.pull(first,0);setup.pull(first,-.8);
    assert.equal(setup.save().strokes,0);
    assert.equal(setup.pull(first,.41),false);
    const state=setup.save(),[p,target]=state.tapes[first];
    assert.ok(p>.25 && p<=target && target<.5);
    assert.deepEqual(normalize(Parcels.validate(normalize(state),i)),normalize(state));
    assert.ok(setup.pull(first));
    assert.equal(setup.save().strokes,2);
  }
});
test('legacy bowl snapshots load only for the bowl; mismatched identities and invalid states fail closed',()=>{
  const old={v:2,variation:3,cleared:false,strokes:3,tapes:[[0,0],[1,1],[.61,.62],[1,1],[0,0]]};
  assert.deepEqual(normalize(Parcels.validate(old)),old);
  assert.throws(()=>Parcels.validate(old,4));
  for(const patch of [{cleared:true},{variation:4},{strokes:-1},{foo:2},{v:3},{tapes:[]}])
    assert.throws(()=>Parcels.validate({...old,...patch}));
  for(const tape of [[NaN,1],[0,Infinity],[-.5,.7],[.8,.5],[1,1.1],[0],[0,0,0]]){
    assert.throws(()=>Parcels.validate({...old,tapes:[tape,...old.tapes.slice(1)]}));
  }
  for(const i of [1,3,4,5]){
    setup.reset(i,0,.3);
    const state=normalize(setup.save());
    assert.throws(()=>Parcels.validate(state,(i+1)%6));
    state.strokes=1;state.tapes[i===4?2:0]=[1,1];
    assert.throws(()=>Parcels.validate(state,i));
  }
});
