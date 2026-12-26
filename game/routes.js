const RouteKit=(()=>{
  const DR=[-1,0,1,0],DC=[0,1,0,-1];

  const PATHS={
    5:{n:4,route:[0,1,5,6,10,9,13,14,15],blocked:[3,7,12],marks:[5,10,14],all:false},
    10:{n:5,route:[0,1,6,7,12,13,18,19,24],blocked:[4,8,16,20],marks:[6,12,18],all:false},
    21:{n:4,route:[0,1,2,3,7,6,5,4,8,9,10,11,15,14,13,12],blocked:[],marks:[],all:true},
    24:{n:5,route:[0,1,2,7,12,11,16,17,18,13,14,19,24],blocked:[4,9,20,23],marks:[7,11,17,19],all:false},
    29:{n:5,route:[1,2,3,4,9,8,7,6,5,10,15,20,21,16,11,12,13,14,19,18,17,22,23,24],blocked:[0],marks:[],all:true},
    30:{n:6,route:[0,1,2,8,9,15,14,13,19,20,21,27,28,22,23,29,35],blocked:[4,10,16,24,30,33],marks:[9,14,20,27,29],all:false}
  };

  // Directions: 0 up, 1 right, 2 down, 3 left. Pipe bits: 1, 2, 4, 8.
  const TURNS={
    7:{n:4,kind:'pipe',source:0,dir:1,targets:[12,15],cells:[
      0,9,0,0,
      0,10,0,0,
      0,5,0,0,
      0,7,5,0
    ],solution:[[1,3],[5,1],[13,3],[14,1]],first:1},
    10:{n:4,kind:'pipe',source:0,dir:1,targets:[7],cells:[
      0,9,0,0,
      0,9,5,0,
      0,0,0,0,
      0,0,0,0
    ],solution:[[1,3],[5,1],[6,1]],first:1},
    12:{n:4,kind:'pipe',source:12,dir:1,targets:[1,7],cells:[
      0,0,0,0,
      0,11,5,0,
      0,5,0,0,
      0,3,0,0
    ],solution:[[13,3],[5,1],[6,1]],first:13},
    13:{n:5,kind:'pipe',source:0,dir:1,targets:[15,18],cells:[
      0,9,0,0,0,
      0,5,0,0,0,
      0,5,0,0,0,
      0,7,5,0,0,
      0,-1,0,0,0
    ],solution:[[1,3],[16,3],[17,1]],first:1},
    23:{n:5,kind:'pipe',source:4,dir:2,targets:[16,19],cells:[
      0,0,0,0,0,
      0,0,9,5,3,
      0,0,5,0,0,
      0,0,13,5,0,
      0,0,0,0,0
    ],solution:[[9,3],[8,1],[7,2],[17,1],[18,1]],first:9},
    27:{n:6,kind:'pipe',source:0,dir:1,targets:[12,27,31],cells:[
      0,9,0,0,0,0,
      0,10,0,0,0,0,
      0,7,0,0,0,0,
      0,10,0,0,0,0,
      0,11,5,0,0,0,
      0,0,0,0,0,0
    ],solution:[[1,3],[7,1],[13,2],[19,1],[25,1],[26,1]],first:1},
    14:{n:4,kind:'mirror',source:0,dir:1,targets:[3],cells:[
      0,1,0,0,
      0,0,0,0,
      0,1,0,2,
      0,0,0,0
    ],solution:[[1,1],[9,1],[11,1]],first:1},
    20:{n:5,kind:'mirror',source:0,dir:1,targets:[7],cells:[
      0,1,0,0,0,
      0,0,0,0,1,
      0,0,0,0,0,
      0,1,0,0,2,
      0,0,0,0,0
    ],solution:[[1,1],[16,1],[19,1],[9,1]],first:1},
    28:{n:5,kind:'mirror',source:0,dir:1,targets:[2],cells:[
      0,1,0,0,0,
      0,0,0,0,0,
      0,0,1,0,1,
      0,0,0,0,0,
      0,1,0,0,2
    ],solution:[[1,1],[21,1],[24,1],[14,1],[12,1]],first:1},
    30:{n:6,kind:'mirror',source:0,dir:1,targets:[5],cells:[
      0,1,0,2,0,0,
      0,0,0,0,0,0,
      0,0,0,1,0,1,
      0,0,0,0,0,0,
      0,1,0,0,0,2,
      0,0,0,0,0,0
    ],solution:[[1,1],[25,1],[29,1],[17,1],[15,1],[3,1]],first:1}
  };

  function path(level){
    const s=PATHS[level];
    if(!s) return null;
    return {n:s.n,route:s.route.slice(),blocked:s.blocked.slice(),marks:s.marks.slice(),all:s.all};
  }

  function turns(level){
    const s=TURNS[level];
    if(!s) return null;
    return {
      n:s.n,kind:s.kind,source:s.source,dir:s.dir,targets:s.targets.slice(),
      cells:s.cells.slice(),solution:s.solution.map(p=>p.slice()),first:s.first
    };
  }

  function rotate(kind,cell,quarterTurns){
    const q=((quarterTurns%4)+4)%4;
    if(cell<=0) return cell;
    if(kind==='pipe'){
      let v=cell&15;
      for(let i=0;i<q;i++) v=((v<<1)&15)|(v>>>3);
      return v;
    }
    if(kind==='mirror') return q%2?3-cell:cell;
    throw new Error('Unknown component kind: '+kind);
  }

  function tracePipe(board){
    const n=board.n,cells=board.cells,source=board.source,targets=new Set(board.targets);
    const lit=[source],litSet=new Set([source]),edges=[],edgeSet=new Set();
    const queue=[],queued=new Set();
    let leak=false;
    const addLit=id=>{
      if(!litSet.has(id)){litSet.add(id);lit.push(id);}
    };
    const addEdge=(a,b)=>{
      const key=a<b?a+'_'+b:b+'_'+a;
      if(!edgeSet.has(key)){edgeSet.add(key);edges.push([a,b]);}
    };
    const send=(id,dir)=>{
      const r=Math.floor(id/n)+DR[dir],c=id%n+DC[dir];
      if(r<0||r>=n||c<0||c>=n) return;
      const next=r*n+c,v=cells[next];
      if(v===-1){leak=true;return;}
      if(targets.has(next)){addEdge(id,next);addLit(next);return;}
      if(v<=0||!(v&(1<<((dir+2)%4)))) return;
      addEdge(id,next);
      addLit(next);
      if(!queued.has(next)){queued.add(next);queue.push(next);}
    };
    send(source,board.dir);
    while(queue.length){
      const id=queue.shift(),mask=cells[id];
      for(let dir=0;dir<4;dir++) if(mask&(1<<dir)) send(id,dir);
    }
    return {lit,edges,done:!leak&&board.targets.every(t=>litSet.has(t)),leak};
  }

  function traceMirror(board){
    const n=board.n,cells=board.cells,targets=new Set(board.targets);
    const lit=[],litSet=new Set(),edges=[],seen=new Set();
    let leak=false,cur=board.source,dir=board.dir;
    const addLit=id=>{
      if(!litSet.has(id)){litSet.add(id);lit.push(id);}
    };
    for(;;){
      const state=cur*4+dir;
      if(seen.has(state)) break;
      seen.add(state);
      addLit(cur);
      const r=Math.floor(cur/n)+DR[dir],c=cur%n+DC[dir];
      if(r<0||r>=n||c<0||c>=n) break;
      const next=r*n+c,v=cells[next];
      if(v===-1){leak=true;break;}
      edges.push([cur,next]);
      addLit(next);
      if(targets.has(next)) break;
      if(v===1) dir^=1;
      else if(v===2) dir^=3;
      cur=next;
    }
    return {lit,edges,done:!leak&&board.targets.every(t=>litSet.has(t)),leak};
  }

  function trace(board){
    if(board.kind==='pipe') return tracePipe(board);
    if(board.kind==='mirror') return traceMirror(board);
    throw new Error('Unknown board kind: '+board.kind);
  }

  return {path,turns,trace,rotate};
})();
