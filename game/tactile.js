
// Tactile stations: reveal, dispatch, slice and restore.
const GAMES=Object.create(null);
const spillTypes={
  post:['邮袋','纸面上的泥点','邮戳','木格上的图样和横线都要对应。'],
  chart:['旧海图','礁石上的细沙','航标','按号经过浮标，再驶到灯塔。'],
  sand:['退潮浅滩','瓷鱼上的沙','瓷片','拼合时先看蓝色鱼鳞的弧度。'],
  fog:['灯塔透镜','镜片上的盐霜','反光镜','光只会在镜片上转弯。'],
  lock:['锁匣','锁面上的青灰','刻痕','右边的主锁会让中间的锁反转。'],
  moss:['遗迹石板','石门上的苔藓','星纹','锁盘的金色三角指向目标刻度。']
};
function sealFace(g,b,x,y,r){
  dot(g,x,y,r,b?'#d08d55':'#377866');
  ring(g,x,y,r-5,'#fff5ca',2);
  emblem(g,b?'太阳':'叶',x,y,.014*r)
}
function picture(g,id,w,h){
  g.save();g.scale(w/600,h/440);
  const night=id>=25;
  box(g,0,0,600,440,0,lin(g,0,0,590,440,...(night?['#152947','#324b70','#593f6b']:['#e0cf94','#fff5c8','#dfca91'])));
  if(id===11){
    for(let j=0;j<10;j++)for(let k=0;k<12;k++)ring(g,k*60+(j%2)*30,j*51,38,'#5b95886e',3,0,PI);
    for(let i=0;i<3;i++)oval(g,300,220,279-i*17,197-i*16,['#164e69','#e7d6a1','#6da4ad'][i]);
    for(let k=0;k<23;k++)dot(g,300+cos(k*TAU/23)*253,220+sin(k*TAU/23)*170,6,'#fff3ca');
    fish(g,327,214,3.85,'#226279');
    for(let i=0;i<4;i++)ring(g,490-i*19,178-i*23,6+i*3,'#f9e9b6',4)
  }else if(id===18){
    for(let i=0;i<4;i++)for(let j=0;j<5;j++)turn(g,75+j*150-(i%2)*75,41+i*135,1,(i+j)*.7,()=>{
      oval(g,17,57,20,52,'#267165',-.8);oval(g,-32,41,11,34,'#67a381',.58);
      bloom(g,0,0,44+6*sin(j),['#ea875a','#2a7186','#efaa45'][(i+j)%3])
    });
    ring(g,310,210,137,'#f6e8bd',13);dot(g,310,210,127,'#2d6a75');bloom(g,310,210,98,'#f3a965')
  }else if(night){
    const r=rngFrom(id);
    for(let j=0;j<88;j++)star(g,600*r(),440*r(),1+r()*5,'#fff3c0b0',4);
    if(id===25){
      for(let i=0;i<4;i++)ring(g,290,219,63+i*45,i%2?'#f3bc61':'#97ceca',3);
      for(let j=0;j<8;j++)turn(g,290,219,1,j*PI/4,()=>{
        poly(g,[[0,-202],[-33,-89],[0,-26],[28,-81]],j%2?'#95c2ac':'#edac52');
        dot(g,0,-159,5,'#263e42')
      });
      dot(g,290,219,47,'#fff0bb');star(g,290,219,39,'#d05837',5);
      emblem(g,'月亮',79,80,1.2);emblem(g,'太阳',522,370,1.2)
    }else{
      const pts=[[74,73],[150,191],[262,134],[338,219],[458,60],[552,176],[479,332],[308,372],[175,296],[64,404]];
      poly(g,pts,'#ffe3a2',6);
      pts.forEach(([x,y],j)=>{dot(g,x,y,29,'#e1a35b38');star(g,x,y,14+j%4*4,j%2?'#ffc867':'#9fe3c8',4)});
      beacon(g,380,286,1.25,true);sail(g,248,258,1.2)
    }
  }else if(id===4){
    for(let j=0;j<4;j++){
      const x=143+310*(j%2),y=105+226*floor(j/2);
      box(g,x-121,y-80,242,169,10,'#fef9da','#ad7740',3);sealFace(g,j%2,x,y-10,49);
      for(let b=0;b<1+floor(j/2);b++)poly(g,[[x-43,y+54+b*10],[x+43,y+54+b*10]],INK,5)
    }
  }else if(id===5){
    for(let j=0;j<10;j++)for(let i=0;i<8;i++)ring(g,i*83,j*58,46,'#629b8a74',3,0,PI);
    const pts=[[62,51],[218,153],[365,276],[366,389],[525,389]];
    g.setLineDash([11,11]);poly(g,pts,'#a8583f',5);g.setLineDash([]);
    pts.slice(1,-1).forEach(([x,y],i)=>{dot(g,x,y,27,CORAL);textAt(g,i+1,x,y,34)});
    sail(g,68,67,1);beacon(g,515,354,1.4)
  }else if(id===14){
    box(g,0,0,600,440,0,lin(g,0,0,0,440,'#4b8695','#efc77c','#166575'));dot(g,120,145,74,'#ffe8ab');
    beacon(g,380,248,3.4,true);sail(g,143,355,2)
  }else{
    for(let i=0;i<3;i++){
      const x=119+179*i;
      dot(g,x,229,84,'#ae7746');ring(g,x,229,74,'#efbd6f',6);
      for(let k=0;k<8;k++)dot(g,x+63*sin(k*PI/4),229-63*cos(k*PI/4),6,INK);
      textAt(g,[4,2,7][i],x,229,61,CREAM)
    }
    arrow(g,[488,115],[281,115],CORAL,8,22)
  }
  paperGrain(g,0,0,600,440,.45);g.restore()
}
const artCache=new Map();
function restoreImage(id){
  if(!artCache.has(id))artCache.set(id,surface(960,704,(g,w,h)=>{picture(g,id,w,h);flecks(g,w,h,14,id)}));
  return artCache.get(id)
}
const maskImages=new Map();
function dustArt(type){
  if(!maskImages.has(type)){
    const r=rngFrom(type.charCodeAt(0)*12);
    maskImages.set(type,surface(600,476,(g,w,h)=>{
      const c={fog:'#ebf5edde',sand:'#dab880f5',chart:'#b4945cec',moss:'#779053f6',lock:'#738275ed',post:'#bb8966ed'}[type];
      box(g,0,0,w,h,0,c);
      for(let j=0;j<510;j++){
        const x=r()*w,y=r()*h,q=5+52*r();
        dot(g,x,y,q,radial(g,x,y,q,j%2?'#fff8cd40':'#301d0e4d','#fff0'))
      }
      if(type==='moss')for(let j=0;j<390;j++)oval(g,w*r(),h*r(),6,15,j%3?'#41522768':'#a1b45199',r()*PI);
      if(type==='fog')for(let j=0;j<115;j++)ring(g,w*r(),h*r(),r()*7+1,'#ffffffb0',2,0,2.64);
      flecks(g,w,h,43)
    }))
  }
  return maskImages.get(type)
}
const coverDust=surface(600,476,()=>{});
function rubOne(s,p){
  const x=p[0]-60,y=p[1]-164;
  if(x< -55||y< -55||x>655||y>531)return;
  const b=coverDust.getContext('2d');
  b.save();b.globalCompositeOperation='destination-out';
  dot(b,x,y,77,radial(b,x,y,77,'#000','#000','#000','#0000'));b.restore();
  let gain=0;
  for(let j=0;j<24;j++)for(let i=0;i<30;i++){
    const n=j*30+i;
    if(!s.bits[n]&&hypot(x-(i+.5)*20,y-(j+.5)*19.84)<65){
      s.bits[n]=1;s.count++;gain++
    }
  }
  if(gain)burst(...p,3,s.type==='moss'?MINT:CREAM);
  if(s.count>=623){s.count=720;solve()}
}
function restoreDust(s){
  const b=coverDust.getContext('2d');b.clearRect(0,0,600,476);b.drawImage(dustArt(s.type),0,0);
  b.save();b.globalCompositeOperation='destination-out';
  s.bits.forEach((v,i)=>{if(v)dot(b,10+i%30*20,(floor(i/30)+.5)*19.84,16,'#000')});
  b.restore()
}
GAMES.rub={
  init(id,key){return {type:key.split('.')[1],bits:Array(720).fill(0),count:0}},
  restore:restoreDust,
  guide:s=>['按住来回擦拭，露出'+spillTypes[s.type][2],spillTypes[s.type][0]+'　·　已清理 '+(s.count===720?100:min(99,floor(s.count/6.23)))+'%', '从物件表面开始，用较宽的笔触，四边不用逐个像素追。','横向来回擦四到五趟，换到下一行时留一点重叠。'+spillTypes[s.type][3]],
  draw(g,s,q){
    slate(g,82,636,s.type==='fog'?'metal':'wood');
    g.save();g.beginPath();g.roundRect(60,164,600,476,14);g.clip();g.drawImage(restoreImage(L.id),60,164,600,476);
    if(!R.solved)g.drawImage(coverDust,60,164);g.restore();
    box(g,60,164,600,476,14,null,'#ffdb9080',4);
    textAt(g,spillTypes[s.type][0],360,130,28,CREAM);
    box(g,114,672,492,13,7,'#2f2b23ba');
    box(g,114,672,492*min(1,s.count/623),13,7,MINT);
    if(q){
      turn(g,...q.pos,1,-.24,()=>{
        shadowBox(g,-68,-43,136,84,17,'#407d71');box(g,-67,-53,132,86,16,lin(g,0,-42,0,29,'#92e6d2','#4aab93'));
        g.setLineDash([8,4]);box(g,-56,-42,110,63,11,null,'#f3fbdc',2);g.setLineDash([]);paw(g,0,-6,.61,'#ffefa2')
      })
    }
  },
  down:(s,p)=>inside(p,44,148,632,507)?{}:null,
  move(s,q,p){
    const steps=max(1,Math.ceil(dist(p,q.prev)/17));
    for(let i=0;i<steps&&!R.solved;i++)rubOne(s,[lerp(q.prev[0],p[0],(i+1)/steps),lerp(q.prev[1],p[1],(i+1)/steps)]);
    feedback()
  }
};
const mailPos=i=>[204+i%2*310,177+floor(i/2)*198],mailHome=i=>[115+163*i,644];
function envelope(g,x,y,code,scale=1){
  turn(g,x,y,scale,0,()=>{
    shadowBox(g,-74,-58,148,116,9,'#ffe9bb');
    poly(g,[[-74,-50],[0,6],[74,-50]],'#cf9954',3);
    poly(g,[[-74,58],[-23,-8],[23,-8],[74,58]],'#fff4d0');sealFace(g,code%2,0,-10,32);
    for(let k=0;k<floor(code/2)+1;k++)poly(g,[[-33,32+11*k],[33,32+11*k]],INK,5)
  })
}
GAMES.sort={
  init(){return {cards:R.variant%2?[1,3,0,2]:[3,0,1,2],sent:[0,0,0,0]}},
  guide(s){return ['按邮戳把信拖进对应木格','已投递 '+s.sent.filter(Boolean).length+' / 4　·　图案、横线都要相同','同样的图案还有两封，比较下面的横线数量。','上排一条横线，下排两条。左边是叶片，右边是太阳。']},
  draw(g,s,q){
    slate(g,44,489);
    for(let i=0;i<4;i++){
      const [x,y]=mailPos(i),done=s.sent[s.cards.indexOf(i)];
      box(g,x-142,y-85,285,175,14,lin(g,x,y-80,x,y+81,'#401d13','#805038'),'#e3a367',3);
      sealFace(g,i%2,x-54,y-6,41);
      for(let j=0;j<=floor(i/2);j++)poly(g,[[x+17,y-10+j*23],[x+91,y-10+j*23]],'#ffe0a5',8);
      if(done){envelope(g,x,y,i,1.25);dot(g,x+90,y-48,21,MINT);textAt(g,'✓',x+90,y-48,25,INK)}
      if(!s.sent[i]&&q?.id!==i)envelope(g,...mailHome(i),s.cards[i])
    }
    if(q)envelope(g,...q.pos,s.cards[q.id],1.12)
  },
  down(s,p){const id=s.cards.findIndex((_,i)=>!s.sent[i]&&dist(p,mailHome(i))<85);return id<0?null:{id}},
  up(s,q,p){
    const match=dist(p,mailPos(s.cards[q.id]))<125;moveCount(match);
    if(!match)return note('对照图案和横线再试试');
    s.sent[q.id]=1;burst(...p);if(s.sent.every(Boolean))solve()
  }
};
function cutSpec(id){
  if(id===8)return R.variant%2?[4,2,4]:[2,5,3];
  return R.variant%2?[2,6,4]:[6,4,2]
}
GAMES.slice={
  init(id){const parts=cutSpec(id);return {parts,total:parts.reduce((a,b)=>a+b),cuts:[]}},
  guide(s){
    const p=s.parts,d=L.id===18?'从左到右的比例 '+p.map(v=>v/2).join('∶'):'从左到右 '+p.join('、')+' 格';
    return ['从上沿向下切穿'+(L.id===18?'釉块':'蜡条'),d+'　·　共 '+s.total+' 格','第二刀的位置要算上第一段的长度。按住上边缘，沿刻度从上往下切到底。','从左侧数到第 '+p[0]+' 格和第 '+(p[0]+p[1])+' 格，各向下划一刀。']
  },
  draw(g,s,q){
    const hard=L.id===18,step=594/s.total,edge=[0,...s.cuts,s.total].sort((a,b)=>a-b);
    slate(g,74,636);
    labelBar(g,hard?'釉料配比　'+s.parts.map(v=>v/2).join(' ∶ '):'蜡烛长度　'+s.parts.join(' · ')+' 格',360,158);
    box(g,54,204,612,67,8,'#f9d998');
    for(let i=0;i<=s.total;i++){
      const x=63+step*i;
      textAt(g,i,x,226,19,INK,750);poly(g,[[x,247],[x,274]],INK,3)
    }
    for(let j=0;j<edge.length-1;j++){
      const x=63+step*edge[j]+3,w=step*(edge[j+1]-edge[j])-6,y=308+(edge.length===4?[0,28,8][j]:j*15);
      shadowBox(g,x,y+19,w,224,12,hard?'#164f5e':'#c07626');
      box(g,x,y,w,221,12,lin(g,x,y,x+w,y+231,...(hard?['#70ddce','#309599','#74bebe']:['#ffe398','#f8ac39','#ffcf63'])),'#fff0c5',3);
      for(let i=0;i<5;i++)box(g,x+8,y+12+39*i,w-16,4,2,'#fff8dc37');
      for(let i=1;i<edge[j+1]-edge[j];i++)poly(g,[[x+i*step-3,y+4],[x+i*step-3,y+217]],'#69492a50',2);
      if(R.solved)textAt(g,edge[j+1]-edge[j],x+w/2,y+110,42,hard?WHITE:'#9c581c');
      else emblem(g,hard?'花':'火焰',x+w/2,y+104,min(1,w/130))
    }
    if(q){
      const x=63+q.idx*step;
      g.setLineDash([8,8]);poly(g,[[x,266],[x,572]],WHITE,3);g.setLineDash([]);
      const y=clamp(q.pos[1],274,586);
      poly(g,[[x,295],[x,y]],'#6b412a',6);
      turn(g,x,y,1,-.27,()=>{shadowBox(g,-8,-124,16,128,6,'#f4f3df',6);box(g,-20,-202,41,108,11,lin(g,-18,0,21,0,'#994833','#ef9666','#9c4e30'))})
    }
    textAt(g,R.solved?'三段齐了':'上沿起刀　↓　沿刻度切到底',360,633,26,CREAM)
  },
  down(s,p){
    if(!inside(p,58,206,604,170))return null;
    const idx=clamp(round((p[0]-63)*s.total/594),1,s.total-1);return {idx}
  },
  up(s,q,p){
    if(p[1]<521||p[1]-q.start[1]<163)return note('再往下，切过整块的底边');
    if(s.cuts.includes(q.idx))return note('这里已经切开了');
    const ok=[s.parts[0],s.parts[0]+s.parts[1]].includes(q.idx);
    moveCount(ok);if(!ok)return note('长度还没对上，压痕已经抚平');
    s.cuts.push(q.idx);burst(63+q.idx*594/s.total,470);
    if(s.cuts.length===2)solve()
  }
};
function pieceLayout(s){
  const w=555/s.cols,h=385/s.rows;
  return {w,h,goal:i=>[360+(i%s.cols-(s.cols-1)/2)*w,272+(floor(i/s.cols)-(s.rows-1)/2)*h],
    base:i=>[360+(i%s.cols-(s.cols-1)/2)*(s.cols===2?235:183),636+(floor(i/s.cols)-(s.rows-1)/2)*(s.rows===3?90:132)]}
}
function tile(g,id,s,i,point,k=1,alpha=1){
  const cv=restoreImage(id),w=cv.width/s.cols,h=cv.height/s.rows,a=pieceLayout(s),tw=a.w*k,th=a.h*k;
  g.save();g.globalAlpha=alpha;g.translate(...point);g.beginPath();g.roundRect(-tw/2,-th/2,tw,th,4);g.clip();
  g.drawImage(cv,i%s.cols*w,floor(i/s.cols)*h,w,h,-tw/2,-th/2,tw,th);
  box(g,-tw/2,-th/2,tw,th,5,null,'#fff3c998',2.4);g.restore()
}
GAMES.mosaic={
  init(id){
    const cols=id===11?2:3,rows=id>=25?3:2,n=cols*rows;
    const order=Array.from({length:n},(_,i)=>i),r=rngFrom(R.variant*31+id);
    for(let i=n-1;i>0;i--){let j=floor(r()*i);[order[i],order[j]]=[order[j],order[i]]}
    return {cols,rows,order,done:[]}
  },
  guide(s){
    const text=L.id===11?'瓷鱼':L.id===18?'花砖':L.id===25?'星纹':'星图';
    return ['把下方碎片拖回'+text,'已归位 '+s.done.length+' / '+s.order.length+'　·　对照底纹和相邻边缘','先找带有独特图案的角和边。下方每块碎片都保持原来的朝向。','从左到右、从上到下，托盘原始位置分别放到第 '+s.order.map(i=>i+1).join('、')+' 格。']
  },
  draw(g,s,q){
    const a=pieceLayout(s),k=s.rows===3?.61:.62;
    shadowBox(g,65,62,590,420,26,'#c49459');
    box(g,74,72,572,402,13,'#4c564e');
    for(let i=0;i<s.order.length;i++){
      const ok=s.done.includes(i),p=a.goal(i);
      tile(g,L.id,s,i,p,ok?1:.978,ok?1:.39);
      if(!ok&&q&&dist(q.pos,p)<min(a.h,a.w)*.58)box(g,p[0]-a.w/2,p[1]-a.h/2,a.w,a.h,6,null,GOLD,6)
    }
    s.order.forEach((v,i)=>{
      const p=a.base(i);
      if(s.done.includes(v)||q?.id===i)return;
      shadowBox(g,p[0]-a.w*k/2-3,p[1]-a.h*k/2-3,a.w*k+6,a.h*k+6,8,'#f8e3b5');
      tile(g,L.id,s,v,p,k)
    });
    if(q)tile(g,L.id,s,s.order[q.id],q.pos,.87)
  },
  down(s,p){
    const a=pieceLayout(s),id=nearest(s.order.map((v,i)=>s.done.includes(v)?null:a.base(i)),p,s.rows===3?70:95);
    return id<0?null:{id}
  },
  up(s,q,p){
    const a=pieceLayout(s),v=s.order[q.id];
    const ok=nearest(s.order.map((_,i)=>a.goal(i)),p,max(a.h,a.w)*.72)===v;moveCount(ok);
    if(!ok)return note('花纹对不上，换个位置');
    s.done.push(v);burst(...p,10);if(s.done.length===s.order.length)solve()
  }
};
