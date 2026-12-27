// Frozen chimes. Air pockets expose adjacent seams. Each crystal is a small
// fracture graph; hitting the same spot twice cannot remove another seam.
(() => {
  const {PI,abs,sin,cos,exp,min,max,round,floor,hypot,sqrt,atan2}=Math;
  const tau=2*PI,cap=(x,a=0,b=1)=>max(a,min(b,x)),now=()=>performance.now()/1000;
  const distance=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]);
  const tabs=[108,234,360,486,612],leafAt=[218,533],center=[360,448];
  // Each pocket stores x, y, the middle of the sweet spot and its prerequisites.
  const pieces=[
    {name:'月牙',slot:2,base:'#88d9ea',dark:'#267895',metal:'#eaa746',size:116,
      outline:[[152,354],[249,276],[473,287],[573,373],[533,550],[436,615],[224,590],[144,512]],
      joints:[[235,369,78,0],[473,484,103,1]]},
    {name:'琥珀',slot:0,base:'#ffc868',dark:'#aa591f',metal:'#e47732',size:91,
      outline:[[199,310],[409,259],[545,327],[586,485],[441,609],[236,601],[133,484]],
      joints:[[477,359,118,0],[252,402,76,1],[421,540,95,3]]},
    {name:'贝壳',slot:4,base:'#edb6db',dark:'#955480',metal:'#db7f91',size:98,
      outline:[[112,412],[237,334],[355,264],[548,301],[599,476],[525,571],[308,622],[163,552]],
      joints:[[204,441,88,0],[498,371,132,0],[338,538,114,3]]},
    {name:'星芒',slot:1,base:'#929ee4',dark:'#3e508d',metal:'#6f8ed5',size:129,
      outline:[[163,369],[315,261],[480,272],[552,365],[522,490],[559,555],[378,612],[217,541]],
      joints:[[432,327,86,0],[261,392,126,1],[466,493,95,3],[320,542,133,7]]},
    {name:'小鱼',slot:3,base:'#81dbbf',dark:'#157862',metal:'#3caa92',size:111,
      outline:[[125,369],[258,283],[522,303],[609,424],[532,558],[349,613],[144,545]],
      joints:[[203,377,115,0],[490,379,82,0],[233,510,98,1],[474,512,138,6]]}
  ];
  const full=i=>(1<<pieces[i].joints.length)-1;
  const hook=i=>[132+114*pieces[i].slot,106];
  const complete=p=>p.hung||p.kept;
  const armed=(p,node,j)=>!(p.hit&(1<<j))&&(p.hit&node[3])===node[3];
  const count=mask=>mask.toString(2).replaceAll('0','').length;
  const blank=old=>({hit:0,exact:0,wrong:false,hung:false,kept:old?complete(old):false,opened:old?.opened||false,
    careful:old?.careful||false,matched:old?.matched||false});
  const fresh=()=>({index:0,leaf:false,rung:0,blocks:pieces.map(()=>blank())});
  const progress=s=>s.blocks.map(complete);
  const badges=s=>[s.blocks.some(p=>p.careful),s.blocks.some(p=>p.matched),s.rung>=3,
    progress(s).every(Boolean),s.leaf];
  const freeLeaf=s=>s.index===1&&!s.leaf&&s.blocks[1].hit===full(1);
  const expanded=s=>s.blocks[s.index].hung&&!freeLeaf(s);
  function check(v){if(!v)throw new Error('Invalid ice save')}
  function shape(o,names){
    check(o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===names.length&&
      names.every(n=>Object.prototype.hasOwnProperty.call(o,n)));
  }
  function integer(v,low,high){check(Number.isInteger(v)&&v>=low&&v<=high);return v}
  function bool(v){check(typeof v==='boolean');return v}
  function validate(s,solved){
    shape(s,['index','leaf','rung','blocks']);
    check(Array.isArray(s.blocks)&&s.blocks.length===pieces.length);
    const blocks=Array.from(s.blocks,(p,i)=>{
      shape(p,['hit','exact','wrong','hung','kept','opened','careful','matched']);
      const b={hit:integer(p.hit,0,full(i)),exact:integer(p.exact,0,full(i)),wrong:bool(p.wrong),
        hung:bool(p.hung),kept:bool(p.kept),opened:bool(p.opened),careful:bool(p.careful),matched:bool(p.matched)};
      check((b.exact & b.hit)===b.exact);
      pieces[i].joints.forEach((node,j)=>{
        if(b.hit&(1<<j))check((node[3]&b.hit)===node[3]);
      });
      if(b.hung||b.wrong)check(b.hit===full(i));
      if(b.kept||b.careful||b.hit===full(i))check(b.opened);
      if(b.exact===full(i))check(b.careful);
      if(!b.kept){
        check(b.matched===(b.hung&&!b.wrong));
      }
      return b;
    });
    const total=blocks.filter(complete).length;
    const out={index:integer(s.index,0,pieces.length-1),leaf:bool(s.leaf),
      rung:integer(s.rung,0,total),blocks};
    check(!s.leaf||blocks[1].opened);
    check(typeof solved==='boolean'&&(!solved||total>=3));
    return out;
  }
  const motion=new WeakMap();
  function fx(s,duration=0){
    if(!motion.has(s))motion.set(s,{until:0,kicks:[],impact:null});
    const a=motion.get(s);
    if(duration)a.until=max(a.until,now()+duration);
    return a;
  }
  const live=s=>(motion.get(s)?.until||0)>now();
  const restore=s=>motion.delete(s);
  function restart(s){
    s.blocks[s.index]=blank(s.blocks[s.index]);
    restore(s);
  }
  function guide(s){
    const i=s.index,piece=pieces[i],p=s.blocks[i],ready=p.hit===full(i),done=progress(s).filter(Boolean).length;
    return [
      freeLeaf(s)?'琥珀冰里有一片金叶':p.hung?'拨一拨上方的风铃':ready?'把铃片拖到同图案的挂钩':
        '按住亮气泡，上拉蓄力再松手',
      (freeLeaf(s)?'将金叶拖出碎冰':p.hung?'点下方的冰块可以换一块':ready?'认一认铃片上的图案':
        piece.name+'冰 · 拉到金线再松手')+' · '+done+'/5',
      '大气泡是冰层薄弱处，发亮的可以先敲。向上拉到金线再松手。裂纹会通到下一处气泡。铃片露出来就能挂上去。',
      '从下方任选冰块。按亮气泡上拉到金线松手，直到每条裂纹都打开。把中央铃片拉到上方相同图案处。挂好三枚后横扫风铃。第二块琥珀冰左下还有一片金叶，把它拖到冰块外面。'
    ];
  }
  function down(s,p){
    const [x,y]=p,i=s.index,current=s.blocks[i];
    if(y>=658&&y<=800&&x>=36&&x<=684)return {kind:'select',id:cap(round((x-108)/126),0,4)};
    if(y>51&&y<(expanded(s)?503:249)&&x>39&&x<681 && s.blocks.some(complete))return {kind:'swing',mask:0};
    if(freeLeaf(s)&&distance(leafAt,p)<60)return {kind:'leaf'};
    if(current.hung){
      if(distance(p,[579,555])<54)return {kind:'restart'};
      note(freeLeaf(s)?'把左下角的金叶拖出来':'点下方的冰块换一块，或拨动风铃');
      return null;
    }
    if(current.hit===full(i)){
      if(distance(p,center)<110)return {kind:'carry',i};
      note('抓住铃片，拖到上面同图案的挂钩');
      return null;
    }
    const j=pieces[i].joints.findIndex((node,k)=>armed(current,node,k)&&distance(node,p)<59);
    if(j<0){note('从浮到表面的亮气泡起手');return null}
    return {kind:'hammer',i,j,force:0,correct:false};
  }
  function choice(s,q,p){
    if(q.kind==='select'){
      if(p[1]>=637&&abs(p[0]-tabs[q.id])<75){
        s.index=q.id;
        fx(s).impact=null;
        beep('glass');
      }
      return true;
    }
    if(q.kind==='restart'){
      if(distance(p,[579,555])<60){restart(s);beep('tick');note('重新凿冰，已挂好的铃片会保留')}
      return true;
    }
    return false;
  }
  function swing(s,i,sign){
    const a=fx(s,1.74);
    a.kicks[i]={at:now(),sign};
    beep('chime');
  }
  function move(s,q,p){
    if(q.kind==='hammer'){
      const force=cap(q.start[1]-p[1],0,206);
      const exact=abs(force-pieces[q.i].joints[q.j][2])<=23;
      if(exact&&!q.correct)beep('tick');
      q.force=force;q.correct=exact;
    }
    if(q.kind==='swing'&&abs(p[0]-q.start[0])>=12){
      const prev=q.prev;
      for(let j=0;j<pieces.length;j++){
        if(!complete(s.blocks[j])||q.mask&(1<<j))continue;
        const x=hook(j)[0],t=cap((x-prev[0])/(p[0]-prev[0]||1));
        const y=prev[1]+(p[1]-prev[1])*t;
        if(abs(prev[0]+(p[0]-prev[0])*t-x)>36||y<107||y>(expanded(s)?503:239))continue;
        q.mask|=1<<j;
        swing(s,j,Math.sign(p[0]-q.start[0]));
      }
    }
  }
  function up(s,q,p){
    if(choice(s,q,p))return;
    const i=s.index,a=s.blocks[i];
    if(q.kind==='swing'){
      const n=count(q.mask);
      if(n){
        if(s.rung<3&&n>=3)note('风把它们连成了一串');
        s.rung=max(s.rung,n);moveCount(true,true,n);
      }
    }else if(q.kind==='leaf'){
      if(distance(p,leafAt)>119&&(p[0]<143||p[1]<284||p[0]>574||p[1]>612)){
        s.leaf=true;moveCount(true);burst(...p,13,'#ffe085');beep('spark');
        note('找回纪念物 · 冰封金叶');
      }else note('把金叶再往外拖一点');
    }else if(q.kind==='carry'){
      const [x,y]=hook(i);
      const fits=abs(x-p[0])<=56 && p[1]>=35 && p[1]<=225;
      if(fits){
        a.hung=true;
        if(!a.wrong)a.matched=true;
        swing(s,i,1);burst(x,y+30,13,'#ffe089');moveCount(true);
        note(freeLeaf(s)?'还有一片金叶，拖出冰块就能收下':'铃片挂好了，横着拨一拨');
      }else{
        if(p[1]<253){a.wrong=true;moveCount(false)}
        note('看铃片上的纹样，挂到同图案的铜钩');
      }
    }else if(q.kind==='hammer'){
      const [x,y,required]=pieces[i].joints[q.j];
      const ok=q.force>=required-23&&abs(q.start[0]-p[0])<=104;
      const event=fx(s,ok ? .86 : .31);
      event.impact={i,j:q.j,x,y,ok,at:now(),power:q.force};
      if(!ok){
        note('沿亮线往上拉，到金色刻度再放手');beep('tick');
        return;
      }
      a.hit|=1<<q.j;
      if(q.correct)a.exact|=1<<q.j;
      if(a.exact===full(i))a.careful=true;
      beep('crack');moveCount(true,q.correct);
      if(a.hit===full(i)){
        a.opened=true;
        burst(360,443,12,'#d9ffff');
        note(freeLeaf(s)?'铃片旁边藏着一片金叶':'冰裂开了，把铃片挂上去');
      }else if(!q.correct)note('敲开了，下一击可以轻些');
    }
  }
  // Static, finely grained surfaces are cached independently from the active
  // fracture front. Hanging bells and the charging mallet use real transforms.
  const cache=new Map();
  const quiet=()=>typeof reduced!=='undefined'&&reduced;
  function image(key,w,h,make,scale=1.35){
    if(!cache.has(key))cache.set(key,surface(round(w*scale),round(h*scale),(g,a,b)=>{
      g.scale(a/w,b/h);make(g);
    }));
    return cache.get(key);
  }
  function curve(g,d,ink,width=0){
    const p=new Path2D(d);
    if(width>0){g.strokeStyle=ink;g.lineWidth=width;g.lineCap='round';g.lineJoin='round';g.stroke(p)}
    else{g.fillStyle=ink;g.fill(p)}
  }
  function polygon(g,pts){
    g.beginPath();
    pts.forEach(([x,y],j)=>j?g.lineTo(x,y):g.moveTo(x,y));
    g.closePath();
  }
  function gleam(g,x,y,r,color='#ffffd3'){
    dot(g,x,y,r*2.6,radial(g,x,y,r*2.6,color+'a3',color+'00'));
    star(g,x,y,r,color,4);
  }
  function brass(g,a,b){
    return lin(g,a,0,b,0,'#58321a','#f5b948','#fff2b0','#c37b29','#f4b94c','#834721');
  }
  function motif(g,i,x,y,k,ink,back){
    turn(g,x,y,k,0,()=>{
      if(!i){
        curve(g,'M9 -19 C-6 -18 -5 14 19 7 A20 20 0 1 1 9 -19Z',ink);
        star(g,8,-5,6,ink,4);
      }else if(i===1){
        curve(g,'M0 -23 C-4 -12 -17 -6 -16 5 C-16 26 16 26 16 5 C15 -6 6 -12 0 -23Z',ink);
        curve(g,'M-9 3 Q-11 11 -3 13',back,2.7);
      }else if(i===2){
        for(let j=-2;j<=2;j++)turn(g,0,15,1,j*.48,()=>oval(g,0,-18,6.6,17,ink));
        box(g,-8,11,16,7,2,ink);
        for(const j of [-1,1])poly(g,[[j*3,7],[j*7,-14]],back,1.8);
      }else if(i===3){
        star(g,0,0,24,ink);
        star(g,0,0,10,back);
      }else{
        poly(g,[[-7,-1],[-23,-14],[-23,14]],ink);
        oval(g,3,0,17,12,ink,.06);
        dot(g,12,-3,2.4,back);
        poly(g,[[0,-5],[-3,0],[1,5]],back,2);
      }
    });
  }
  function ridges(g,y,amount,seed,color){
    const r=rngFrom(seed),pts=[[0,810]];
    for(let x=0;x<=725;x+=9)pts.push([x,y+amount*(.53*sin(x*.019+seed)+.36*cos(x*.041)+r()*.29)]);
    poly(g,pts.concat([[720,810]]),color);
  }
  function pine(g,x,y,r,ink){
    turn(g,x,y,r,0,()=>{
      box(g,-3,-117,6,118,1,'#422e2b');
      for(let n=0;n<6;n++){
        const y=-149+n*21,w=9+n*6;
        poly(g,[[-w,y+38],[-w*.61,y+24],[-w*.81,y+25],[0,y-16],
          [w*.81,y+25],[w*.61,y+24],[w,y+38],[0,y+30]],ink);
        poly(g,[[-w*.93,y+37],[-w*.61,y+21],[-w*.8,y+25],[0,y-14],
          [w*.43,y+19],[0,y+4],[-w*.13,y+23]],'#e2f3eddb');
        oval(g,w*.38,y+27,w*.42,4,'#b2d7e4',.34);
      }
    });
  }
  function backdrop(){
    return image('winter',720,810,g=>{
      const r=rngFrom(1222);
      box(g,19,20,682,761,33,lin(g,0,0,0,697,'#20526e','#6291ad','#f2c8a3','#8dc1cb','#28597a'));
      g.save();g.beginPath();g.roundRect(19,20,682,761,33);g.clip();
      dot(g,545,226,176,radial(g,545,226,176,'#ffefa9','#ffe1aba7','#ffe5b700'));
      dot(g,545,226,42,'#fff9de');
      for(let i=0;i<68;i++){
        const x=r()*710,y=155+95*r();
        oval(g,x,y,13+68*r(),2+5*r(),'#ffe9c245');
      }
      for(const [x,y,k] of [[196,185,1.17],[521,306,1.24],[77,272,1.3],[339,239,.84],[631,219,1.1]]){
        turn(g,x,y,k,0,()=>{
          poly(g,[[-235,225],[-73,76],[-40,64],[0,0],[29,34],[46,27],[115,127],[225,240]],
            lin(g,-81,37,82,100,'#6995a7','#a2b7bf','#538098','#446787'));
          poly(g,[[-145,151],[-74,76],[-40,63],[0,0],[29,34],[46,27],[95,95],
            [57,69],[55,89],[26,47],[16,61],[5,34],[-41,126],[-34,77],[-86,136],[-71,100]],
            lin(g,-20,15,45,100,'#fff8e6','#f6f2db','#b6dce7'));
          poly(g,[[16,54],[44,103],[72,152],[80,191],[38,140]],'#cce1e066');
        });
      }
      ridges(g,361,38,18,'#b2cdd5');ridges(g,389,51,11,'#42748c');
      for(let j=0;j<35;j++)pine(g,720*r(),447+r()*36,.23+r()*.4,'#285971');
      box(g,0,458,720,356,0,lin(g,0,457,0,796,'#ddecf1','#79aebb','#377b99','#1c435a'));
      for(let j=0;j<420;j++){
        const x=720*r(),y=462+r()*201;
        oval(g,x,y,3+r()*23,.2+r()*1.7,abs(x-538)<69*r()?'#ffdeaeb9':'#d8f1ff4b');
      }
      for(const side of [-1,1]){
        for(let j=0;j<6;j++)pine(g,360+(316-j*28)*side,561-j*12,1.44-j*.19,'#193d53');
        oval(g,360+side*284,581,201,56,'#dbedf1',side*-.17);
        oval(g,360+side*323,616,229,54,'#94c5d4',side*-.28);
      }
      for(let i=0;i<184;i++){
        const x=r()*720,y=r()*682;
        dot(g,x,y,1+r()**4*4,'#f5fcffe0');
      }
      for(const x of [25,669]){
        box(g,x,18,26,658,6,lin(g,x,0,x+26,0,'#774331','#d18f52','#70462d','#5c2d21'));
        for(let j=0;j<24;j++){
          const dx=x+r()*21,y=r()*626+15;
          poly(g,[[dx,y],[dx+2,y+37]],'#50281b66',1.3);
        }
      }
      for(let j=0;j<46;j++){
        const x=20+r()*680,y=38+r()*9,k=11+r()**4*102;
        poly(g,[[x-12,y],[x+11,y],[x+5,y+k*.67],[x,y+k]],'#c3e3ecb8');
        poly(g,[[x-6,y],[x,y+k],[x+4,y+k*.43]],'#f1ffffbd');
      }
      paperGrain(g,0,0,720,781,.22);g.restore();
      box(g,20,19,680,761,32,null,'#61402b',4);
    });
  }
  function bellImage(i){
    const b=pieces[i];
    return image('bell'+i,106,198,g=>{
      g.translate(53,98);
      const h=b.size/2;
      const body=lin(g,-31,0,31,0,'#39261e',b.metal,'#ffe4a1','#fff4c1',b.metal,
        b.metal,'#765131','#ffda91','#4a2d23');
      ring(g,0,-h-10,10,'#633a21',5);ring(g,0,-h-11,10,'#ffe092',2);
      box(g,-30,-h,60,2*h,8,body,'#513118',2.4);
      oval(g,0,-h+3,29,6,brass(g,-29,29));
      box(g,-25,-h+12,3,2*h-24,1,'#fff3c55e');
      for(const sign of [-1,1]){
        for(const l of [6,10]){
          const y=sign*(h-l);
          box(g,-30,y,60,1.5,0,'#543016c5');box(g,-30,y+1.5,60,1,0,'#ffeba585');
        }
        for(let n=0;n<7;n++)star(g,-23+7.5*n,sign*(h-17),2.3,'#7c481c91',4);
      }
      oval(g,0,h-2,29,5,'#33211d');
      oval(g,0,h+1,26,3,'#67462f');
      poly(g,[[0,h],[0,h+18]],'#593019',2);
      dot(g,0,h+20,8,radial(g,-2,h+17,11,'#fff9a3',b.metal,'#874219'));
      dot(g,0,1,24,brass(g,-24,24));dot(g,0,0,21,lin(g,-22,-9,22,14,b.dark,'#183744'));
      motif(g,i,0,1,.74,'#ffe19e',b.dark);
      paperGrain(g,-28,-h,56,h*2,.25);
    },2);
  }
  function bell(g,i,x,y,k,angle=0){
    turn(g,x,y,k,angle,()=>g.drawImage(bellImage(i),-53,-98,106,198));
  }
  function leaf(g,x,y,scale,angle){
    turn(g,x,y,scale,angle,()=>{
      const mat=lin(g,-27,-14,23,14,'#8d4119','#f6b335','#fff996','#fea531','#a04917');
      shadowBox(g,-1,12,3,29,1,'#915d2e',4);
      curve(g,'M0 20 Q-32 18 -31 -16 L-17 -13 Q-20 -31 0 -45 Q23 -28 17 -12 L32 -19 Q33 14 0 20Z',mat);
      for(let n=0;n<3;n++)for(let d of [-1,1]){
        const yy=13-n*12;
        poly(g,[[0,yy],[d*(22-n*3),yy-16]],'#954816b8',1.8);
      }
      poly(g,[[0,-38],[0,37]],'#813b14ba',2);
    });
  }
  function rail(g,s,t,big,portrait,trial){
    const y=portrait?124:72;
    for(let j=0;j<2;j++){
      const x=j?606:114;
      poly(g,[[x,21],[x+3,y-23]],'#633d27',6);
      poly(g,[[x+1,21],[x+4,y-23]],'#ffdd83',2);
    }
    shade(g,.36,8,13,1);
    box(g,46,y-32,628,66,27,lin(g,0,y-32,0,y+34,'#e4ab57','#9a5024','#753a20','#46271b'),'#5b311c',4);
    clearShade(g);
    box(g,56,y-24,608,49,22,lin(g,20,y-24,27,y+24,'#4b7870','#18434e','#0b333c'),'#f1c16e',2);
    for(const x of [76,644]){
      dot(g,x,y,9,brass(g,x-9,x+9));poly(g,[[x-4,y-3],[x+4,y+3]],'#805621',2);
    }
    const f=fx(s);
    for(let i=0;i<pieces.length;i++){
      const [x]=hook(i),p=s.blocks[i],b=pieces[i];
      const hot=trial&&i===s.index;
      const valid=hot&&trial.pos&&abs(trial.pos[0]-x)<=56&&trial.pos[1]<225;
      if(hot)dot(g,x,y,43,radial(g,x,y,43,valid?'#acffcb':'#fff59f','#f1be4200'));
      dot(g,x,y,26,brass(g,x-26,x+26));
      dot(g,x,y,23,b.dark);
      ring(g,x,y,24,valid?'#b7ffb2':'#ffeba4',hot?4.8:2);
      motif(g,i,x,y,.87,'#fff2bb',b.dark);
      ring(g,x,y+39,8,'#72381c',6);
      ring(g,x,y+38,8,'#ffdb80',3);
      if(!complete(p)){
        if(big){
          poly(g,[[x,y+43],[x,y+110]],'#fff6d69b',2);
          ring(g,x,y+118,8,'#fff1c0cb',2.2);
        }
        continue;
      }
      const k=portrait?1.66:big?1.39:.73;
      const d=big?(portrait?258:176)+[32,-8,21,-17,4][i]:12;
      const prev=f.kicks[i],time=prev?t-prev.at:5;
      const delta=prev&&time<1.74?prev.sign*sin(time*17)*exp(-2.82*time):0;
      const a=(quiet()||portrait?0:delta*(big ? .19 : .36))+(portrait ? .028*sin(i*5.11) : 0);
      turn(g,x,y+39,1,a,()=>{
        poly(g,[[1,3],[1,d+8]],'#3f342ec9',4);
        poly(g,[[0,3],[0,d+8]],'#efd999',1.7);
        if(big){
          const yy=d*.67;
          dot(g,0,yy,11,radial(g,-3,yy-3,14,'#fffac5',b.metal,b.dark));
          ring(g,0,yy,11,'#d59533',1.4);
        }
        shade(g,.33,7,11,3);
        bell(g,i,0,d+(b.size*.5+11)*k,k);
        clearShade(g);
        if(!portrait&&!quiet()&&time<.64) {
          g.save();g.globalAlpha=cap(1-time/.64);
          const yy=d+(b.size*.5+11)*k;
          for(const sign of [1,-1])ring(g,0,yy,44*k+time*36,'#ffedab',3,
            sign>0?-.44:PI-.44,sign>0?.44:PI+.44);
          g.restore();
        }
      });
    }
    if(s.leaf)leaf(g,646,y+60,.59,-.18);
  }
  function bench(){
    return image('bench',682,425,g=>{
      const r=rngFrom(262);
      box(g,1,8,680,417,22,'#543020');
      box(g,2,0,678,407,21,lin(g,0,0,650,373,'#fcc982','#9c5630','#e9b873','#844824'),'#603720',4);
      for(let j=0;j<125;j++){
        const y=r()*396+3,x=10+r()*502;
        poly(g,[[x,y],[x+64,y+r()*3],[x+155,y+r()*5]],j%2?'#fff2cb3c':'#56302129',1+r());
      }
      box(g,14,12,654,385,17,'#451f17');
      box(g,20,21,642,371,11,lin(g,0,0,655,377,'#133c4c','#2c575e','#0e3344','#143343'));
      for(let i=0;i<98;i++){
        const x=22+r()*634,y=23+r()*364;
        const k=r()*87,dx=k*cos(x*4),dy=k*sin(x*4);
        poly(g,[[x,y],[cap(x+dx,22,654),cap(y+dy,21,388)]],'#ceeaf022',.7+r());
      }
      for(let j=0;j<351;j++){
        const x=r()*622+30,y=r()*345+30;
        dot(g,x,y,1+r()**4*4,j%2?'#375761bf':'#b3d1df58');
      }
      for(const x of [34,649])for(const y of [36,375]){
        tactile(g,x,y,8,'#ffe4a6','#b5702b');
        poly(g,[[x+3,y-4],[x-3,y+4]],'#372419',2);
      }
      paperGrain(g,18,16,655,376,.43);
    });
  }
  // The inner core, translucent side walls and bevels use the same outline.
  // Bubbles and hairline stress marks stay put when a frame is replayed.
  function bubble(g,x,y,r){
    dot(g,x,y,r,radial(g,x-r*.28,y-r*.33,r*1.4,'#e6ffff06','#d7f7ff3d','#37637eaf','#ebffffa9'));
    ring(g,x,y,r,'#fafefde5',max(.75,r*.074));
    ring(g,x,y,r*.78,'#27506676',max(.65,r*.11),.19,1.98);
    oval(g,x-r*.31,y-r*.42,r*.34,r*.18,'#ffffffcd',-.56);
    dot(g,x+r*.48,y+r*.35,r*.13,'#ecfdffcd');
  }
  function brokenLine(a,b,rnd,n=8,amount=.065){
    const dx=b[0]-a[0],dy=b[1]-a[1];
    const out=[a];
    for(let j=1;j<n;j++){
      const v=(rnd()-.5)*amount,u=(j+rnd()*.47)/n;
      out.push([a[0]+dx*u-dy*v,a[1]+dy*u+dx*v]);
    }
    out.push(b);return out;
  }
  function crystal(i){
    const item=pieces[i],points=item.outline;
    const r=rngFrom(7314+97*i),tint=item.base;
    return image('core'+i,540,415,g=>{
      g.translate(-90,-244);
      const inner=points.map(([x,y])=>[360+(x-360)*(.85+.095*r()),448+(y-448)*(.79+.17*r())]);
      const floor=points.map(([x,y])=>[360+(x-360)*.991,y+24]);
      poly(g,floor,item.dark);
      for(let j=0;j<points.length;j++){
        const k=(j+1)%points.length;
        const a=points[j],b=points[k],c=floor[k],d=floor[j];
        poly(g,[a,b,c,d],lin(g,...a,...b,item.dark,tint,item.dark,'#ace6ed',item.dark));
        poly(g,[a,d,c],'#edffff69',1.95);
        for(let n=0;n<13;n++){
          const h=r(),x=a[0]+(b[0]-a[0])*h,y=a[1]+(b[1]-a[1])*h;
          poly(g,[[x,y],[x+4,y+21]],n%2?'#152e503b':'#e9fffc62',1.8);
        }
      }
      poly(g,points,lin(g,130,283,534,616,'#faffff',tint,item.dark,tint,'#c8fbff'));
      g.save();polygon(g,points);g.clip();
      for(let j=0;j<points.length;j++){
        const k=(j+1)%points.length;
        const shade=[tint+'8a','#ffffff63','#3a658c3b','#e1ffff2c'][j%4];
        poly(g,[points[j],points[k],[301,452]],shade);
      }
      // The brass shape is visible through the ice, less saturated and
      // slightly displaced in each of the shallow refracting facets.
      g.save();g.globalAlpha=.82;
      bell(g,i,360,441,1.67,.12*sin(i*4));g.restore();
      for(let k=0;k<4;k++){
        g.save();
        polygon(g,[[325+29*k,255],[427+53*k,382],[267+42*k,604]]);g.clip();
        g.globalAlpha=.28;
        bell(g,i,353+r()*18,432+r()*17,1.73,.12*sin(i*4));
        g.restore();
      }
      poly(g,points,lin(g,146,349,566,600,tint+'a7','#f8ffff32',tint+'7c','#d7f8ff62'));
      if(i===1){g.save();g.globalAlpha=.55;leaf(g,...leafAt,.91,-.58);g.restore()}
      for(let n=0;n<9;n++){
        const x=116+r()*423,y=284+r()*274;
        const end=[x+85+r()*30,y+45+r()*55];
        poly(g,brokenLine([x,y],end,r,19,.045),'#f3ffff64',.7+r());
      }
      for(let n=0;n<145;n++){
        const x=85+r()*513,y=274+r()*370,sz=.9+r()**5*7.5;
        if(n%4===2){
          for(let j=0;j<5;j++)dot(g,x+r()*30,y+r()*19,.7+r()*1.6,'#f2ffffac');
        }
        bubble(g,x,y,sz);
      }
      for(let j=0;j<points.length;j++){
        const k=(j+1)%points.length;
        const a=points[j],b=points[k],c=inner[k],d=inner[j];
        poly(g,[a,b,c,d],lin(g,...a,...b,'#f2fefdda',tint+'58','#ebffffaf',tint+'ae'));
        poly(g,[a,c,d],j%2?'#ffffff77':item.dark+'4f');
        poly(g,[a,d,c],'#ffffffa9',1.37);
        for(let n=0;n<76;n++){
          const x=r(),u=r()*1.56;
          dot(g,a[0]+(b[0]-a[0])*x+(d[0]-a[0])*u,
            a[1]+(b[1]-a[1])*x+(d[1]-a[1])*u,.6+r()*2.8,'#eefeff85');
        }
      }
      poly(g,[[164,614],[408,230],[468,230],[197,614]],'#f6ffff32');
      poly(g,[[211,614],[484,230],[499,230],[228,614]],'#ffffff4e');
      paperGrain(g,90,245,541,413,.22);
      g.restore();
      poly(g,points,'#ecfffc',3.5,true);poly(g,inner,'#defaffd0',1.2,true);
      gleam(g,...points[1],12,'#ffffff');
    });
  }
  function shard(g,x,y,r,c,angle){
    turn(g,x,y,r,angle,()=>{
      poly(g,[[-.97,.32],[-.43,-.77],[.8,-.39],[.75,.55],[-.36,.84]],c);
      poly(g,[[-.97,.32],[-.43,-.77],[.03,-.06]],'#e4fffee0');
      poly(g,[[-.4,-.73],[.8,-.39],[.03,-.06]],'#ffffff60');
      poly(g,[[-.97,.32],[.03,-.06],[.75,.55],[-.36,.84]],'#0a355545');
      poly(g,[[-.97,.32],[-.43,-.77],[.8,-.39],[.75,.55],[-.36,.84]],'#edffffc9',.068,true);
    });
  }
  function rays(g,i,j,k){
    if(k<=0)return;
    const {outline,joints,dark}=pieces[i],r=rngFrom(885+41*i+j);
    const [x,y]=joints[j];
    g.save();polygon(g,outline);g.clip();
    for(let n=0;n<7;n++){
      const angle=n*tau/7+.63*r(),d=91+r()*181;
      const end=[x+cos(angle)*d,y+sin(angle)*d];
      const line=brokenLine([x,y],end,r,16,.089);
      const reach=min(line.length,max(2,round(k*line.length)));
      const drawn=line.slice(0,reach),thick=n%3===0?4.6:2.55;
      poly(g,drawn,dark+'d2',thick+1.5);
      poly(g,drawn.map(([a,b])=>[a-.8,b-1.4]),'#ffffffed',thick*.67);
      for(const p of [1,3,5,9]){
        const a=angle+(r()-.5)*2.27;
        const d=32+47*r(),point=line[p];
        const branch=brokenLine(point,[point[0]+d*cos(a),point[1]+d*sin(a)],r,6,.21);
        if(reach>p+1)poly(g,branch,'#f5ffffcf',1.2);
      }
    }
    dot(g,x,y,24,radial(g,x,y,24,'#ffffffea','#e2fbff79','#bad5ea00'));g.restore();
  }
  function cracks(g,i,p,e,t){
    const piece=pieces[i],fresh=e?.ok&&e.i===i;
    const age=fresh?t-e.at:2,release=p.hit===full(i);
    const scatter=quiet()||!fresh?1:cap((age-.09)/.44);
    const opacity=release?1-scatter:1;
    if(opacity>.01){
      g.save();g.globalAlpha=opacity;
      shade(g,.49,18,25,8);
      g.drawImage(crystal(i),90,244,540,415);clearShade(g);
      piece.joints.forEach((node,j)=>{
        if(p.hit&(1<<j))rays(g,i,j,fresh&&e.j===j&&!quiet()?cap(age/.25):1);
      });
      g.restore();
    }
    if(release){
      const rand=rngFrom(244+i);
      g.save();g.globalAlpha=cap(scatter*5);
      for(let k=0;k<53;k++){
        const a=k*2.4,d=1+rand()*.76,r=5+23*rand()**1.5;
        const x=360+cos(a)*(97+69*d)*(.65+.35*scatter);
        const y=448+sin(a)*(57+48*d)*(.67+.33*scatter)+41*scatter-75*sin(PI*scatter);
        shard(g,x,y,r*(1.4-.4*scatter),k%3?piece.base:'#eeffff',a+scatter*2.3);
      }
      g.restore();
    }
    if(fresh&&age<.59&&!quiet()){
      const rand=rngFrom(8763+e.j);
      const a=age/.59;
      g.save();g.globalAlpha=cap(1-a*a);
      for(let k=0;k<27;k++){
        const turn=rand()*tau,d=43+rand()*129;
        const x=e.x+sin(turn)*d*a;
        const y=e.y+(cos(turn)*d-213)*a+266*a*a;
        shard(g,x,y,rand()*12+4,piece.base,turn+a*6);
      }
      g.restore();
    }
  }
  function pocket(g,node,ready,hold){
    const [x,y,pressure]=node;
    if(!ready){bubble(g,x,y,16);return}
    dot(g,x,y,54,radial(g,x,y,54,'#fffbe3ea','#ffffff69','#edf9ff00'));
    bubble(g,x,y,31);
    ring(g,x,y,33,'#174865b8',5);ring(g,x,y,33,'#ffe194',3);
    poly(g,[[x-6,y-11],[x-17,y-26]],'#fffceb',3);
    if(hold)return;
    dot(g,x,y,20,'#10465fd1');arrow(g,[x,y+10],[x,y-10],'#ffec99',4.6,10);
    for(let k=0;k<3;k++)dot(g,x,y-44-9*k,3.5-k*.62,'#fff5c7');
    poly(g,[[x-19,y-pressure],[x+19,y-pressure]],'#23435d',7);
    poly(g,[[x-19,y-pressure],[x+19,y-pressure]],'#ffdc74',4);
  }
  function mallet(g,x,y,k,angle){
    turn(g,x,y,k,angle,()=>{
      shade(g,.42,8,10,3);
      box(g,-10,-58,150,23,12,lin(g,0,-58,0,-35,'#78391d','#e4a654','#a05a32','#673e26'));
      clearShade(g);
      box(g,78,-60,63,26,12,'#774630');
      for(let n=0;n<7;n++)poly(g,[[82+8*n,-56],[86+8*n,-36]],'#bf8054',3);
      const metal=lin(g,-29,0,29,0,'#395261','#acb2b0','#f5fbfa','#8a9aa1','#455c69','#ebf6ec','#375361');
      box(g,-27,-92,54,89,7,metal,'#34515f',2);
      for(const yy of [-93,-14]){
        box(g,-32,yy,64,13,4,metal,'#294858',2);
        box(g,-28,yy+3,53,1,0,'#fffdea');
      }
      box(g,-30,-67,60,38,5,brass(g,-30,30));
      dot(g,0,-47,11,'#724523');star(g,0,-47,8,'#ffd985',5);
    });
  }
  function charge(g,q){
    const [x,y,power]=pieces[q.i].joints[q.j];
    const u=x-55,end=y-q.force,tone=q.correct?'#a5f8ba':q.force>power+23?'#ff9966':'#effbff';
    box(g,u-13,y-185,26,190,13,'#143b4ee6','#d7ecff',2);
    box(g,u-7,max(y-177,end),14,min(q.force,177),7,tone);
    box(g,u-17,y-power-23,34,46,5,'#ffd24965','#ffd977',2.8);
    poly(g,[[u-20,y-power],[u+22,y-power]],'#ffdd6d',4);
    poly(g,[[x,y-29],[x,end]],'#fff3c6ac',3);
    const label=q.correct?'松手':q.force>power+23?'回落一点':'往上拉';
    box(g,x-91,y+45,182,42,19,'#103143d9',tone,1.6);
    textAt(g,label,x,y+66,24,tone);
    mallet(g,x+6,end,1,-.12-.24*q.force/182);
  }
  function suspended(g,s,q,t,big){
    const i=s.index,next=s.blocks[i],e=fx(s).impact;
    if(!big){
      g.drawImage(bench(),19,231,682,425);
      cracks(g,i,next,e,t);
      pieces[i].joints.forEach((node,j)=>{
        if(!(next.hit&(1<<j)))pocket(g,node,armed(next,node,j),q?.kind==='hammer'&&q.j===j);
      });
      if(next.hit===full(i)){
        g.save();
        if(!quiet()&&e?.i===i&&e.ok)g.globalAlpha=cap((t-e.at)/.4);
        if(freeLeaf(s)){
          const [x,y]=q?.kind==='leaf'?q.pos:leafAt;
          shade(g,.46,5,10);leaf(g,x,y,1.26,-.51);clearShade(g);gleam(g,x-12,y-39,11);
        }
        if(!next.hung&&q?.kind!=='carry'){
          shade(g,.6,10,17,4);bell(g,i,360,448,1.76);clearShade(g);
          gleam(g,396,409,10);
          arrow(g,[360,320],[360,284],'#ffec99',5,11);
        }
        g.restore();
      }
      if(q?.kind==='hammer')charge(g,q);
      else if(e&&e.i===i&&!quiet()&&t-e.at<.22){
        const a=(t-e.at)/.22;
        g.save();g.globalAlpha=cap(1-a*a);mallet(g,e.x,e.y-60*a,1,-.36*a);g.restore();
      }
    }else{
      dot(g,579,555,34,'#183b49df');ring(g,579,555,31,'#fbd683',3);
      ring(g,579,555,13,'#fffbd8',3.5,-.7,4.65);
      poly(g,[[588,542],[575,542],[580,552]],'#fffbd8');
      if(!s.rung){
        box(g,217,535,286,49,24,'#10364bd0','#f7dfa48a',2);
        textAt(g,'左右拨动铃片',360,559,25,'#fffbd2');
        for(const sign of [-1,1])arrow(g,[360+sign*96,559],[360+sign*119,559],'#ffdd7e',3,9);
      }
    }
    if(q?.kind==='carry'){
      shade(g,.49,9,17);
      bell(g,i,q.pos[0],q.pos[1],1.23,.09);clearShade(g);
    }
  }
  function miniature(g,i){
    const item=pieces[i];
    const shape=item.outline.map(([x,y])=>[(x-360)*.21,(y-442)*.195]);
    poly(g,shape.map(([x,y])=>[x,y+8]),item.dark);
    poly(g,shape,lin(g,-42,-32,51,34,'#fcffff',item.base,item.dark,item.base));
    for(let j=0;j<shape.length;j++){
      poly(g,[shape[j],shape[(j+1)%shape.length],[0,0]],j%2?'#ffffff4a':'#17375222');
    }
    poly(g,shape,'#e7ffffa6',2,true);
    dot(g,0,0,23,item.dark+'cc');motif(g,i,0,0,.93,'#fff1b5',item.dark);
  }
  function rack(g,s){
    box(g,30,653,660,130,22,'#452b22','#926332',4);
    box(g,35,651,650,119,17,lin(g,0,653,0,767,'#fdd999','#9c603a','#7b4629','#ebb165'));
    for(let i=0;i<5;i++){
      const x=tabs[i],p=s.blocks[i],current=i===s.index;
      box(g,x-59,661,118,97,17,lin(g,0,661,0,755,'#0c2437',current?'#2c6265':'#215269'),
        current?'#ffea99':'#5a3526',current?4:2);
      turn(g,x,707,1.05,(i-2)*.07,()=>miniature(g,i));
      if(current)poly(g,[[x-15,657],[x,644],[x+15,657]],'#ffe189');
      if(complete(p)){
        dot(g,x+39,741,16,'#1a6a56');ring(g,x+39,741,16,'#ffd886',2);
        poly(g,[[x+31,740],[x+37,747],[x+47,735]],'#fff8cb',3.7);
      }else if(p.hit){
        const portion=count(p.hit)/pieces[i].joints.length;
        box(g,x-38,744,76,5,3,'#072e44');box(g,x-38,744,76*portion,5,3,'#ffe68f');
      }
    }
  }
  function paint(g,s,q,portrait){
    const big=portrait||expanded(s),t=now();
    g.save();
    shade(g,.38,12,19);
    g.drawImage(backdrop(),0,0,720,810);clearShade(g);
    rail(g,s,t,big,portrait,q?.kind==='carry'?q:null);
    if(!portrait){
      suspended(g,s,q,t,big);
      rack(g,s);
    }else{
      for(const i of [0,2,3]){
        if(complete(s.blocks[i]))gleam(g,hook(i)[0]+31,476+(i%3)*25,13);
      }
    }
    g.restore();
  }
  GAMES.ice={init:fresh,validate,progress,badges,restart,restore,live,guide,down,move,up,tap:choice,
    draw:(g,s,q)=>paint(g,s,q,false),portrait:(g,s)=>paint(g,s,null,true)};
})();
