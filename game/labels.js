// Two kinds of adhesion. The flat seal folds back over its tangent while the
// bottle feeds a continuous printed sheet from a cylinder to a wooden spindle.
(() => {
  const vesselX = 360, vesselY = 411, radius = 168;
  const bottleX = 344, bottleR = 170, spindle = 610;
  const startAngle = 2.28, ribbonY = 460;
  // Practice changes the free corner and the initial face of the bottle.
  // The accepted attempt and its saved coordinates always use the first pose.
  const practice=()=>typeof R!=='undefined' && R?.practice ? R.variant%4 : 0;
  const poses=[
    ['右下','左上',startAngle],['右上','左下',-2.05],
    ['左上','右下',1.73],['左下','右上',-2.52]
  ].map(([from,to,seam],i)=>{
    const angle=Math.PI/4-i*Math.PI/2;
    return {from,to,seam,angle,cos:Math.cos(angle),sin:Math.sin(angle)};
  });
  const origin=()=>poses[practice()]||poses[0];
  const unit = n => Number.isFinite(n) && n >= 0 && n <= 1;
  const limit = (n,low=0,high=1) => Math.max(low,Math.min(high,n));
  function verify(s,fields,condition) {
    if (!s || typeof s !== 'object' || Array.isArray(s) ||
        Object.keys(s).length !== fields.length ||
        !fields.every(k => Object.prototype.hasOwnProperty.call(s,k)) || !condition) {
      throw new Error('Invalid label state');
    }
  }

  // Travel includes the loose flap, not just the distance across the adhesive.
  function crease(p) { return 135 - p*(135+radius); }
  function bend(p,pulling) {
    const size = 7 + 13*Math.sin(Math.PI*p) + (pulling ? 4 : 0);
    const angle = (pulling ? 2.10 : 2.26) + .71*Math.exp(-p*16);
    const length = radius - crease(p);
    const arc = Math.min(angle,length/size);
    return {size,arc,end:crease(p) + size*Math.sin(arc) + (length-arc*size)*Math.cos(arc)};
  }
  function onSeal(u,pose) {
    return [vesselX+u*pose.cos,vesselY+u*pose.sin*.963];
  }
  function force(q,progress,strain) {
    const now=performance.now();
    const rate = (progress-q.last)*1000/Math.max(8,now-q.when);
    if (rate>.003) peelSound(Math.min(4,rate),limit(strain));
    q.last=progress;
    q.when=now;
  }
  function release() {
    if (typeof peelSound==='function') peelSound(0);
  }
  const bowl = GAMES.bowl = {
    init:() => ({p:0,aligned:true}),
    validate(s,solved) {
      verify(s,['p','aligned'],s && unit(s.p) && typeof s.aligned==='boolean' &&
             (s.p===1)===solved);
      return {p:s.p,aligned:s.aligned};
    },
    restore:release,
    guide(s) {
      const {from,to}=origin();
      return [
        s.p===1 ? (s.aligned?'找到猫爪钢印了！':'圆标已揭下') :
        s.p>0 ? '抓住卷边，继续向'+to+'揭' : '从'+from+'翘角，斜向'+to+'揭开',
        (s.aligned?'沿斜线拉，留住猫爪钢印':'纸标拉偏了，还能接着揭')+' · '+Math.floor(s.p*100)+'%',
        from+'角一小片卷起的黄纸是起点。顺着箭头让纸对折，斜着揭，别横向扯。松手后抓卷边可以接着拉。',
        '从'+from+'的金黄卷角按下，朝盆中央、'+to+'方连成一条直线，拉到对面盆壁。顺着这条斜线能留下猫爪钢印。'
      ];
    },
    down(s,p) {
      const pose=origin();
      const [x,y]=onSeal(bend(s.p,false).end,pose);
      const dx=p[0]-vesselX,dy=(p[1]-vesselY)/.963;
      const u=dx*pose.cos+dy*pose.sin,v=dy*pose.cos-dx*pose.sin;
      const inFold=u>=(bend(s.p,false).end-37) && u<=crease(s.p)+(s.p<.02?150:53) &&
          Math.abs(v)<Math.min(137,64+s.p*275);
      if (Math.hypot(p[0]-x,p[1]-y)>85 && !inFold) {
        note('从金黄色的卷边抓起');
        return null;
      }
      return {base:s.p,last:s.p,when:performance.now(),lean:0,slip:0,edge:s.aligned,pose};
    },
    move(s,q,p) {
      const dx=p[0]-q.start[0],dy=p[1]-q.start[1];
      const forward=-dx*q.pose.cos-dy*q.pose.sin,side=dy*q.pose.cos-dx*q.pose.sin;
      const travel=limit(q.base+Math.max(0,forward)/421);
      // The two small glue ridges flex before they give way.
      const drag=x=>x-.010*Math.sin(6*Math.PI*x)-
        .020*Math.exp(-((x-.38)**2)/.0018)-.016*Math.exp(-((x-.73)**2)/.0012);
      const next=travel===1 ? .999 : limit(q.base+drag(travel)-drag(q.base),q.base,.999);
      const was=s.p;
      s.p=Math.max(was,next);
      q.lean=limit(side/227,-.49,.49);
      q.slip=Math.max(q.slip,Math.abs(side));
      if (s.aligned && s.p>q.base && was<.991 && q.slip>70) {
        s.aligned=false;
        beep('tick');
        note('拉偏了，沿'+q.pose.to+'方继续就好');
      }
      for (const edge of [.395,.746]) {
        if (was<edge && s.p>=edge) {
          burst(...onSeal(crease(s.p),q.pose),4,'#fff4bb');
          beep('tick');
        }
      }
      force(q,s.p,Math.abs(q.lean)+.35+.23*Math.sin(6*Math.PI*s.p));
      if (Math.floor(was*100)!==Math.floor(s.p*100) || s.aligned!==q.edge) feedback();
      q.edge=s.aligned;
    },
    up(s,q) {
      release();
      const done=s.p>=.991,ok=s.p>q.base;
      moveCount(ok,ok&&s.aligned,done&&s.aligned?1:0);
      if (!ok) note('顺着卷边往'+q.pose.to+'方拉');
      if (!done) return;
      s.p=1;
      beep('snap');
      if (s.aligned) {
        burst(vesselX,vesselY,20,'#ffcf63');
        note('发现纪念物 · 猫爪钢印');
      }
      solve();
    },
    draw(g,s,q) { drawBowl(g,s,q,true); },
    portrait(g,s=bowl.init()) { drawBowl(g,s,null,false); }
  };

  // The spindle retains the already peeled length between strokes. Turning the
  // glass only becomes possible again after the paper reaches the spindle.
  const bottle = GAMES.bottle = {
    init:() => ({angle:origin().seam,pull:0,wind:0}),
    validate(s,solved) {
      verify(s,['angle','pull','wind'],s && Number.isFinite(s.angle) && Math.abs(s.angle)<=Math.PI &&
        unit(s.pull) && unit(s.wind) && (!s.pull || s.angle===0) && (!s.wind || s.pull===1) &&
        (s.wind===1)===solved);
      return {angle:s.angle,pull:s.pull,wind:s.wind};
    },
    restore:release,
    guide(s) {
      const stage=s.angle!==0?0:s.pull<1?1:2;
      const first=origin().seam>0?'先从瓶子右侧向左滑到左侧':'先从瓶子左侧向右滑到右侧';
      return [
        ['横向转动玻璃瓶，寻找接缝','把金色纸耳拉到右边木轴','向右转瓶，让纸标卷上木轴'][stage],
        [s.angle>0?'向左滑瓶身，找到金色纸耳后松手':'向右滑瓶身，找到金色纸耳后松手',
         '抓住黄耳往右拉，卡上木轴后松手',
         '从瓶身左侧向右推 · 已卷起 '+Math.floor(s.wind*100)+'%'][stage],
        '转瓶时留意金色的纸耳。纸耳对齐后，把它送到右边的木轴上，再向右转动玻璃瓶。中途松手，木轴会替你夹住。',
        first+'，松手。抓住标签中间的黄色纸耳往右拉，越过木轴再松手。按住瓶身左边向右滑到瓶外，把纸卷完。'
      ];
    },
    down(s,p) {
      const stage=s.angle!==0?0:s.pull<1?1:2;
      const onGlass=Math.abs(p[0]-bottleX)<=bottleR+29 && p[1]>=230 && p[1]<=714;
      if (stage===1) {
        const left=bottleX+14+(spindle-bottleX-14)*s.pull;
        if (Math.abs(p[0]-left)>76 || Math.abs(p[1]-ribbonY)>137) {
          note('抓住金色的纸耳，向右拉');
          return null;
        }
      } else if (!onGlass) {
        note(stage===0?'横向滑动瓶身找接缝':'按住瓶身，从左往右推');
        return null;
      }
      const base=[s.angle,s.pull,s.wind][stage];
      return {stage,base,last:base,when:performance.now(),lean:0,reverse:false};
    },
    move(s,q,p) {
      const d=p[0]-q.start[0];
      const previous=s.angle,wasPulled=s.pull,wasWound=s.wind;
      if (q.stage===0) {
        if (s.angle===0) return;
        if (d*Math.sign(q.base)>55) q.reverse=true;
        const angle=q.base+d/147;
        const wrapped=Math.atan2(Math.sin(angle),Math.cos(angle));
        // An entire swipe can arrive as one event on a busy WebView.
        const crosses=angle*q.base<=0 || Math.abs(angle)>=2*Math.PI;
        s.angle=Math.abs(wrapped)<.255 || crosses ? 0 : wrapped;
        if (s.angle===0) {
          beep('glass');
          burst(bottleX+12,ribbonY,7,'#ffe780');
          note('找到接缝了，松手抓住纸耳',1200);
        }
      } else if (q.stage===1) {
        if (s.pull===1) return;
        if (d< -47) q.reverse=true;
        q.lean=limit((p[1]-q.start[1])/270,-.35,.35);
        s.pull=Math.max(s.pull,limit(q.base+d/(spindle-bottleX-14)));
        if (s.pull>.932) {
          s.pull=1;
          beep('snap');
          burst(spindle,ribbonY,8,'#f4c65b');
          note('夹好了，松手后向右转瓶',1200);
        }
        force(q,s.pull,Math.abs(q.lean)+.17);
      } else {
        if (d< -47) q.reverse=true;
        const was=s.wind;
        s.wind=Math.max(was,limit(q.base+d/316,0,.999));
        force(q,s.wind,.38+.22*Math.cos(17*s.wind));
        if (Math.floor(s.wind*3)>Math.floor(was*3)) beep('tick');
      }
      if (Math.sign(previous)!==Math.sign(s.angle) || (wasPulled<1 && s.pull===1) ||
          Math.floor(wasWound*100)!==Math.floor(s.wind*100)) feedback();
    },
    up(s,q) {
      release();
      const now=[s.angle,s.pull,s.wind][q.stage];
      const ok=q.stage===0?Math.abs(now)<Math.abs(q.base):now>q.base;
      moveCount(ok&&!q.reverse);
      if (!ok) note(q.stage===0?(s.angle>0?'朝左滑，找找接缝':'朝右滑，找找接缝'):
        q.stage===1?'把金色纸耳拉到右边木轴':'向右推瓶身，让木轴把纸卷好');
      if (q.stage===2 && s.wind>=.99) {
        s.wind=1;
        beep('glass');
        burst(spindle,ribbonY,12,'#fff2c1');
        solve();
      }
    },
    draw(g,s,q) { drawBottle(g,s,q,true); },
    portrait(g,s={angle:startAngle,pull:0,wind:0}) { drawBottle(g,s,null,false); }
  };
  // Only the moving edge and specular layers are redrawn during a drag.
  let bowlBody,stock,stockPose,backing,glass,band,dowel,napkin,fruit;
  function bake(w,h,fn,scale=1.5) {
    return surface(Math.round(w*scale),Math.round(h*scale),(g,ww,hh)=>{
      g.scale(ww/w,hh/h);
      fn(g);
    });
  }
  function path(g,d,color,width=0) {
    const p=new Path2D(d);
    if (width) {
      g.lineCap='round';g.lineJoin='round';
      g.strokeStyle=color;g.lineWidth=width;g.stroke(p);
    } else {
      g.fillStyle=color;g.fill(p);
    }
  }
  function glow(g,x,y,w,h,c) {
    g.save();g.translate(x,y);g.scale(w,h);
    dot(g,0,0,1,radial(g,0,0,1,c,'#ffffff00'));g.restore();
  }
  function shadow(g,x,y,w,h,shade='#41230f99',rotation=0) {
    g.save();g.translate(x,y);g.rotate(rotation);g.scale(w,h);
    dot(g,0,0,1,radial(g,0,0,1,shade,shade,'#361a081a','#361a0800'));g.restore();
  }
  function nudge(g,x,y,angle) {
    turn(g,x,y,1,angle,()=>{
      g.save();
      shade(g,.33,3,4);
      for (const dx of [-21,6]) {
        const chevron=[[dx,-18],[dx+15,0],[dx,18]];
        poly(g,chevron,'#15473ccc',11);
        poly(g,chevron,'#ffeda5',5);
      }
      g.restore();
    });
  }
  function leaf(g,x,y,a,size,light,dark) {
    turn(g,x,y,size,a,()=>{
      path(g,'M0 0 Q-22 -31 3 -57 Q23 -18 0 0',lin(g,-13,0,12,0,light,dark));
      path(g,'M0 -1 Q-2 -22 3 -54','#fff2b293',1.5);
      for (const v of [-12,-20,-28,-36]) {
        poly(g,[[v< -25?1:0,v],[-7,v-8]],'#fff2b251',1.2);
      }
    });
  }
  function citrus(g,x,y,size,angle=0) {
    turn(g,x,y,size,angle,()=>{
      dot(g,0,0,43,'#df6e1b');dot(g,0,0,41,'#ffbc2c');dot(g,0,0,36,'#ffefbd');
      for (let j=0;j<8;j++) turn(g,0,0,1,j*Math.PI/4,()=>{
        path(g,'M-2 -5 L-12 -28 Q0 -34 12 -28 L2 -5 Z',j%3?'#ffaf21':'#ef871d');
        poly(g,[[-4,-12],[-8,-25]],'#fff293',2);
      });
    });
  }
  function makeNapkin() {
    const c=bake(312,397,g=>{
      box(g,0,0,312,397,10,lin(g,0,15,308,375,'#ddd0ae','#fffcdf','#eadfbf','#f6edd1'));
      g.beginPath();g.roundRect(0,0,312,397,10);g.clip();
      for (let i=0;i<21;i++) {
        const v=i*26+1;
        box(g,v,0,11,397,0,'#26827042');
        box(g,0,v,312,11,0,'#26827042');
      }
      for (let i=0;i<398;i+=2) {
        box(g,i,0,.7,397,0,'#76573a33');
        box(g,0,i,312,.6,0,'#fff9e9cc');
      }
      for (const [offset,line] of [[6,2],[13,6],[20,2]]) {
        box(g,offset,0,line,397,0,'#266e62bd');
        box(g,0,offset,312,line,0,'#266e62bd');
      }
      g.setLineDash([4,4]);
      box(g,3,3,306,391,9,null,'#fffddb',2);
      paperGrain(g,0,0,312,397,.45);
    });
    return c;
  }
  function linen(g,x,y,rot,scale) {
    if (!napkin) napkin=makeNapkin();
    turn(g,x,y,scale,rot,()=>{
      shade(g,.29,9,11,3);
      g.drawImage(napkin,0,0,312,397);
    });
  }

  // A radially brushed, concave steel surface. The base is slightly offset
  // from the rim in perspective. Wall reflections have stronger anisotropy
  // than the flat center; machining marks follow each local radius.
  function makeSteel() {
    return surface(928,928,(g,w,h)=>{
      const image=g.createImageData(w,h),data=image.data,rng=rngFrom(20519);
      const rings=Array.from({length:2400},(_,i)=>14*(rng()-.5)+4*Math.cos(i*1.27));
      const profile=[[0,6],[135,5],[171,-3],[182,-13],[190,-36],[193,-67],[196,-26],[198,2],
        [201,43],[205,21],[210,-32],[219,-37],[230,-10],[254,4],[278,13],[298,-10],
        [305,-37],[308,-27],[311,38],[318,31],[320,8]];
      const curve=Array.from({length:1280},(_,i)=>{
        const x=i/4,j=profile.findIndex(([u])=>u>x);
        const [a,v]=profile[j-1],[b,q]=profile[j];
        return v+(q-v)*(x-a)/(b-a);
      });
      const clamp01=t=>t<0?0:t>1?1:t;
      const shine=t=>t*t*(3-2*t);
      const window=(v,center,range)=>shine(clamp01(1-Math.abs(v-center)/range));
      for (let j=0;j<h;j++) for (let i=0;i<w;i++) {
        const x=(i-w/2)*624/w,y=(j-h/2)*624/h;
        const a=Math.sqrt(x*x+y*y);
        if (a>312) continue;
        const dy=y-19*clamp01((312-a)/128);
        const r=Math.max(.001,Math.sqrt(x*x+dy*dy));
        const nx=x/r,ny=dy/r;
        const u=.88*nx+.475*ny,v=.88*ny-.475*nx;
        const wall=shine(clamp01((r-174)/52));
        const side=(r-233)/92;
        const reflected=u*.86+v*.50+side*.08;
        const frame=window(reflected,0,.38)*76+window(reflected,.13,.115)*43+
                    window(reflected,-.12,.12)*49-window(reflected,.015,.033)*16;
        const room=56*nx*ny+31*(1-2*u*u)+11*(2*ny*ny-1);
        const corner=window(u+side*.07,.85,.16)*88+window(v-side*.1,-.13,.17)*67;
        const warm=window(v,.8,.49)+.7*window(u,-.9,.33);
        const base=186+31*(v*v-u*u)+18*nx*ny-17*u*r/221+30*window(v,.88,.2);
        const surface=135+room+frame+corner+warm*29;
        const grit=rings[Math.floor(r*7.25)]*.87+(rng()-.5)*12;
        const value=base+(surface-base)*wall+curve[Math.floor(r*4)]+grit;
        const tint=warm*wall*18+Math.max(0,u)*7;
        const k=4*(j*w+i);
        data[k]=value-5+tint;
        data[k+1]=value+2+tint*.3;
        data[k+2]=value+6-tint*.81;
        data[k+3]=255;
      }
      g.putImageData(image,0,0);
    });
  }
  function makeBowl() {
    const lining=makeSteel();
    return bake(660,642,g=>{
      g.translate(330,314);g.scale(1,.944);
      const steel=lin(g,-326,-52,291,115,'#dfd9c7','#3b4245','#9f9c8c','#e2e4df',
        '#8e8882','#483f39','#bcb5ac','#7d7c70','#334148','#e3d4bc','#8e877d');
      dot(g,0,15,316,steel);
      dot(g,0,6,321,'#303940');
      dot(g,0,4,322,steel);
      dot(g,0,1,323,'#80796f');
      dot(g,0,0,322,lin(g,-305,134,300,-170,'#6d7472','#fdf6e3','#d2cebf',
        '#a0a4a7','#fcfcf7','#ece7dc','#888b87','#e3e7e5','#fffbee','#66686a'));
      ring(g,0,0,320,'#ffffffad',3);
      ring(g,0,1,315,steel,5);
      ring(g,0,1,313,'#56564f',2.2);
      ring(g,0,0,311,'#7a8582',3);
      g.drawImage(lining,-312,-312,624,624);
      ring(g,0,0,311,'#343d3ea8',2);
      ring(g,0,0,312,'#fafbf1b3',1.3);
      ring(g,0,0,318,'#fffcf4',2.9,3.33,4.15);
      ring(g,0,0,317,'#ffffffbf',1.6,.12,.48);
      ring(g,0,19,191,'#525e5f78',1.5);
      ring(g,0,20,191,'#ffffff93',1.4);
      // Small etched graduations bend around the near-vertical wall.
      for (let i=0;i<5;i++) {
        const r=219+i*17,cy=(311-r)*.14;
        const at=-.65;
        for(const dy of [1.6,0]) {
          const ink=dy?'#ecefe8a6':'#2e403cab';
          ring(g,0,cy+dy,r,ink,1.8,at-.056,at+(i%2?-.008:.045));
          if (i%2===0) turn(g,(r-1)*Math.cos(at+.128),cy+dy+(r-1)*Math.sin(at+.128),1,at+.128+Math.PI/2,()=>{
            g.scale(1,.74);
            textAt(g,[.5,1,1.5][i/2]+' L',0,0,15,ink,680);
          });
        }
      }
    });
  }
  function facePaper(pose) {
    return bake(radius*2,radius*2,g=>{
      g.translate(radius,radius);g.rotate(-pose.angle);
      dot(g,0,0,radius,'#f5efce');
      g.clip();
      dot(g,0,0,radius-4,lin(g,-41,-148,94,146,'#377874','#185449','#0e453e'));
      ring(g,0,0,157,'#edb55b',2.5);
      dot(g,0,0,127,'#fff4d1');
      ring(g,0,0,124,'#e8a945',1.6);
      const brand='S E A S I D E   K I T C H E N';
      for(let i=0;i<brand.length;i++){
        const a=(i-(brand.length-1)/2)*.083;
        turn(g,0,0,1,a,()=>textAt(g,brand[i],0,-142,15,'#fff5cd',800));
      }
      for (const sign of [-1,1]) {
        turn(g,0,0,1,sign*1.43,()=>star(g,0,-142,9,'#f0c965',4));
        turn(g,0,0,1,sign*1.93,()=>ring(g,0,0,142,'#d2b665',1.7,-1.77,-1.32));
      }
      turn(g,0,-45,1,0,()=>{
        // A small woodcut illustration of the kitchen's enamel bowl and whisk.
        turn(g,16,4,1,.63,()=>{
          box(g,-5,-76,11,44,6,'#a85629');
          box(g,-6,-36,13,6,2,'#20514b');
          oval(g,0,-65,1.6,3,'#ffc675');
          for (const width of [26,12]) {
            g.beginPath();g.moveTo(0,-32);
            g.bezierCurveTo(-width*.83,-12,-width,25,0,28);
            g.bezierCurveTo(width,25,width*.83,-12,0,-32);
            g.strokeStyle='#245c51';g.lineWidth=2.8;g.stroke();
          }
        });
        leaf(g,-20,-5,-1.27,.98,'#2b8870','#1d5247');
        leaf(g,-19,-14,-.43,.78,'#68a364','#297052');
        citrus(g,-32,-4,.64,.18);
        path(g,'M-77 -1 Q-66 41 -34 51 L34 51 Q65 41 77 -1Z','#25665c');
        path(g,'M-67 4 Q-59 31 -35 42 L-48 7 Z','#43897a');
        box(g,-83,-7,166,12,5,'#e57731');box(g,-37,49,74,8,4,'#e57731');
        ring(g,0,24,13,'#fce9b1',2);
        paw(g,0,24,.22,'#fce9b1');
      });
      textAt(g,'不锈钢调理盆',0,41,28,'#174c42',850);
      textAt(g,'SUS 304',0,78,17,'#97522c',650);
      textAt(g,'海 风 厨 房',0,140,17,'#fff6d7',700);
      paperGrain(g,-245,-245,490,490,.54);
    },2);
  }
  function backPaper() {
    return bake(radius*2,radius*2,g=>{
      g.translate(radius,radius);
      dot(g,0,0,radius,lin(g,-65,-160,44,155,'#e3c996','#f5e5bd','#ffefc8','#dfbd81'));
      g.beginPath();g.arc(0,0,radius,0,2*Math.PI);g.clip();
      for(let i=-160;i<radius;i+=6) poly(g,[[i,-174],[i+36,174]],'#946a3312',1);
      g.save();g.globalAlpha=.09;
      dot(g,0,0,123,'#598676');ring(g,0,0,141,'#155243',17);
      g.restore();
      box(g,116,-176,56,352,0,'#f7ba3b');
      ring(g,0,0,radius-2,'#fff5d4',2);
      paperGrain(g,-170,-170,340,340,.62);
    },2);
  }
  function stamp(g,catMark) {
    for (const dy of [2,0]) {
      const ink=dy?'#ffffffa1':'#2e41447d';
      if (catMark) {
        ring(g,vesselX,vesselY-11+dy,64,ink,4);
        ring(g,vesselX,vesselY-11+dy,72,ink,1.7);
        turn(g,vesselX,vesselY-9+dy,1.19,0,()=>{
          path(g,'M0 -11 C-10 -11 -24 4 -23 13 Q-21 24 -10 21 Q0 18 10 21 Q21 24 23 13 C24 4 10 -11 0 -11',ink);
          for (const sign of [-1,1]) {
            oval(g,sign*10,-26,8,12,ink,sign*.16);
            oval(g,sign*28,-11,7,11,ink,sign*.48);
          }
        });
        for (const sign of [-1,1]) star(g,vesselX+sign*103,vesselY-11+dy,10,ink,4);
      }
      textAt(g,'S U S   3 0 4',vesselX,vesselY+94+dy,19,ink,700);
      textAt(g,'20 cm',vesselX,vesselY+118+dy,16,ink,600);
    }
  }

  // A strip follows a cylindrical arc before continuing along its final tangent.
  // Depth is used to cast the loose side onto the adhered part underneath it.
  function folded(g,s,q,guide) {
    const pose=guide?origin():poses[0];
    if (stockPose!==pose) {
      stock=facePaper(pose);
      stockPose=pose;
    }
    const front=crease(s.p);
    const {size,arc,end}=bend(s.p,!!q);
    const lean=q?.lean||0,camber=size*arc;
    const section=t=>{
      const ang=Math.min(arc,t/size),tail=Math.max(0,t-camber);
      return [front+Math.sin(ang)*size+Math.cos(ang)*tail,
        size*(1-Math.cos(ang))+Math.sin(ang)*tail];
    };
    const height=u=>Math.sqrt(Math.max(0,radius*radius-u*u));
    const width=radius-front;
    g.save();g.translate(vesselX,vesselY);g.scale(1,.963);g.rotate(pose.angle);
    g.save();g.beginPath();g.rect(-radius-1,-radius-1,radius+front+1.2,2*radius+2);g.clip();
    shade(g,.38,2,4);g.drawImage(stock,-radius,-radius,2*radius,2*radius);clearShade(g);
    g.restore();
    // Wider, softer penumbra as the sheet rises, with contact occlusion at the root.
    const a=[],b=[];
    for(let i=0;i<=37;i++) {
      const t=width*i/37,[x,z]=section(t),h=height(front+t);
      const y=lean*(front-x)*.58+z*.072;
      a.push([x+z*.27,y-h]);b.push([x+z*.27,y+h]);
    }
    shade(g,.29,8,12+10*s.p,5);
    poly(g,a.concat(b.reverse()),'#34190035');clearShade(g);
    const span=height(front);
    shadow(g,front+5,0,22,span*1.05,'#31190f86');
    if (q && s.p>.02) {
      for (let i=-3;i<=3;i++) {
        const y=(i+.31*Math.sin(3*i+s.p*8))*span*.27;
        const length=10+21*(.5+.5*Math.sin(i*89+s.p*60));
        poly(g,[[front+7,y],[front+length,y+lean*22+6*Math.sin(i*82)]],'#fff5cf91',1.15);
      }
    }
    g.transform(1,-lean*.58,0,1,0,lean*.58*front);
    function strip(t,u,lower) {
      const x=section(t)[0],next=section(u)[0];
      const k=(backing.width/(2*radius));
      if (Math.abs(x-next)<.01) return;
      g.save();g.translate(x,0);if(next<x)g.scale(-1,1);
      g.drawImage(lower?backing:stock,(radius+front+t)*k,0,(u-t)*k,stock.height,
        0,-radius,Math.abs(x-next)+.58,2*radius);
      g.restore();
    }
    const crest=size*Math.PI/2;
    for (let i=0;i<12;i++) {
      strip(i*crest/12,(i+1)*crest/12,false);
      strip(crest+i*(camber-crest)/12,crest+(i+1)*(camber-crest)/12,true);
    }
    if(width>camber)strip(camber,width,true);
    const top=[],bottom=[];
    for(let i=0;i<=35;i++) {
      const t=crest+(width-crest)*i/35;
      const x=section(t)[0],h=height(front+t);
      top.push([x,-h]);bottom.push([x,h]);
    }
    const bounds=top.concat(bottom.reverse());
    poly(g,bounds,lin(g,end,0,front+size,0,'#e5a85a14','#fffbe336','#c6a56525','#52290960'));
    poly(g,bounds,'#fff6d3b3',1.15);
    const topWidth=height(front+crest),tip=front+size;
    g.save();g.clip();
    box(g,tip-size*1.64,-170,size*1.8,340,0,
      lin(g,tip-size*1.64,0,tip,0,'#fffbd400','#fffcdd56','#fffcea88','#9766348d'));
    g.restore();
    poly(g,[[tip,-topWidth],[tip,topWidth]],'#fffbdada',1.65);
    if (guide) {
      const pos=Math.min(end+8,tip-22);
      g.save();shade(g,.28,3,6);
      box(g,pos-32,-31,50,62,[15,5,5,15],
        lin(g,pos,-30,pos+5,31,'#ffe684','#ffbd37','#f5ab2c'),'#fff2bb',2);
      clearShade(g);
      for(let dx=0;dx<2;dx++)poly(g,[[pos-10+dx*12,-13],[pos-21+dx*12,0],
        [pos-10+dx*12,13]],'#71420f',3);
      g.restore();
    }
    g.restore();
    if (guide && !q && s.p===0) nudge(g,...onSeal(245,pose),pose.angle+Math.PI);
  }
  function drawBowl(g,s,q,guide) {
    if (!bowlBody) {
      bowlBody=makeBowl();backing=backPaper();
    }
    g.save();
    if (guide) linen(g,30,162,-.27,.98);
    shadow(g,375,502,341,282,'#301604ad');
    shadow(g,368,501,288,235,'#271003c9');
    g.save();shade(g,.32,17,20,7);g.drawImage(bowlBody,30,78,660,642);g.restore();
    stamp(g,s.aligned && s.p===1);
    if (s.p<1) folded(g,s,q,guide);
    else if (s.aligned) {
      for (const [x,y,k] of [[287,335,16],[487,417,12],[316,492,9]]) {
        glow(g,x,y,k*2.4,k*2.4,'#ffcc60bb');star(g,x,y,k,'#fff9c8',4);
      }
    }
    g.restore();
  }

  const circumference=2*Math.PI*bottleR,bandH=228;
  function glassProfile(g,stops,r=bottleR) {
    const gradient=g.createLinearGradient(-r,0,r,0);
    for (const [at,color] of stops) gradient.addColorStop(at,color);
    return gradient;
  }
  function makeGlass() {
    const shape='M-75 104 L-75 168 C-75 227 -170 214 -170 316 L-170 642 '+
      'Q-170 691 -139 703 C-87 725 87 725 139 703 Q170 691 170 642 '+
      'L170 316 C170 214 75 227 75 168 L75 104 Z';
    const interior='M-63 118 L-63 178 C-63 233 -157 224 -157 318 L-157 633 '+
      'Q-157 674 -137 680 C-84 702 84 702 137 680 Q157 674 157 633 '+
      'L157 318 C157 224 63 233 63 178 L63 118 Z';
    const rng=rngFrom(17353);
    return bake(360,742,g=>{
      g.translate(180,0);
      const tint=glassProfile(g,[[0,'#193e2d'],[.018,'#2f543d'],[.04,'#a0b875'],[.05,'#fdf4bb'],
        [.07,'#30705a'],[.13,'#9bbe8c'],[.29,'#f4eab6'],[.43,'#d7e4b7'],[.65,'#aac38a'],
        [.83,'#d4d686'],[.94,'#799c74'],[.97,'#345745'],[.989,'#8fab78'],[1,'#222913']]);
      path(g,shape,tint);path(g,shape,'#102d1bda',4);
      g.save();g.clip(new Path2D(shape));
      // Thick green glass along the heel, a refracted countertop in the neck.
      oval(g,0,678,164,38,'#183221c9');
      oval(g,0,677,159,35,'#75995e');
      oval(g,0,674,156,34,'#20382a');
      oval(g,0,674,151,29,'#a69a44');
      oval(g,0,669,144,26,'#2d4219');
      for (let i=0;i<53;i++) {
        const a=(i/52-.5)*Math.PI;
        oval(g,153*Math.sin(a),668+35*Math.cos(a),2.7,3.2+rng()*2,'#ffe48683',a*.8);
      }
      path(g,interior,'#2d502b7a',8);
      path(g,interior,glassProfile(g,[[0,'#244d3a'],[.32,'#c1bf72'],[.4,'#e1d39c'],
        [.5,'#fbdd9d'],[.65,'#d8ad71'],[1,'#356a3e']]));
      g.save();g.clip(new Path2D(interior));
      box(g,-157,102,314,156,0,glassProfile(g,[[0,'#40522c'],[.08,'#aeac5d'],[.17,'#fdf2ba'],
        [.36,'#c6bc81'],[.68,'#ebc081'],[.9,'#9aa463'],[1,'#52342b']],74));
      path(g,'M-145 227 Q5 192 145 216 L151 280 L-180 286Z','#95885093');
      const syrup=glassProfile(g,[[0,'#471e05'],[.04,'#6b3012'],[.087,'#93430b'],
        [.13,'#d06112'],[.24,'#ec9113'],[.4,'#ffc331'],[.62,'#ffc126'],[.76,'#ee920a'],
        [.91,'#b45a11'],[.965,'#8d3906'],[1,'#b8690e']]);
      box(g,-180,255,360,451,0,syrup);
      box(g,-171,255,342,440,0,lin(g,0,252,0,703,'#7b3b07a6','#c85f0e08','#ecad1b5c',
        '#fffaaa3d','#f8b12398','#ffde4259','#96430e92'));
      glow(g,5,607,133,103,'#fffa99a9');
      oval(g,0,255,127,16,'#ae540b');
      oval(g,0,254,124,14,'#fca82a');oval(g,0,250,111,10,'#ffcd48');
      path(g,'M-110 251 Q-65 237 76 243','#ffeca0',2);
      path(g,'M-136 676 Q0 714 138 676','#6a320cbd',4);
      // Visible through the syrup when the paper leaves the glass.
      g.save();g.globalAlpha=.32;
      citrus(g,-48,585,1.6,-.31);citrus(g,112,377,2.46,-.54);
      g.restore();
      for(let j=0;j<97;j++) {
        const x=rng()*314-157,y=259+424*rng(),d=.8+3.3*rng()**3;
        dot(g,x,y,d,'#975e0c4a');ring(g,x,y,d,'#fff5aa88',.9,.2,2.48);
        oval(g,x-.21*d,y-.53*d,.39*d,.29*d,'#fff4b4aa');
      }
      g.restore();
      // Vertical environment reflections and narrow rectangular window lights.
      box(g,-170,212,340,476,0,glassProfile(g,[[0,'#072b22c7'],[.025,'#fff3d754'],[.042,'#29452296'],
        [.08,'#6337090a'],[.13,'#ffffd922'],[.4,'#fff2d600'],[.62,'#633c0900'],
        [.83,'#5a350947'],[.9,'#e5efd526'],[.96,'#19553880'],[.981,'#fff6e384'],[1,'#243b35ab']]));
      path(g,'M-129 655 L-129 322 C-130 235 -50 248 -54 169 L-54 120 L-32 114 '+
        'L-33 166 C-39 246 -92 233 -91 316 L-91 635 Q-94 670 -129 655',
        lin(g,0,140,0,660,'#fffce1a1','#fffce47e','#fffcc94a','#fffde952','#fff3b615'));
      path(g,'M-147 647 L-147 317 C-147 232 -65 236 -64 171 L-64 130','#f5fee369',5);
      path(g,'M145 659 L145 313 C145 243 55 217 60 170 L60 120','#fff1cf87',8);
      path(g,'M150 639 L150 315 C149 253 83 225 78 208','#ffe7b4a9',2);
      path(g,'M-107 237 Q-77 216 -71 192 Q-72 220 -105 239Z','#fffad2');
      path(g,'M-101 252 Q-62 224 -55 202 L-34 211 Q-42 236 -63 257Z','#fffde5ac');
      path(g,'M-98 262 L-58 273 Q-66 286 -66 321 L-116 314 Q-110 280 -98 262Z','#ffffe694');
      path(g,'M-111 318 L-65 325 L-64 542 L-112 542Z','#fffff13d');
      for(const [x,a] of [[-125,.47],[-91,.5],[-68,.38],[137,.2],[149,.55]]) {
        g.save();g.globalAlpha=a;box(g,x,306,2.5,330,2,'#ffffde');g.restore();
      }
      path(g,'M-152 653 Q-149 679 -126 685 L-89 697 L-131 691 Q-156 685 -152 653','#fffcdfbf');
      path(g,'M-101 704 Q3 720 113 701','#f4ffbc',2.8);
      path(g,'M74 137 Q22 150 -74 140 L-74 123 L74 123Z','#1e311760');
      paperGrain(g,-180,83,360,660,.075);
      g.restore();
      const lip=glassProfile(g,[[0,'#164633'],[.05,'#afb785'],[.2,'#edf6ce'],[.69,'#a9a351'],
        [.87,'#709169'],[.93,'#d2bf7f'],[1,'#23493a']],82);
      for(const f of [149,136]) {
        oval(g,0,f,82,11,'#23472a');oval(g,0,f-3,82,10,lip);
      }
      // Ribbed brass cap. Its top ellipse and bottom rim share the same pitch.
      const gold=lin(g,-87,0,87,0,'#72310f','#fad97a','#fff6b8','#bf7421','#f5bf4b',
        '#9d4813','#fff1a5','#a25112','#753508');
      oval(g,0,127,87,14,'#47240d');
      box(g,-87,68,174,62,5,gold);
      oval(g,0,124,87,13,gold);
      for(let i=0;i<48;i++) {
        const phase=i/47*Math.PI-Math.PI/2;
        const x=Math.sin(phase)*85,y=Math.cos(phase)*14;
        box(g,x,76+y,Math.cos(phase)*2.6,31,1,'#49240c82');
        box(g,x+1,76+y,Math.cos(phase)*1.4,30,1,'#fff7c77a');
      }
      for (const h of [70,111,116,125]) {
        path(g,'M-87 '+h+' q87 27 174 0','#602d059c',2);
        path(g,'M-87 '+(h+2)+' q87 27 174 0','#fff3ac8e',1.8);
      }
      oval(g,0,68,87,16,'#f4ba58');oval(g,0,66,84,14,'#ffec99');
      oval(g,0,65,73,11,'#a5531c');oval(g,0,66,72,10,'#e5ac49');
      oval(g,-16,64,43,5,'#fff6b55b');
    });
  }
  function makeBand() {
    return bake(circumference,bandH,g=>{
      const length=circumference,c=length-startAngle*bottleR;
      box(g,0,0,length,bandH,0,'#ffefba');
      box(g,0,12,length,bandH-24,0,'#1d6052');
      for(const v of [6,bandH-7,18,bandH-19]) box(g,0,v,length,2,0,'#db9339');
      for(let x=6;x<length;x+=52) {
        for(const y of [40,92,144,196]) {
          turn(g,x,y,1,(x+y)/47,()=>{
            leaf(g,-4,0,-.6,.4,'#4a896d','#34715c');
            leaf(g,3,0,1.6,.35,'#4c876c','#38775d');
            dot(g,0,4,3,'#eba832');
          });
        }
      }
      for(const [x,k] of [[207,.76],[388,1.18],[929,1.04]]) {
        leaf(g,x-8,70,-.73,1.08,'#cad973','#7aa251');
        leaf(g,x,70,1.23,1.13,'#b6cf79','#799c4e');
        citrus(g,x,112,k,x);
        citrus(g,x-36,152,k*.68,x+.63);
      }
      box(g,c-173,23,346,182,48,'#fff8d8','#db922b',3);
      ring(g,c,114,99,'#fff5c1',22);
      dot(g,c,114,97,'#fff9da');
      box(g,c-164,32,328,164,41,null,'#dca347',2);
      leaf(g,c-39,61,-1.28,.8,'#84b95f','#276445');
      leaf(g,c+36,50,1.35,.74,'#64a659','#226752');
      citrus(g,c,46,.79);
      box(g,c-57,69,114,29,9,'#1d6052');
      textAt(g,'海 风 厨 房',c,83,16,'#fff8d6',700);
      textAt(g,'柠檬糖浆',c,124,46,'#185446',820);
      textAt(g,'L E M O N    S Y R U P',c,161,16,'#9b4915',740);
      textAt(g,'300 mL',c,185,15,'#185245',630);
      box(g,18,30,109,167,9,'#fff2ce');
      for(let j=0;j<31;j++) {
        const x=29+j*2.9;
        box(g,x,109,j%6===2?2.3:j%4?1.8:.85,57,0,'#183730');
      }
      textAt(g,'原 料',72,56,17,'#205439',680);
      textAt(g,'柠檬 · 糖',72,83,17,'#774319',620);
      textAt(g,'6815726',72,181,13,'#225646');
      box(g,length-15,0,15,bandH,0,'#e7b057');
      box(g,length-7,0,7,bandH,0,'#f8cd6a');
      paperGrain(g,0,0,length,bandH,.41);
    },2);
  }
  function makeReel() {
    return bake(132,408,g=>{
      g.translate(66,0);
      const grain=lin(g,-37,0,36,0,'#824420','#db9650','#fde0a4','#efb370','#ba6d30','#75431a');
      const rng=rngFrom(2219);
      box(g,-18,26,36,335,5,grain);
      for (let i=0;i<59;i++) {
        const x=rng()*32-16,y=54+rng()*241;
        poly(g,[[x,y],[x+1,y+19],[x-1,y+53]],'#7238152e',.7);
      }
      for (const y of [366,65]) {
        oval(g,0,y,55,13,'#6d350c');
        box(g,-55,y-18,110,19,1,lin(g,-55,0,55,0,'#995022','#f2c284','#db8a44','#934e1e'));
        oval(g,0,y-18,55,13,'#ffd08a');oval(g,0,y-17,49,11,'#c58043');
        oval(g,0,y-16,46,9,'#ebb772');oval(g,0,y-16,24,6,'#744012');
      }
      for (const y of [323,71]) {
        box(g,-23,y,46,19,3,lin(g,-23,0,23,0,'#772f0b','#dfa13a','#fff796','#dc9629','#6a330a'));
        oval(g,0,y+18,22,4,'#76411c');oval(g,0,y,23,4,'#e3ae56');
      }
      box(g,-17,342,34,11,3,grain);oval(g,0,353,17,4,'#875124');
      box(g,-20,25,40,24,8,grain);oval(g,0,25,20,6,'#f3c585');
      oval(g,0,25,15,4,'#b36c28');oval(g,0,26,15,4,'#e4ad62');
      g.save();
      box(g,-10,96,20,220,9,'#60330e');g.clip();
      box(g,-7,101,15,217,7,'#34200d');g.restore();
    });
  }
  function makeFruit() {
    const rnd=rngFrom(6189);
    return bake(211,232,g=>{
      g.translate(106,145);
      turn(g,-43,-22,1,-.43,()=>{
        leaf(g,0,0,-.21,1.73,'#a5b248','#356236');
        leaf(g,-6,-9,1.17,1.48,'#678739','#20492c');
      });
      g.rotate(.33);
      const peel='M-96 -2 Q-96 -11 -84 -13 C-72 -16 -64 -64 -5 -66 C54 -66 69 -28 79 -18 '+
        'Q84 -14 92 -10 Q102 0 89 7 C70 14 64 67 -7 64 C-69 63 -67 18 -86 12 Q-97 10 -96 -2';
      path(g,peel,radial(g,-29,-31,112,'#fff98f','#ffdf2e','#fac20a','#e58a0c','#ab5915'));
      g.clip(new Path2D(peel));
      for (let i=0;i<1966;i++) {
        const x=rnd()*198-99,y=rnd()*144-72,r=.28+rnd()*.86;
        dot(g,x,y,r,'#b3560045');dot(g,x-.1,y+r,r*.78,'#fffec860');
      }
      glow(g,-41,-32,35,18,'#fffad3b6');
      glow(g,1,-37,18,10,'#ffffef88');
    });
  }
  // Project by horizontal screen columns rather than stretching the flat
  // artwork. Texture resolution naturally increases towards the silhouette.
  function project(g,cx,r,texel,front,shift,stride=2.7) {
    const factor=band.width/circumference;
    const steps=Math.ceil(2*r/stride),width=2*r/steps;
    let start=Math.asin(-1);
    for(let i=0;i<steps;i++) {
      const a=start,b=Math.asin(Math.min(1,2*(i+1)/steps-1));
      start=b;
      const middle=(a+b)/2,sample=texel(middle);
      if (sample===null) continue;
      const span=(b-a)*r;
      const at=limit(sample-span/2,0,circumference-span);
      const x=cx-r+i*width;
      const y=front+Math.cos(a)*shift,z=front+Math.cos(b)*shift;
      g.save();g.transform(1,(z-y)/width,0,1,x,y);
      g.drawImage(band,at*factor,0,span*factor,band.height,0,0,width+.58,bandH);
      g.restore();
    }
  }
  function goldEar(g,x,y,pull) {
    turn(g,x,y,1,0,()=>{
      shade(g,.32,5,5,-1);
      box(g,-24,-40,60,80,[4,24,24,4],lin(g,-23,-41,34,42,
        '#ffdb74','#ffe794','#ffc13e','#d68412'),'#fff3b7',2);
      clearShade(g);
      for (const dx of [-4,10]) {
        poly(g,[[dx-5,-13],[dx+6,0],[dx-5,13]],'#6b3b0e',4);
      }
      if (!pull) {
        box(g,-29,-113,10,226,2,lin(g,-29,0,-19,0,'#f9ebaf','#c58522','#a35a184f'));
        box(g,-31,-113,3,226,2,'#67331091');
      }
    });
  }
  function paperOnGlass(g,s,q) {
    const reach=spindle-bottleX;
    const feed=s.pull*reach+s.wind*circumference;
    const r=19+22*Math.sqrt(s.wind);
    const y=ribbonY-bandH/2-7;
    const mod=(n,d)=>((n%d)+d)%d;
    // Material coordinate zero is the last free edge. Keeping a single
    // coordinate for the glass, span and reel avoids a texture jump at either.
    if (feed<circumference) {
      const remain=circumference-feed;
      const lookup=phi=>{
        const u=remain-mod(s.angle-phi,2*Math.PI)*bottleR;
        return u>=0?u:null;
      };
      project(g,bottleX,bottleR,lookup,y,9);
      g.save();
      g.translate(bottleX,0);
      const light=glassProfile(g,[[0,'#211300af'],[.07,'#2a330a5a'],[.17,'#fffad516'],
        [.37,'#fffad327'],[.58,'#fff8d903'],[.87,'#36210036'],[1,'#281900b0']]);
      // Shade one continuous curved surface, clipped at both paper edges.
      const from=Math.max(-Math.PI/2,(-remain/bottleR)),to=Math.min(Math.PI/2,feed/bottleR);
      g.beginPath();
      if (from<0) g.rect(bottleR*Math.sin(from),y,-bottleR*Math.sin(from),bandH+9);
      if (to<Math.PI/2) g.rect(bottleR*Math.sin(to),y,bottleR*(1-Math.sin(to)),bandH+9);
      g.clip();
      g.beginPath();
      g.moveTo(-bottleR,y);
      g.bezierCurveTo(-bottleR, y+12, bottleR,y+12,bottleR,y);
      g.lineTo(bottleR,y+bandH);
      g.bezierCurveTo(bottleR,y+bandH+12,-bottleR,y+bandH+12,-bottleR,y+bandH);
      g.fillStyle=light;g.fill();
      g.restore();
    }
    if (s.angle!==0) {
      if (Math.abs(s.angle)<1.5) {
        const x=bottleX+bottleR*Math.sin(s.angle);
        g.save();g.translate(x,0);g.scale(Math.max(.38,Math.cos(s.angle)),1);
        goldEar(g,21,ribbonY,false);g.restore();
      }
      return;
    }
    const first=Math.max(0,feed-circumference);
    const last=Math.min(reach-r,feed);
    const wave=s.pull===1 ? 8+Math.sin(20*s.wind)*3 : 19*s.pull;
    const tilt=(q?.stage===1 && s.pull<1 ? q.lean*126 : 0);
    const width=last-first;
    if (width>.05) {
      const rise=t=>9-wave*Math.sin(Math.PI*t)+t*(tilt-3);
      g.save();g.translate(bottleX+first,y);
      g.save();shade(g,.37,9,17,4);
      box(g,9,17+tilt/2-wave*.7,width-9,bandH-6,0,'#31180548');
      g.restore();
      const count=Math.ceil(width/5),dx=width/count,k=band.width/circumference;
      for(let i=0;i<count;i++) {
        const from=rise(i/count),to=rise((i+1)/count);
        const u=circumference-feed+first+dx*i;
        g.save();g.transform(1,(to-from)/dx,0,1,i*dx,from);
        g.drawImage(band,u*k,0,dx*k,band.height,0,0,dx+.52,bandH);
        g.fillStyle='rgba(86,35,2,'+(.056+.051*Math.cos(2*Math.PI*i/count))+')';
        g.fillRect(0,0,dx+.16,bandH);
        g.restore();
      }
      g.restore();
    }
    if(s.pull<1) goldEar(g,bottleX+19+(reach-19)*s.pull,ribbonY+tilt,s.pull>0);
    if(s.pull===1) {
      const origin=circumference-feed+reach-r;
      const onReel=phi=>{
        let u=origin+r*(phi+Math.PI/2);
        if (u<0) u+=2*Math.PI*r;
        if (u>circumference) u-=2*Math.PI*r;
        return u;
      };
      g.save();g.translate(spindle,0);
      oval(g,0,y+1,r,6,'#ffeda5');
      project(g,0,r,onReel,y,5,1.6);
      const shade=glassProfile(g,[[0,'#3d250c88'],[.25,'#ffeeb93d'],[.45,'#fffabd12'],
        [.80,'#52270755'],[1,'#291807bb']],r);
      g.fillStyle=shade;g.fillRect(-r,y+4,r*2,bandH-2);
      g.restore();
    }
  }
  function drawBottle(g,s,q,guide) {
    if (!glass) {glass=makeGlass();band=makeBand();dowel=makeReel();}
    g.save();
    shadow(g,bottleX+33,701,239,44,'#492208aa',-.013);
    shadow(g,bottleX,704,178,23,'#2c190cdd');
    glow(g,237,710,94,26,'#ffe464b0');
    g.drawImage(glass,bottleX-180,0,360,742);
    const rotation=s.angle-startAngle+(s.pull*(spindle-bottleX)+s.wind*circumference)/bottleR;
    g.save();g.translate(bottleX,66);g.scale(1,.155);g.rotate(rotation);
    paw(g,0,0,.92,'#9252179c');
    g.restore();
    if (guide) {
      shadow(g,spindle+6,620,78,22,'#341905b5');
      g.drawImage(dowel,spindle-66,250,132,408);
      if (!fruit) fruit=makeFruit();
      shadow(g,135,705,106,35,'#4f260793',.1);
      g.drawImage(fruit,25,499,211,232);
    }
    paperOnGlass(g,s,q);
    if (guide && (!q || !q.moved)) {
      if (s.angle) nudge(g,bottleX,632,s.angle>0?Math.PI:0);
      else if (s.pull<1) {
        if (s.pull<.52) nudge(g,478,ribbonY,0);
        ring(g,spindle,ribbonY,33,'#ffed94',4);
      } else if (s.wind<1) nudge(g,bottleX,632,0);
    }
    g.restore();
  }
})();
