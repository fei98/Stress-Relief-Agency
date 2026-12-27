// Warm boundaries bloom together. The fan removes heat deliberately, so the
// result survives a pause, slow gestures and changing devices mid-pour.
(() => {
  const {abs,cos,floor,hypot,max,min,PI,round,sin,sqrt,tan}=Math;
  const TAU=2*PI;
  const clamp=(n,lo=0,hi=1)=>min(hi,max(lo,n));
  const smooth=n=>clamp(n)**2*(3-2*clamp(n));
  const blend=(a,b,t)=>a+(b-a)*t;
  const polar=(a,r,x=0,y=0)=>[x+cos(a)*r,y+sin(a)*r];
  const dist=(p,o)=>hypot(p[0]-o[0],p[1]-o[1]);
  const seconds=()=>performance.now()/1000;
  const names=['蜜糖圆杯','棱纹高柱','暮星灯罩'],layers=[2,3,2];
  const colors=['珊瑚','蜂蜜','薄荷','葡萄'];
  const dyes=[[243,87,94],[255,184,40],[38,186,154],[123,99,217]];
  const pot=[450,240],handle=[597,285],fan=[116,506],wick=[360,235];
  const tabX=i=>132+228*i;
  const shadeX=i=>132+152*i;
  const tabAt=p=>p[1]>=11&&p[1]<=110?[0,1,2].findIndex(i=>abs(tabX(i)-p[0])<109):-1;
  const inPot=p=>hypot((p[0]-450)/130,(p[1]-248)/96)<1;
  const effects=new WeakMap();
  function motion(s,duration=0) {
    if(!effects.has(s))effects.set(s,{until:0});
    const a=effects.get(s);
    if(duration)a.until=max(a.until,seconds()+duration);
    return a;
  }
  const restore=s=>effects.delete(s);
  const fresh=()=>({layers:[],chips:[],melt:0,tilt:0,cool:0,poured:0,open:0,lit:0});
  const init=()=>({at:0,jobs:[fresh(),fresh(),fresh()],records:[null,null,null,null]});
  const progress=s=>s.jobs.map(j=>j.lit===2);
  const full=(j,i)=>j.layers.length===layers[i];
  const solid=(j,i)=>full(j,i)&&j.cool===1000;
  function pigment(chips) {
    if(!chips.length)return [255,232,182];
    return dyes[0].map((_,k)=>round(sqrt(chips.reduce((sum,c)=>sum+dyes[c][k]**2,0)/chips.length)));
  }
  const distinct=(a,b)=>pigment(a).some((v,i)=>abs(v-pigment(b)[i])>7);
  function skill(j,i,b) {
    if(b===3)return i===2&&j.lit===2;
    return j.layers.some((part,n,all)=>{
      if(!n)return false;
      const last=all[n-1];
      if(b===2)return last.tilt*part.tilt<0&&min(abs(last.tilt),abs(part.tilt))>=8;
      return distinct(last.chips,part.chips)&&(b===0?part.warmth>=820:part.warmth<=100);
    });
  }
  function badges(s) {
    return [...s.records.map((v,b)=>!!v||s.jobs.some((j,i)=>skill(j,i,b))),progress(s).every(Boolean)];
  }
  function restart(s) {
    const i=s.at,j=s.jobs[i];
    for(let b=0;b<4;b++)if(!s.records[b]&&skill(j,i,b))s.records[b]={i,job:j};
    s.jobs[i]=fresh();restore(s);
  }
  function ensure(v){if(!v)throw new Error('Invalid candle workshop state');}
  function exact(o,keys) {
    ensure(o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length &&
      keys.every(k=>Object.prototype.hasOwnProperty.call(o,k)));
  }
  function int(v,a,b) {
    ensure(Number.isInteger(v)&&v>=a&&v<=b);return v;
  }
  function list(v,a,b,read) {
    ensure(Array.isArray(v)&&v.length>=a&&v.length<=b);
    return Array.from(v,read);
  }
  const readChips=(c,minimum)=>list(c,minimum,3,n=>int(n,0,3));
  const ratio=v=>int(v,0,1000);
  function readJob(j,i) {
    exact(j,['layers','chips','melt','tilt','cool','poured','open','lit']);
    const out={
      layers:list(j.layers,0,layers[i],(part,k)=>{
        exact(part,['chips','tilt','warmth']);
        ensure(k>0||part.warmth===0);
        return {chips:readChips(part.chips,1),tilt:int(part.tilt,-19,19),warmth:ratio(part.warmth)};
      }),
      chips:readChips(j.chips,0),melt:ratio(j.melt),tilt:int(j.tilt,-19,19),
      cool:ratio(j.cool),poured:int(j.poured,0,945),open:ratio(j.open),lit:int(j.lit,0,2)
    };
    ensure(!out.melt||out.chips.length>0);
    ensure(!out.poured||out.melt===1000);
    ensure(!out.cool||out.layers.length);
    if(full(out,i))ensure(!out.chips.length&&!out.tilt&&!out.poured);
    ensure(!out.open||solid(out,i));
    ensure(!out.lit||out.open===1000);
    return out;
  }
  function validate(s,solved) {
    exact(s,['at','jobs','records']);
    const at=int(s.at,0,2),jobs=list(s.jobs,3,3,readJob);
    const records=list(s.records,4,4,(o,b)=>{
      if(o===null)return null;
      exact(o,['i','job']);
      const i=int(o.i,0,2),job=readJob(o.job,i);
      ensure(skill(job,i,b));return {i,job};
    });
    const out={at,jobs,records};
    ensure(typeof solved==='boolean'&&(!solved||progress(out).filter(Boolean).length>=2));
    return out;
  }
  function guide(s) {
    const i=s.at,j=s.jobs[i];
    if(j.lit===2)return ['烛火亮起来了',i===2?'星影落在了窗边':'换一只杯子，试试不同的配色',
      '换一种杯型，看看光从哪里透出来。已经点亮的蜡烛会留在架子上。',
      '选上面的另外一只空杯接着做，或者重做这支。'];
    if(j.open===1000)return [
      j.lit===1?'把燃着的火柴送到烛芯':'从火柴盒向右划出火花',
      '烛芯在顶端 · 松手后火柴也不会熄灭',
      '先沿着火柴盒的棕色磨面横划，火苗出现后再靠近露出的棉芯。',
      '从火柴盒左边向右划过磨砂带，再拖到蜡烛顶端的芯线上。'];
    if(solid(j,i))return [
      ['捏住纸环，向下滑出圆杯','托住烛身，向上脱模','向右转开铜罩，露出星窗'][i],
      '已凝固 · '+floor(j.open/10)+'%',
      ['沿着圆杯的曲面往下褪去外面的纸套。','握住上部露出的蜡，沿棱槽向上托起。','铜罩有两层。转动外层，直到星形孔露出来。'][i],
      ['从中央纸环向下拖到杯子下方。','按住烛芯下面的蜡面，向上拖到接近上方的杯型栏。','从罩子左边横向拖到右边。'][i]];
    if(full(j,i))return ['拖动左侧纸扇，给蜡烛降温',
      '已冷却 '+floor(j.cool/10)+'% · 无需等待',
      '暖蜡还有流动的光泽。用扇子带走热气，表面变哑光就成型了。',
      '按住左侧的纸扇，向右扇过杯口，到蜡烛中央再松手。'];
    const n=j.layers.length;
    const boundary=n?j.cool>899?'冷蜡分层':j.cool<181?'热蜡晕染':'半凝固':'左右推杯可调倾角';
    return [
      !j.chips.length?'拖一段彩蜡，放进铜壶':j.melt<1000?'在壶中搅动，融化彩蜡':'向上抬壶柄，缓缓浇入',
      '第 '+(n+1)+' / '+layers[i]+' 层 · '+(j.melt&&j.melt<1000?'已融 '+floor(j.melt/10)+'%':
        j.poured?'已浇 '+floor(j.poured/10)+'%':n&&j.cool===0?'趁热晕染，扇凉分层':boundary),
      '每层能混合一到三段彩蜡。左右推容器调倾角。下一层趁热浇会晕开，用纸扇先扇凉会留下清楚的边界。',
      '把底部彩蜡拖到壶口，在壶里搅一圈。左右推杯身，再向上抬右边的壶柄。第二层换颜色，选择先扇凉或趁热浇。'
    ];
  }
  function down(s,p) {
    const tab=tabAt(p);
    if(tab>=0)return {kind:'tab',tab};
    const i=s.at,j=s.jobs[i],[x,y]=p;
    if(j.lit===2)return null;
    if(j.open===1000) {
      if(x<48||x>437||y<589||y>793){note('先从左下角拿一根火柴');return null;}
      return {kind:'match',burning:j.lit===1,touched:false};
    }
    if(solid(j,i)) {
      if(x<110||x>606||y<125||y>738)return null;
      return {kind:'cast',t:j.open};
    }
    if(j.layers.length && j.cool<1000 && !j.poured && dist(p,fan)<111)return {kind:'fan',t:j.cool,noise:-1};
    if(full(j,i)){note('把纸扇拖向蜡面，轻轻扇凉');return null;}
    const dye=[0,1,2,3].findIndex(d=>abs(x-shadeX(d))<74&&y>653&&y<=804);
    if(dye!==-1) {
      if(j.chips.length===3||j.poured){note('先浇好这一层，再准备新颜色');return null;}
      return {kind:'add',dye};
    }
    if(abs(x-360)<159 && y>=369 && y<=644 && !j.poured)return {kind:'tilt',tilt:j.tilt};
    if(!j.chips.length){note('从下方挑一段喜欢的彩蜡');return null;}
    if(j.melt===1000 && dist(p,handle)<110)return {kind:'pour',t:j.poured,lift:0,noise:-1};
    if(inPot(p) && !j.poured)return {kind:'stir',t:j.melt,noise:-1,phase:0};
    note(j.melt===1000?'从右侧木柄抬起铜壶':'在铜壶里把蜡搅开');
    return null;
  }
  function tap(s,q,p) {
    if(q.kind!=='tab')return false;
    if(q.tab===tabAt(p)&&q.tab!==s.at){s.at=q.tab;restore(s);beep('tick');}
    return true;
  }
  function foley(q,name,gap) {
    const t=seconds();
    if(t-q.noise>=gap){beep(name);q.noise=t;}
  }
  function move(s,q,p) {
    const i=s.at,j=s.jobs[i],dx=p[0]-q.start[0],dy=p[1]-q.start[1];
    const d=dist(p,q.prev);
    if(q.kind==='stir') {
      if(!inPot(p)||!d)return;
      q.phase+=d*.022;
      q.t=min(1000,q.t+min(d,133)*4.63);
      if(q.t>j.melt)foley(q,'drip',.145);
    } else if(q.kind==='tilt'){
      q.tilt=clamp(j.tilt+round(dx/6),-19,19);
    } else if(q.kind==='fan'){
      q.t=clamp(q.t+min(abs(p[0]-q.prev[0]),246)*4.55,0,1000);
      if(d>0)foley(q,'shave',.154);
    } else if(q.kind==='pour') {
      q.lift=clamp(-dy/150);
      const amount=clamp((q.lift-.12)/.88);
      if(j.poured+amount*1000>q.t) {
        foley(q,'pour',.11);
        q.t=min(1000,j.poured+round(amount*1000));
        motion(s,.36).flow=seconds();
      }
    } else if(q.kind==='cast'){
      q.t=clamp(max(q.t,j.open+round([dy/159,-dy/151,dx/246][i]*1000)),0,1000);
      if((q.t>=320 && !q.movedSeal)){q.movedSeal=true;beep(i===2?'tick':'snap');}
    } else if(q.kind==='match') {
      if(!q.burning && dx>99 && p[1]>573){q.burning=true;beep('flame');}
      if(q.burning&&dist(p,wick)<=79)q.touched=true;
    }
  }
  function up(s,q,p) {
    if(tap(s,q,p))return;
    const i=s.at,j=s.jobs[i],a=motion(s,.68);
    if(q.kind==='add'){
      if(!inPot(p)){note('把彩蜡放进铜壶的壶口');return;}
      j.chips.push(q.dye);
      j.melt=round(j.melt*.4);
      beep('tick');a.drop=seconds();
    } else if(q.kind==='stir') {
      if(q.t<j.melt+1)return;
      j.melt=q.t>=948?1000:floor(q.t);
      if(j.melt===1000)beep('glass');
    } else if(q.kind==='tilt') {
      if(j.tilt===q.tilt)return;
      j.tilt=q.tilt;beep('tick');
    } else if(q.kind==='fan') {
      if(q.t<j.cool+1)return;
      j.cool=q.t>=945?1000:floor(q.t);
      if(j.cool===1000){beep('snap');a.solid=seconds();}
    } else if(q.kind==='pour') {
      if(q.t<=j.poured){note('向上抬右侧的木柄，蜡才会流出');return;}
      if(q.t>=946) {
        j.layers.push({chips:j.chips.slice(),tilt:j.tilt,warmth:j.layers.length?1000-j.cool:0});
        j.chips=[];j.melt=0;j.cool=0;j.poured=0;
        a.drain={at:seconds(),tilt:j.tilt};j.tilt=0;beep('drip');
      }else j.poured=q.t;
    } else if(q.kind==='cast') {
      if(q.t<=j.open)return;
      j.open=q.t>=933?1000:q.t;
      if(j.open===1000){a.cleared=seconds();beep('glass');}
    } else if(q.kind==='match'){
      if(q.touched){j.lit=2;beep('flame');a.ignition=seconds();}
      else if(q.burning && !j.lit){j.lit=1;beep('tick');}
      else{note(q.burning?'让火苗碰到上面的棉芯':'从左向右划过火柴盒磨面');return;}
    } else return;
    moveCount();
  }
  GAMES.wax={init,validate,progress,badges,restart,restore,guide,down,move,up,tap,draw,portrait,
    live:s=>!!s.jobs[s.at].lit||(effects.get(s)?.until||0)>seconds()};
  const stamps=new Map();
  function sprite(key,w,h,render) {
    if(!stamps.has(key))stamps.set(key,surface(round(w*1.35),round(h*1.35),(g,pw,ph)=>{
      g.scale(pw/w,ph/h);render(g);
    }));
    return stamps.get(key);
  }
  function shade(g,color,b=10,x=3,y=7) {
    g.shadowColor=color;g.shadowBlur=b;g.shadowOffsetX=x;g.shadowOffsetY=y;
  }
  function paint(g,p,c,stroke,weight=1) {
    if(c){g.fillStyle=c;g.fill(p);}
    if(stroke){g.lineWidth=weight;g.strokeStyle=stroke;g.stroke(p);}
  }
  function svg(g,d,c,line,w) {paint(g,new Path2D(d),c,line,w);}
  function color(rgb,light=0,alpha=1) {
    const out=rgb.map(v=>round(blend(v,light>0?255:0,abs(light))));
    return 'rgba('+out.join(',')+','+clamp(alpha)+')';
  }
  function kettleMetal(g,x,y,u,v) {
    return lin(g,x,y,u,v,'#783722','#ec9564','#ffd7ad','#df8148','#b95526','#8a351c','#fab375','#85432b');
  }
  function gold(g,x,y,u,v) {
    return lin(g,x,y,u,v,'#71421b','#e19a47','#ffecaf','#c7802d','#ffdc83','#97531e','#734322');
  }
  function walnut(g,x,y,u,v) {
    return lin(g,x,y,u,v,'#542b20','#cc7643','#f6ac66','#be6a3b','#8c472a','#552819');
  }
  function ellipse(g,x,y,r,h,fill,stroke,w) {
    const p=new Path2D();p.ellipse(x,y,r,h,0,0,TAU);paint(g,p,fill,stroke,w);
  }
  function darkTabs(g,s) {
    for(let i=0;i<3;i++)turn(g,tabX(i),61,1,0,()=>{
      const selected=s.at===i;
      shade(g,'#391f0e52',9,1,5);
      box(g,-106,-39,212,78,39,selected?'#244e49':'#fff6de');clearShade(g);
      if(selected)box(g,-101,-34,202,68,34,null,'#fbe6bf98',1.4);
      const j=s.jobs[i],ink=j.layers.length?pigment(j.layers[j.layers.length-1].chips):dyes[[1,2,3][i]];
      if(j.lit===2){
        dot(g,-71,0,22,selected?'#fff2c7':'#327363');
        poly(g,[[-81,0],[-74,7],[-60,-9]],selected?'#245945':'#fffce3',5);
      }else {
        box(g,-88,i===1?-15:-6,34,i===1?36:28,i===1?3:9,lin(g,-90,0,-53,0,color(ink,-.15),color(ink,.44),color(ink,-.21)));
        if(i===2)star(g,-71,6,12,'#fff2be');
        poly(g,[[-71,i===1?-15:-6],[-71,i===1?-23:-14]],selected?'#e3baa0':'#693b26',3);
      }
      textAt(g,names[i],21,1,27,selected?'#fff8e9':'#244a41',720);
    });
  }
  function crayon(g,x,y,i,k=1,tilt=0) {
    const rgb=dyes[i];
    turn(g,x,y,k,tilt,()=>{
      const body=lin(g,0,-23,0,23,color(rgb,-.26),color(rgb,.53),color(rgb,.09),color(rgb,-.2),color(rgb,-.41));
      shade(g,'#43170863',7,2,6);
      box(g,-53,-23,90,46,5,body);
      clearShade(g);
      ellipse(g,37,0,10,23,color(rgb,-.28));
      svg(g,'M36 -23 L69 -6 Q74 0 69 6 L36 23Z',body);
      ellipse(g,-53,0,7,22,color(rgb,.16),color(rgb,-.11),1.7);
      box(g,-36,-23,56,46,0,lin(g,0,-23,0,23,'#98754b','#fff7d4','#f7e6c6','#ab7851'));
      for(const x of [-30,14])box(g,x,-23,3,46,0,color(rgb,-.12));
      dot(g,-6,0,12,color(rgb,-.23));
      star(g,-6,0,10,'#fff7d5');
      poly(g,[[-49,-16],[-40,-16]],'#fffdf381',2.4);
    });
  }
  function palette(g) {
    shade(g,'#532c1c69',13,4,9);
    box(g,39,660,642,134,26,'#503323');clearShade(g);
    box(g,39,653,642,134,26,walnut(g,46,657,680,791),'#955e34',2.4);
    box(g,49,661,622,115,23,'#394742','#ffe6af99',2);
    for(let i=0;i<4;i++) {
      const x=shadeX(i);
      box(g,x-67,674,134,64,17,'#263532');
      crayon(g,x-6,704,i,.93,-.04);
      textAt(g,colors[i],x,757,23,'#ffeed1');
    }
  }
  function burner(g) {
    shade(g,'#4c211598',14,2,7);
    ellipse(g,449,334,117,30,'#2c302e');clearShade(g);
    ellipse(g,449,328,117,29,kettleMetal(g,335,326,567,326));
    ellipse(g,449,320,116,30,'#332927','#593128',2);
    g.save();g.translate(449,317);g.scale(1,.25);
    for(let i=0;i<4;i++){
      g.save();g.shadowBlur=7;g.shadowColor='#ff6415';
      ring(g,0,0,103-23*i,'#ff5f14',10);g.restore();
      ring(g,0,0,103-23*i,'#ffe486',3);
    }
    g.restore();
  }
  function meltChip(g,x,y,k,n) {
    const c=dyes[k];
    turn(g,x,y,.86,n,()=>{
      shade(g,'#38170c69',4,1,4);
      poly(g,[[-26,-14],[26,-14],[35,9],[23,17],[-19,17],[-26,11]],
        lin(g,-27,0,31,0,color(c,.04),color(c,-.31)));
      clearShade(g);
      poly(g,[[-26,-14],[21,-14],[32,6],[-21,6]],
        lin(g,-16,-16,13,13,color(c,.58),color(c,.09)));
      poly(g,[[-21,5],[32,5]],'#fff8cdab',1.5);
    });
  }
  function mixingJug(g,j,q,a,t) {
    const stirring=q?.kind==='stir',tilting=q?.kind==='pour';
    const melt=(stirring?q.t:j.melt)/1000;
    const ratio=tilting?q.lift:0;
    const ink=pigment(j.chips);
    const depth=tilting?q.t:j.poured;
    turn(g,345,245,1,-ratio*.503,()=>{
      const copper=kettleMetal(g,0,0,207,0);
      shade(g,'#5b250d82',10,4,9);
      box(g,187,26,125,30,11,walnut(g,230,27,230,56));
      clearShade(g);
      box(g,203,25,32,33,4,kettleMetal(g,214,25,214,58));
      for(let n=0;n<4;n++)box(g,287+n*5,27,2,28,1,'#703b25a0');
      dot(g,249,41,6,'#ffdb97');dot(g,249,41,3,'#713a20');
      if(j.melt===1000&&!ratio)arrow(g,[266,9],[266,-26],'#1f5348',5,12);
      svg(g,'M-20 -9 L9 -13 Q102 -63 205 -13 L195 66 C191 103 31 104 21 64 L12 12Z',copper,'#77341f',2);
      svg(g,'M24 43 C40 76 178 77 199 43 L197 63 C177 96 47 99 23 64Z',
        lin(g,15,56,191,56,'#9d4929','#e78243','#ffab6e','#ab4221','#82401d'));
      svg(g,'M34 0 L44 62 Q56 69 66 66 L57 0Z','#fff6ce43');
      svg(g,'M16 7 Q134 76 202 0',null,'#ffe3bea4',3);
      for(const [x,y] of [[187,34],[173,40]]) {
        dot(g,x,y,5,'#652a17');dot(g,x-1,y-1,3,'#ffd19b');
      }
      const rim=new Path2D('M-25 -11 L28 -23 C88 -53 204 -41 206 -7 C209 27 56 44 15 6Z');
      paint(g,rim,lin(g,-5,-48,0,27,'#ffd899','#ac582a','#603021','#913e21'),'#ad6845',3);
      g.save();g.clip(rim);
      if(j.chips.length && (melt>0||depth>0)) {
        g.save();
        const y=13-16*melt+depth*.019;
        g.translate(105,y);g.rotate(-ratio*.24);
        const r=99+ratio*22;
        ellipse(g,0,0,r,31,radial(g,-11,-6,104,color(ink,.43),color(ink),color(ink,-.17)));
        g.scale(1,.315);
        if(stirring||melt<1){
          const spin=stirring?q.phase:.4;
          for(let i=0;i<j.chips.length;i++) {
            const trail=[];
            for(let k=0;k<66;k++)trail.push(polar(spin+TAU*i/j.chips.length+.135*k,5+k*1.34));
            poly(g,trail,color(dyes[j.chips[i]],.1,1-melt*.83),9);
          }
        }
        ring(g,0,0,81,'#fff5c795',6,3.1,4.16);
        ring(g,0,0,83,'#fff5c77d',4,.2,1.5);
        g.restore();
      }
      if(melt<.993) {
        for(let k=0;k<j.chips.length;k++){
          const x=100+(k-(j.chips.length-1)/2)*43;
          const y=-4+sin(3*k)*9;
          turn(g,x,y,max(.08,1-melt),melt*2,()=>{
            for(let n=0;n<3;n++)meltChip(g,(n-1)*14,-5+sin(n*3)*15,j.chips[k],(k+n*3)*1.3);
          });
        }
      }
      g.restore();
      paint(g,rim,null,lin(g,0,-31,170,19,'#ffdab0','#c16d37','#ffebc5','#9d4223'),5);
    });
    if(stirring) {
      const [x,y]=q.pos;
      turn(g,clamp(x,359,537),clamp(y,223,257),1,.48,()=>{
        shade(g,'#47261774',9,3,5);
        box(g,-8,-123,16,138,7,walnut(g,-8,0,8,0));
        clearShade(g);
        ellipse(g,0,4,16,10,color(ink,.27),'#ffe8b493',2);
      });
    }
    if(q?.kind==='add')crayon(g,...q.pos,q.dye,.91,-.73);
    if(j.chips.length&&a.drop&&!reduced&&t-a.drop<.32) {
      const v=(t-a.drop)/.32;
      for(let n=0;n<4;n++)dot(g,449+(n-1.5)*32,240-(n%2+1)*67*v*(1-v),4*(1-v),color(ink,.26));
    }
  }
  function paperFan(g,x,y,k,angle) {
    turn(g,x,y,k,angle,()=>{
      const p=new Path2D();
      p.moveTo(0,41);p.arc(0,41,127,-2.29,-.85);p.closePath();
      shade(g,'#481f1670',8,4,7);paint(g,p,'#15554e');clearShade(g);
      for(let n=0;n<11;n++) {
        const a=-2.29+n*1.44/11,b=-2.29+(n+1)*1.44/11;
        const p1=polar(a,124,0,41),p2=polar(b,124,0,41);
        poly(g,[p1,p2,[0,41]],lin(g,...p1,...p2,'#236a63','#73b097','#2d766c'));
        poly(g,[p1,[0,41]],'#e2b966',1.7);
        if(n%2===0)star(g,...polar((a+b)/2,108,0,41),5,'#f9df8f',4);
      }
      ring(g,0,41,95,'#fff2bc',3,-2.28,-.85);
      ring(g,0,41,100,'#fff2bc',1.2,-2.28,-.85);
      box(g,-7,8,14,72,6,walnut(g,-6,0,7,0));
      dot(g,0,37,8,'#6f361d');dot(g,0,35,6,'#ffce75');
    });
  }
  function recipe(g,j,i,q) {
    const count=j.layers.length;
    const cooling=q?.kind==='fan'?q.t:j.cool;
    const melting=q?.kind==='stir'?q.t:j.melt;
    const depth=q?.kind==='pour'?q.t:j.poured;
    const temp=cooling>=910?'已冷却':cooling>=180?'半凝固':'温热';
    const caption=q?.kind==='fan'?temp:depth?'浇注中':
      j.chips.length?(melting>=948?'可以浇了':'搅动熔色'):count?temp:'挑选蜡色';
    turn(g,149,251,1,-.076,()=>{
      shade(g,'#53261340',9,1,7);
      box(g,-105,-73,210,146,19,'#c09855');clearShade(g);
      box(g,-105,-77,210,146,19,lin(g,-61,-73,59,69,'#fff8de','#f2d8a6'));
      g.setLineDash([6,5]);box(g,-97,-69,194,130,13,null,'#a7744879',2);g.setLineDash([]);
      textAt(g,caption,0,-39,24,count&&j.cool<180?'#a24426':'#23594d',760);
      for(let n=0;n<layers[i];n++) {
        const x=(n-(layers[i]-1)/2)*55;
        const layer=j.layers[n];
        const rgb=layer?pigment(layer.chips):n===count&&j.chips.length?pigment(j.chips):null;
        const tilt=layer?layer.tilt:n===count?j.tilt:0;
        turn(g,x,9,1,tilt*PI/180,()=>{
          if(rgb) {
            dot(g,0,0,20,radial(g,-7,-8,27,color(rgb,.63),color(rgb),color(rgb,-.3)));
            oval(g,-6,-11,6,2,'#fffeefbd',-.48);
          } else ring(g,0,0,19,'#8f724995',2.4);
          if(tilt)poly(g,[[-12,0],[12,0]],'#ffffd5',3);
          if(n===count)ring(g,0,0,24,'#286050',3);
        });
      }
      const frac=melting<1000?melting:depth||1000;
      box(g,-66,44,132,7,4,'#987d5261');
      const progress=q?.kind==='fan'||(count&&!j.chips.length)?cooling:frac;
      if(progress)box(g,-66,44,132*progress/1000,7,4,'#357763');
    });
  }

  const molds=[
    {r:122,h:165,lip:28,y:514},
    {r:90,h:235,lip:17,y:496},
    {r:117,h:198,lip:24,y:511}
  ];
  function wall(i,r,h,lip) {
    const p=new Path2D();p.moveTo(-r,0);
    if(i===0) {
      p.bezierCurveTo(-r-3,h*.6,-r+12,h-17,-r+29,h);
      p.bezierCurveTo(-r*.51,h+lip,r*.51,h+lip,r-29,h);
      p.bezierCurveTo(r-12,h-17,r+3,h*.6,r,0);
    }else if(i===1){
      p.lineTo(-r,h);p.lineTo(-r*.5,h+lip*.75);p.lineTo(r*.5,h+lip*.75);
      p.lineTo(r,h);p.lineTo(r,0);
    }else{
      p.bezierCurveTo(-r*.92,47,-r*1.26,h*.58,-r*.79,h);
      p.bezierCurveTo(-r*.48,h+lip*.95,r*.48,h+lip*.95,r*.79,h);
      p.bezierCurveTo(r*1.26,h*.58,r*.92,47,r,0);
    }
    p.bezierCurveTo(r,-lip*1.29,-r,-lip*1.29,-r,0);p.closePath();
    return p;
  }
  function liquid(g,j,i,amount,tilt,heat,t,flow) {
    const {h,r,lip}=molds[i],n=layers[i];
    const stack=j.layers.slice(),bottom=h-9,level=(h-23)/n;
    if(amount>0)stack.push({chips:j.chips,tilt,warmth:1000-j.cool});
    if(!stack.length)return;
    const last=stack[stack.length-1];
    const surface=bottom-(j.layers.length+amount)*level;
    // Existing interfaces keep their casting angle when the jug is put down.
    // The final surface levels against the rim of the full mold.
    const slope=-(stack.length===n && amount===0?0:tan(last.tilt*PI/180))*min(1,amount*3||1);
    const depth=lip*.78;
    const wobble=flow*(reduced?0:1);
    const upper=[],lower=[];
    for(let k=0;k<=44;k++) {
      const v=(k-22)/22,x=v*r;
      const dy=sqrt(max(0,1-v*v))*depth;
      const wave=sin(v*8+11*t)*wobble*3.4;
      const cy=clamp(surface+slope*x+wave,2,bottom);
      upper.push([x,cy-dy]);lower.push([x,cy+dy]);
    }
    const base=pigment(stack[0].chips);
    const body=new Path2D();
    body.moveTo(-r*1.24,h+lip);
    for(const [x,y] of upper)body.lineTo(x,y);
    body.lineTo(r*1.24,h+lip);body.closePath();
    g.save();g.clip(body);
    box(g,-r*1.2,-lip,2.4*r,h+lip*2,0,color(base,.037));
    for(let k=1;k<stack.length;k++){
      const value=stack[k],rgb=pigment(value.chips);
      const previous=stack[k-1],b=previous.tilt*PI/180;
      const boundary=bottom-level*k+depth*.66;
      // Diffusion width is determined at the start of the pour. Cooling a
      // finished candle must never change the shape of an earlier boundary.
      const blur=.75+level*.57*(value.warmth/1000)**1.4;
      const dx=sin(b)*blur,dy=cos(b)*blur;
      const gradient=g.createLinearGradient(-dx,boundary-dy,dx,boundary+dy);
      for(const x of [0,.21,.5,.79,1])gradient.addColorStop(x,color(rgb,.037,1-smooth(x)));
      box(g,-r*1.2,-lip,2.4*r,h+lip*2,0,gradient);
      if(value.warmth<260) {
        const d=tan(b)*r;
        poly(g,[[-r,boundary+d],[r,boundary-d]],'#fff3dc85',2.3);
      }
    }
    box(g,-r*1.2,-lip,2.4*r,h+lip*2,0,
      lin(g,-r,0,r,0,'#38121a65','#df945110','#ffffff3a','#fff7b513','#3a041318','#21101a53','#fff8b454'));
    const grain=rngFrom(1933+i);
    for(let n=0;n<120;n++){
      const x=(grain()*2-1)*r,y=grain()*h,d=.28+grain()**4*1.94;
      dot(g,x,y,d,'#ffffdd49');
      if(d>1.3)dot(g,x+.65,y+.65,d*.55,'#8c341f40');
    }
    const tint=pigment(last.chips);
    const surfacePath=new Path2D();
    upper.concat(lower.slice().reverse()).forEach(([x,y])=>surfacePath.lineTo(x,y));
    surfacePath.closePath();
    const c=lin(g,-r,0,r,0,color(tint,.12),color(tint,.4),color(tint,.29),color(tint,.11));
    paint(g,surfacePath,c,color(tint,.49),1.8);
    g.save();g.clip(surfacePath);
    const topGlow=lin(g,0,surface-depth,0,surface+depth,'#48201022','#ffffff08','#ffffd66a');
    box(g,-r,-lip,2*r,h+lip*2,0,topGlow);
    if(heat>.07) {
      g.save();g.globalAlpha=heat;
      poly(g,lower.slice(6,20),'#fffef2cb',3.4);
      for(let k=0;k<12;k++){
        const [x,y]=upper[3+k*3];
        oval(g,x,y+4,3+k%3,1.65,'#fff6cfb5');
      }
      if(wobble){
        for(let k=0;k<2;k++) {
          const v=(t*1.8+.5*k)%1;
          ellipse(g,0,surface,(v+.04)*r*.79,2+v*depth,null,'#fff8cada',2.5*(1-v));
        }
      }
      g.restore();
    }
    g.restore();g.restore();
  }
  function brassRing(g,y,w,h,lights=false) {
    const gradient=lights?
      lin(g,-w,0,w,0,'#663817','#fab364','#ffe8aa','#d58127','#ffde91','#653817'):
      gold(g,-w,0,w,0);
    g.beginPath();
    g.moveTo(-w,y);g.bezierCurveTo(-w,.15*w+y,w,.15*w+y,w,y);
    g.lineTo(w,y+h);g.bezierCurveTo(w,y+h+.15*w,-w,y+h+.15*w,-w,y+h);g.closePath();
    g.fillStyle=gradient;g.fill();g.strokeStyle='#663412aa';g.lineWidth=1.4;g.stroke();
  }
  function lantern(g,j,cover,lights) {
    const {h,r}=molds[2];
    const metal=lin(g,-r,0,r,0,'#592d1f','#b87947','#fab761','#895031','#522d1c','#925231','#5c3321');
    for(let i=-2;i<=2;i++) {
      const x=i*51;
      for(let k=0;k<3;k++) {
        const y=48+k*53+12*(i%2);
        const radius=11+(k===1?5:0)+sin(i+k);
        star(g,x,y,radius+3,'#653b22',5,-PI/2-i*.086);
        star(g,x,y,radius,lights?'#fff39a':cover>.85?'#ffe59b':'#975027',5,-PI/2-i*.086);
        if(lights)dot(g,x,y,radius*2,radial(g,x,y,radius*2,'#fffbcfbf','#ffb83543','#ffe9cb00'));
      }
    }
    for(let i=-3;i<3;i++) {
      const x=(i+.5)*51;
      box(g,x-4,9,8,h-10,3,metal);
    }
    if(cover<1){
      const gap=50*cover;
      for(let i=-3;i<3;i++){
        const x=i*51+gap*.5;
        box(g,x-21+gap*.41,3,max(0,42-gap*.82),h+8,3,metal);
        if(cover<.34)poly(g,[[x+5,12],[x+5,h-4]],'#faab567a',2);
      }
    }
    brassRing(g,2,r*1.05,17,lights);
    brassRing(g,h-17,r*.91,18,lights);
    if(lights)box(g,-125,0,250,h,0,radial(g,1,24,h*.76,'#ffe6955c','#ff921814','#ffe3c400'));
  }
  function castGlass(g,i,j,amount,tilt,cool,t,flow,hero,cover) {
    const {r,h,lip}=molds[i];
    const silhouette=wall(i,r,h,lip),lit=j.lit===2;
    const thick=!hero||i===0;
    if(thick) {
      const glass=lin(g,-r,0,r,0,'#327b778b','#fff7ce95','#eef3cb75','#fffff994','#52928a73','#0b40589a');
      paint(g,silhouette,glass,'#476456b9',4);
    }else paint(g,silhouette,color(pigment(j.layers[0].chips),-.25));
    g.save();g.clip(silhouette);
    if(!j.layers.length){
      const base=lin(g,-r,0,r,0,'#407c798a','#fff6beb1','#477f789a');
      ellipse(g,0,h-8,r*.89,lip*.78,base,'#faffdf',6);
      for(let k=1;k<layers[i];k++) {
        const y=h-9-(h-23)*k/layers[i];
        g.setLineDash([6,7]);poly(g,[[-r,y],[r,y]],'#fff9d99f',2.5);g.setLineDash([]);
      }
    }
    liquid(g,j,i,amount,tilt,1-cool/1000,t,flow);
    if(i===1) {
      for(let f=0;f<5;f++) {
        const x=-r+f*r*.4;
        box(g,x,-5,r*.4,h+32,0,['#2e161224','#fff7e952','#2915080a','#13001725','#fff5c139'][f]);
        poly(g,[[x,2],[x,h+11]],'#fffcd45f',2);
      }
    }
    if(thick) {
      const reflection=lin(g,-r,0,r,0,'#e8f6e842','#ffffff0e','#ffffff43','#ffffff00','#5523131f','#511f2811','#ffffff61');
      box(g,-r*1.22,3,r*2.44,h+lip,0,reflection);
      g.beginPath();g.moveTo(-r*.83,lip*.73);
      g.quadraticCurveTo(-r*.8,h*.83,-r*.57,h-.5);
      g.lineTo(-r*.47,h-1);
      g.quadraticCurveTo(-r*.69,h*.55,-r*.7,lip);
      g.fillStyle='#fffef79d';g.fill();
      poly(g,[[r*.85,lip],[r*.81,h*.58],[r*.71,h*.77]],'#fffeeb8a',4);
    }
    if(hero&&i===2)lantern(g,j,cover,lit);
    if(lit)box(g,-r*1.2,-lip,r*2.4,h+lip*2,0,radial(g,0,0,h,'#fffab49c','#ffd45931','#ffe9b300'));
    g.restore();
    if(thick)paint(g,silhouette,null,lin(g,-r,0,r,0,'#ffffeaf8','#6c807679','#ffffffce','#53747390'),4);
    if(!hero) {
      ellipse(g,0,0,r,lip,'#dcfff60c','#4f6964a6',7);
      ellipse(g,0,-2,r,lip,null,'#fbffe8ec',4);
      if(i===2) {
        brassRing(g,h-11,r*.85,10);
        brassRing(g,0,r,10);
      }
    }else{
      const tint=pigment(j.layers[j.layers.length-1].chips);
      ellipse(g,0,1,r,lip,color(tint,lit?.66:.37),color(tint,.6),3);
      ellipse(g,0,1,r*.86,lip*.71,radial(g,0,9,r,color(tint,lit?.9:.6),color(tint,.14)),color(tint,.25),1.8);
      if(i!==1)ellipse(g,0,1,r,lip,null,gold(g,-r,0,r,0),5);
      if(i===0)brassRing(g,h-6,r*.81,9,lit);
    }
  }
  function block(g,i) {
    const {r}=molds[i];
    const a=156;
    shade(g,'#5422097e',11,3,7);ellipse(g,360,614,a,32,'#61321d');clearShade(g);
    ellipse(g,360,603,a,31,walnut(g,210,602,506,612));
    ellipse(g,360,596,a,29,'#875032','#eaba71',2);
    ellipse(g,360,592,r+17,21,'#6c412e','#e6a55b',3);
    for(const x of [213,507]) {
      dot(g,x,604,6,'#4b2a17');dot(g,x,603,4,'#ffdc83');
    }
  }
  function stream(g,amount,angle,kind,j,t,fade) {
    const {h,y}=molds[kind],n=layers[kind];
    const rgb=pigment(j.chips);
    const target=y+h*.5-9-(h-23)*(j.layers.length+amount)/n;
    const x=323-4*sin(angle),top=234+10*sin(angle),width=5+14*angle;
    const p=new Path2D();
    p.moveTo(x-width*.45,top);
    p.bezierCurveTo(x-16,top+22,356-width*.51,target*.81,360-width*.6,target);
    p.lineTo(360+width*.6,target);
    p.bezierCurveTo(356+width*.41,target*.82,x-5,top+26,x+width*.62,top+3);
    p.closePath();
    g.save();g.globalAlpha=fade;
    paint(g,p,lin(g,x,top,360,target,color(rgb,.22),color(rgb),color(rgb,.38)),color(rgb,-.16),1);
    g.save();g.clip(p);
    poly(g,[[x-2,top],[318,top+26],[357,target]],'#fffee6a1',2.4);
    for(let i=0;i<5;i++) {
      const n=(i*.2+t*1.72)%1;
      oval(g,blend(x,357,n),blend(top,target,n),5,8,'#fffbdf6d');
    }
    g.restore();
    ellipse(g,360,target,20,6,color(rgb,.36),'#fff5c282',1.4);
    g.restore();
  }
  function studio(g,j,i,q,a,t) {
    const {h,y}=molds[i];
    const settled=!!a.drain&&!reduced?1-smooth((t-a.drain.at)/.55):0;
    const tilt=q?.kind==='tilt'?q.tilt:settled>0?a.drain.tilt*settled:j.tilt;
    const cool=q?.kind==='fan'?q.t:j.cool;
    const amount=(q?.kind==='pour'?q.t:j.poured)/1000;
    const active=q?.kind==='pour' && q.t>j.poured;
    const fading=active?(reduced?1:1-smooth((t-(a.flow??0))/.32)):0;
    block(g,i);
    turn(g,360,y,1,tilt*PI/180,()=>{
      g.translate(0,-h/2);
      castGlass(g,i,j,amount,tilt,cool,t,max(settled,fading),false,0);
      if(!full(j,i)&&!amount){
        const span=molds[i].r*.5;
        const hue=tilt?'#fffad5':'#194f45';
        for(const dir of [-1,1])arrow(g,[dir*(span-21),h*.53],[dir*(span+16),h*.53],hue,4,9);
      }
    });
    if(!full(j,i)) {
      recipe(g,j,i,q);burner(g);
      mixingJug(g,j,q,a,t);
      if(fading>.01)stream(g,amount,q.lift,i,j,t,fading);
      g.drawImage(sprite('palette',720,810,palette),0,0,720,810);
    } else {
      turn(g,360,220,1,-.04,()=>{
        for(let k=0;k<j.layers.length;k++){
          const dx=(k-(j.layers.length-1)/2)*66;
          const c=pigment(j.layers[k].chips);
          dot(g,dx,0,28,radial(g,dx-8,-12,37,color(c,.37),color(c),color(c,-.38)));
          oval(g,dx-9,-11,10,4,'#fff8efaf',-.51);
        }
        textAt(g,'轻摇纸扇 · '+floor(cool/10)+'%',0,62,25,'#56402d',720);
      });
    }
    if(j.layers.length&&j.cool!==1000&&!j.poured) {
      if(q?.kind==='fan') {
        const [x,y]=q.pos;
        for(let k=0;k<3;k++){
          const dx=min(x,365)+k*8,dy=y-31+k*17;
          g.beginPath();g.moveTo(dx,dy);
          g.bezierCurveTo(dx+62,dy-48,dx+134,dy+13,dx+169,dy-23);
          g.lineWidth=4-k*.7;g.strokeStyle='#ffffe9c5';g.stroke();
        }
        paperFan(g,x,y,1,.73*sin(q.t*.011));
      } else {
        paperFan(g,...fan,.91,.21);
        if(full(j,i))arrow(g,[139,520],[203,520],'#235449',5,11);
      }
    }
  }
  function matchbox(g) {
    shade(g,'#30170d68',9,3,5);
    box(g,65,656,369,112,18,'#5c311e');
    clearShade(g);
    box(g,65,645,369,112,18,lin(g,0,645,0,757,'#fff8da','#e5b574'));
    box(g,74,654,350,92,13,lin(g,0,655,0,745,'#984731','#633623','#98512d'));
    for(let j=0;j<5;j++) {
      for(let k=0;k<23;k++) {
        const x=85+k*14.5+6*(j%2),y=670+15*j;
        poly(g,[[x-6,y],[x,y-6],[x+6,y],[x,y+6]],'#ffc7854c');
      }
    }
    arrow(g,[310,700],[389,700],'#ffebb4',7,16);
    textAt(g,'火柴',529,699,27,'#693e26');
  }
  function fire(g,x,y,scale,t,wickFlame=false) {
    const phase=reduced?0:t;
    const pulse=1+.046*sin(phase*13)+.037*cos(phase*7);
    const lean=.063*sin(phase*5)+.033*cos(phase*9);
    turn(g,x,y,scale,lean,()=>{
      g.scale(1,pulse);
      const r=wickFlame?167:92;
      dot(g,0,-36,r,radial(g,0,-38,r,'#fff3acbd','#ffc13f53','#ee481312','#ffad3300'));
      svg(g,'M2 5 C-29 -1 -24 -33 -10 -59 Q0 -77 -5 -94 C6 -74 23 -49 22 -30 Q26 2 2 5Z',
        lin(g,0,1,0,-88,'#4387d3','#ffc028','#ff9b14','#ffd255'));
      svg(g,'M1 1 C-23 -14 -4 -40 -4 -75 C18 -45 21 -9 1 1Z',
        lin(g,0,1,0,-72,'#8eb4e0','#fffef2','#fff58e','#ffdd48'));
      oval(g,1,-19,8,15,'#fffdf1');
    });
  }
  function match(g,p,lit,t,carried) {
    turn(g,...p,1,carried?.77:.035,()=>{
      shade(g,'#35180886',6,3,5);
      box(g,0,-7,168,15,4,lin(g,0,-7,0,8,'#915431','#ffdba4','#ffebbe','#aa6739'));
      clearShade(g);
      if(lit)box(g,4,-6,37,12,4,lin(g,0,0,41,0,'#301e1a','#643421','#e2a45f'));
      oval(g,0,0,18,13,radial(g,-5,-7,23,lit?'#866456':'#ff8760',lit?'#281e23':'#a82719','#632c24'));
    });
    if(lit)fire(g,p[0],p[1],.58,t);
  }
  function alcove(g) {
    const arch=new Path2D('M57 630 L57 350 A303 252 0 0 1 663 350 L663 630Z');
    shade(g,'#201c3094',24,5,11);
    paint(g,arch,'#3b2d38','#654137',32);clearShade(g);
    g.save();g.clip(arch);
    box(g,28,88,660,607,0,lin(g,0,86,0,630,'#162843','#405276','#855875','#ee8664','#ffb965','#422e49'));
    const rng=rngFrom(831);
    for(let j=0;j<136;j++){
      const x=61+rng()*593,y=89+rng()*358;
      if(j%17===0)star(g,x,y,3+rng()*5,'#ffecb7',4);
      else dot(g,x,y,.4+1.4*rng(),'#ffe8c8b8');
    }
    dot(g,209,225,92,radial(g,209,225,92,'#ffeabd7b','#ffce8800'));
    dot(g,212,224,34,'#fff5cb');
    dot(g,224,216,31,'#404b70');
    for(let n=0;n<2;n++) {
      const hills=[[0,700]];
      for(let x=0;x<=720;x+=9){
        hills.push([x,486+n*65+26*sin(x/90+3*n)-17*cos(x/34+n)]);
      }
      hills.push([720,700]);poly(g,hills,n?'#34364c':'#73435a');
    }
    for(let j=0;j<23;j++){
      const x=64+j*26,y=537+rng()*52;
      box(g,x-10,y,20,64,1,'#23354a');
      poly(g,[[x-13,y],[x,y-17],[x+13,y]],'#25314a');
      box(g,x-5,y+8,6,9,1,'#ffc968');
    }
    for(const x of [260,461])box(g,x-8,76,16,554,2,walnut(g,x-8,0,x+8,0));
    box(g,50,308,625,16,2,walnut(g,0,308,0,324));
    g.restore();
    paint(g,arch,null,'#ab7344',9);
    paint(g,arch,null,'#f5b8688a',2.6);
    box(g,34,594,652,64,15,walnut(g,0,598,0,660));
    poly(g,[[34,602],[686,602],[720,758],[0,758]],lin(g,0,598,0,763,'#513132','#7a442c','#945837'));
    for(let k=0;k<29;k++) {
      const y=611+141*rng(),x=40+360*rng();
      poly(g,[[x,y],[x+56+rng()*186,y]],'#ffcc8828',1.5);
    }
    box(g,0,754,720,35,6,walnut(g,0,754,0,789));
  }
  function shadows(g,x,y,r,t) {
    const a=reduced?0:sin(t*2)*.014;
    for(let k=0;k<12;k++){
      const angle=TAU*k/12+.21+a;
      const [u,v]=polar(angle,r*(1-.09*sin(k*4.61)),x,y);
      if(v<119||v>740||u<47||u>674)continue;
      const size=14+6*cos(angle*4);
      dot(g,u,v,3.3*size,radial(g,u,v,3.3*size,'#fff7a384','#ffdc4138','#ff990000'));
      star(g,u,v,size,'#ffe887b4',5,angle);
      star(g,u,v,size*.47,'#fff5a9be',5,angle);
    }
  }
  function plate(g,r,y) {
    shade(g,'#46241170',16,4,8);
    ellipse(g,0,y+10,r,53,'#5c311e');clearShade(g);
    ellipse(g,0,y+4,r,51,gold(g,-r,0,r,0));
    ellipse(g,0,y,r-2,48,lin(g,-r,-4,r,1,'#174942','#4e8981','#2c6157','#183f38'));
    ellipse(g,0,y,r-12,40,null,'#e8bc70',3);
    ellipse(g,0,y,r-29,32,'#102c27a8');
  }
  function sleeve(g,i,f,t) {
    if(f>=1)return;
    const {h,r}=molds[i];
    const shown=(1-f)**.6;
    g.save();g.globalAlpha*=shown;
    if(i===0) {
      g.translate(0,68+f*128);
      const p=new Path2D('M-128 -19 Q0 12 128 -19 L116 72 Q0 108 -116 72Z');
      shade(g,'#3e1c174f',8,3,6);paint(g,p,lin(g,-124,0,122,0,'#bd9653','#fff6d7','#ffedca','#c6a066'));
      clearShade(g);
      g.save();g.clip(p);
      for(let k=-6;k<=6;k++){
        const x=k*23;
        for(let l=0;l<3;l++) {
          const y=12+26*l;
          star(g,x,y,6,'#bd894198',4,.4);
        }
      }
      g.restore();
      dot(g,0,45,36,'#246c60');
      arrow(g,[0,25],[0,64],'#fff2ce',6,12);
    } else if(i===1) {
      const short=h*(1-f*.82);
      const top=h-short;
      box(g,-r-10,top,2*r+20,short+11,13,lin(g,-r,0,r,0,'#7d8c8acd','#d8ece998','#f8ffff6b','#91949594','#687985d1'));
      for(let k=-2;k<3;k++){
        const x=k*43;
        box(g,x-3,top,6,short+9,1,gold(g,x-3,0,x+3,0));
      }
      for(let k=0;k<2;k++)box(g,-r-14,top+(short-9)*k,r*2+28,14,5,kettleMetal(g,-r,0,r,0));
      arrow(g,[0,top+min(short*.75,115)],[0,top+23],'#fff8e3',6,13);
    } else {
      box(g,-r-4,73,r*2+8,40,10,'#234b44c9');
      arrow(g,[-64,94],[66,94],'#fff4ce',6,16);
    }
    g.restore();
  }
  function finished(g,j,i,x,y,k,t,open,portrait=false) {
    const {r,h}=molds[i];
    const lit=j.lit===2;
    turn(g,x,y,k,0,()=>{
      const dy=i===1?31*(1-open):0;
      if(lit) {
        dot(g,0,-31,211,radial(g,0,-31,211,'#ffefadae','#ffcc5759','#ff9a0d15','#ffae1700'));
      }
      plate(g,r+43,h+5+dy);
      g.save();g.translate(0,dy);
      castGlass(g,i,j,0,0,1000,t,0,true,open);
      const wickY=(wick[1]-283)/(i===1?1.38:1.5);
      svg(g,'M-6 2 Q3 -15 -3 -36',null,'#38281f',3.6);
      svg(g,'M-4 2 Q5 -15 -1 -35',null,lit?'#80441e':'#efdbaa',2.5);
      if(lit) {
        dot(g,-3,-32,3,'#ff9536');fire(g,-3,-33,.66,t,true);
      } else if(open===1) {
        ring(g,-2,wickY,16,'#fff9cb',2.6,.21,5.18);
      }
      if(!portrait)sleeve(g,i,open,t);
      g.restore();
    });
  }
  function release(g,j,i,q,a,t) {
    const open=q?.kind==='cast'?q.t/1000:j.open/1000;
    const lit=j.lit===2;
    if(lit){
      g.drawImage(sprite('window',720,810,alcove),0,0,720,810);
      if(i===2)shadows(g,360,403,281,t);
    }
    const y=lit?283+48*(i===1?0:1):283;
    finished(g,j,i,360,y,i===1?1.38:1.5,t,open);
    if(!lit&&j.open===1000){
      g.drawImage(sprite('matches',720,810,matchbox),0,0,720,810);
      const held=q?.kind==='match';
      match(g,held?q.pos:j.lit?[256,618]:[126,687],held?q.burning:!!j.lit,t,held||!!j.lit);
    }
  }
  function draw(g,s,q) {
    const i=s.at,j=s.jobs[i],t=seconds(),a=motion(s);
    if(solid(j,i))release(g,j,i,q,a,t);else studio(g,j,i,q,a,t);
    darkTabs(g,s);
  }
  function portrait(g,s) {
    const list=s.jobs.map((j,i)=>j.lit===2?i:-1).filter(i=>i>=0);
    g.drawImage(sprite('window',720,810,alcove),0,0,720,810);
    if(list.includes(2))shadows(g,360,342,255,0);
    if(list.length===3) {
      finished(g,s.jobs[2],2,360,294,1.13,0,1,true);
      finished(g,s.jobs[1],1,527,411,1.07,0,1,true);
      finished(g,s.jobs[0],0,196,523,1.12,0,1,true);
    } else {
      list.forEach((i,k)=>{
        const size=i===1?1.36:1.12;
        finished(g,s.jobs[i],i,k?517:202,629-size*molds[i].h,size,0,1,true);
      });
    }
  }
})();
