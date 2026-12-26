const test=require('node:test');
const assert=require('assert');
const fs=require('fs');
const vm=require('vm');

const source=fs.readFileSync(__dirname+'/../game/routes.js','utf8');
const RouteKit=vm.runInNewContext(source+'\n;RouteKit;',{});
const rotate=RouteKit.rotate;
const plain=value=>JSON.parse(JSON.stringify(value));
const DR=[-1,0,1,0];
const DC=[0,1,0,-1];

function neighbor(n,id,dir){
  const r=Math.floor(id/n)+DR[dir],c=id%n+DC[dir];
  return r>=0&&r<n&&c>=0&&c<n?r*n+c:-1;
}

function solved(board){
  const copy=JSON.parse(JSON.stringify(board));
  for(const [id,q] of board.solution) copy.cells[id]=rotate(copy.kind,copy.cells[id],q);
  return copy;
}

function checkPath(board,route){
  const {n,blocked,marks,all}=board,size=n*n;
  assert.ok(Number.isInteger(n)&&n>=4&&n<=6);
  assert.equal(typeof all,'boolean');
  assert.ok(Array.isArray(blocked));
  assert.equal(new Set(blocked).size,blocked.length);
  for(const id of blocked) assert.ok(Number.isInteger(id)&&id>=0&&id<size);
  assert.ok(Array.isArray(marks));
  assert.equal(new Set(marks).size,marks.length);
  for(const id of marks) assert.ok(Number.isInteger(id)&&id>=0&&id<size&&!blocked.includes(id));
  assert.ok(Array.isArray(route)&&route.length>=6&&route.length<=24);
  assert.equal(new Set(route).size,route.length);
  for(const id of route) assert.ok(Number.isInteger(id)&&id>=0&&id<size&&!blocked.includes(id));
  for(let i=1;i<route.length;i++){
    const a=route[i-1],b=route[i];
    assert.equal(Math.abs(Math.floor(a/n)-Math.floor(b/n))+Math.abs(a%n-b%n),1);
  }
  assert.equal(route[0],board.route[0]);
  assert.equal(route[route.length-1],board.route[board.route.length-1]);
  assert.ok(!marks.includes(route[0])&&!marks.includes(route[route.length-1]));
  let next=0;
  for(const id of route) if(next<marks.length&&id===marks[next]) next++;
  assert.equal(next,marks.length);
  if(all){
    assert.equal(route.length,size-blocked.length);
    for(let id=0;id<size;id++) if(!blocked.includes(id)) assert.ok(route.includes(id));
  }
}

const PATH_LEVELS=[5,10,21,24,29,30];
const PATH_INFO={
  5:{n:4,all:false,marks:3},
  10:{n:5,all:false,marks:3},
  21:{n:4,all:true,marks:0},
  24:{n:5,all:false,marks:4},
  29:{n:5,all:true,marks:0},
  30:{n:6,all:false,marks:5}
};
const ALT={
  5:[0,4,5,6,10,14,15],
  10:[0,5,6,11,12,17,18,23,24],
  21:[0,4,5,1,2,3,7,6,10,11,15,14,13,9,8,12],
  24:[0,5,6,7,12,11,16,17,18,19,24],
  29:[1,2,7,6,5,10,11,12,13,8,3,4,9,14,19,18,17,16,15,20,21,22,23,24],
  30:[0,1,2,8,9,15,14,13,19,20,26,27,28,22,23,29,35]
};

test('path layouts are valid and not unique',()=>{
  for(const level of PATH_LEVELS){
    const b=RouteKit.path(level),info=PATH_INFO[level];
    assert.deepEqual(plain(Object.keys(b).sort()),['all','blocked','marks','n','route']);
    assert.equal(b.n,info.n);
    assert.equal(b.all,info.all);
    assert.equal(b.marks.length,info.marks);
    if(!b.all) assert.ok(b.blocked.length>0);
    if(level===21||level===29) assert.ok(b.blocked.length<5);
    checkPath(b,b.route);
    checkPath(b,ALT[level]);
    assert.notDeepEqual(plain(ALT[level]),plain(b.route));
  }
});

const PIPE_LEVELS=[7,10,12,13,23,27];
const MIRROR_LEVELS=[14,20,28,30];
const BENDS=[3,6,9,12];
const PIPE_PARTS=[3,5,6,7,9,10,11,12,13,14];

