// Canvas primitives. All coordinates are in logical artboard units.
const $=id=>document.getElementById(id);
const {abs,cos,sin,atan2,sqrt,PI,hypot,min,max,round,floor,exp,pow}=Math,TAU=PI*2;
const clamp=(x,minV=0,maxV=1)=>min(maxV,max(minV,x));
const ease=t=>clamp(t)**2*(3-2*clamp(t));
const lerp=(x,y,t)=>x+(y-x)*t;
const dist=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]);
const mod=(i,n)=>((i%n)+n)%n;
const rngFrom=s=>()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
const zero=n=>String(n).padStart(2,'0');
let reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const icon=id=>'<svg aria-hidden="true"><use href="#i-'+id+'"/></svg>';
const CREAM='#fff1c2',GOLD='#ffcf63',WHITE='#fff8df',INK='#233d36',CORAL='#d75c3a',MINT='#81d6b5';
function surface(w,h,fn){
  const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);return c
}
function lin(g,x,y,u,v,...stops){
  const s=g.createLinearGradient(x,y,u,v);stops.forEach((col,i)=>s.addColorStop(i/(stops.length-1),col));return s
}
function radial(g,x,y,r,...stops){
  const s=g.createRadialGradient(x,y,0,x,y,r);stops.forEach((col,i)=>s.addColorStop(i/(stops.length-1),col));return s
}
function box(g,x,y,w,h,r,c,stroke=null,sw=2){
  g.beginPath();g.roundRect(x,y,w,h,r);
  if(c){g.fillStyle=c;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=sw;g.stroke()}
}
function oval(g,x,y,w,h,c,a=0){
  g.fillStyle=c;g.beginPath();g.ellipse(x,y,max(0,w),max(0,h),a,0,TAU);g.fill()
}
function dot(g,x,y,r,c){oval(g,x,y,r,r,c)}
function ring(g,x,y,r,c,w=2,a=0,b=TAU){
  g.beginPath();g.arc(x,y,r,a,b);g.lineWidth=w;g.strokeStyle=c;g.lineCap='round';g.stroke()
}
function poly(g,pts,color,w=0,closed=false){
  if(!pts.length)return;
  g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
  if(closed||!w)g.closePath();
  if(!w){g.fillStyle=color;g.fill()}else{g.strokeStyle=color;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.stroke()}
}
function textAt(g,s,x,y,size=22,c=WHITE,weight=700,align='center',maxWidth=690){
  g.save();g.fillStyle=c;g.font=weight+' '+size+'px "Trebuchet MS","PingFang SC","Microsoft Yahei",sans-serif';g.textAlign=align;g.textBaseline='middle';g.fillText(s,x,y,maxWidth);g.restore()
}
function turn(g,x,y,sz,a,fn){
  g.save();g.translate(x,y);g.rotate(a);g.scale(sz,sz);fn();g.restore()
}
function shade(g,alpha=.26,d=7,blur=12,dx=1){g.shadowColor='rgba(21,23,15,'+alpha+')';g.shadowOffsetX=dx;g.shadowOffsetY=d;g.shadowBlur=blur}
function clearShade(g){g.shadowColor='transparent';g.shadowOffsetX=g.shadowOffsetY=g.shadowBlur=0}
function star(g,x,y,r,c=GOLD,n=5,a=-PI/2){
  poly(g,Array.from({length:n*2},(_,i)=>[x+cos(a+i*PI/n)*r*(i%2?.44:1),y+sin(a+i*PI/n)*r*(i%2?.44:1)]),c)
}
function flecks(g,w,h,strength=12,seed=143){
  const source=g.getImageData(0,0,w,h),d=source.data,rng=rngFrom(seed);
  for(let i=0;i<d.length;i+=4)if(d[i+3]){
    const n=(rng()+rng()-1)*strength;
    d[i]+=n;d[i+1]+=n;d[i+2]+=n
  }
  g.putImageData(source,0,0)
}
const grainTile=surface(240,240,(g,w,h)=>{
  g.fillStyle='#888';g.fillRect(0,0,w,h);flecks(g,w,h,71)
});
document.documentElement.style.setProperty('--grain','url('+grainTile.toDataURL()+')');
function paperGrain(g,x,y,w,h,opacity=.06){
  g.save();g.globalAlpha=opacity;g.globalCompositeOperation='soft-light';g.fillStyle=g.createPattern(grainTile,'repeat');g.fillRect(x,y,w,h);g.restore()
}
function arrow(g,from,to,color=WHITE,sw=5,l=12){
  poly(g,[from,to],color,sw);
  turn(g,...to,1,atan2(to[1]-from[1],to[0]-from[0]),()=>poly(g,[[-l,-l*.67],[0,0],[-l,l*.67]],color,sw))
}
function gearArt(g,x,y,r,n=14,a=0,light='#ffdd85',dark='#a3612d',hole=true){
  turn(g,x,y,1,a,()=>{
    const pts=[];for(let i=0;i<n;i++)for(const [f,s] of [[0,.805],[.13,.988],[.51,.988],[.65,.805]]){
      const t=TAU*(i+f)/n;pts.push([r*s*cos(t),r*s*sin(t)])
    }
    poly(g,pts,dark,3,true);
    poly(g,pts,lin(g,0,-r,0,r,light,dark));ring(g,0,0,.675*r,light,max(2,r*.058));
    if(hole){dot(g,0,0,r*.27,dark);dot(g,0,0,r*.17,'#224844')}
  })
}
function fish(g,x,y,s,body='#e98250'){
  turn(g,x,y,s,0,()=>{
    poly(g,[[-26,-1],[-60,-32],[-53,0],[-60,29]],body);
    oval(g,3,0,42,26,body);poly(g,[[-22,-20],[-4,-39],[12,-21]],'#dc673e');
    oval(g,20,1,16,21,'#ffe1a2');dot(g,23,-5,5,INK);
    for(let i=0;i<3;i++)ring(g,-8-i*7,0,9,CREAM,2,-1.14,1.14)
  })
}
function sail(g,x,y,s){
  turn(g,x,y,s,0,()=>{
    poly(g,[[-53,-10],[-29,26],[29,26],[55,-9],[1,5]],'#fff0c0');
    poly(g,[[-53,-10],[-29,26],[-15,6]],'#da8d53');
    poly(g,[[-29,26],[2,-14],[31,26]],'#ffc872');
    poly(g,[[-29,26],[2,-14],[-7,5]],'#be7144');
    poly(g,[[1,-9],[1,-47]],'#665441',3);
    poly(g,[[2,-48],[30,-41],[2,-31]],'#d65736')
  })
}
function beacon(g,x,y,s,night=false){
  turn(g,x,y,s,0,()=>{
    poly(g,[[-21,43],[19,43],[12,-25],[-13,-25]],'#fff3d1');
    poly(g,[[4,43],[19,43],[12,-25],[5,-25]],'#dab693');
    for(let i=0;i<2;i++)poly(g,[[-13-i*3,-23+i*31],[12+i*3,-23+i*31],[14+i*3,-7+i*31],[-15-i*3,-7+i*31]],'#dd5839');
    box(g,-14,-46,28,22,2,INK);box(g,-9,-42,18,15,0,night?'#fff395':'#ffc852');
    poly(g,[[-21,-45],[0,-61],[21,-45]],'#d65637');
    box(g,-19,-27,38,5,1,INK);box(g,-5,25,10,17,3,INK);box(g,-3,-1,6,9,2,'#305251');
    if(night)dot(g,0,-34,39,radial(g,0,-34,39,'#ffe881a0','#ffd46900'))
  })
}
function cat(g,x,y,s,orange='#ed9453',closed=true){
  turn(g,x,y,s,0,()=>{
    for(const j of [-1,1]){
      poly(g,[[j*45,-10],[j*40,-52],[j*9,-26]],orange);
      poly(g,[[j*38,-18],[j*36,-42],[j*21,-27]],'#ed7861')
    }
    oval(g,0,1,48,37,orange);oval(g,0,14,43,23,'#fff0d2');
    for(let j=-1;j<=1;j++)oval(g,j*11,-27+abs(j),3.4,j?7:9,'#ac5a37',j*-.19);
    for(const j of [-1,1]){
      if(closed)ring(g,19*j,-3,7,INK,3,.13*PI,.87*PI);
      else{oval(g,18*j,-2,5,6.7,INK);dot(g,18*j-1.5,-4,1.8,'#fff')}
      oval(g,31*j,9,7,3.5,'#f7ac87');
      for(let i of [0,1])poly(g,[[j*37,6+i*6],[j*58,3+i*12]],'#603e2e',1.65)
    }
    poly(g,[[-4,4],[4,4],[0,8]],INK);
    poly(g,[[-8,10],[-4,13],[0,9],[4,13],[8,10]],INK,2.4)
  })
}
function bloom(g,x,y,s,petal='#ff9967'){
  for(let j=0;j<7;j++){
    let a=j*TAU/7;oval(g,x+cos(a)*s*.52,y+sin(a)*s*.52,s*.58,s*.32,petal,a)
  }
  dot(g,x,y,.41*s,'#ffc256');dot(g,x-.08*s,y-.12*s,.18*s,'#fff1a0')
}
function paw(g,x,y,s,ink){
  turn(g,x,y,s,0,()=>{
    oval(g,-8,11,16,13,ink,-.46);oval(g,8,11,16,13,ink,.46);dot(g,0,7,17,ink);
    for(let j of [-1,1]){oval(g,j*27,-11,7,11,ink,j*.55);oval(g,j*10,-25,8,12,ink,j*.19)}
  })
}
function emblem(g,k,x,y,s=1){
  turn(g,x,y,s,0,()=>{
    const red='#d85736',teal='#277e72',sun='#ffbe4a';
    switch(k){
    case '雨船':case '皂印':case '金叶':case '鱼牌':case '星灯罩':case '螺印':case '航星':
    case '窗':case '皂花':case '风铃':case '毛线':case '蜡烛':case '陶罐':case '彩玻灯':studioMark(g,k);break;
    case '猫':cat(g,0,5,.88,undefined,false);break;
    case '纸船':sail(g,0,8,.94);break;
    case '月亮':
      g.beginPath();g.moveTo(-13,-43);g.bezierCurveTo(-89,2,5,96,44,-1);g.bezierCurveTo(10,25,-27,-7,-13,-43);g.fillStyle=sun;g.fill();
      star(g,20,-19,20,'#f59648',4);break;
    case '花':bloom(g,0,1,39,red);break;
    case '灯塔':beacon(g,0,5,.94);break;
    case '铃':dot(g,0,32,10,red);box(g,-4,-44,8,16,4,INK);box(g,-27,-34,54,64,[25,25,8,8],sun);box(g,-39,18,78,13,5,'#d87633');oval(g,-13,-5,5,14,'#ffeca2');break;
    case '火焰':
      g.beginPath();g.moveTo(-9,-50);g.bezierCurveTo(8,-11,-44,-12,-31,22);g.bezierCurveTo(-14,64,40,42,36,4);g.bezierCurveTo(25,23,36,-29,-9,-50);g.fillStyle=red;g.fill();oval(g,3,18,15,24,sun,.35);break;
    case '齿轮':gearArt(g,0,0,48,11,.2);break;
    case '星星':star(g,0,0,48,'#c17e31');star(g,0,-3,48,sun);star(g,-6,-7,18,'#ffe49a');break;
    case '鱼':fish(g,4,2,.87);break;
    case '贝壳':
      for(let j=-3;j<=3;j++){const a=j*.32;oval(g,22*sin(a),24-29*cos(a),15,37,j%2?'#ec816b':'#f69c74',a)}
      box(g,-21,29,42,8,4,'#c75548');dot(g,0,17,13,WHITE);break;
    case '钥匙':
      g.rotate(.77);ring(g,0,-24,19,'#c17e31',12);poly(g,[[0,-6],[0,42],[-17,42],[-17,30],[0,30]],'#c17e31',11);ring(g,0,-26,18,sun,8);poly(g,[[0,-6],[0,40],[-17,40],[-17,28],[0,28]],sun,7);break;
    case '纸鸢':
      poly(g,[[0,-46],[-40,-7],[0,44],[40,-7]],'#d75943');poly(g,[[0,44],[40,-7],[0,-46]],'#ffbc57');poly(g,[[-39,-7],[40,-7]],INK,3);poly(g,[[0,39],[13,48],[28,48]],'#f69b50',4);break;
    case '叶':
      oval(g,0,-2,25,48,teal,.75);poly(g,[[-36,38],[23,-26]],'#acd186',4);poly(g,[[-10,8],[-12,-23]],'#acd186',3);break;
    case '太阳':for(let j=0;j<12;j++)star(g,39*cos(j*TAU/12),39*sin(j*TAU/12),7,'#ef8944',4,j*TAU/12);dot(g,0,0,29,sun);break;
    case '雪':for(let j=0;j<6;j++)turn(g,0,0,1,j*PI/3,()=>{poly(g,[[0,0],[0,-44]],'#66aaca',7);poly(g,[[-12,-32],[0,-20],[12,-32]],'#66aaca',6)});break;
    case '信':
      box(g,-45,-31,90,62,7,'#e8af69');poly(g,[[-45,-25],[0,6],[45,-25],[45,-30],[-45,-30]],'#ffe4a5');poly(g,[[-45,31],[-11,-1],[12,-1],[45,31]],'#fccc83');dot(g,0,1,12,red);break;
    case '包':
      poly(g,[[0,-46],[43,-26],[43,21],[0,43],[-43,21],[-43,-26]],'#bc723e');poly(g,[[-43,-26],[0,-5],[43,-26],[0,-46]],'#f1c084');
      poly(g,[[-43,-26],[0,-5],[0,43],[-43,21]],'#dda363');poly(g,[[-19,-36],[23,-17],[23,2]],CREAM,9);break;
    case '钢印':
      dot(g,0,0,47,lin(g,-35,-39,46,27,'#c1bbac','#616967','#edf0df','#b2bab4','#747c79'));
      ring(g,0,0,40,'#f9fae9',2);ring(g,0,1,36,'#57645e',2);
      paw(g,0,5,.94,'#f7f9df');paw(g,0,3,.94,'#506159');break;
    case '花模':
      for(let n=0;n<6;n++){
        const a=n*PI/3;
        oval(g,24*cos(a),24*sin(a),23,17,'#f2b64c',a);
        oval(g,24*cos(a),24*sin(a)-2,18,13,'#fff2bc',a)
      }
      dot(g,0,0,17,'#eb8f28');dot(g,-1,-2,12,'#ffcd3e');break;
    case '柠檬挞':
      for(let i=0;i<22;i++){
        const a=i*TAU/22;
        dot(g,cos(a)*39,sin(a)*39,8,'#ae5a26');
        dot(g,cos(a)*39,sin(a)*39-3,8,'#e59733')
      }
      dot(g,0,-3,39,'#fff4ad');dot(g,0,-3,35,lin(g,-21,-24,29,26,'#ffda42','#ffaa15'));
      for(let i=0;i<9;i++){
        const a=i*TAU/9;
        dot(g,cos(a)*30,sin(a)*30-2,9,'#d97728');
        dot(g,cos(a)*30,sin(a)*30-4,9,'#fff4d3');
        dot(g,cos(a)*30-2,sin(a)*30-6,5,'#fffdf2')
      }
      oval(g,-4,-5,10,6,'#e77133',.5);oval(g,8,-11,11,5,'#497a4b',-.8);break;
    case '掌机':
      box(g,-36,-45,72,93,11,'#9c947a');box(g,-36,-47,72,90,11,WHITE);box(g,-30,-39,60,43,5,INK);box(g,-25,-34,50,33,2,'#6e9a87');
      poly(g,[[-26,21],[-7,21]],INK,7);poly(g,[[-16,12],[-16,30]],INK,7);dot(g,14,24,7,'#efb03d');dot(g,24,14,7,red);break;
    default: paw(g,0,4,1.28,teal)
    }
  })
}
const icons=new Map();
function pic(key,border=true){
  const code=key+Number(border);
  if(!icons.has(code)){
    const c=surface(160,160,g=>{
      if(border){
        for(let j=0;j<24;j++)dot(g,80+61*cos(j*TAU/24),80+61*sin(j*TAU/24),12,'#f3dbaa');
        dot(g,80,80,66,'#f9e6bb');ring(g,80,80,62,'#f8f2d5',3.5)
      }
      shade(g,.15,4,3);emblem(g,key,80,80,border?1.17:1.5);clearShade(g);
      flecks(g,160,160,8)
    });
    icons.set(code,c.toDataURL())
  }
  return icons.get(code)
}
function shadowBox(g,x,y,w,h,r,col,d=8){
  g.save();shade(g,.3,d,12);box(g,x,y,w,h,r,col);g.restore()
}
function slate(g,y=39,h=741,type='wood'){
  const metal=type==='metal',velvet=type==='dark';
  shadowBox(g,24,y+9,672,h,42,metal?'#283f43':velvet?'#582f28':'#633820',15);
  box(g,24,y,672,h,42,lin(g,32,y,687,y+h,...(metal?['#b6d5cd','#658985','#aac2ae','#587777']:velvet?['#da9c51','#864b38','#b66e44']:['#f6c786','#ae6c44','#de9c55','#8e5434'])), '#ffffff60',2);
  box(g,41,y+18,638,h-36,28,metal?'#25494a':velvet?'#522c32':'#523227');
  box(g,46,y+24,628,h-46,25,lin(g,0,y,0,y+h,...(metal?['#193a40','#355957']:velvet?['#331e32','#5f3040']:['#824d33','#a86840'])));
  for(const a of [61,659])for(const b of [y+36,y+h-32]){
    dot(g,a,b,8,'#4d3631');dot(g,a,b-1,6,'#dcb77d');poly(g,[[a-3,b+2],[a+3,b-4]],'#6b6044',2)
  }
  paperGrain(g,46,y+25,628,h-48,.24)
}
function tactile(g,x,y,r,color='#f9d68b',dark='#99632e'){
  g.save();shade(g,.25,6,5);
  dot(g,x,y+4,r,dark);clearShade(g);
  dot(g,x,y,r,lin(g,x,y-r,x,y+r,color,dark));dot(g,x,y-1,r*.82,color);
  ring(g,x,y,r*.935,'#fff9e79c',max(1,r*.048),3.34,5.45);g.restore()
}
function labelBar(g,s,x=360,y=75,w=560,size=26,back='#173930ca'){
  box(g,x-w/2,y-27,w,54,22,back,'#ffedc936',1.3);
  textAt(g,s,x,y,size,WHITE,700,'center',w-24)
}
function inside(p,x,y,w,h){return p[0]>=x&&p[0]<=x+w&&p[1]>=y&&p[1]<=y+h}
function nearest(pts,p,r){
  let index=-1,d=r;
  pts.forEach((q,i)=>{if(!q)return;const m=dist(q,p);if(m<=d){index=i;d=m}});
  return index
}
