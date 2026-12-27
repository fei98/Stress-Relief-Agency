// The archived v2 catalog is kept for regression tests and backup compatibility.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.join(__dirname,'..');
const get=name=>fs.readFileSync(path.join(root,name),'utf8');
const plan=get('docs/levels-01-30.md');
const book=JSON.parse(get('game/levels.v2.json'));
const {RouteKit,MachineKit}=vm.runInNewContext(get('game/routes.js')+'\n'+get('game/machines.js')+'\n;({RouteKit,MachineKit})');
test('each of 30 entries maps to five documented goals and a playable handler',()=>{
  assert.equal(book.levels.length,30);
  assert.equal(book.chapters.length,6);
  assert.equal(new Set(book.levels.map(v=>v.keepsake)).size,30);
  const sources=['tactile','navigation','workshop','theatre'].map(s=>get('game/'+s+'.js')).join('\n');
  book.levels.forEach((d,i)=>{
    assert.equal(i+1,d.id);
    const name='### '+String(d.id).padStart(2,'0')+'　'+d.name;
    assert.ok(plan.includes(name),name);
    const section=plan.split(name)[1].split('###')[0];
    assert.equal(d.goals.length,5);
    for(const goal of d.goals)assert.ok(section.includes(goal),goal);
    assert.ok(d.reply&&d.ask&&d.wish&&d.extra);
    assert.ok(d.extra.includes(d.keepsake),d.id+' '+d.keepsake);
    if([1,2,3,15].includes(d.id))return;
    assert.equal(d.actions.split('／').length,d.steps.length);
    for(const k of d.steps){
      const t=k.split('.')[0];
      assert.ok(sources.includes('GAMES.'+t+'='),d.id+' '+k);
      const model={path:'path',mirror:'turns',pipe:'turns'}[t];
      if(model){
        const b=RouteKit[model](d.id);assert.ok(b,'Missing grid '+d.id);
        if(model==='turns')assert.equal(b.kind,t);
      }
      const machine={gear:'gears',balance:'balance',knot:'knot',dial:'dial'}[t];
      if(machine)assert.ok(MachineKit[machine](d.id),'Missing model '+d.id);
    }
  });
});
test('the airlock can be supplied without a leak',()=>{
  const s=RouteKit.turns(13);
  for(const j of [1,0,2]){
    const [i,n]=s.solution[j];
    s.cells[i]=RouteKit.rotate(s.kind,s.cells[i],n);
    assert.equal(RouteKit.trace(s).leak,false);
  }
  assert.ok(RouteKit.trace(s).done);
});
