// Illustrated travel posters share a horizon but each chapter has its own skyline.
const climates=[
 ['#62bacc','#ffe8b3','#82af95','#428976','#23888c','#164f53','#165349'],
 ['#88ccc8','#ffdc9b','#87a282','#477755','#b4b457','#40653b','#294f3b'],
 ['#3a95bb','#ffe8b0','#6fa4af','#427482','#278ea7','#185070','#173e54'],
 ['#58528e','#ffa270','#9c687c','#663d55','#765266','#422d51','#302842'],
 ['#76b5ba','#ffe8a4','#93b788','#3f8d74','#68b1a6','#235953','#1a443b'],
 ['#142341','#8463a1','#4f5890','#394578','#454e84','#182643','#162743']
];
function paintCover(ch,cv=$('cover')){
  const parent=cv.parentNode;
  const backdrop=cv.id==='vista';
  const w=backdrop?min(940,max(400,parent.clientWidth)):960,h=round(w*parent.clientHeight/max(1,parent.clientWidth));
  if(h<20)return;
  cv.width=w;cv.height=h;
  const g=cv.getContext('2d',{willReadFrequently:true}),r=rngFrom(ch+87),colors=climates[ch];
  const [zen,haz,far,near,water,bottom,bush]=colors,hy=h*.59,s=min(1,h/681),night=ch===5||ch===3;
  g.fillStyle=lin(g,0,0,0,hy,zen,haz);g.fillRect(0,0,w,h);
  if(night){
    for(let i=0;i<200;i++){
      let x=r()*w,y=r()*hy;
      if(i%9)dot(g,x,y,r()*2.5,'#ffe8b2bd');else star(g,x,y,r()*9+4,WHITE,4)
    }
  }
  const ax=ch===2?242:713,ay=hy*.43;
  dot(g,ax,ay,224*s,radial(g,ax,ay,224*s,'#fff3bdb9','#ffeeb600'));dot(g,ax,ay,88*s,'#ffeda4');
  if(night)dot(g,ax+35*s,ay-32*s,78*s,ch===5?'#534576':'#87618a');
  function cloud(x,y,k){
    turn(g,x,y,k,0,()=>{
      g.globalAlpha=.72;
      box(g,-112,-8,228,17,9,'#fffbed');
      g.beginPath();g.moveTo(-103,0);
      g.bezierCurveTo(-99,-27,-79,-27,-58,-24);g.bezierCurveTo(-51,-75,19,-92,37,-33);g.quadraticCurveTo(80,-36,86,0);
      g.fillStyle='#fffbed';g.fill();box(g,122,-10,33,8,5,'#fffbd8')
    })
  }
  if(ch!==5){cloud(168,hy*.34,s*.95);cloud(810,hy*.63,s*.85);cloud(515,hy*.16,s*.54)}
  for(let n=0;n<2;n++){
    const ridge=[[0,hy+150]];
    for(let x=0;x<w+20;x+=14){
      const dy=(ch===1||ch===4?167:77)*(1-.32*n);
      ridge.push([x,hy+(40*n-dy*(.82+.36*sin(x/154+ch+n*3)+.36*cos(x/67+2*n))-(r()-.4)*16)*s])
    }
    ridge.push([w,hy+164]);poly(g,ridge,n?near:far);
  }
  if(!night)for(const [x,y,q] of [[445,.29,.88],[514,.37,.55],[363,.4,.51],[570,.23,.45]]){
    turn(g,x,hy*y,s*q,0,()=>{
      g.beginPath();g.moveTo(-34,0);g.quadraticCurveTo(-12,-3,0,13);g.quadraticCurveTo(7,-11,31,-16);g.strokeStyle='#34545a';g.lineCap='round';g.lineWidth=6;g.stroke()
    })
  }
  g.fillStyle=lin(g,0,hy,0,h,water,bottom);g.fillRect(0,hy,w,h-hy);
  for(let i=0;i<210;i++){
    const y=hy+(h-hy)*r(),x=r()*w;
    box(g,x,y,6+r()*81,1+r()*4,2,abs(x-ax)<97&&r()<.65?'#ffe7a369':'#e2f8df2f')
  }
  function island(x,y,k){
    turn(g,x,y,k,0,()=>{
      oval(g,0,0,222,21,'#102d305e');
      poly(g,[[-230,0],[-193,-39],[-120,-69],[-40,-63],[116,-68],[180,-29],[225,0]],'#845637');
      for(let i=0;i<43;i++){
        let t=(r()-.5)*397;dot(g,t,-42+abs(t)*.15,18+r()*24,[near,bush,'#6e9155'][i%3])
      }
    })
  }
  function house(x,y,k,roof,wall){
    turn(g,x,y,k,0,()=>{
      box(g,-100,-148,200,148,3,wall);box(g,57,-145,43,145,0,'#6f4a362e');
      box(g,-60,-224,25,72,2,'#b6654c');box(g,-66,-225,37,10,3,'#824537');
      poly(g,[[-121,-132],[-77,-205],[73,-205],[119,-132]],roof);
      for(let i=0;i<12;i++)poly(g,[[-78+i*14,-201],[-111+i*20,-137]],'#782d2933',4);
      box(g,-122,-137,244,12,3,'#803e32');
      poly(g,[[-62,-136],[0,-218],[65,-136]],wall);
      poly(g,[[-69,-137],[0,-222],[72,-137]],roof,13);
      dot(g,0,-166,22,'#987040');dot(g,0,-166,17,'#f7e7ba');poly(g,[[0,-179],[0,-165],[12,-160]],'#344743',4);
      box(g,-32,-87,64,87,[31,31,0,0],'#225750');
      for(const dx of [-64,64]){
        box(g,dx-18,-102,36,61,[16,16,3,3],night?'#ffdb77':'#468681','#fff8da',5);
        poly(g,[[dx,-99],[dx,-42]],CREAM,3);poly(g,[[dx-16,-72],[dx+16,-72]],CREAM,3)
      }
      box(g,-114,-12,228,14,2,'#955642');
      for(let i=0;i<8;i++)box(g,-106+i*28,-11,25,10,2,'#ce8761')
    })
  }
  function tree(x,y,k){
    turn(g,x,y,k,0,()=>{box(g,-7,-123,14,129,6,'#653c2c');
      for(let j=0;j<3;j++)poly(g,[[-45+j*7,-36-j*38],[0,-132-j*33],[45-j*7,-36-j*38]],[bush,near,'#669969'][j])
    })
  }
  function pier(x,y,k){
    turn(g,x,y,k,0,()=>{
      for(let i=-3;i<=3;i++){box(g,i*84-7,-18,14,79,4,'#573725');box(g,i*84-6,-18,9,64,4,'#ae7042')}
      box(g,-291,-11,582,22,5,'#573625');
      for(let i=0;i<18;i++)box(g,-290+i*32,-23,31,19,3,i%3?'#d99a5d':'#b87742')
    })
  }
  if(ch===0){
    island(690,hy+17*s,.75*s);beacon(g,712,hy-121*s,2.65*s);
    for(let j=0;j<3;j++)house(579+j*87,hy-17*s,.4*s,'#ce6341','#edc489');
    island(268,hy+93*s,1.36*s);
    tree(100,hy+28*s,1.1*s);tree(450,hy+21*s,.9*s);
    house(285,hy+30*s,1.47*s,'#cd513d','#ffe5a9');
    pier(263,hy+66*s,1.18*s);
    turn(g,276,hy-85*s,1.23*s,0,()=>{box(g,-53,-24,106,49,7,'#20534a',CREAM,3);emblem(g,'信',0,0,.57)});
    turn(g,493,hy+57*s,s*.89,0,()=>{
      box(g,-8,-45,16,46,4,'#68342b');box(g,-48,-148,96,119,[42,42,10,10],'#cb4b30','#7e382c',4);
      box(g,-37,-107,74,14,7,'#4a241e');box(g,-30,-78,60,31,4,'#f5dda1');paw(g,0,-62,.40,'#b64c35')
    });
    sail(g,739,hy+107*s,1.76*s)
  }else if(ch===1){
    for(let j=0;j<14;j++)tree(8+j*81,hy+4*s,s*(.43+.48*r()));
    const y=hy+124*s;for(let k=0;k<23;k++)box(g,k*45,y-30*s,13,74*s,2,'#764b36');
    box(g,0,y,960,23*s,2,'#604637');
    turn(g,490,y-47*s,s,0,()=>{
      for(const dx of [-236,-27,182]){
        for(let j of [-64,64]){dot(g,dx+j,22,25,'#263638');dot(g,dx+j,22,12,'#a39976')}
        box(g,dx-102,-119,207,137,17,'#cf5134');
        box(g,dx-102,-105,207,75,5,'#f9dc9f');
        for(let i=0;i<4;i++)box(g,dx-89+i*48,-94,39,48,7,'#254f52');
        box(g,dx-106,-131,215,20,8,'#213e39');
        box(g,dx-99,-24,201,8,1,WHITE)
      }
      dot(g,278,-7,12,'#ffe39e');poly(g,[[-30,-132],[0,-184],[52,-132]],INK,8)
    });
    for(const dx of [110,740])poly(g,[[dx,hy+128*s],[dx,hy-240*s],[dx+83,hy-240*s]],INK,8);
    poly(g,[[0,hy-239*s],[960,hy-239*s]],INK,3)
  }else if(ch===2){
    island(580,hy+82*s,1.55*s);beacon(g,557,hy-104*s,3.45*s);
    house(756,hy+10*s,.82*s,'#b84f36',CREAM);
    sail(g,262,hy+87*s,2.28*s);
    for(let i=0;i<4;i++)fish(g,195+i*160,hy+(206+sin(i)*15)*s,.59*s,i%2?'#ffb468':'#72cabe')
  }else if(ch===3){
    island(518,hy+80*s,1.56*s);
    for(let k=0;k<3;k++){
      const x=448+k*27*s,y=hy+(25-k*83)*s;
      turn(g,x,y,(1-k*.13)*s,0,()=>{
        box(g,-148,-124,296,132,2,'#833e32');
        for(let i=0;i<5;i++)box(g,-120+52*i,-72,31,64,3,'#ffbd62');
        poly(g,[[-199,-148],[-157,-124],[-75,-165],[0,-230],[95,-159],[174,-124],[205,-146],[174,-96],[-164,-96]],'#272a42');
        poly(g,[[-200,-146],[-165,-110],[175,-110],[201,-146]],'#e18746',6)
      })
    }
    for(let i=0;i<12;i++){
      const x=24+i*85,y=h*.10+sin(i*PI/11)*97*s;
      poly(g,[[x,y-30*s],[x,y+77*s]],'#592e35',3);
      dot(g,x,y+41*s,70*s,radial(g,x,y+41*s,70*s,'#ffe09191','#fff00000'));
      oval(g,x,y+40*s,27*s,35*s,'#ed5d34');oval(g,x,y+40*s,13*s,34*s,'#ffb340');box(g,x-14*s,y,28*s,9*s,2,INK)
    }
    for(let j=0;j<8;j++){let x=100+j*120,y=hy+(124+r()*75)*s;bloom(g,x,y,29*s);star(g,x,y-7*s,14*s,WHITE,4)}
  }else if(ch===4){
    island(478,hy+96*s,1.4*s);house(334,hy+33*s,1.04*s,'#d9633f',CREAM);
    turn(g,570,hy-120*s,s,0,()=>{
      poly(g,[[-68,161],[-25,-40],[25,-40],[68,161]],'#ffeac2');box(g,-20,102,40,58,8,'#244c45');
      for(let j=0;j<4;j++)turn(g,0,0,1,.33+j*PI/2,()=>{
        box(g,-5,-193,10,206,3,'#75442b');box(g,-42,-191,36,142,2,'#f8e1a6','#815439',4);
        for(let k=0;k<6;k++)box(g,-39,-186+k*23,32,3,1,'#ae8052')
      });
      dot(g,0,0,22,'#b95631')
    })
    for(let i=0;i<80;i++)bloom(g,940*r(),hy+h*(.18+r()*.23),s*(17+r()*24),i%3?'#f28f62':'#fff0ba')
  }else{
    for(const [x,y,k,c] of [[312,hy*.72,1,'#e68767'],[836,hy*.78,.39,'#9cdac4']]){
      turn(g,x,y,s*k,-.32,()=>{
        ring(g,0,0,135,'#feb57842',18);dot(g,0,0,111,radial(g,-30,-50,160,'#ffe4b1',c,'#69476e'));
        oval(g,0,5,193,27,'#fdb8896b');g.save();g.scale(1,.2);ring(g,0,0,175,'#ffdda5',10,0,PI);g.restore()
      })
    }
    island(703,hy+84*s,1.24*s);
    poly(g,[[672,hy-129*s],[0,hy+77*s],[0,hy-67*s]],'#fff3a34d');
    beacon(g,678,hy-53*s,2.39*s,true);sail(g,381,hy+120*s,2.36*s);
    for(let i=0;i<39;i++)star(g,r()*w,r()*h,4+r()*11,'#ffe5a9',4)
  }
  if(ch===0||ch===4)for(let side of [0,960]){
    for(let j=0;j<29;j++){
      const v=r()*220,dx=side===0?1:-1;
      oval(g,side+dx*v,hy+170*s+v*.42*s,30*s+28*r(),58*s+43*r(),[bush,near,'#639354'][j%3],dx*(.34+r()))
    }
  }
  if(!backdrop)flecks(g,w,h,12,43+ch)
}
