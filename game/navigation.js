
// Routes accept any legal walk. The sample route is only for the optional solution.
function grid(b){
  const step=594/b.n;
  const at=i=>[360+((i%b.n)-(b.n-1)*.5)*step,396+(floor(i/b.n)-(b.n-1)*.5)*step];
  const pick=p=>{
    const x=floor((p[0]-63)/step),y=floor((p[1]-99)/step);
    return x<0||x>=b.n||y<0||y>=b.n?-1:x+b.n*y
  };
  return {step,at,pick}
}
const pathThemes={
  5:['潮汐航道','小船','浮标','#498f98','#276b79','纸船'],
  10:['电车线路','电车','车站','#bc8046','#8b5b36','铃'],
  21:['萤火花径','萤火','花格','#417c57','#2d6249','叶'],
  24:['避风索道','缆车','站牌','#6997aa','#43637a','铃'],
  29:['冰月热网','热源','电热板','#648ea4','#37546f','火焰'],
  30:['最后的港湾','小船','浮标','#214764','#22394d','纸船']
};
function samplePath(s){
  const arrows=['↑','→','↓','←'];
  return s.route.slice(1).map((v,i)=>arrows[[-s.n,1,s.n,-1].indexOf(v-s.route[i])]).join(' ')
}
function traveler(g,k,p,r){
  turn(g,...p,r/64,0,()=>{
    if(k===10||k===24){
      shadowBox(g,-40,-39,80,68,13,k===10?CORAL:'#f4b846');
      box(g,-33,-31,66,32,6,'#1f464c',CREAM,3);box(g,-2,-30,4,30,1,CREAM);
      for(const x of [-24,24]){dot(g,x,14,7,CREAM);if(k===10)dot(g,x,31,8,'#263434')}
      if(k===24)poly(g,[[-14,-39],[0,-56],[15,-39]],WHITE,5)
    }else if(k===21){
      dot(g,0,0,55,radial(g,0,0,55,'#ffea4cbf','#ffe55d00'));
      oval(g,-21,-9,24,11,'#b5f9e9',.47);oval(g,21,-9,24,11,'#b5f9e9',-.47);
      oval(g,0,8,14,20,'#fff87d');dot(g,0,-13,11,INK)
    }else if(k===29)emblem(g,'火焰',0,0,.76);
    else sail(g,0,7,.86)
  })
}
function drawBlock(g,id,p,size){
  turn(g,...p,size/100,0,()=>{
    if(id===24){
      for(let i=0;i<3;i++)poly(g,[[-32,14-i*13],[11+7*i,14-i*13],[20+7*i,9-i*13],[10+7*i,4-i*13]],'#fbdfc9',6)
    }else if(id===10){
      box(g,-36,-11,72,24,6,CORAL);
      for(let n=0;n<3;n++)poly(g,[[-31+n*22,7],[-22+n*22,-7]],CREAM,9)
    }else{
      poly(g,[[-34,16],[-30,-4],[-11,-29],[13,-23],[34,11],[25,21],[-19,22]],'#203539');
      poly(g,[[-30,-4],[-11,-29],[13,-23],[3,2]],'#829a90');
      poly(g,[[-40,24],[4,24],[19,28],[39,22]],'#b3dad6',4)
    }
  })
}
function advanceLine(s,q,p){
  const {at,pick,step}=grid(s),i=pick(p);
  if(i<0||i===q.last||i===s.line[s.line.length-1]||dist(at(i),p)>step*.48)return;
  q.last=i;
  const tip=s.line[s.line.length-1],adjacent=abs(floor(tip/s.n)-floor(i/s.n))+abs(tip%s.n-i%s.n)===1;
  if(!adjacent)return;
  if(s.blocked.includes(i)){
    if(!q.error){q.error=true;beep('wrong');note('此处不通，往回拖可以退一步')}
    return
  }
  if(s.line[s.line.length-2]===i){if(L.id===21)q.error=true;s.line.pop();beep('move');feedback();return}
  if(s.line.includes(i))return;
  const n=s.marks.filter(v=>s.line.includes(v)).length;
  if(s.marks.includes(i)&&s.marks[n]!==i){note('先经过第 '+(n+1)+' 处标记');return}
  if(i===s.route[s.route.length-1]&&(n!==s.marks.length||(s.all&&s.line.length+1<s.n*s.n-s.blocked.length))){
    note(s.all?'还要走亮其余格子，先别到终点':'先依序经过所有标记');return
  }
  s.line.push(i);beep('move');burst(...at(i),4);feedback();
  if(i===s.route[s.route.length-1]){
    q.counted=true;moveCount(!q.error);solve()
  }
}
GAMES.path={
  init(id){const b=RouteKit.path(id);b.line=[b.route[0]];return b},
  guide(s){
    const [title,player,what]=pathThemes[L.id],n=s.marks.filter(v=>s.line.includes(v)).length;
    return ['拖动'+player+(s.all?'，走亮每一格':'，依序经过'+what),
      (s.all?what+' '+s.line.length+' / '+(s.n*s.n-s.blocked.length):what+' '+n+' / '+s.marks.length)+'　·　沿原路回划可退',
      (s.all?'每块只能走一次，旗子留在最后。先照顾边角，别把没走的格子隔断。':'起点是发亮的'+player+'。先走小号标记，最后到棋盘上的旗子。')+'只能上下左右走。松手后从亮点续画，也能拖回上一格。',
      '从初始位置出发，每个箭头走一格。'+samplePath(s)]
  },
  draw(g,s,q){
    const {at,step}=grid(s),id=L.id,[title,,,hi,lo]=pathThemes[id];
    slate(g,43,725,id===29?'metal':id===21?'wood':'dark');
    const r=step*.47;
    for(let i=0;i<s.n*s.n;i++){
      const [x,y]=at(i),on=s.line.includes(i),closed=s.blocked.includes(i),mark=s.marks.indexOf(i);
      box(g,x-r,y-r,2*r,2*r,16,lin(g,x,y-r,x,y+r,on?'#7ec5ad':hi,on?'#529878':lo),'#c1f3de40',1.7);
      if(closed)drawBlock(g,id,[x,y],step);
      else if(i===s.route[s.route.length-1]){
        turn(g,x,y,step/120,0,()=>{
          poly(g,[[-21,33],[-21,-34]],'#fdf0c1',6);
          poly(g,[[-18,-33],[30,-16],[-18,1]],'#ffae44');oval(g,-17,35,24,5,'#b7d8b7')
        })
      }else if(mark>=0){
        dot(g,x,y,r*.52,on?'#245d50':'#f8c655');ring(g,x,y,r*.51,WHITE,2);textAt(g,mark+1,x,y,r*.57,on?WHITE:INK)
      }else if(!on){
        if(id===21){oval(g,x-5,y-4,12,24,'#93b771',.72);oval(g,x+12,y+10,9,17,'#6daa73',1.41)}
        else if(id===29)emblem(g,'雪',x,y,r*.012);
        else if(id===10||id===24){
          box(g,x-8,y-8,16,16,3,'#ffffff51')
        }else{
          for(let k=0;k<2;k++)poly(g,[[x-19+10*k,y-6+12*k],[x-11+10*k,y-3+12*k],[x+2+10*k,y-9+12*k],[x+12+10*k,y-6+12*k]],'#95e0dc5f',4)
        }
      }
    }
    if(s.line.length>1){
      poly(g,s.line.map(at),'#132c375e',15);poly(g,s.line.map(at),'#ffe191',8);
      for(const v of s.line.slice(0,-1)){
        const [x,y]=at(v);
        if(s.marks.includes(v)){dot(g,x,y,19,INK);textAt(g,s.marks.indexOf(v)+1,x,y,24,WHITE)}
        else if(id===21)bloom(g,x,y,21,'#fff6b1');else dot(g,x,y,8,WHITE)
      }
    }
    const tip=at(s.line[s.line.length-1]);if(!R.solved)ring(g,...tip,r*.81,'#fff4b2',4);
    traveler(g,id,tip,r);
    textAt(g,R.solved?'抵达了！':title+'　·　'+(s.all?'最后走到旗子':'按数字顺序到旗子'),360,724,24,CREAM)
  },
  down(s,p){
    const o=grid(s);
    if(dist(p,o.at(s.line[s.line.length-1]))>.72*o.step){note('从发亮的当前位置接着拖');return null}
    return {last:s.line[s.line.length-1],origin:s.line.join(',')}
  },
  move(s,q,p){
    const n=Math.ceil(dist(q.prev,p)/13);
    for(let i=1;i<=n&&!R.solved;i++)advanceLine(s,q,[lerp(q.prev[0],p[0],i/n),lerp(q.prev[1],p[1],i/n)])
  },
  up(s,q){if(!q.counted&&(q.error||q.origin!==s.line.join(',')))moveCount(!q.error)}
};
function dirAt(a,dir,f){
  const u=[[0,-1],[1,0],[0,1],[-1,0]][dir];return [a[0]+u[0]*f,a[1]+u[1]*f]
}
function turnDescribe(b,solution){
  if(!solution&&L.id===13)return '三通下面是破口。先隔离它，再接通入口，才能拿到无泄漏星。右滑顺转，左滑逆转。';
  if(!solution)return b.kind==='pipe'?'从水源或电源顺着已亮的线路看，接口要面对面。拖动管件，右划顺时针，左划逆时针，拉长可转两格。':'光碰到镜面会转直角。顺着亮线找第一处转错方向的镜片。有些镜片本来就对，也有的偏离光路。';
  const order=L.id===13?[b.solution[1],b.solution[0],b.solution[2]]:b.solution;
  return '从初始状态开始。'+order.map(([i,q])=>'第'+(floor(i/b.n)+1)+'行第'+(i%b.n+1)+'列'+(q===3?'向左':q===2?'向右长拖半圈':'向右')).join('，')+'。'
}
function turnsGraphic(g,b){
  const {at,step}=grid(b),r=step*.457,result=RouteKit.trace(b),isLight=b.kind==='mirror',pipe=!isLight,wire=L.id===10;
  slate(g,44,720,isLight?'dark':'metal');
  const shadeA=isLight?'#253144':wire?'#463b28':'#174748',edgeC=isLight?'#756084':'#8ab499',glow=isLight?'#ffe87e':wire?'#ffbc47':'#74f1ee';
  const targets=result.lit.filter(i=>b.targets.includes(i)).length;
  for(let i=0;i<b.n*b.n;i++){
    const c=b.cells[i],[x,y]=at(i),lit=result.lit.includes(i);
    box(g,x-r,y-r,r*2,r*2,14,c>0?shadeA+'ff':shadeA+'85',c>0?edgeC:'#badbdb22',2);
    if(c===-1){drawBlock(g,13,[x,y],step);continue}
    if(c<=0){
      if(!lit&&!b.targets.includes(i))dot(g,x,y,3,'#b8d4ad50');continue
    }
    if(pipe){
      for(let j=0;j<4;j++)if(c&(1<<j)){
        const end=dirAt([x,y],j,step*.395);
        poly(g,[[x,y],end],'#172625',step*.305);poly(g,[[x,y],end],'#bd8547',step*.267);
        poly(g,[[x,y],end],'#efd39a',step*.168);
        poly(g,[[x,y],end],lit?glow:'#527372',step*.104);
        turn(g,...dirAt([x,y],j,step*.346),step/125,j*PI/2,()=>{
          box(g,-20,-6,40,12,2,lin(g,-16,0,17,0,'#9c6e37','#ffe4a6','#ae7933'))
        })
      }
      dot(g,x,y,step*.129,lit?glow:'#54776b');
      ring(g,x,y,step*.13,'#191f1e66',2)
    }else{
      dot(g,x,y,step*.358,'#1b2031');ring(g,x,y,r*.75,'#d7a66b77',2);
      turn(g,x,y,1,c===1?-PI/4:PI/4,()=>{
        shadowBox(g,-r*.92,-10,1.84*r,20,8,lin(g,0,-9,0,12,'#fff6db','#85e5e8','#58a1b5','#855a38'),5);
        for(const v of [-1,1])dot(g,v*(r*.9-4),0,6,'#eab661')
      })
    }
    if(Q?.i===i)box(g,x-r,y-r,2*r,2*r,14,null,GOLD,5)
  }
  for(const [a,c] of result.edges){
    const pts=[at(a),at(c)];
    g.save();shade(g,.5,0,10);g.shadowColor=glow;poly(g,pts,glow,isLight?6:7);
    g.restore();poly(g,pts,'#fffde6',2.8);
    if(!reduced){
      const f=(clock*1.12)%1;
      dot(g,lerp(pts[0][0],pts[1][0],f),lerp(pts[0][1],pts[1][1],f),5.1,'#ffffd6')
    }
  }
  const src=at(b.source);
  tactile(g,...src,r*.69,'#fee99a','#bf772f');
  arrow(g,dirAt(src,mod(b.dir+2,4),r*.32),dirAt(src,b.dir,r*.37),INK,6,14);
  for(const i of b.targets){
    const [x,y]=at(i),lit=result.lit.includes(i);
    g.save();if(!lit)g.globalAlpha=.66;
    if(lit)dot(g,x,y,r*1.25,radial(g,x,y,r*1.25,'#ffe988ee','#ffff9900'));
    if(L.id===13)emblem(g,'钥匙',x,y,r*.014);
    else if(wire)emblem(g,'铃',x,y,r*.014);
    else if(isLight)emblem(g,({14:'灯塔',20:'火焰',28:'月亮',30:'灯塔'})[L.id],x,y,r*.014);
    else bloom(g,x,y,r*.62,lit?'#ffdb77':'#bbc1a0');
    g.restore()
  }
  textAt(g,result.leak?'开口朝着漏点，请转开':(isLight?'航灯':wire?'电轨':L.id===13?'气锁':'供水')+'　'+targets+' / '+b.targets.length+'　·　'+(isLight?'横拖翻转镜面':'左滑逆转　右滑顺转'),360,726,24,result.leak?'#ffb48a':CREAM)
}
const turnsHandler={
  live:s=>RouteKit.trace(s).edges.length>0,
  init(id){return RouteKit.turns(id)},draw:turnsGraphic,
  guide(s){
    const light=s.kind==='mirror';
    return [light?'翻转镜片，把光引向终点':L.id===10?'调整接头，让电车通电':L.id===13?'避开裂口，接通两道气锁':'调整弯管，让所有花槽通水',
      light?'按住镜片左右拖动，观察光的转向':'按住管件左右滑，长滑可以转半圈',turnDescribe(s,false),turnDescribe(s,true)]
  },
  down(s,p){
    const i=grid(s).pick(p);
    if(!(s.cells[i]>0))return null;
    return {i,was:s.cells[i],turns:0}
  },
  move(s,q,p){
    const delta=p[0]-q.start[0],size=grid(s).step;
    const swipe=abs(delta)<size*.17?0:Math.sign(delta)*(s.kind==='mirror'?1:abs(delta)>=size*.92?2:1);
    if(swipe===q.turns)return;
    s.cells[q.i]=RouteKit.rotate(s.kind,q.was,swipe);q.turns=swipe;beep('move')
  },
  up(s,q){
    if(!q.turns)return note('左右滑动，转一下方向');
    const r=RouteKit.trace(s);
    const first=s.first===q.i&&s.cells[q.i]===RouteKit.rotate(s.kind,q.was,s.solution[0][1]);
    moveCount(!r.leak,first);
    if(r.leak)note('水流到了破口，调整三通的方向');
    if(r.done)solve()
  }
};
GAMES.pipe=GAMES.mirror=turnsHandler;
