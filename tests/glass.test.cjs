const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const file=n=>fs.readFileSync(path.join(__dirname,'../game',n+'.js'),'utf8');
const catalog=JSON.parse(fs.readFileSync(path.join(__dirname,'../game/levels.json'),'utf8'));
const sandbox={GAMES:{},performance,moveCount(){},note(){},beep(){},burst(){}};
vm.runInNewContext(file('parcels')+'\n'+file('glass'),sandbox);
const g=sandbox.GAMES.glass;
const centers=[
  [[60,67],[180,60],[293,66],[148,168],[189,225],[248,275]],
  [[108,39],[243,49],[299,152],[239,256],[111,253],[54,143]],
  [[66,67],[146,143],[286,64],[222,139],[174,221],[272,286]]
];
function trail(state,a,b){
  const q=g.down(state,a);
  if(!q)return;
  Object.assign(q,{start:a,pos:b,moved:true,prev:a});
  g.move(state,q,b);g.up(state,q,b)
}
function choose(state,i){
  const p=[142+218*i,55];
  g.tap(state,g.down(state,p),p);
}
function place(state,id,pigment){
  const [x,y]=centers[state.pick][id];
  trail(state,[84+110*pigment,736],[168+x*384/360,205+y*326/304]);
  assert.equal(state.colors[state.pick][id],pigment);
}
function finish(state,i){
  choose(state,i);
  for(let j=0;j<6;j++)place(state,j,i===1?j%3:j);
  trail(state,[621,408],[621,557]);
  assert.equal(state.lit[i],true);
}
test('seven orders keep distinct gestures, counts, trophies and deliverable art',()=>{
  const additions=catalog.levels.slice(3);
  assert.equal(catalog.levels.length,10);
  assert.deepEqual(additions.map(d=>d.steps[0]),['rain','soap','ice','yarn','wax','clay','glass']);
  assert.deepEqual(additions.map(d=>[d.batch.need,d.batch.total]),[[2,3],[2,3],[3,5],[2,4],[2,3],[2,3],[2,3]]);
  assert.equal(new Set(catalog.levels.map(d=>d.souvenir.name)).size,10);
  assert.ok(additions.every(d=>d.artwork && d.goals.every((x,i)=>x.badge===i)));
});
test('empty taps and premature cord pulls never complete a panel',()=>{
  const s=g.init();
  for(let i=0;i<12;i++){
    const p=[84+110*(i%6),736];g.tap(s,g.down(s,p),p);
    trail(s,[621,408],[621,548])
  }
  assert.deepEqual(structuredClone(s),structuredClone(g.init()));
  for(let j=0;j<5;j++)place(s,j,j);
  trail(s,[621,408],[621,548]);
  assert.equal(s.lit[0],false);
  assert.throws(()=>g.validate(s,true));
});
test('any two lamps suffice; all three orders of selection can return and finish',()=>{
  for(let start=0;start<3;start++){
    const s=g.init();
    finish(s,start);
    assert.throws(()=>g.validate(s,true));
    finish(s,(start+1)%3);
    const next=g.validate(JSON.parse(JSON.stringify(s)),true);
    assert.deepEqual(structuredClone(next),structuredClone(s));
    finish(next,(start+2)%3);
    trail(next,[206,385],[489,386]);
    assert.ok(g.badges(next).every(Boolean));
    g.restart(next);
    assert.equal(g.progress(next).filter(Boolean).length,2);
    assert.equal(next.star,true);
    assert.deepEqual(structuredClone(next.colors[start]),structuredClone(s.colors[start]));
    g.validate(next,true)
  }
});
test('painting, changing panels and failed placements preserve previous panes',()=>{
  const s=g.init();place(s,0,2);choose(s,1);place(s,4,5);choose(s,0);
  assert.equal(s.colors[0][0],2);
  trail(s,[84,736],[640,220]);
  assert.equal(s.colors[1][4],5);assert.equal(s.colors[0][0],2);
  place(s,0,4);
  assert.deepEqual(structuredClone(g.validate(s,false)),structuredClone(s));
  for(const change of [b=>b.lit[0]=true,b=>b.colors[1][0]=7,b=>b.colors.pop(),b=>b.pan[1]=121,b=>b.pick=-1]){
    const b=structuredClone(s);change(b);assert.throws(()=>g.validate(b,false))
  }
});