function checkTurns(level){
  const isPipe=PIPE_LEVELS.includes(level);
  const b=RouteKit.turns(level),size=b.n*b.n;
  assert.deepEqual(plain(Object.keys(b).sort()),['cells','dir','first','kind','n','solution','source','targets']);
  assert.equal(b.kind,isPipe?'pipe':'mirror');
  assert.ok(Number.isInteger(b.n)&&b.n>=4&&b.n<=6);
  assert.equal(b.cells.length,size);
  assert.ok(Number.isInteger(b.source)&&b.source>=0&&b.source<size);
  assert.ok(Number.isInteger(b.dir)&&b.dir>=0&&b.dir<=3);
  assert.equal(b.cells[b.source],0);
  assert.ok(Array.isArray(b.targets)&&b.targets.length>=1);
  assert.equal(new Set(b.targets).size,b.targets.length);
  for(const t of b.targets){
    assert.ok(Number.isInteger(t)&&t>=0&&t<size);
    assert.notEqual(t,b.source);
    assert.equal(b.cells[t],0);
  }
  if(isPipe){
    for(const v of b.cells) assert.ok(v===-1||v===0||PIPE_PARTS.includes(v));
  }else{
    assert.equal(b.targets.length,1);
    for(const v of b.cells) assert.ok(v===-1||v===0||v===1||v===2);
  }
  assert.ok(Array.isArray(b.solution)&&b.solution.length>=1);
  assert.equal(b.first,b.solution[0][0]);
  const used=new Set();
  for(const step of b.solution){
    assert.ok(Array.isArray(step)&&step.length===2);
    const [id,q]=step;
    assert.ok(Number.isInteger(id)&&id>=0&&id<size&&!used.has(id));
    assert.ok(q===1||q===2||q===3);
    assert.ok(b.cells[id]>0);
    if(!isPipe) assert.ok(q%2===1);
    used.add(id);
  }
  const firstCell=b.cells[b.first],firstTurn=rotate(b.kind,firstCell,b.solution[0][1]);
  assert.equal(b.first,neighbor(b.n,b.source,b.dir));
  if(isPipe){
    assert.ok(BENDS.includes(firstCell));
    assert.ok(BENDS.includes(firstTurn));
  }else{
    assert.ok(firstCell===1||firstCell===2);
    assert.notEqual(firstTurn,firstCell);
  }
  const initialSnap=JSON.stringify(b),initial=plain(RouteKit.trace(b));
  assert.equal(JSON.stringify(b),initialSnap);
  assert.equal(initial.done,false);
  for(const t of b.targets) assert.ok(!initial.lit.includes(t));

  const work=plain(b);
  for(let i=0;i<b.solution.length;i++){
    const [id,q]=b.solution[i];
    work.cells[id]=rotate(work.kind,work.cells[id],q);
    const snap=JSON.stringify(work),result=plain(RouteKit.trace(work));
    assert.equal(JSON.stringify(work),snap);
    if(i<b.solution.length-1){
      assert.equal(result.done,false);
    }else{
      assert.equal(result.done,true);
      assert.equal(result.leak,false);
      for(const t of b.targets) assert.ok(result.lit.includes(t));
    }
  }
  return b;
}

test('turn layouts and every solution step',()=>{
  for(const level of PIPE_LEVELS.concat(MIRROR_LEVELS)) checkTurns(level);

  const p7=RouteKit.turns(7);
  assert.equal(p7.n,4);
  assert.equal(p7.targets.length,2);
  assert.ok(p7.solution.length<=4);

  assert.equal(RouteKit.turns(10).targets.length,1);

  assert.equal(RouteKit.turns(12).targets.length,2);
  const p13=RouteKit.turns(13);
  assert.ok(p13.cells.includes(-1));

  assert.equal(RouteKit.turns(23).targets.length,2);

  const p27=RouteKit.turns(27);
  assert.equal(p27.targets.length,3);
  assert.ok(p27.solution.length<=6);

  const mirrorCounts={14:3,20:5,28:7,30:10};
  for(const level of MIRROR_LEVELS){
    const b=RouteKit.turns(level);
    assert.equal(b.cells.filter(v=>v>0).length,mirrorCounts[level]);
    assert.equal(b.targets.length,1);
    if(level!==14){
      const flipAll=plain(b);
      flipAll.cells=flipAll.cells.map(c=>rotate('mirror',c,1));
      assert.equal(RouteKit.trace(flipAll).done,false);
      assert.ok(RouteKit.trace(solved(b)).lit.some(i=>b.cells[i]>0&&!b.solution.some(step=>step[0]===i)));
    }
  }
  assert.equal(RouteKit.turns(30).n,6);
});

