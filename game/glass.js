// Each lantern face has its own lead came pattern. The same clipped panes
// and copper lines are used on the lantern, its floor projection and the album.
(() => {
  const names=['海上日出','柠檬花','归港纸船'];
  const pigments=[
    ['琥珀','#ffe692','#ec8222','#944016'],['蔷薇','#ffb291','#db4848','#831d47'],
    ['紫晶','#f8c2ff','#9957cc','#562f97'],['海蓝','#a0e1ff','#2785d7','#14478b'],
    ['湖绿','#b5fff1','#24b49d','#136a6b'],['青柠','#effba0','#9cc653','#527a28']
  ];
  const patterns=[
    [
      [[0,0],[91,0],[157,142],[0,142]],
      [[91,0],[269,0],[202,142],[157,142]],
      [[269,0],[360,0],[360,142],[202,142]],
      [[0,142],[360,142],[360,181],[285,190],[167,206],[67,185],[0,198]],
      [[0,198],[67,185],[167,206],[285,190],[360,181],[360,242],[301,230],[204,248],[75,260],[0,239]],
      [[0,239],[75,260],[204,248],[301,230],[360,242],[360,304],[0,304]]
    ],
    (() => {
      const rim=[[0,0],[180,0],[360,0],[360,304],[180,304],[0,304]];
      return rim.map((pt,i)=>[pt,rim[(i+1)%6],[180,152]])
    })(),
    [
      [[0,0],[181,0],[181,24],[49,191],[0,191]],
      [[181,24],[181,191],[49,191]],
      [[181,0],[360,0],[360,191],[316,191],[181,24]],
      [[181,24],[316,191],[181,191]],
      [[0,191],[360,191],[360,242],[301,266],[123,254],[66,232],[0,254]],
      [[0,254],[66,232],[123,254],[301,266],[360,242],[360,304],[0,304]]
    ]
  ];
  const origin=[168,205], W=384,H=326;
  const faceX=i=>142+218*i;
  const chipX=i=>84+110*i;
  const hit=(p,x,y,w,h)=>Math.abs(p[0]-x)<w*.5&&Math.abs(p[1]-y)<h*.5;
  const clampN=(v,a,b)=>Math.max(a,Math.min(v,b));
  const centers=patterns.map(list=>list.map(path=>path.reduce((out,[x,y])=>[out[0]+x/path.length,out[1]+y/path.length],[0,0])));
  function insidePane(points,x,y) {
    let flag=false;
    for(let i=0,j=points.length-1;i<points.length;j=i++){
      const [a,b]=points[i],[c,d]=points[j];
      if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)flag=!flag
    }
    return flag
  }
  function paneAt(face,p) {
    const x=(p[0]-origin[0])*360/W,y=(p[1]-origin[1])*304/H;
    if(x< -17||x>377||y< -17||y>321)return -1;
    return patterns[face].findIndex(path=>insidePane(path,clampN(x,.1,359.9),clampN(y,.1,303.9)))
  }
  function init(){
    return {pick:0,colors:Array.from({length:3},()=>Array(6).fill(-1)),
      lit:[false,false,false],pan:[0,0,0],star:false}
  }
  function checked(ok){if(!ok)throw new Error('Invalid glass lamp')}
  function int(x,a,b){checked(Number.isInteger(x)&&x>=a&&x<=b);return x}
  function seq(x,n,parse){checked(Array.isArray(x)&&x.length===n);return Array.from(x,parse)}
  function validate(state,solved){
    checked(state&&typeof state==='object'&&typeof state.star==='boolean');
    const colors=seq(state.colors,3,group=>seq(group,6,c=>int(c,-1,5)));
    const lit=seq(state.lit,3,(b,i)=>{checked(typeof b==='boolean'&&(!b||colors[i].every(c=>c>=0)));return b});
    const pan=seq(state.pan,3,(v,i)=>int(v,lit[i]?-135:0,lit[i]?135:0));
    checked(!solved||lit.filter(Boolean).length>=2);
    return {pick:int(state.pick,0,2),colors,lit,pan,star:state.star}
  }
  function badges(s){
    const colors=s.colors.map((v,i)=>s.lit[i]?new Set(v).size:0);
    return [colors.some(n=>n>=3),s.lit[1]&&[0,1,2].some(i=>s.colors[1][i]===s.colors[1][i+3]),
      colors.includes(6),s.star,s.lit.every(Boolean)]
  }
  function guide(s){
    const i=s.pick,n=s.colors[i].filter(c=>c>=0).length;
    const tip=s.lit[i]?'横拖灯面，看桌上光斑移向小船':n===6?'拉下灯右边的黄铜灯绳':'从下方挑一片彩玻，拖入铜框';
    const detail=s.lit[i]?s.star?'顶部换面 · 拖入新玻璃可换色':'让光照到桌面右侧的纸船':
      n===6?'抓住金色拉环向下拉到底':names[i]+'　'+n+' / 6 片 · 同色可以多次使用';
    return [tip,detail,'第一关的糖浆瓶变成了彩色玻璃。拖到任意一格就能嵌入。六格铺好后拉灯绳，指尖左右移动可以让光照到桌上的小船。顶部三块铭牌可随时换面。',
      '第一面按六种颜色各铺一片，小弧形水纹之间也有格子。向下拉右侧灯绳点亮，再按住灯面从左向右滑，让光照到小船。换到柠檬花，把相对的两片花瓣做成同色，填完其余四片再拉绳。可选第三面继续做。']
  }
  const fx=new WeakMap();
  const now=()=>performance.now()/1000;
  function after(s,values){fx.set(s,{...values,at:now()})}
  function down(s,p){
    const i=s.pick;
    if(p[1]<110){
      const pick=Math.round((p[0]-142)/218);
      if(pick>=0&&pick<3&&hit(p,faceX(pick),57,211,90))return {kind:'pick',pick}
    }
    if(p[1]>=676){
      const color=Math.round((p[0]-84)/110);
      if(color>=0&&color<=5&&hit(p,chipX(color),747,107,125))return {kind:'glass',color}
    }
    if(hit(p,621,393,99,171)){
      if(s.lit[i]){note('灯已亮，可以横拖灯面调整光影');return null}
      if(s.colors[i].includes(-1)){note('先把这一面的六格彩玻嵌满');return null}
      return {kind:'cord',pull:0}
    }
    if(s.lit[i]&&hit(p,360,365,437,394))return {kind:'light',pan:s.pan[i]};
    if(hit(p,360,365,420,368))note('从下面一排挑彩玻，按住拖进格子');
    return null
  }
  function move(s,q,p){
    if(q.kind==='cord')q.pull=clampN(p[1]-q.start[1],0,129);
    if(q.kind==='glass')q.over=paneAt(s.pick,p);
    if(q.kind==='light')q.pan=clampN(Math.round(s.pan[s.pick]+(p[0]-q.start[0])*.59),-135,135)
  }
  function tap(s,q,p){
    if(q.kind==='pick'){
      if(hit(p,faceX(q.pick),55,211,100)){
        s.pick=q.pick;fx.delete(s);beep('tick');note(names[s.pick],660)
      }
      return true
    }
    if(q.kind==='glass'){note('抓着'+pigments[q.color][0]+'玻璃拖进铜框');return true}
    return false
  }
  function up(s,q,p){
    if(q.kind==='pick'){tap(s,q,p);return}
    const i=s.pick;
    if(q.kind==='glass'){
      const id=paneAt(i,p);
      if(id<0){note('放进铜框内的小格里');return}
      s.colors[i][id]=q.color;moveCount();beep('glass');after(s,{id});
      const pt=centers[i][id];
      burst(origin[0]+pt[0]*W/360,origin[1]+pt[1]*H/304,5,pigments[q.color][1]);
      if(!s.colors[i].includes(-1)&&!s.lit[i])note('六片齐了 · 拉下右边的灯绳')
    }else if(q.kind==='cord'){
      if(q.pull<93){note('再往下拉一点，直到听见咔嗒声');return}
      s.lit[i]=true;moveCount();beep('snap');after(s,{lit:true});burst(360,383,18,'#ffdf74');
      note(s.star?'亮起来了，可以再换一面':'横拖灯面，让光照到右边的小船',1300)
    }else if(q.kind==='light'){
      s.pan[i]=q.pan;moveCount();beep('glide');
      if(q.pan>=105&&!s.star){
        s.star=true;note('光照亮了纸船上的归航星印');burst(555,631,16,'#ffcf69');beep('spark')
      }
    }
  }
  function restart(s){
    s.colors[s.pick].fill(-1);s.lit[s.pick]=false;s.pan[s.pick]=0;fx.delete(s)
  }
  const tiles=new Map();
  function texture(color){
    if(tiles.has(color))return tiles.get(color);
    const [name,light,main,shadow]=pigments[color];
    const tile=surface(540,456,(g,w,h)=>{
      g.scale(1.5,1.5);
      const rand=rngFrom(18083+color*400);
      box(g,0,0,360,304,0,lin(g,0,0,360,273,light,main,shadow,main,light));
      for(let j=0;j<140;j++){
        const x=rand()*420-30,y=rand()*340-20;
        const c=rand()<.45?light:shadow;
        const radius=rand()*61+10;
        dot(g,x,y,radius,radial(g,x,y,radius,c+'5b',c+'00'))
      }
      for(let i=0;i<400;i++){
        const x=rand()*450-55,y=rand()*359-20;
        const z=rand()*68+10;
        g.beginPath();g.moveTo(x,y);
        g.bezierCurveTo(x-15,y-z*.34,x+17,y-z*.43,x+z*.27,y-z);
        g.strokeStyle=i%3?'#fffdd41f':shadow+'32';g.lineWidth=.6+rand()*3.6;g.stroke()
      }
      for(let i=0;i<380;i++){
        const x=rand()*360,y=rand()*304,size=rand()**6*4+.45;
        ring(g,x,y,size,'#361a2d4c',.8,3.28,5.69);
        ring(g,x,y,size,'#fffdda93',.86,0,2.2)
      }
      poly(g,[[53,0],[136,0],[48,304],[-40,304]],'#fff7cb37');
      poly(g,[[140,0],[154,0],[68,304],[54,304]],'#fffdeb40');
      paperGrain(g,0,0,360,304,.4)
    });
    tiles.set(color,tile);return tile
  }
  function clip(g,pts){
    g.beginPath();
    for(let j=0;j<pts.length;j++)g[j?'lineTo':'moveTo'](...pts[j]);
    g.closePath();g.clip()
  }
  function alloy(g,x,y,w,h,edge=false) {
    const tone=['#402114','#a75f24','#ffec9a','#d79440','#834618','#b07235','#4f2a20'];
    return lin(g,x,y,x+(edge?w:0),y+(edge?0:h),...tone)
  }
  function tracery(g,p,w){
    poly(g,p,'#241a23',w+3,true);
    poly(g,p,'#935828',w,true);
    poly(g,p.map(([x,y])=>[x-.8,y-1]),'#ffdc80',1.42,true)
  }
  function pattern(g,j,lit){
    const brass=lit?'#ffefaf':'#f0ad5c';
    if(j===0){
      g.beginPath();g.arc(180,142,52,PI,TAU);g.closePath();
      g.fillStyle=lin(g,130,90,180,142,'#fff8aa','#faaa3d');g.fill();
      g.strokeStyle='#714023';g.lineWidth=5;g.stroke();
      for(let n=1;n<10;n++){
        const a=PI*n/10;
        poly(g,[[180+64*cos(a),141-64*sin(a)],[180+78*cos(a),141-78*sin(a)]],brass,3)
      }
      for(const [x,y] of [[55,58],[97,82],[295,37]])poly(g,[[x-12,y-4],[x,y+3],[x+11,y-6]],brass,3);
      for(let i=0;i<24;i++){
        const x=9+((i*83)%306),y=165+(i*7)%126;
        poly(g,[[x,y],[x+10+i%3*7,y]],'#ffe8a691',2.4)
      }
    }else if(j===1){
      for(const a of [-PI*.67,-PI*.33,0,PI*.33,PI*.67,PI]){
        turn(g,180,152,1,a,()=>{
          g.beginPath();g.moveTo(19,0);g.quadraticCurveTo(70,-71,131,0);
          g.quadraticCurveTo(70,71,19,0);
          g.strokeStyle='#5b3726';g.lineWidth=6;g.stroke();
          g.strokeStyle=brass;g.lineWidth=2.35;g.stroke();
          g.fillStyle='#fff6dd24';g.fill();
          oval(g,105,0,11,4,'#ffdf79');
          poly(g,[[35,0],[86,0]],brass,2)
        })
      }
      dot(g,180,152,32,'#693b19');dot(g,180,152,26,'#f7b041');star(g,180,152,18,'#fff0a2',6)
    }else{
      poly(g,[[48,191],[132,241],[266,249],[316,191]],'#583d2a',5);
      poly(g,[[49,191],[132,241],[266,249],[316,191]],'#ffd48047');
      poly(g,[[181,24],[215,41],[181,57]],'#ffc754');
      dot(g,181,24,8,brass);
      for(const [x,y,r] of [[62,61,16],[323,113,12],[250,51,9],[39,116,6],[289,67,5]])star(g,x,y,r,brass,4);
      for(let i=0;i<11;i++)ring(g,i*36,267,21,'#ffeab38c',2,.19,PI-.19)
    }
  }
  function panel(g,s,i,glowing,q,mini=false){
    const pts=patterns[i],flash=fx.get(s);
    for(let j=0;j<pts.length;j++){
      const p=pts[j],val=s.colors[i][j];
      const [x,y]=centers[i][j];
      g.save();clip(g,p);
      if(val===-1){
        box(g,0,0,360,304,0,lin(g,28,0,289,261,'#443b42','#302c35','#202737'));
        for(let a=-300;a<480;a+=24)poly(g,[[a,0],[a-183,304]],'#efbea617',1.3);
        if(!mini){
          star(g,x,y,14,'#e5be796c',4);
          dot(g,x,y,3,'#ffe6a4')
        }
      }else{
        g.drawImage(texture(val),0,0,360,304);
        if(glowing)dot(g,180,150,236,radial(g,180,150,236,'#fffacea8','#fff19548','#ffb82b12'));
        else box(g,0,0,360,304,0,'#1d1a354e');
        poly(g,p,'#fffac072',9,true)
      }
      if(!mini&&q?.kind==='glass'&&q.over===j)box(g,0,0,360,304,0,pigments[q.color][1]+'aa');
      if(!mini&&flash?.id===j&&!reduced){
        const t=(now()-flash.at)/.44;
        if(t<1){
          const b=x+(t-.5)*410;
          poly(g,[[b+63,0],[b+91,0],[b-63,304],[b-91,304]],'#fffdf5ae')
        }
      }
      g.restore()
    }
    for(const p of pts)tracery(g,p,3.4);
    pattern(g,i,glowing);
    if(!mini){
      const k=s.pan[i]*.33;
      poly(g,[[16+k,0],[87+k,0],[28+k,304],[0,304],[0,Math.max(0,158+k*2)]],'#fff8db24');
      box(g,0,0,360,304,0,null,'#231b20',6)
    }
  }
  let room;
  function windowScene(){
    if(room)return room;
    room=surface(1080,1215,g=>{
      g.scale(1.5,1.5);
      const rand=rngFrom(43098);
      box(g,0,0,720,810,0,lin(g,40,0,0,433,'#162943','#2b3b60','#bc7271','#edab66'));
      for(let n=0;n<79;n++)star(g,rand()*720,rand()*315,1+rand()**2*5,'#ffeec9',4);
      dot(g,104,213,92,radial(g,104,213,92,'#ffe6a441','#ffeaba00'));
      dot(g,104,213,38,'#ffdf9b');dot(g,118,203,35,'#584c6b');
      box(g,0,397,720,150,0,lin(g,0,397,0,547,'#736477','#263f54','#102c44'));
      for(let side of [1,-1]){
        g.save();g.translate(side<0?720:0,0);g.scale(side,1);
        poly(g,[[0,325],[92,346],[219,408],[0,409]],'#1b3543');
        for(let j=0;j<7;j++){
          const x=j*25,y=374+rand()*16;
          box(g,x,y-26,33,50,4,'#253243');poly(g,[[x-3,y-25],[x+14,y-43],[x+35,y-25]],'#462e37');
          for(let a=0;a<2;a++)box(g,x+5+a*11,y-19,5,8,1,'#ffc768')
        }
        if(side<0)beacon(g,56,332,.79,true);
        g.restore()
      }
      for(let n=0;n<126;n++){
        const x=rand()*720,y=416+rand()*96;
        poly(g,[[x,y],[x+rand()*31,y]],n%4?'#ffdda828':'#ffb24a93',2)
      }
      box(g,0,512,720,298,0,lin(g,0,512,0,810,'#37252e','#52353b','#352431','#211b2a'));
      for(let n=0;n<290;n++){
        const x=rand()*720,y=513+rand()*297;
        poly(g,[[x,y],[x+rand()*195,y+rand()*3]],'#ffc78f14',1.2)
      }
      for(const y of [517,592,685,790])poly(g,[[0,y],[720,y]],'#24111b96',2);
      paperGrain(g,0,0,720,810,.3)
    });
    return room
  }
  function lamp(g,s,q){
    const i=s.pick,lit=s.lit[i];
    const pan=q?.kind==='light'?q.pan:s.pan[i],flame=fx.get(s);
    const u=flame?.lit&&!reduced?ease((now()-flame.at)/.34):1;
    oval(g,360,567,292,45,'#0c122285');
    if(lit){
      dot(g,360,363,342,radial(g,360,363,342,'#ffbb5484','#ffaa2d34','#ffbc2900'));
      g.save();g.globalAlpha=u;g.globalCompositeOperation='screen';
      for(let k=0;k<6;k++){
        const col=pigments[s.colors[i][k]];
        const light=patterns[i][k].map(([px,py])=>{
          const depth=py/304;
          return [360+pan*(.2+depth*1.5)+(px-180)*(1+depth*.42),554+depth*158]
        });
        poly(g,light,lin(g,0,555,0,710,col[1]+'99',col[2]+'80',col[2]+'16'));
      }
      const ground=360+pan*1.5;
      oval(g,ground,634,166,63,radial(g,ground,634,166,'#fff99588','#ffbd4000'));
      g.restore()
    }
    const litShip=lit&&pan>=105;
    oval(g,557,654,63,10,'#191624c4');
    g.save();g.globalAlpha=litShip?1:.62;sail(g,557,631,.95);g.restore();
    if(litShip||s.star)star(g,570,614,15,'#ffe27a',5);
    if(lit&&!s.star)arrow(g,[439,637],[493,637],'#f4c574b0',3,8);
    const brass=(x,y,w,h,c=5,edge=false)=>box(g,x,y,w,h,c,alloy(g,x,y,w,h,edge),'#301923',2.4);
    // Feet, fluted base and the articulated cap.
    for(let k of [177,490])brass(k,552,55,29,9);
    brass(123,535,474,33,14);brass(138,527,444,19,6);
    for(const x of [135,554]){
      brass(x,188,31,346,6,true);
      for(const y of [202,211,504,515])brass(x-3,y,37,10,3)
    }
    g.save();g.translate(...origin);g.scale(W/360,H/304);
    g.beginPath();g.rect(0,0,360,304);g.clip();panel(g,s,i,lit,q);g.restore();
    for(const x of [159,551])brass(x,197,10,339,4,true);
    brass(123,175,474,31,11);
    brass(154,166,412,15,5);
    poly(g,[[154,166],[215,124],[283,109],[437,109],[505,124],[566,166]],lin(g,152,103,568,172,'#623416','#d38f47','#593a2b','#a2662e','#48251f'));
    for(let a=-3;a<=3;a++){
      const x=360+a*42;
      poly(g,[[x,123],[360+a*60,162]],'#ffcc7b88',4)
    }
    for(let j=0;j<12;j++)dot(g,239+22*j,145,6,lit?'#ffeb8d':'#3c241b');
    brass(278,100,164,22,9);
    for(const x of [151,569])for(const y of [190,550]){
      dot(g,x,y,8,'#442021');dot(g,x,y-1,6,'#f6d493')
    }
    const pull=q?.kind==='cord'?q.pull:0,y=408+pull;
    poly(g,[[586,186],[621,195],[621,y]],'#2e1f1c',6);
    for(let a=200;a<y;a+=10)dot(g,621,a,5,radial(g,620,a-2,7,'#ffe9a5','#c38236','#663316'));
    const filled=!s.colors[i].includes(-1);
    if(!lit&&filled)dot(g,621,y,55,radial(g,621,y,55,'#ffeb7680','#fdec8400'));
    ring(g,621,y,24,'#301922',13);ring(g,621,y,24,alloy(g,594,y-22,54,48,true),9);
    if(!lit&&filled&&pull<30)arrow(g,[621,y+39],[621,y+89],'#ffdf7a',5,13);
    if(lit)star(g,621,y,13,'#ffe9ab',4)
  }
  function chip(g,i,x,y,scale=1){
    turn(g,x,y,scale,(i-2)*.044,()=>{
      const path=[[-42,-15],[-17,-36],[35,-28],[43,9],[13,33],[-32,26]];
      poly(g,path.map(([a,b])=>[a,b+6]),pigments[i][3]);
      g.save();clip(g,path);g.drawImage(texture(i),-46,-36,95,72);
      box(g,-43,-40,93,84,0,pigments[i][2]+'66');
      poly(g,[[-21,34],[7,-38]],'#fafff859',12);g.restore();
      poly(g,path,pigments[i][1],2.8,true);
      poly(g,[[-37,-15],[-17,-31],[15,-27]],'#fffdda9f',2.4);
      star(g,25,2,8,'#fffcecaa',4)
    })
  }
  function draw(g,s,q){
    g.drawImage(windowScene(),0,0,720,810);
    lamp(g,s,q);
    box(g,19,678,682,118,24,lin(g,0,678,0,796,'#cca167','#825235','#4a2b25'),'#50332e',4);
    box(g,29,687,662,98,19,'#261d21');
    for(let i=0;i<6;i++){
      if(i)poly(g,[[chipX(i)-55,691],[chipX(i)-55,782]],'#8a5c38',4);
      if(q?.kind==='glass'&&q.color===i&&q.moved){g.save();g.globalAlpha=.31}
      chip(g,i,chipX(i),733);
      if(q?.kind==='glass'&&q.color===i&&q.moved)g.restore()
    }
    for(let j=0;j<3;j++){
      const x=faceX(j),on=j===s.pick;
      box(g,x-103,16,206,73,19,on?'#ffe2a5':'#2c3e50',on?'#ffedc3':'#a2947a',2.5);
      textAt(g,names[j],x-8,51,24,on?'#4a301e':'#f7eccd',750);
      if(s.lit[j])star(g,x+68,51,15,on?'#c9742e':'#ffdb6c',5);
      else textAt(g,s.colors[j].filter(c=>c>=0).length+'/6',x+69,52,18,on?'#7f502d':'#f6d887')
    }
    if(!s.lit[s.pick]&&!s.colors[s.pick].includes(-1))textAt(g,'拉灯绳，看看你的配色',320,621,25,'#ffdd90',700);
    if(q?.kind==='glass'&&q.moved){
      g.save();shade(g,.45,14,16);chip(g,q.color,q.pos[0],q.pos[1]-18,1.17);g.restore()
    }
  }
  function portrait(g,s){
    g.drawImage(windowScene(),0,0,720,810);
    lamp(g,s,null);
    for(let i=0;i<3;i++){
      g.save();g.translate(92+i*187,624);g.scale(.448,.448);
      box(g,-7,-7,374,318,9,'#c2893b');
      panel(g,s,i,s.lit[i],null,true);
      g.restore()
    }
  }
  function backdrop(g,w,h){
    const k=min(w/720,h/810),x=(w-720*k)/2,y=(h-810*k)/2;
    const pic=windowScene();
    g.save();g.translate(x,y);g.scale(k,k);
    const sw=w/k,sh=h/k,mx=x/k,my=y/k;
    box(g,-mx,-my,sw,sh,0,'#162943');
    box(g,-mx,514,sw,sh,0,'#211b2a');
    if(mx>0){
      for(const sign of [-1,1]){
        g.save();g.translate(sign===-1?0:720,0);g.scale(sign,1);
        g.drawImage(pic,sign===-1?0:pic.width-9,0,9,pic.height,0,0,mx+1,810);
        box(g,0,0,mx,810,0,lin(g,0,0,mx,0,'#100e2200','#0c071dbc'));
        for(let j=44;j<mx;j+=220){
          box(g,j,0,34,525,3,alloy(g,j,0,34,525,true));
          box(g,j+34,0,15,525,0,'#211328')
        }
        g.restore()
      }
    }
    if(my>0){
      const rnd=rngFrom(57);
      box(g,0,-my,720,my+1,0,lin(g,0,-my,0,0,'#091934','#182b46'));
      for(let j=0;j<55;j++)star(g,rnd()*720,-rnd()*my,1+rnd()*3,'#fff7c780',4);
      box(g,0,809,720,my+2,0,lin(g,0,809,0,810+my,'#221c2a','#211529'));
      for(let j=0;j<130;j++){
        const x=rnd()*720,y=810+rnd()*my;
        poly(g,[[x,y],[x+rnd()*180,y]],'#edb5740e',1.6)
      }
      for(const x of [69,651]){
        poly(g,[[x,-my],[x,-48]],'#593827',4);
        oval(g,x,-43,15,22,'#db7643');dot(g,x,-44,63,radial(g,x,-44,63,'#ffce6384','#fdca5900'))
      }
    }
    g.restore()
  }
  GAMES.glass={init,guide,backdrop,validate,progress:s=>s.lit.slice(),badges,down,move,tap,up,draw,portrait,restart,
    live:s=>now()-(fx.get(s)?.at??-10)<.53,restore:s=>fx.delete(s)};
})();
