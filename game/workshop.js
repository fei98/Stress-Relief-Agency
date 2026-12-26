
// Fulcrums, gears and interacting rotary scales.
function rowPos(i,n,y,span=560){return [360+(i-(n-1)/2)*span/n,y]}
function travelChest(g,p,n,k=1){
  turn(g,...p,k,0,()=>{
    const c=['#cf5942','#288b79','#d39331','#6087aa','#be624e','#657ba1','#976985'][n-1];
    shadowBox(g,-69,-48,138,106,14,'#52352b',7);
    box(g,-70,-52,140,102,14,lin(g,0,-50,0,56,c,c,'#694638'),'#fff8c462',2);
    box(g,-23,-67,46,16,[8,8,2,2],null,'#593728',7);
    for(let i of [-1,1]){
      box(g,i*48-7,-54,15,108,4,'#f4c482');box(g,i*48-10,-8,20,17,4,'#735136',CREAM,2)
    }
    box(g,-32,-31,64,62,12,'#fff0ca');textAt(g,n,0,0,39,INK,800);
    paperGrain(g,-61,-46,124,91,.21)
  })
}
function tiltFor(s){
  const t=MachineKit.torque(s,s.pos);return clamp(t*2.4,-19,19)
}
function hookPos(s,v){return [360+v*92,339+v*tiltFor(s)]}
function balanceItem(s,i){
  const pos=s.pos[i];if(!pos)return rowPos(i,s.weights.length,658,608);
  const [x,y]=hookPos(s,pos);return [x,y+83]
}
function proposedHook(s,p){
  const v=Math.round((p[0]-360)/92);
  if(!s.slots.includes(v)||p[1]<182||p[1]>532)return 0;
  return v
}
function tiltReadout(s){
  const val=MachineKit.torque(s,s.pos);
  if(val!==0)return (val<0?'左边':'右边')+'偏重 '+abs(val);
  return s.pos.includes(0)?'暂时平衡，继续挂完':'两边平衡'
}
GAMES.balance={
  init(id){const s=MachineKit.balance(id);return {...s,pos:s.weights.map(()=>0)}},
  guide(s){
    const bias=s.offset?'固定'+(s.offset>0?'右':'左')+'端已占 '+abs(s.offset)+'　·　':'';
    return ['挂齐全部箱子，让横梁回正',bias+'重量 × 离中心的格数，两边要相等',
      '轻的箱子挂得远，也能抵住近处的重箱。先读固定偏重。可以拖回托盘，或直接交换两个箱子。',
      '一种可行的挂法。'+s.weights.map((weight,i)=>weight+' 号 → '+(s.answer[i]<0?'左':'右')+abs(s.answer[i])+' 格').join('，')+'。']
  },
  draw(g,s,q){
    const offset=tiltFor(s),target=q?proposedHook(s,q.pos):0;
    slate(g,54,702,L.id===29?'metal':'wood');
    labelBar(g,tiltReadout(s),360,119,360,30);
    const vals=[max(0,-s.offset),max(0,s.offset)];
    s.pos.forEach((v,i)=>vals[v>0?1:0]+=abs(v)*s.weights[i]);
    for(let j=0;j<2;j++){
      const x=j?532:188;textAt(g,(j?'右 ':'左 ')+vals[j],x,191,34,WHITE);
      if(s.offset&&(j===Number(s.offset>0)))textAt(g,'含固定 '+abs(s.offset),x,231,22,CREAM)
    }
    poly(g,[[306,504],[360,311],[414,504]],'#582c22');
    poly(g,[[319,496],[359,323],[402,496]],'#e1a85a');box(g,278,494,164,20,8,'#70402d');
    poly(g,[[69,305],[651,305]],'#ffd5918c',3);
    turn(g,360,305,1,Math.atan(offset/92),()=>{
      shadowBox(g,-308,-17,616,36,12,'#392924');
      box(g,-305,-21,610,34,9,lin(g,0,-23,0,10,'#ffd793','#b86d37','#ce8b48'));
      for(const k of s.slots)box(g,92*k-3,-18,6,25,2,'#72442c');
    });
    tactile(g,360,305,29,'#ffd47a','#9d5c20');
    dot(g,360,305,9,'#674325');
    for(const v of s.slots){
      const [x,y]=hookPos(s,v);
      box(g,x-22,y-100,44,40,10,target===v?GOLD:'#482a20');
      textAt(g,abs(v),x,y-80,26,target===v?INK:CREAM);
      poly(g,[[x,y-27],[x,y-2]],'#f6cc7a',7);ring(g,x,y,13,'#ffebae',6,-1.55,3.4);
      if(target===v)ring(g,x,y+35,35,GOLD,4);
    }
    box(g,65,558,590,165,21,'#472a1c52','#ffdf9842');
    s.weights.forEach((v,i)=>{
      if(q?.i===i)return;
      const a=balanceItem(s,i);travelChest(g,a,v,s.pos[i]?.59:.855)
    });
    if(q)travelChest(g,q.pos,s.weights[q.i],.84);
    textAt(g,'已挂好 '+s.pos.filter(Boolean).length+' / '+s.weights.length,360,535,23,CREAM);
  },
  down(s,p){
    const i=nearest(s.pos.map((v,i)=>balanceItem(s,i)),p,74);
    return i<0?null:{i}
  },
  up(s,q,p){
    const slot=proposedHook(s,p),prev=s.pos[q.i];
    if(!slot&&p[1]<547){moveCount(false);return note('对准横梁上的六只挂钩')}
    if(!slot&&!prev)return;
    const other=s.pos.indexOf(slot);
    if(slot&&other>=0&&other!==q.i)s.pos[other]=prev;
    s.pos[q.i]=slot;moveCount(true);
    if(slot)burst(...hookPos(s,slot),8);
    if(!s.pos.includes(0)&&MachineKit.torque(s,s.pos)===0)solve()
  }
};
function shaft(s){
  const sum=s.gaps.reduce((a,b)=>a+b),k=590/(sum+s.left+s.right);
  let x=65+s.left*k;const centers=[[x,335]];
  for(const len of s.gaps){x+=len*k;centers.push([x,335])}
  return {k,centers}
}
function gearToken(g,p,r,id,good,a=0){
  const gold=good?'#f9d78d':'#93cfc5';
  gearArt(g,...p,r,max(9,round(r*.20)),a,gold,good?'#985329':'#337166',false);
  dot(g,...p,clamp(r*.42,16,23),good?'#603c24':'#234844');
  textAt(g,id,...p,clamp(r*.55,20,29),WHITE,750)
}
function gearHome(s,i){
  const slot=s.fill.indexOf(i);
  return slot===-1?rowPos(i,s.sizes.length,627,572):shaft(s).centers[slot+1]
}
GAMES.gear={
  init(id){const s=MachineKit.gears(id);return {...s,fill:s.sizes.map(()=>-1)}},
  guide(s){
    const n=MachineKit.mesh(s,s.fill).filter(Boolean).length;
    return ['把齿轮拖到轴上，让两端啮合','啮合 '+n+' / '+s.gaps.length+'　·　两轮半径之和等于轴距',
      '上方数字是相邻两根轴的距离。底部数字是齿轮半径，左右两端固定。先从任意一端用轴距减去固定轮半径，可以交换位置。',
      '从左至右依次放入半径为 '+s.answer.map(i=>s.sizes[i]).join('、')+' 的齿轮。']
  },
  live:s=>R.solved,
  draw(g,s,q){
    const {k,centers}=shaft(s),m=MachineKit.mesh(s,s.fill);
    slate(g,50,709,'metal');
    labelBar(g,'相邻轴距',360,112,220,24);
    for(let i=0;i<centers.length;i++){
      const [x,y]=centers[i];
      poly(g,[[x,181],[x,306]],'#abd5c13b',3);
      if(i<s.gaps.length){
        const b=centers[i+1][0];
        poly(g,[[x,199],[x,172],[x,185],[b,185],[b,172],[b,199]],m[i]?MINT:'#ffe6b6a3',3);
        box(g,(x+b)/2-18,164,36,42,7,'#26423b');
        textAt(g,s.gaps[i],(x+b)/2,185,26,m[i]?MINT:CREAM)
      }
      if(i===0||i===centers.length-1){
        const r=i?s.right:s.left;
        gearToken(g,centers[i],k*r,r,true,(R.solved?clock*.91:0)*(i%2?-1:1));
        textAt(g,'固定',x,447,19,'#e9e6ca');continue
      }
      const item=s.fill[i-1];
      ring(g,x,y,31,'#fff1b17d',3);
      tactile(g,x,y,19,'#eee6c9','#8a8f7a');
      if(item>=0&&item!==q?.i)gearToken(g,[x,y],k*s.sizes[item],s.sizes[item],m[i]||m[i-1],R.solved?clock*(i%2?-1:1):0);
      textAt(g,'轴 '+i,x,455,21,'#d9e4c2');
      if(q&&dist(q.pos,[x,y])<68)ring(g,x,y,38,GOLD,5)
    }
    box(g,65,510,590,202,20,'#0c212258');
    textAt(g,'备用轮 · 半径',360,542,22,'#bfded1');
    s.sizes.forEach((size,i)=>{
      if(!s.fill.includes(i)&&q?.i!==i)gearToken(g,gearHome(s,i),size*10.9,size,false)
    });
    if(q)gearToken(g,q.pos,s.sizes[q.i]*k,s.sizes[q.i],false,.09)
  },
  down(s,p){const i=nearest(s.sizes.map((v,i)=>gearHome(s,i)),p,80);return i<0?null:{i}},
  up(s,q,p){
    const chosen=nearest(shaft(s).centers.slice(1,-1),p,79),old=s.fill.indexOf(q.i);
    if(chosen<0){
      if(old>=0&&p[1]>480)s.fill[old]=-1;
      moveCount(false);return note('对准中间的空轴，松手装入')
    }
    const spare=s.fill[chosen];s.fill[chosen]=q.i;
    if(old!==-1&&old!==chosen)s.fill[old]=spare;
    const ok=s.answer[chosen]===q.i;moveCount(ok);
    if(!ok)note('齿距不合，试试换一个轮子');
    else burst(...shaft(s).centers[chosen+1],7);
    if(MachineKit.mesh(s,s.fill).every(Boolean))solve()
  }
};
function dialPosition(s,i){
  return s.start.length===2?[212+i*295,408]:s.start.length===3?[[360,260],[205,564],[515,564]][i]:[[204,259],[516,259],[204,565],[516,565]][i]
}
function affected(s,i){
  const arrows=s.links[i].map((v,k)=>!v||k===i?'':(v===1?'同转':'反转')+(k+1)).filter(Boolean);
  return arrows.length?arrows.join('、'):'独立'
}
GAMES.dial={
  init(id){const b=MachineKit.dial(id);return {...b,values:b.start.slice()}},
  guide(s){
    const num=s.values.filter((v,i)=>v===s.goal[i]).length;
    return ['左右拖转盘，把指针调到金色刻线','对准 '+num+' / '+s.values.length+'　·　右滑增加，左滑减少',
    '先转会带动别盘的那一个，再调独立盘。盘下标有联动对象与方向。每圈八格，按住一次能转多格。',
    '从初始刻度起，'+s.answer.map(([i,k])=>'第 '+(i+1)+' 盘向'+(k>0?'右':'左')+abs(k)+' 格').join('，')+'。']
  },
  draw(g,s,q){
    const astro=L.id===28||L.id===30,theme=astro?'dark':L.id===13?'metal':'wood';
    slate(g,25,762,theme);
    labelBar(g,({9:'校准报时',13:'气锁仪表',19:'锁匣刻盘',25:'遗迹星盘',28:'月相校正',30:'归港罗盘'})[L.id]+'　·　每圈 8 格',360,76,475,24);
    s.values.forEach((v,i)=>{
      const [x,y]=dialPosition(s,i),ok=v===s.goal[i],hot=q?.id===i,c=ok?'#acffd2':GOLD;
      g.save();shade(g,.33,9,9);
      dot(g,x,y,120,'#4e301c');clearShade(g);
      dot(g,x,y,118,lin(g,x-113,y-92,x+122,y+95,'#ffe1a5','#ba7734','#f9cc78','#99643b'));
      dot(g,x,y,108,radial(g,x-41,y-32,154,astro?'#56558b':'#446960',astro?'#242549':'#143333'));
      if(ok||hot)ring(g,x,y,120,ok?MINT:GOLD,5);
      for(let j=0;j<8;j++){
        const a=(j-2)*PI/4,z=j===s.goal[i];
        if(z){dot(g,x+87*cos(a),y+87*sin(a),18,'#ffd574');dot(g,x+110*cos(a),y+110*sin(a),6,'#fff5a0')}
        textAt(g,j,x+87*cos(a),y+87*sin(a),23,z?INK:CREAM,800);
      }
      turn(g,x,y,1,(v-2)*PI/4,()=>{
        poly(g,[[63,0],[19,-9],[-12,-5],[-19,0],[-12,5],[19,9]],c)
      });
      tactile(g,x,y,27,ok?MINT:'#ffe5ac','#ae6b37');textAt(g,i+1,x,y,26,INK);
      if(astro)star(g,x+42,y+35,10,WHITE,4);
      textAt(g,(s.main===i?'主盘 ':'')+affected(s,i),x,y+144,22,ok?MINT:CREAM,700,'center',288);
      g.restore()
    });
    if(q&&q.delta)textAt(g,'第 '+(q.id+1)+' 盘  '+(q.delta>0?'+':'')+q.delta+' 格',360,739,27,GOLD)
  },
  down(s,p){const id=nearest(s.values.map((v,i)=>dialPosition(s,i)),p,126);return id<0?null:{id,old:s.values.slice(),delta:0}},
  move(s,q,p){
    const delta=clamp(round((p[0]-q.start[0])/41),-4,4);if(q.delta===delta)return;
    s.values=MachineKit.rotate(s,q.old,q.id,delta);q.delta=delta;beep('move');feedback()
  },
  up(s,q){
    if(!q.delta)return note('横向拖动，观察指针转过的格数');
    moveCount(true,q.id===s.main);
    if(s.values[q.id]===s.goal[q.id])burst(...dialPosition(s,q.id),10);
    if(s.values.every((v,i)=>v===s.goal[i]))solve()
  }
};
const recipes={
  12:[[[2,4,2],'共 8 格 · 从左到右 1 ∶ 2 ∶ 1']],
  22:[[[2,3,5],'共 10 格 · 从左到右 2 ∶ 3 ∶ 5'],[[5,2,4],'共 11 格 · 左比中多 3，右比中多 2']],
  27:[[[3,6,4],'共 13 格 · 中是左的两倍，右比左多 1']]
};
GAMES.mix={
  init(id,key){const [goal,clue]=recipes[id][key.endsWith('.1')?1:0];return {goal,clue,v:[0,0,0]}},
  guide(s){
    const colors=L.id===22?'染液':'配液';
    return ['上下拖动量杯里的液面',s.clue,
      '每杯最多六格。总量相同也要满足每杯的比例或差额，拖低可以倒回去。'+(L.id===22?'两份染样的要求不同。':''),
      '把三只量杯从左到右调到 '+s.goal.join('、')+' 格。']
  },
  draw(g,s,q){
    const inks=L.id===22?['#fb986d','#48a9d0','#d9a3dd']:['#77d7d7','#efb05a','#8ed88c'];
    slate(g,40,736,'metal');labelBar(g,s.clue,360,110,580,25);
    for(let i=0;i<3;i++){
      const x=160+i*200,h=s.v[i]*60;
      shadowBox(g,x-76,221,152,390,26,'#0f3037',7);
      box(g,x-73,213,146,389,26,lin(g,x-76,0,x+73,0,'#abc0b899','#335452aa','#70878199'),'#d8f6e7',3);
      if(h>0){
        g.save();g.beginPath();g.roundRect(x-65,222,130,371,20);g.clip();
        box(g,x-65,589-h,130,h+5,1,lin(g,x-64,0,x+68,0,inks[i],inks[i]+'a0',inks[i]));
        oval(g,x,589-h,68,9,inks[i]);for(let j=0;j<6;j++)ring(g,x+sin(4*j)*41,589-h*(j+.6)/6,3+j%3,WHITE+'a5',2);
        g.restore()
      }
      for(let j=0;j<=6;j++){
        const y=589-60*j;
        poly(g,[[x-66,y],[x-40,y]],'#ffffffc7',3);
        textAt(g,j,x-24,y-2,22,WHITE,800)
      }
      box(g,x-66,235,12,337,6,'#ffffff35');box(g,x+52,230,7,341,4,'#ffffff49');
      box(g,x-84,203,168,27,12,lin(g,x-89,0,x+88,0,'#94bab9','#ffffff','#84b5a7'));
      const sy=589-h;dot(g,x+69,sy,19,GOLD);poly(g,[[x+62,sy-3],[x+76,sy-3]],INK,2);poly(g,[[x+62,sy+3],[x+76,sy+3]],INK,2);
      textAt(g,s.v[i]+' 格',x,651,32,s.goal[i]===s.v[i]?MINT:WHITE)
    }
    textAt(g,'总量 '+s.v.reduce((a,b)=>a+b)+' 格',360,717,26,CREAM)
  },
  down(s,p){
    const i=round((p[0]-160)/200);
    return i>=0&&i<3&&p[1]>=172&&p[1]<=650?{i,old:s.v[i]}:null
  },
  move(s,q,p){
    const z=clamp(round((589-p[1])/60),0,6);if(s.v[q.i]!==z){s.v[q.i]=z;beep('pop')}
  },
  up(s,q){
    if(s.v[q.i]===q.old)return;moveCount(s.v[q.i]<=s.goal[q.i]);
    if(s.v[q.i]===s.goal[q.i])burst(160+q.i*200,589-s.v[q.i]*60,6);
    if(s.v.every((v,i)=>v===s.goal[i]))solve()
  }
};