test('rotate supports clockwise turns and inverses',()=>{
  for(const kind of ['pipe','mirror']){
    const values=kind==='pipe'?[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15]:[1,2];
    for(const v of values){
      for(let q=1;q<=3;q++){
        const turned=rotate(kind,v,q);
        assert.equal(rotate(kind,turned,(4-q)%4),v);
        assert.equal(rotate(kind,v,q+4),turned);
        assert.equal(rotate(kind,v,q-4),turned);
      }
    }
    assert.equal(rotate(kind,0,1),0);
    assert.equal(rotate(kind,-1,3),-1);
  }
  assert.equal(rotate('pipe',5,1),10);
  assert.equal(rotate('pipe',3,1),6);
  assert.equal(rotate('pipe',9,3),12);
  assert.equal(rotate('mirror',1,1),2);
  assert.equal(rotate('mirror',1,2),1);
  assert.equal(rotate('mirror',2,3),1);
});

test('trace handles mirrors, pipes, leaks and cycles',()=>{
  assert.deepEqual(plain(Object.keys(RouteKit).sort()),['path','rotate','trace','turns']);

  const m14=RouteKit.turns(14);
  assert.deepEqual(plain(RouteKit.trace(m14)),{
    lit:[0,1],edges:[[0,1]],done:false,leak:false
  });
  assert.deepEqual(plain(RouteKit.trace(solved(m14))),{
    lit:[0,1,5,9,10,11,7,3],
    edges:[[0,1],[1,5],[5,9],[9,10],[10,11],[11,7],[7,3]],
    done:true,leak:false
  });

  const through={n:3,kind:'pipe',source:0,dir:1,targets:[7],cells:[0,12,0,0,5,0,0,0,0]};
  assert.deepEqual(plain(RouteKit.trace(through)),{
    lit:[0,1,4,7],edges:[[0,1],[1,4],[4,7]],done:true,leak:false
  });

  const mismatch={n:3,kind:'pipe',source:0,dir:1,targets:[7],cells:[0,12,0,0,6,0,0,0,0]};
  assert.deepEqual(plain(RouteKit.trace(mismatch)),{
    lit:[0,1],edges:[[0,1]],done:false,leak:false
  });

  const leakBoard=RouteKit.turns(13);
  leakBoard.cells[1]=12;
  const leaked=plain(RouteKit.trace(leakBoard));
  assert.equal(leaked.leak,true);
  assert.equal(leaked.done,false);
  assert.ok(leaked.lit.includes(16));
  assert.ok(!leaked.lit.includes(15));
  assert.ok(!leaked.lit.includes(21));

  const blocked={n:3,kind:'mirror',source:0,dir:1,targets:[8],cells:[0,-1,0,0,0,0,0,0,0]};
  assert.deepEqual(plain(RouteKit.trace(blocked)),{
    lit:[0],edges:[],done:false,leak:true
  });

  const pipeLoop={n:3,kind:'pipe',source:0,dir:1,targets:[2],cells:[0,12,0,0,7,12,0,3,9]};
  assert.deepEqual(plain(RouteKit.trace(pipeLoop)),{
    lit:[0,1,4,5,7,8],
    edges:[[0,1],[1,4],[4,5],[4,7],[5,8],[7,8]],
    done:false,leak:false
  });

  const mirrorLoop={n:4,kind:'mirror',source:5,dir:1,targets:[2],
    cells:[0,0,0,0,1,0,0,2,0,0,0,0,2,0,0,1]};
  assert.deepEqual(plain(RouteKit.trace(mirrorLoop)),{
    lit:[5,6,7,11,15,14,13,12,8,4],
    edges:[[5,6],[6,7],[7,11],[11,15],[15,14],[14,13],[13,12],[12,8],[8,4],[4,5]],
    done:false,leak:false
  });
});

test('factories return fresh serializable copies',()=>{
  const p1=RouteKit.path(5),p2=RouteKit.path(5);
  p1.route[0]=99;
  p1.blocked.push(99);
  p1.marks.length=0;
  assert.deepEqual(plain(p2),plain(RouteKit.path(5)));
  assert.equal(p2.route[0],0);
  assert.ok(!p2.blocked.includes(99));
  assert.ok(p2.marks.length>0);

  const t1=RouteKit.turns(14),t2=RouteKit.turns(14);
  t1.cells[1]=0;
  t1.solution[0][1]=3;
  t1.targets.push(0);
  assert.deepEqual(plain(t2),plain(RouteKit.turns(14)));
  assert.equal(t2.cells[1],1);
  assert.equal(t2.solution[0][1],1);
  assert.equal(t2.targets.length,1);
});
