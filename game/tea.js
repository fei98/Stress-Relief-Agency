// A small pastry workshop. Only pressure, fillings and placement survive a lift.
// Transient motion is tied to the board instance, never to the saved progress.
(() => {
  const {PI, abs, atan2, ceil, cos, exp, floor, hypot, max, min, round, sin, sqrt} = Math;
  const TAU=2*PI;
  const bound=(x,lo=0,hi=1)=>min(hi,max(lo,x));
  const easeIn=x=>bound(x)**2*(3-2*bound(x));
  const distance=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]);
  const polar=(a,r,x=0,y=0)=>[x+r*cos(a),y+r*sin(a)];
  const time=()=>performance.now()/1000;
  const practice=()=>typeof R!=='undefined' && R?.practice && Number.isInteger(R.variant)?R.variant%3:0;
  const visuals=new WeakMap();
  function animation(s,duration=0) {
    if(!visuals.has(s))visuals.set(s,{until:0});
    const a=visuals.get(s);
    if(duration)a.until=max(a.until,time()+duration);
    return a;
  }
  const live=s=>(visuals.get(s)?.until||0)>time();
  const restore=s=>visuals.delete(s);
  function requireState(ok) {
    if(!ok)throw new Error('Invalid pastry board');
  }
  function shape(value,keys) {
    requireState(value && typeof value==='object' && !Array.isArray(value) &&
      Object.keys(value).length===keys.length && keys.every(k=>Object.prototype.hasOwnProperty.call(value,k)));
  }
  function number(n,lo,hi) {
    requireState(Number.isInteger(n) && n>=lo && n<=hi);
    return n;
  }
  function list(items,n,f) {
    requireState(Array.isArray(items) && items.length===n);
    return Array.from(items,f);
  }
  function walk(q,p,step,sample) {
    const dx=p[0]-q.prev[0],dy=p[1]-q.prev[1],d=hypot(dx,dy);
    if (!d)return;
    const count=min(320,ceil(d/step)),t=time(),speed=d/max(.008,t-q.last);
    q.last=t;
    for(let j=1;j<=count;j++) {
      sample(q.prev[0]+dx*j/count,q.prev[1]+dy*j/count,min(step,d/count),speed);
    }
  }

  // The three cutters have one, two and three recessed reservoirs. A thick
  // spiral and a quick pass across a well leave visibly different meniscuses.
  const bottoms=[[194,150],[194,369],[194,588]];
  const jars=[[150,741],[360,741],[570,741]];
  const names=['草莓','蓝莓','杏子'];
  const wells=[
    [[0,0,54,0]],
    [[-34,-15,34,1],[34,-15,34,2]],
    [[0,-38,34,3],[-34,28,34,4],[34,28,34,5]]
  ];
  const capLayouts=[[1,2,0],[2,0,1],[2,1,0]];
  const capAt=(s,k)=>[526,bottoms[capLayouts[s.style].indexOf(k)][1]];
  const total=v=>v[0]+v[1]+v[2];
  const minimum=34,capacity=120;
  const ready=(s,k)=>wells[k].every(w=>total(s.fill[w[3]])>=minimum);
  const closed=(s,k)=>!!(s.closed&(1<<k));
  function validateJam(s,solved) {
    shape(s,['style','ink','fill','closed']);
    const out={
      style:number(s.style,0,2),ink:number(s.ink,0,2),
      fill:list(s.fill,6,v=>{
        const dose=list(v,3,n=>number(n,0,capacity));
        requireState(total(dose)<=capacity);
        return dose;
      }),closed:number(s.closed,0,7)
    };
    requireState(solved===(out.closed===7));
    requireState(wells.every((_,i)=>!closed(out,i)||ready(out,i)));
    return out;
  }
  function chooseJam(s,q,p) {
    if(q.kind!=='jar')return false;
    if(abs(p[0]-jars[q.i][0])<101 && abs(p[1]-741)<57) {
      s.ink=q.i;
      beep('tick');
    }
    return true;
  }
  function squeezeJam(s,q,p) {
    const [cx,cy]=bottoms[q.i];
    walk(q,p,4,(x,y,step,speed)=>{
      const slow=bound(1.15-speed/1250);
      let pressure=0;
      for(const [u,v,w,j] of wells[q.i]) {
        const r=hypot(x-cx-u,y-cy-v)/(w+9);
        if(r>=1)continue;
        const weight=(1-r*r)*(.79+.64*slow);
        pressure=max(pressure,weight);
        const before=total(q.fill[j]),wasReady=before>=minimum;
        q.amount[j]=min(capacity-total(s.fill[j]),q.amount[j]+step*weight*1.64);
        q.fill[j][s.ink]=s.fill[j][s.ink]+round(q.amount[j]);
        if(!wasReady && total(q.fill[j])>=minimum) {
          beep('drip');
          const a=animation(s,.35);
          if(!a.glints)a.glints=[];
          a.glints[j]=time();
        }
      }
      q.power=.68*q.power+.32*bound(pressure);
      if(pressure>.08 && q.last-q.soundAt>.108) {
        q.soundAt=q.last;beep('cream');
      }
    });
  }
  function dropCap(s,q,p) {
    const placed=distance(p,bottoms[q.i])<=113;
    const enough=ready(s,q.i);
    const a=animation(s,.66);
    if(!a.lids)a.lids=[];
    if(!placed || !enough) {
      a.lids[q.i]={t:time(),back:true,from:p.slice()};
      note(!enough?'先给饼底的每个凹窝挤上果酱':'找一块轮廓相同的饼底');
      return;
    }
    s.closed|=1<<q.i;
    moveCount();
    beep('snap');
    a.lids[q.i]={t:time(),back:false,from:p.slice()};
    if(s.closed===7) {
      a.doneAt=time();
      animation(s,.86);
      solve();
    }
  }
  GAMES.jam={
    init:()=>({style:practice(),ink:practice(),fill:Array.from({length:6},()=>[0,0,0]),closed:0}),
    validate:validateJam,live,restore,
    guide(s) {
      const order=capLayouts[s.style].map(i=>['圆形','爱心','花朵'][i]).join('、');
      const filled=wells.some((_,i)=>!closed(s,i)&&ready(s,i));
      return [
        filled?'拖来右侧同形饼盖，轻轻合上':'在左边的凹窝里划动挤酱',
        names[s.ink]+'酱 · 滑慢点更厚，可点下方换口味',
        '一块饼有几个凹窝，就有几种搭配。按住饼底慢慢划过每个凹窝。看到凹窝冒起果酱，就能盖上同形的镂空饼盖。',
        '左边第一块横划过中心，第二块横划过两个凹窝，第三块沿三个凹窝画个尖顶。右侧从上到下是'+order+'，拖回对应饼底。'
      ];
    },
    down(s,p) {
      const jar=jars.findIndex(([x,y])=>abs(p[0]-x)<101 && abs(p[1]-y)<52);
      if(jar>=0)return {kind:'jar',i:jar};
      for(let i=0;i<3;i++) {
        if(closed(s,i))continue;
        if(distance(p,bottoms[i])<114)return {
          kind:'pipe',i,fill:s.fill.map(v=>v.slice()),amount:Array(6).fill(0),
          power:0,last:time(),soundAt:-1
        };
        if(distance(p,capAt(s,i))<114)return {kind:'lid',i};
      }
      return null;
    },
    tap:chooseJam,
    move(s,q,p) {
      if(q.kind==='pipe')squeezeJam(s,q,p);
    },
    up(s,q,p) {
      if(chooseJam(s,q,p))return;
      if(q.kind==='lid')return dropCap(s,q,p);
      const amount=q.amount.reduce((sum,n)=>sum+n,0);
      if(amount<3) {
        note(ready(s,q.i)?'果酱够了，来合上饼盖':'沿凹窝中间挤，慢慢来');
        return;
      }
      s.fill=q.fill;
      moveCount();
      if(ready(s,q.i))beep('tick');
    },
    draw:drawJam,tray
  };

  // Pin positions follow the lobes of a heart, a scallop shell and a blossom.
  // Sliding over the rubber rim breaks suction locally. A fully loosened jelly
  // can then be lifted from its centre, stretched and placed on any saucer.
  const cups=[[219,190],[501,190],[360,417]];
  const plates=[[151,658],[360,658],[569,658]];
  const lobes=[
    [-2.35,-.79,PI/2],
    [-2.59,-1.57,-.55,PI/2],
    Array.from({length:5},(_,i)=>-PI/2+i*TAU/5)
  ];
  const released=i=>(1<<lobes[i].length)-1;
  const outOfMold=(s,i)=>s.plates.includes(i);
  const loose=(s,i)=>s.loose[i]===released(i);
  function validateJelly(s,solved) {
    shape(s,['style','loose','plates']);
    const out={
      style:number(s.style,0,2),
      loose:list(s.loose,3,(v,i)=>number(v,0,released(i))),
      plates:list(s.plates,3,v=>number(v,-1,2))
    };
    const placed=out.plates.filter(v=>v>=0);
    requireState(new Set(placed).size===placed.length && placed.every(i=>loose(out,i)));
    requireState(solved===(placed.length===3));
    return out;
  }
  function jiggle(s,i,action) {
    const a=animation(s,1);
    if(!a.jiggles)a.jiggles=[];
    a.jiggles[i]={at:time(),...action};
  }
  function loosen(s,q,p) {
    const [cx,cy]=cups[q.i];
    walk(q,p,6,(x,y,d,speed)=>{
      const a=atan2(y-cy,x-cx);
      const gap=abs(80-hypot(y-cy,x-cx));
      const amount=bound(1-gap/87)*(.76+.24*bound(1-speed/1300));
      q.force=.66*q.force+.34*amount;
      q.angle=a;
      for(let j=0;j<lobes[q.i].length;j++) {
        const bit=1<<j;
        if(q.mask&bit)continue;
        const [u,v]=polar(lobes[q.i][j],79,cx,cy);
        if(hypot(x-u,y-v)>44)continue;
        q.rub[j]+=d;
        if(q.rub[j]<16)continue;
        q.mask|=bit;
        q.pops++;
        beep('pop');
        jiggle(s,q.i,{angle:lobes[q.i][j],power:.65});
      }
    });
  }
  function moveJelly(s,q,p) {
    const d=distance(p,q.start);
    if(!q.flying && d>=64) {
      q.flying=true;
      if(q.plate===-1)beep('squeeze');
    }
    q.tilt=bound((p[0]-q.prev[0])/48,-1,1);
    q.angle=atan2(p[1]-q.start[1],p[0]-q.start[0]);
  }
  function finishJelly(s,q,p) {
    const i=q.i;
    if(q.kind==='rub') {
      s.loose[i]=q.mask;
      if(q.pops) {
        moveCount(true,true,q.pops);
        if(loose(s,i))note('边缘松开了，从中心拖到空碟上');
      } else note('贴着软模边上的小圆点揉一揉');
      jiggle(s,i,{angle:q.angle,power:.87});
      return;
    }
    const slot=plates.findIndex(o=>distance(p,o)<108);
    if(slot<0 || !q.flying) {
      jiggle(s,i,{angle:q.angle,power:1,from:p.slice()});
      if(q.plate<0)note('托住果冻，放到下面的空碟子里');
      return;
    }
    const old=s.plates[slot];
    if(old>=0 && q.plate===-1) {
      jiggle(s,i,{angle:q.angle,power:1,from:p.slice()});
      note('这只碟子有果冻了，换一只空碟');
      return;
    }
    if(q.plate>=0) {
      s.plates[q.plate]=old;
      if(old>=0)jiggle(s,old,{angle:q.angle,power:.72,from:plates[slot]});
    }
    s.plates[slot]=i;
    jiggle(s,i,{angle:q.angle,power:1,from:p.slice()});
    beep('drip');
    moveCount();
    if(!s.plates.includes(-1))solve();
  }
  GAMES.jelly={
    init:()=>({style:practice(),loose:[0,0,0],plates:[-1,-1,-1]}),
    validate:validateJelly,live,restore,
    guide(s) {
      const pending=cups.some((_,i)=>loose(s,i)&&!outOfMold(s,i));
      return [
        pending?'托住果冻中心，拖到空碟上':'沿果冻边缘的圆点揉开软模',
        '已装盘 '+s.plates.filter(i=>i>=0).length+' / 3 · '+(pending?'碟子的顺序由你定':'顺着凸起的花瓣轻轻揉'),
        '模具会卡住爱心的两瓣和尖角、贝壳的扇缘、花朵的花瓣。沿亮点揉开，等果冻晃起来，就能托着中心脱模。',
        '围着每颗果冻的外沿各揉一圈，让亮点都消失。松手后，再从果冻中央往下拖到各自的空碟。'
      ];
    },
    down(s,p) {
      const plate=plates.findIndex(o=>distance(p,o)<95);
      if(plate>=0 && s.plates[plate]>=0)return {kind:'lift',i:s.plates[plate],plate,tilt:0};
      const i=cups.findIndex((o,k)=>distance(p,o)<125&&!outOfMold(s,k));
      if(i<0)return null;
      if(loose(s,i))return {kind:'lift',i,plate:-1,tilt:0};
      return {kind:'rub',i,mask:s.loose[i],rub:lobes[i].map(()=>0),
        pops:0,last:time(),force:0,angle:0};
    },
    move(s,q,p) {
      if(q.kind==='rub')loosen(s,q,p);
      else moveJelly(s,q,p);
    },
    up:finishJelly,draw:drawJelly
  };

  // All expensive grain, crumbs, fluting and patterned paper are baked once.
  // Shadows, deformation, jam portions and glaze remain live.
  const textures=new Map();
  function sprite(id,w,h,draw,scale=1.3) {
    if(!textures.has(id)) {
      const image=surface(round(w*scale),round(h*scale),(g,width,height)=>{
        g.scale(width/w,height/h);draw(g);
      });
      textures.set(id,image);
    }
    return textures.get(id);
  }
  function shadow(g,color,blur,dx,dy) {
    g.shadowColor=color;g.shadowBlur=blur;g.shadowOffsetX=dx;g.shadowOffsetY=dy;
  }
  function paintPath(g,p,c,line,width=1,rule='nonzero') {
    if(c){g.fillStyle=c;g.fill(p,rule);}
    if(line){g.lineWidth=width;g.strokeStyle=line;g.stroke(p);}
  }
  function curve(g,svg,c,line,width) {paintPath(g,new Path2D(svg),c,line,width);}
  function outline(points,path=new Path2D()) {
    points.forEach(([x,y],j)=>j?path.lineTo(x,y):path.moveTo(x,y));
    path.closePath();return path;
  }
  function radialPoints(n,fn) {
    return Array.from({length:n},(_,i)=>{
      const a=TAU*i/n-PI/2;
      return polar(a,fn(a+PI/2));
    });
  }
  function cubic(points,n=18) {
    const out=[];
    for(let i=1;i<points.length;i++) {
      const [x,y]=points[i-1].slice(-2);
      const [a,b,c,d,e,f]=points[i];
      for(let j=0;j<n;j++){
        const t=j/n,v=1-t;
        out.push([x*v**3+3*a*t*v*v+3*c*t*t*v+e*t**3,y*v**3+3*b*t*v*v+3*d*t*t*v+f*t**3]);
      }
    }
    return out;
  }
  function transform(pts,k=1,x=0,y=0) {
    return pts.map(([u,v])=>[u*k+x,v*k+y]);
  }
  const heart=cubic([[0,-51],[58,-137,146,-39,75,33],[51,54,16,84,0,97],
    [-16,84,-51,54,-75,33],[-146,-39,-58,-137,0,-51]],28);
  const dough=[
    radialPoints(162,t=>97+3.4*cos(18*t)),
    heart,
    radialPoints(144,t=>94+12*cos(6*t)-2.5*cos(12*t))
  ];
  const apertures=[radialPoints(96,t=>39+9*cos(6*t)),transform(heart,.257),
    radialPoints(80,t=>21+3.2*cos(5*t))];
  const jamColors=[
    ['#ff9782','#ea4140','#b70f28','#741029','#ffe0bb'],
    ['#ce9bfb','#8c4fbc','#562779','#2e153a','#ebd2ff'],
    ['#ffe593','#ffad1e','#ed6307','#9c3504','#fff4b8']
  ];
  function cavities(g,kind) {
    const path=outline(dough[kind]);
    for(const [x,y] of wells[kind])outline(transform(apertures[kind],1,x,y),path);
    return path;
  }
  function bake(g,k,top) {
    g.translate(130,126);
    const r=rngFrom(7789+14*k+(top?218:0));
    const surfacePath=top?cavities(g,k):outline(dough[k]);
    const toasted=lin(g,-100,-7,100,4,'#e69534','#b86423','#f4af48','#b96723','#6b3114');
    shadow(g,'#61260e71',9,4,8);
    for(let height=10;height>0;height-=2) {
      g.save();g.translate(0,height);
      paintPath(g,surfacePath,height===10?'#823e12':toasted,
        height===10?'#6f300ca3':'#f3b65a4a',1,'evenodd');
      g.restore();clearShade(g);
    }
    const edge=radial(g,-5,-9,116,'#fff0b5','#ffdb80','#f1b861','#df8d39','#a34c0f');
    paintPath(g,surfacePath,edge,lin(g,-70,-86,70,82,'#fff2bd','#ffc67a','#ba702c','#8c3f13'),4,'evenodd');
    g.save();g.clip(surfacePath,'evenodd');
    paintPath(g,outline(transform(dough[k],.94)),radial(g,-27,-42,132,'#ffecabcf','#ffd37c91','#f8b74768','#a554161b'));
    for(let j=0;j<800;j++) {
      const x=212*r()-106,y=208*r()-102,d=.6+r()**2*4;
      oval(g,x,y,d,d*(.35+.6*r()),j%3?'#9d4e1033':'#fff2b981',TAU*r());
    }
    for(let j=0;j<1290;j++) {
      const x=210*r()-105,y=210*r()-105,d=.18+r()**3*1.5;
      dot(g,x,y,d,'#8f410c85');dot(g,x+.6,y+.9,d*.85,'#fff7c28a');
    }
    paperGrain(g,-110,-110,220,220,.6);
    const press=outline(transform(dough[k],.84));
    paintPath(g,press,null,'#fff9c9bd',5);
    g.translate(0,-1.6);
    paintPath(g,press,null,'#9b4e21b3',3);
    g.translate(0,1.6);
    g.setLineDash([1.8,8.2]);g.lineCap='round';
    paintPath(g,outline(transform(dough[k],.91)),null,'#92481cbe',2.6);
    g.setLineDash([]);
    if(top) {
      for(const [x,y] of wells[k]) {
        paintPath(g,outline(transform(apertures[k],1.08,x,y)),null,'#ffc480',3);
        paintPath(g,outline(transform(apertures[k],1.03,x,y)),null,'#a05720',3);
      }
      // Unevenly sifted sugar leaves some toasted edges exposed.
      for(let i=0;i<3000;i++) {
        const x=r()*210-105,y=r()*210-105;
        if(.57+sin(x/23+y/31)*.21+cos(y/20)*.17<r())continue;
        dot(g,x,y,.4+1.45*r()**2,'#fffbf1c9');
      }
    } else {
      for(const [x,y,w] of wells[k]) {
        dot(g,x,y,w,radial(g,x+2,y+6,w*1.07,'#d6862a','#d68528','#a95619','#854517'));
        ring(g,x,y,w,'#ffdf90',2.8,.12,2.86);
        ring(g,x,y,w-1,'#803a0e',2,3.3,5.91);
        for(let j=0;j<100;j++){
          const [px,py]=polar(r()*TAU,sqrt(r())*w,x,y);
          dot(g,px,py,r()*1.5,j%2?'#77310156':'#fff1aba6');
        }
        g.setLineDash([6,6]);ring(g,x,y,w-8,'#fff1bfcc',2);g.setLineDash([]);
      }
    }
    g.restore();
  }
  function biscuit(g,k,top) {
    const image=sprite('pastry'+k+top,260,260,c=>bake(c,k,top),1.7);
    g.drawImage(image,-130,-126,260,260);
  }
  function glaze(g,x,y,r,doses,seed=0,shine=0) {
    const amount=total(doses);
    if(amount<=0 || r<.5)return;
    const n=doses.indexOf(max(...doses));
    const colors=jamColors[n];
    turn(g,x,y,r/50,0,()=>{
      const rng=rngFrom(604+seed);
      const p=outline(radialPoints(60,a=>48+1.2*sin(5*a+seed)+.9*cos(9*a+seed)));
      paintPath(g,p,radial(g,-5,-15,65,colors[0],colors[1],colors[1],colors[2],colors[3]),colors[3],1.35);
      g.clip(p);
      let a=-PI/2+.2*seed;
      for(let i=0;i<3;i++) {
        const angle=TAU*doses[i]/amount;
        if(i!==n && angle>0) {
          const arc=[];
          for(let j=0;j<=20;j++)arc.push(polar(a+(1-j/20)**1.6*2.8,2.75*j));
          for(let j=1;j<=20;j++)arc.push(polar(a+j/20*angle,55));
          for(let j=20;j>=0;j--)arc.push(polar(a+angle+(1-j/20)**1.6*2.8,2.75*j));
          paintPath(g,outline(arc),radial(g,-8,-14,63,...jamColors[i].slice(0,4)));
        }
        a+=angle;
      }
      for(let j=0;j<39;j++) {
        const [u,v]=polar(TAU*rng(),44*sqrt(rng())),h=rng()*2.2+.75;
        oval(g,u,v,h*1.4,h,j%3?'#82121937':'#fffde037',rng()*PI);
        if(j%6===1)oval(g,u,v,2.4,1.12,colors[4]+'ae',rng()*PI);
      }
      oval(g,-9,-20,31,12,lin(g,0,-36,0,-7,'#ffffffe0','#fff6f424'),-.32);
      oval(g,-19,-29,14,3.2,'#fffffff1',-.43);
      dot(g,-35,-16,4,'#fffde5ed');dot(g,6,-32,2.6,'#fffee6');
      ring(g,0,1,41,'#fffde878',2.4,.2,1.24);
      if(shine>.05) star(g,31,-23,14*shine,'#fffde9',4);
    });
  }
  function stack(g,k,fill,closedAmount,glints,t) {
    biscuit(g,k,false);
    const inLid=closedAmount>=0;
    const mix=inLid?bound(closedAmount):0;
    for(const [x,y,w,j] of wells[k]) {
      const dose=fill[j],mass=total(dose);
      if(!mass)continue;
      const r=w*(sqrt(mass/capacity)*.97+.1+mix*.47);
      g.save();g.clip(outline(dough[k]));
      glaze(g,x,y,r,dose,j,1-(t-(glints?.[j]??-1))/.35);
      g.restore();
      if(mass<minimum) {
        ring(g,x,y,w-6,'#fff8b9bf',2.5,-PI/2,-PI/2+TAU*mass/minimum);
      }
    }
    if(!inLid)return;
    const dose=wells[k].map(([, , ,j])=>fill[j]).reduce((big,v)=>total(big)>total(v)?big:v);
    const strength=bound((total(dose)-48)/67)*mix;
    const at=dough[k].filter((_,i)=>i%3===0);
    // Jam pressed out between the two biscuits follows the local baked edge.
    for(const [u,v] of at) {
      const r=4.5+5.5*strength;
      if(v>5)dot(g,u*.973,v*.979-1,r,jamColors[dose.indexOf(max(...dose))][2]);
    }
    const dy=-16+9*mix;
    turn(g,0,dy,1+.012*(1-mix),0,()=>{
      biscuit(g,k,true);
      for(const [x,y,w,j] of wells[k]) {
        g.save();
        g.clip(outline(transform(apertures[k],1,x,y)));
        const r=(k===0?45:k===1?27:23)*(.81+.3*total(fill[j])/capacity);
        glaze(g,x,y+3,r,fill[j],j);
        g.restore();
      }
    });
    if(strength>.1) {
      const [x,y]=dough[k][k===1?38:k===0?66:51];
      glaze(g,x,y+2,3+strength*7,dose,k+7);
    }
  }
  function paperTray(g) {
    shadow(g,'#521f047d',24,6,16);
    box(g,40,23,640,664,49,'#253335');
    clearShade(g);
    box(g,40,17,640,662,49,lin(g,42,25,690,661,'#536c73','#93aba7','#384e54','#536c70','#293738'),'#365453',2);
    box(g,46,23,628,650,44,null,'#fdfff079',3);
    box(g,58,35,604,626,37,'#273737','#1f2a29bf',5);
    const p=new Path2D('M72 58 Q169 31 294 49 T650 43 Q642 161 650 295 T656 652 Q557 645 378 659 T80 660 Q73 521 78 353 T72 58Z');
    shadow(g,'#2015038a',6,4,5);
    paintPath(g,p,lin(g,54,20,650,650,'#ffe5af','#fff2ce','#f6d89f','#fff1cc','#dfbb85'));
    clearShade(g);
    const rand=rngFrom(3107);
    g.save();g.clip(p);
    for(let k=0;k<61;k++) {
      const x=rand()*720,y=rand()*725;
      turn(g,x,y,1,rand()*TAU,()=>{
        poly(g,[[0,0],[126,3],[rand()*270,25],[148,7]],'#9f754623');
        poly(g,[[0,0],[126,3],[232,0],[140,8]],'#fff9ee4d');
      });
    }
    paperGrain(g,0,0,720,700,.52);
    g.restore();
    curve(g,'M71 117 L72 58 L142 45 Q101 62 71 117','#ffefc9','#d9be8a',1.25);
    curve(g,'M574 648 Q627 632 654 564 L656 652Z','#ebcd97','#cda672',1.25);
    for(let i=0;i<100;i++) {
      const x=95+rand()*531,y=53+rand()*602;
      const r=.2+rand()**3*3;
      dot(g,x+1.3,y+2,r,'#49300939');
      dot(g,x,y,r,i%4?'#d18b39':'#a95f22');
      dot(g,x-.5,y-1,r*.58,'#ffdb90');
    }
  }
  function jarButtons(g,s,q) {
    jars.forEach(([x,y],i)=>{
      turn(g,x,y+(q?.kind==='jar'&&q.i===i?3:0),1,0,()=>{
        const selected=s.ink===i;
        shadow(g,'#512f1261',10,1,4);
        box(g,-93,-37,186,74,36,selected?'#216453':'#fff6e2');
        clearShade(g);
        if(selected)box(g,-88,-32,176,64,32,null,'#cae8ce79',1.4);
        dot(g,-52,0,32,'#4e6e67');dot(g,-52,-2,30,'#d9e5d4');
        glaze(g,-52,-2,26,[0,1,2].map(j=>i===j?1:0),i);
        ring(g,-52,-2,27,'#fffde6',2,PI*.9,PI*1.67);
        textAt(g,names[i],24,0,26,selected?'#fff6de':'#314e45',720);
        if(selected)poly(g,[[59,0],[64,5],[75,-8]],'#fff5b6',3);
      });
    });
  }
  function sachet(g,p,pressure,i) {
    turn(g,p[0],p[1],.78,p[1]<149?1.14:.68,()=>{
      const c=jamColors[i];
      const w=1-.18*pressure;
      const d='M-24 -37 L-51 -67 Q-42 -118 -53 -195 L51 -195 Q42 -113 51 -66 L23 -37Z';
      shadow(g,'#732a147d',13,4,6);
      curve(g,'M-8 0 L-16 -40 L16 -40 L8 0Z',lin(g,-16,0,16,0,'#b08350','#faf1d7','#fffdf3','#bd8753'));
      g.scale(w,1);curve(g,d,'#f7eecf');clearShade(g);
      curve(g,d,lin(g,-50,-120,50,-120,c[3],c[1],c[0],c[1],c[2],c[3]),'#fffbebbe',2.6);
      box(g,-55,-200,110,17,1,lin(g,0,-202,0,-180,'#efe9d4','#dbc2a2','#fff9dc'));
      for(let x=-50;x<=50;x+=6)poly(g,[[x,-197],[x,-185]],'#a986657d',1.5);
      curve(g,'M-17 -58 L-38 -83 L-40 -177 L-23 -139Z','#fff5ee71');
      curve(g,'M15 -50 L34 -90 L22 -169 L29 -113Z','#fff4ed7d');
      box(g,-50,-139,100,54,5,'#fff7e4');
      textAt(g,names[i],0,-112,26,c[2],800);
      box(g,-23,-46,46,18,5,lin(g,-23,-25,24,-25,'#81553c','#f7d5b0','#fffdf5','#d49950'));
      dot(g,0,0,6+pressure*4,c[2]);
    });
  }
  function drawJam(g,s,q) {
    const a=animation(s),t=time();
    const complete=s.closed===7;
    const centered=!complete?0:reduced || a.doneAt==null?1:easeIn((t-a.doneAt-.2)/.58);
    g.drawImage(sprite('paper',720,702,paperTray),0,0,720,715);
    if(centered) {
      g.save();g.globalAlpha=centered;
      sprig(g,168,193,-.52);sprig(g,548,550,2.59);
      silver(g,164,404,.09);silver(g,555,302,-.1,true);
      g.restore();
    }
    const fill=q?.kind==='pipe'?q.fill:s.fill;
    for(let k=0;k<3;k++) {
      const [x,y]=bottoms[k],cap=capAt(s,k);
      const placed=closed(s,k),drag=q?.kind==='lid' && q.i===k;
      const step=a.lids?.[k],age=t-(step?.t??-1);
      const landing=step && !step.back && !reduced?easeIn(age/.28):1;
      turn(g,x+166*centered,y,.95,centered*[-.17,.12,-.13][k],()=>{
        stack(g,k,fill,placed?landing:-1,a.glints,t);
        if(!placed && drag && ready(s,k)) {
          paintPath(g,outline(transform(dough[k],1.07)),null,'#24705ea8',5);
        }
      });
      if(placed)continue;
      if(!drag) {
        const f=step?.back && !reduced?easeIn(age/.24):1;
        const seat=f===1?cap:cap.map((v,i)=>lerp(step.from[i],v,f));
        turn(g,...seat,.95,0,()=>biscuit(g,k,true));
      }
    }
    if(q?.kind==='lid') {
      const t=1.04+.02*bound(distance(q.pos,bottoms[q.i])/200);
      turn(g,...q.pos,t,bound((q.pos[0]-q.start[0])/2000,-.12,.12),()=>{
        shadow(g,'#51210682',22,4,19);
        biscuit(g,q.i,true);
      });
    }
    if(!complete)jarButtons(g,s,q);
    if(q?.kind==='pipe')sachet(g,q.pos,q.power,s.ink);
  }
  const shell=cubic([[0,-99],[18,-107,31,-97,36,-90],[57,-98,75,-81,73,-70],
    [95,-73,106,-56,98,-40],[116,-22,103,-4,86,11],[64,32,42,60,32,70],
    [48,91,23,98,0,86],[-23,98,-48,91,-32,70],[-42,60,-64,32,-86,11],
    [-103,-4,-116,-22,-98,-40],[-106,-56,-95,-73,-73,-70],
    [-75,-81,-57,-98,-36,-90],[-31,-97,-18,-107,0,-99]],9);
  const blossom=radialPoints(125,a=>91+16*cos(5*a)-5*cos(10*a));
  const shapes=[heart,shell,blossom];
  const fruitColors=[
    ['#ffdcc4','#ff8d77','#ed4252','#bc1a49','#770f2e','#ffd4b5'],
    ['#fff8c5','#ffda47','#ffaa18','#df6412','#95410c','#fff396'],
    ['#efffb2','#b9e962','#83c03b','#419954','#206454','#eff78e']
  ];
  function silicone(g) {
    const rim=new Path2D('M117 38 Q360 20 603 38 Q657 42 657 110 L657 306 C657 366 532 416 476 503 Q447 557 360 557 Q273 557 244 503 C188 416 63 366 63 306 L63 110 Q63 42 117 38Z');
    shadow(g,'#2f24088c',18,5,15);
    paintPath(g,rim,'#1c5d58');
    clearShade(g);
    g.save();g.translate(0,-8);
    paintPath(g,rim,lin(g,125,37,488,536,'#90d6c4','#74bcac','#61ae9b','#4c917e'),
      lin(g,67,155,658,297,'#a7e5db','#7ec4ad','#438b78'),9);
    g.save();g.clip(rim);
    paperGrain(g,55,22,615,535,.22);
    const r=rngFrom(219);
    for(let j=0;j<2600;j++)dot(g,65+r()*590,30+r()*530,.1+r()*1.12,j%3?'#ecfff42d':'#03383121');
    g.restore();
    g.save();g.translate(360,299);g.scale(.966,.961);g.translate(-360,-299);
    paintPath(g,rim,null,'#256e6771',3.8);
    g.translate(0,2);
    paintPath(g,rim,null,'#c9ffeb8f',2);
    g.restore();
    for(const [x,y,a] of [[143,358,.64],[577,358,-.64]]) {
      turn(g,x,y,1,a,()=>{
        for(let j=-3;j<=3;j++){
          const u=j*12;
          box(g,u,-23,6,44,3,'#34695768');
          box(g,u+1,-20,5,42,3,'#c9f8de8e');
        }
      });
    }
    g.restore();
  }
  function cavity(g,i,pose) {
    const pts=compressed(i,pose);
    const mold=outline(transform(pts,1.14));
    shadow(g,'#19574a87',6,3,7);
    paintPath(g,mold,'#63ac94');
    clearShade(g);
    paintPath(g,mold,lin(g,-104,-103,94,112,'#468f7e','#7fceb8','#81c5aa','#609d85'),
      lin(g,-68,-98,51,112,'#c5fae2','#8ed6bf','#44a187','#1d736a'),7);
    const cell=outline(transform(pts,1.04));
    paintPath(g,cell,radial(g,12,49,177,'#85cdb6','#529e95','#357773','#173f46'),
      lin(g,0,-88,0,102,'#235856','#337565','#95ddc0','#c1f1d5'),4.4);
    paintPath(g,outline(transform(pts,.77,3,7)),null,'#134c4c50',3);
    paintPath(g,outline(transform(pts,.77,3,10)),null,'#c4ffdf6e',3);
    paintPath(g,outline(transform(pts,.27,0,4)),null,'#2559536e',3.2);
    paintPath(g,outline(transform(pts,.27,0,7)),null,'#c9fed291',2);
  }
  function dessertDish(g,index) {
    const tint=['#306e66','#a5533a','#39658b'][index];
    shadow(g,'#4729067d',11,3,8);
    dot(g,0,4,96,'#997553');clearShade(g);
    dot(g,0,0,97,lin(g,-68,-73,68,74,'#fffcf0','#e7d7b6','#fffef2','#ddcbac'));
    ring(g,0,0,93,tint,3);
    ring(g,0,0,78,tint,1.55);
    for(let j=0;j<26;j++) {
      const [x,y]=polar(TAU*j/26,85);
      if(j%2===0)dot(g,x,y,2.3,'#cc964b');
      else oval(g,x,y,2.6,4.9,tint,TAU*j/26-.29);
    }
    dot(g,0,0,75,lin(g,-63,-54,0,78,'#ccb089','#eadcbf','#fffbed','#fffdeb'));
    ring(g,0,0,72,'#ffffff96',2,.44,2.4);
    ring(g,0,0,24,'#bb986d60',2);
    for(let j=0;j<6;j++){
      const [x,y]=polar(j*TAU/6,14);
      oval(g,x,y,7,3,tint+'5e',j*TAU/6);
    }
    dot(g,0,0,5,'#d4a15d91');
  }
  function fruitSlice(g,fruit,k) {
    turn(g,0,0,k,-.24,()=>{
      const c=fruitColors[fruit];
      g.globalAlpha=.83;
      if(fruit===0) {
        const berry='M0 -34 C33 -49 46 -14 24 18 Q6 45 -4 42 C-37 16 -56 -46 0 -34Z';
        curve(g,berry,radial(g,-8,-9,43,'#fffcc2','#ffb98d','#e73032','#ff6754'),'#cf1b34',3);
        curve(g,'M-20 -22 Q-15 -30 1 -18 Q20 -29 20 -21 Q15 4 -1 20Z','#fff1cba1');
        for(let j=0;j<13;j++){
          const [x,y]=polar(j*TAU/13,30);
          oval(g,x*.89,y,1.8,3.1,'#ffdda4',j*TAU/13);
        }
      }else{
        dot(g,0,0,45,radial(g,-6,-7,50,c[0],c[1],c[2],c[3]));
        ring(g,0,0,40,fruit===1?'#fff3b9':'#c8ea71',5);
        const n=fruit===1?8:23;
        for(let j=0;j<n;j++) {
          const a=j*TAU/n;
          poly(g,[polar(a,8),polar(a,40)],fruit===1?'#fff2ae':'#ebffba98',fruit===1?2.5:1.6);
          if(fruit===2) {
            const [x,y]=polar(a+.09,18+sin(3*j)*2);
            oval(g,x,y,2.9,1.5,'#3b5e23',a);
          }
        }
        dot(g,0,0,fruit===1?7:13,c[0]);
      }
    });
  }
  // Orthogonal bulging preserves volume under a fingertip. A Gaussian contact
  // patch keeps the other lobes in place until their own edges are rubbed.
  function compressed(i,pose) {
    if(!pose)return shapes[i];
    const {angle,pressure,wave}=pose,dx=cos(angle),dy=sin(angle);
    return shapes[i].map(([x,y])=>{
      const axis=x*dx+y*dy,lateral=y*dx-x*dy;
      const patch=exp(-lateral*lateral/1800)*easeIn((axis+2)/82);
      const u=axis*(1+wave-.065*pressure)-patch*pressure*34;
      const v=lateral*(1-.81*wave+.086*pressure)+wave*axis*.52;
      return [u*dx-v*dy,v*dx+u*dy];
    });
  }
  function jellyBody(g,k,color,pose) {
    const pts=compressed(k,pose),c=fruitColors[color];
    const base=outline(transform(pts,.954,0,7));
    const wall=outline(pts);
    const top=outline(transform(pts,.85,0,-13));
    shadow(g,'#3a291082',12,4,8);
    paintPath(g,base,c[4]);
    clearShade(g);
    paintPath(g,base,lin(g,-81,-90,66,73,c[1],c[3],c[4],c[3],c[1]),c[3],3);
    paintPath(g,wall,lin(g,-85,21,86,-12,c[3],c[1],c[2],c[3],c[1],c[3],c[4]),c[3],2.8);
    g.save();g.clip(wall);
    for(let j=0;j<pts.length;j+=3) {
      const p=pts[j],v=pts[(j+3)%pts.length],shine=.4+.6*cos(j*.5);
      const plane=[p,v,[v[0]*.79,v[1]*.79-13],[p[0]*.79,p[1]*.79-13]];
      poly(g,plane,shine>.48?c[0]+'44':c[4]+'33');
    }
    paintPath(g,outline(transform(pts,.97)),null,c[0]+'b8',4);
    paintPath(g,outline(transform(pts,.93)),null,c[1]+'c4',2.5);
    g.restore();
    paintPath(g,top,radial(g,-24,-41,137,c[0],c[1],c[2],c[3]),c[4]+'76',2.5);
    g.save();g.clip(top);
    if(k===1){
      for(let j=0;j<9;j++){
        const angle=-2.25+j*.17;
        const end=polar(angle,174,0,68);
        poly(g,[[0,68],end],c[3]+'65',10);
        poly(g,[[1,68],[end[0]+5,end[1]]],c[0]+'99',4);
      }
    }else if(k===2) {
      for(let j=0;j<5;j++){
        const a=j*TAU/5-PI/2,[x,y]=polar(a,56,0,-13);
        oval(g,x,y,32,18,c[1]+'a9',a);
        oval(g,x+2,y-4,23,11,c[0]+'69',a);
      }
    }
    const rng=rngFrom(481+k*10+color);
    const lean=pose?pose.wave*24:0;
    turn(g,k===0?-19+lean:lean,k===1?-35:-12,1,0,()=>fruitSlice(g,color,k===0?.76:.82));
    for(let j=0;j<56;j++){
      const [x,y]=polar(rng()*TAU,86*sqrt(rng()),0,-9);
      const r=.8+rng()**3*3;
      dot(g,x,y,r,c[4]+'71');ring(g,x,y,r,c[0]+'af',.84,.2,2.99);
      dot(g,x-r*.25,y-r*.29,r*.64,'#fffcdfc0');
    }
    g.fillStyle=radial(g,8,-4,106,c[1]+'30',c[2]+'55',c[2]+'76',c[3]+'91');
    g.fillRect(-125,-135,250,260);
    oval(g,-28+lean,-62,70,30,lin(g,-28,-85,-9,-30,'#ffffff8e','#fffdfa42','#fffcec04'),-.25);
    g.restore();
    paintPath(g,outline(transform(pts,.81,0,-14)),null,
      lin(g,-77,-85,45,84,'#fffdf1dc',c[0]+'6d',c[3]+'80',c[0]+'a0'),3.4);
    // The broken specular band travels over the pressed surface.
    const shines=[0,.1,.46,.72,.80,.915];
    for(let j=0;j<shines.length;j++){
      const start=floor(shines[j]*pts.length);
      const size=[4,7,5,3,9,4][j];
      const stroke=transform(pts.slice(start,start+size),.753,-2,-15);
      poly(g,stroke,j<3?'#fffee4b0':'#fffffff0',j%2?5:2.6);
    }
    const pt=pts[floor(.765*pts.length)];
    oval(g,pt[0]*.71,pt[1]*.71-14,4,2.45,'#fffde9',-.2);
  }
  function gel(g,i,color,pose) {
    if(pose) { jellyBody(g,i,color,pose);return; }
    const cached=sprite('gel'+i+color,264,264,t=>{
      t.translate(132,132);jellyBody(t,i,color);
    },1.4);
    g.drawImage(cached,-132,-132,264,264);
  }
  function suctionDots(g,i,mask,q) {
    const points=lobes[i];
    for(let j=0;j<points.length;j++){
      if(mask&(1<<j))continue;
      const a=points[j];
      const [x,y]=polar(a,79);
      const pressed=q?bound(q.rub[j]/16):0;
      turn(g,x,y,1-pressed*.29,a,()=>{
        shadow(g,'#25301581',5,1,2);
        dot(g,0,0,16,'#fffbe4');
        clearShade(g);
        dot(g,0,0,11,radial(g,-3,-5,14,'#92efc6','#32907d','#17463e'));
        oval(g,-3,-5,5,2.3,'#ffffffed',-.3);
      });
    }
  }
  function demold(g,s,i,q) {
    const [x,y]=cups[i],color=(s.style+i)%3;
    const length=distance(q.pos,q.start),drift=easeIn(length/70);
    const start=q.plate<0?cups[i]:plates[q.plate];
    const [u,v]=q.pos.map((value,k)=>lerp(start[k],value,drift));
    const size=q.plate<0?1-.22*easeIn(length/263):.78;
    if(q.plate<0 && length>18 && length<133 && !reduced) {
      const c=fruitColors[color],ratio=bound(length/133);
      turn(g,x,y,1,q.angle,()=>{
        const span=hypot(u-x,v-y),w=44*(1-ratio)+4;
        const p=new Path2D();
        p.moveTo(0,-w);
        p.quadraticCurveTo(span*.53,0,span,-2*w);
        p.lineTo(span,2*w);
        p.quadraticCurveTo(span*.5,0,0,w);
        p.closePath();
        paintPath(g,p,lin(g,0,-w,0,w,c[1],c[2],c[3]),c[0],2);
      });
    }
    const wave=sin(bound(length/134)*PI)*.18;
    turn(g,u,v-7,size,.15*q.tilt,()=>{
      gel(g,i,color,{pressure:0,angle:q.angle||0,wave});
    });
  }
  function drawJelly(g,s,q) {
    const a=animation(s),t=time(),grip=q?.kind==='lift'?q.i:-1;
    g.drawImage(sprite('molds',720,583,silicone),0,0,720,583);
    cups.forEach(([x,y],i)=>{
      const w=a.jiggles?.[i],age=t-(w?.at??-1);
      const squash=q?.i===i && q.kind==='rub';
      const stretch=q?.i===i && q.kind==='lift' && q.plate<0 && distance(q.pos,q.start)<125;
      const rebound=age<.77 && !reduced && !outOfMold(s,i);
      if(squash || stretch || rebound) {
        const pressure=squash?q.force*.65:stretch?sin(distance(q.pos,q.start)*PI/125)*.44:0;
        const wave=rebound?cos(age*22)*exp(-6*age)*.09:0;
        turn(g,x,y,1,0,()=>cavity(g,i,{angle:(squash||stretch?q.angle:w.angle)||0,pressure,wave}));
      } else {
        const form=sprite('form'+i,276,276,t=>{
          t.translate(138,138);cavity(t,i);
        });
        g.drawImage(form,x-138,y-138,276,276);
      }
    });
    plates.forEach(([x,y],j)=>{
      const plate=sprite('dish'+j,218,224,time=>{
        time.translate(109,106);dessertDish(time,j);
      },1.5);
      g.drawImage(plate,x-109,y-106,218,224);
      if(grip!==-1 && s.plates[j]<0 && distance(q.pos,[x,y])<110)ring(g,x,y,96,'#ffef8d',6);
    });
    for(let i=0;i<3;i++) {
      if(grip===i)continue;
      const slot=s.plates.indexOf(i);
      const center=slot<0?cups[i]:plates[slot],color=(i+s.style)%3;
      const w=a.jiggles?.[i],age=t-(w?.at??-1),bounce=w&&!reduced&&age<.97;
      const progress=w?.from&&bounce?easeIn(age/.24):1;
      const x=progress===1?center[0]:lerp(w.from[0],center[0],progress);
      const y=progress===1?center[1]:lerp(w.from[1],center[1],progress)-sin(progress*PI)*18;
      const pressed=q?.kind==='rub' && q.i===i;
      const wave=bounce?cos(age*25)*exp(-5.8*age)*w.power*.19:0;
      const pressure=pressed?q.force:0;
      const pose=pressed||bounce?{angle:pressed?q.angle:w.angle,pressure,wave}:null;
      turn(g,x,y,slot<0?1:.718,.21*wave,()=>{
        gel(g,i,color,pose);
        if(slot>=0)return;
        const mask=pressed?q.mask:s.loose[i];
        suctionDots(g,i,mask,pressed?q:null);
        if(mask===released(i)) {
          dot(g,0,-7,21,'#15443cc7');arrow(g,[0,-18],[0,3],'#fffde5',4,8);
        }
      });
    }
    if(grip!==-1)demold(g,s,grip,q);
  }
  // The serving platter is reconstructed from validated quantities and the
  // player's actual icing paths. Saved games never need a thumbnail bitmap.
  function silver(g,x,y,angle,fork=false) {
    turn(g,x,y,1,angle,()=>{
      const metal=lin(g,-14,-20,12,-20,'#584033','#f8f3d3','#b5aa93','#fffbea','#7e725d','#524c3b');
      shadow(g,'#34240e60',6,3,5);
      curve(g,'M-6 -46 Q-4 28 -12 89 Q-15 113 0 113 Q15 113 12 89 Q5 27 6 -46Z',metal);
      clearShade(g);
      curve(g,'M-3 7 Q-4 58 -7 95 Q-6 107 0 108',null,'#fffcd6ae',1.5);
      if(fork) {
        curve(g,'M-4 -30 Q-26 -46 -21 -69 L-19 -104 L-15 -104 L-15 -65 L-10 -65 L-8 -104 L-5 -104 L-3 -65 L3 -65 L5 -104 L8 -104 L10 -65 L15 -65 L16 -104 L19 -104 L21 -69 Q25 -45 4 -30Z',
          lin(g,-20,0,22,0,'#5d4f40','#efeed8','#9c927e','#fffbea','#797362'),'#77634d',1);
      } else {
        oval(g,0,-73,26,40,metal);
        oval(g,0,-74,23,36,lin(g,-18,-84,18,-62,'#645944','#998f73','#ebe5cb','#fffbe6','#9f866b'));
        oval(g,-11,-92,3,9,'#ffffedbb',.35);
      }
    });
  }
  function sprig(g,x,y,angle) {
    turn(g,x,y,1,angle,()=>{
      shadow(g,'#4c2e1260',5,2,3);
      for(const a of [-.74,.07,.92]) {
        turn(g,0,0,.93,a,()=>{
          curve(g,'M0 0 Q-36 -21 1 -63 Q35 -16 0 0Z',
            lin(g,-14,-35,16,-35,'#325835','#6c984b','#99b456','#457038'));
          clearShade(g);
          poly(g,[[0,0],[0,-57]],'#d4db77de',1.4);
          for(let j=0;j<4;j++)for(const dir of [-1,1])
            poly(g,[[0,-9-j*9],[dir*(12-j),-20-j*9]],'#d4db775e',1.4);
        });
      }
      for(const [x,y] of [[-9,-7],[8,-2],[-6,9]]) {
        dot(g,x,y,10,radial(g,x-3,y-4,12,'#9d9bbb','#565882','#1f3253','#20223d'));
        clearShade(g);
        star(g,x,y-3,4,'#1d283f');
        dot(g,x-4.5,y-3.8,1.3,'#e1e0e691');
      }
    });
  }
  function porcelain(g) {
    shadow(g,'#4c260685',20,6,13);
    box(g,37,24,646,758,99,'#325346');
    clearShade(g);
    box(g,37,16,646,758,99,lin(g,160,49,444,757,'#e5efdf','#82aa94','#9dbba9','#677e70'));
    box(g,42,21,636,748,96,null,lin(g,56,72,680,748,'#af7225','#ffdf93','#a97631','#fcd686'),5);
    box(g,51,30,618,730,88,lin(g,125,90,681,731,'#1a594f','#478373','#a7c8b6','#eff8dd'));
    box(g,61,40,598,710,78,lin(g,139,91,617,721,'#66a08a','#84b6a0','#6da18b'),'#dfc27f',2.8);
    const border=new Path2D();
    border.roundRect(63,42,594,706,76);
    g.save();g.clip(border);
    for(const sign of [-1,1]) {
      turn(g,360,405,1,sign*PI/4,()=>{
        for(let k=-20;k<21;k++){
          poly(g,[[k*28,-560],[k*28,560]],'#e5f4d612',1.4);
          poly(g,[[k*28+1.6,-560],[k*28+1.6,560]],'#13412f12',1.7);
        }
      });
    }
    paperGrain(g,0,0,720,810,.4);
    g.restore();
  }
  function infusion(g,x,y,k) {
    turn(g,x,y,k,0,()=>{
      const porcelain=lin(g,-118,-94,92,103,'#faf6e6','#f4deab','#fff8e9','#eecc89');
      shadow(g,'#3e1c138a',12,3,9);
      dot(g,0,0,110,porcelain);clearShade(g);
      ring(g,0,0,105,'#96681e',2.5);ring(g,0,0,99,'#4d8573',2);
      curve(g,'M66 -38 C148 -74 153 45 69 26',null,'#916f46',22);
      curve(g,'M66 -41 C148 -77 153 42 69 23',null,'#fffadd',18);
      shadow(g,'#633317a1',9,4,5);dot(g,0,-5,81,porcelain);clearShade(g);
      ring(g,0,-5,78,'#d89a41',2);
      dot(g,0,-5,72,radial(g,-24,-40,103,'#ffb629','#e58110','#984316','#5e230c'));
      ring(g,0,-5,68,'#ffe191bf',3,PI*.24,PI*.89);
      ring(g,0,-5,64,'#ffecb59f',3,3.64,4.96);
      turn(g,21,-2,.8,.4,()=>fruitSlice(g,1,1));
      oval(g,-27,-42,25,7,'#fffadd7a',-.48);
      const rand=rngFrom(2836);
      for(let j=0;j<42;j++) {
        const [x,y]=polar(rand()*TAU,62+rand()*6,0,-5);
        ring(g,x,y,.6+rand()*1.5,'#ffebadb8',.8);
      }
    });
  }
  function tray(g,{jam=null,jelly=null,frost=null}={}) {
    if(!jam && !jelly && frost) {
      GAMES.frost.portrait(g,frost);
      return;
    }
    g.save();
    g.drawImage(sprite('porcelain',720,810,porcelain),0,0,720,810);
    const pair=jam&&jelly;
    const middle=frost||pair||(!jam&&!jelly);
    const oneCourse=frost&&!pair;
    if(middle) {
      if(frost) {
        turn(g,360,oneCourse?303:405,oneCourse?.771:.625,0,()=>{
          shadow(g,'#48220a86',16,4,8);
          dot(g,0,0,300,'#956039');clearShade(g);
          g.beginPath();g.arc(0,0,301,0,TAU);g.clip();
          g.translate(-360,-401);GAMES.frost.portrait(g,frost);
        });
      } else {
        infusion(g,360,405,1.14);
      }
      silver(g,frost?oneCourse?88:110:179,oneCourse?311:403,-.042);
      silver(g,frost?oneCourse?632:610:542,oneCourse?311:403,.069,true);
    } else infusion(g,504,577,1.12);
    if(jam) {
      const spots=oneCourse?[[151,614],[360,662],[569,614]]:middle?
        [[152,193],[360,128],[568,193]]:[[200,240],[485,253],[228,553]];
      spots.forEach(([x,y],i)=>{
        turn(g,x,y,middle?.824:1.28,[-.27,.1,.29][i],()=>{
          stack(g,i,jam.fill,1,null,0);
        });
      });
    }
    if(jelly){
      const spots=middle?[[151,622],[360,672],[569,622]]:[[217,252],[501,243],[216,545]];
      spots.forEach(([x,y],j)=>{
        const i=jelly.plates[j];
        turn(g,x,y,middle?.785:1.21,0,()=>{
          dessertDish(g,j);
          if(i>=0)turn(g,0,0,.72,0,()=>gel(g,i,(i+jelly.style)%3));
        });
      });
    }
    sprig(g,213,84,-2.06);
    sprig(g,493,712,.84);
    g.restore();
  }
})();
