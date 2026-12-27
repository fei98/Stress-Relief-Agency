// Reuse the very same cargo painting in the opened box and on the kitchen rail.
const Depot=(()=>{
  const contents=new Map(),sources=new Map();
  const gold='#ffdf91', brass='#c5833e', bright='#fff3cd', dark='#473122';
  const types=['十字封','长条箱','扁平箱','斜交封','接力封','双层盒'];
  const centers=[145,375,605];
  function shadow(g,draw){
    g.save();g.shadowColor='#240f0866';g.shadowOffsetX=4;g.shadowOffsetY=10;g.shadowBlur=14;draw();g.restore()
  }
  function border(g,x,y,r,col,sw=3){ring(g,x,y,r,col,sw)}
  function amber(g,x,y,w,h,r){
    box(g,x,y,w,h,r,lin(g,x,y,x+w,y,'#633419','#ab5d2c','#eaac67','#ffda95','#c27a40','#854723','#633217'),'#814424',1.6)
  }
  function pin(g){
    g.translate(170,450);
    const rng=rngFrom(847);
    shadow(g,()=>{
      amber(g,-32,-422,64,844,29);
      for(const s of [-1,1]){
        turn(g,0,332*s,1,s===1?0:PI,()=>{
          const grad=lin(g,-50,0,50,0,'#5d3018','#985026','#ce7a3f','#eaa85d','#aa5428','#743617','#532614');
          box(g,-47,7,94,85,42,grad,'#6c3824',2);
          for(const j of [-18,-11,5])box(g,-38,j,76,6,3,'#63231088');
          box(g,-45,49,90,7,3,'#86401f75');box(g,-45,48,90,2,1,'#ffe4a278')
        })
      }
      amber(g,-57,-301,114,602,21);
      box(g,-84,-275,168,550,20,lin(g,-84,0,84,0,'#9d5a29','#de9e59','#f5bf73','#ffe1a0','#f4c279','#e6a45d','#b47133','#7e4624'),'#91511e',2);
      g.save();g.beginPath();g.roundRect(-84,-275,168,550,20);g.clip();
      for(let i=0;i<141;i++){
        const x=rng()*172-86,t=rng()*190;
        const pts=Array.from({length:28},(_,j)=>[x+sin(j*.35+t)*2+sin(j*.17+x*.2)*5,-275+j*21]);
        poly(g,pts,i%3?'#9a57241a':'#fffcc138',.3+rng()*1.5)
      }
      for(const y of [-236,233]){
        box(g,-87,y,174,3,0,'#7237207f');
        box(g,-87,y+6,174,3,0,'#72372072')
      }
      g.restore()
    });
    turn(g,-2,-145,.88,0,()=>{border(g,0,0,39,'#954321b5',3);paw(g,0,2,.85,'#984021ad')})
  }
  function tin(g){
    g.translate(450,307);
    const col=(d=0)=>lin(g,-422,-260+d,418,265+d,'#6f7d81','#faf6e5','#949da0','#535c60','#e3e7df','#a3adae','#545d64');
    shadow(g,()=>box(g,-417,-259,834,535,53,'#30393a'));
    for(const [inset,tone] of [[0,col()],[6,'#737e83'],[11,col(-65)],[34,'#414a4b'],[40,col(80)],[53,'#566262']]){
      const a=417-inset,b=263-inset;
      box(g,-a,-b,a*2,b*2,53-inset*.55,tone)
    }
    box(g,-355,-203,710,406,23,lin(g,-254,-208,231,239,'#454e4d','#818783','#5a6161','#333e40'));
    const rng=rngFrom(302);
    for(let i=0;i<1980;i++)dot(g,rng()*677-338,rng()*386-194,1+rng()*.9,i%2?'#d6ded84a':'#15211c4d');
    for(const side of [-1,1]){
      box(g,side*387-8,-68,16,136,8,'#172421');box(g,side*387-8,-65,14,130,7,'#dacba88c')
    }
    turn(g,12,3,1,-.06,()=>{
      shadow(g,()=>box(g,-258,-163,516,326,4,'#ffefc4','#b99d76',1.7));
      for(let y=-151;y<151;y+=18)poly(g,[[-249,y],[246,y]],'#ae764c29',1.4);
      for(let x=-240;x<249;x+=18)poly(g,[[x,-157],[x,158]],'#ae764c29',1.4);
      textAt(g,'海风烘焙',0,-32,51,'#7c4826',800);
      textAt(g,'OVEN   •   28 cm',0,34,26,'#865334');
      for(const x of [-195,195])star(g,x,0,17,brass,4);
      poly(g,[[-135,62],[135,62]],'#af754f',2)
    })
  }
  function cup(g){
    g.translate(375,365);
    const glaze=lin(g,-240,-231,210,247,'#fff6dd','#cae4ce','#6e9482','#3e7167','#e9f4cf','#718f7d');
    shadow(g,()=>{
      for(const [r,c] of [[312,'#678579'],[303,'#fff9d8'],[289,glaze],[276,'#3d7e72'],[265,'#fff3cb']])dot(g,0,12,r,c);
      for(let j=0;j<40;j++)turn(g,0,12,1,j*TAU/40,()=>oval(g,0,-282,4,10,'#fbe3ab'))
    });
    turn(g,-20,-3,1,-.38,()=>{
      g.save();shade(g,.29,14,15);
      box(g,95,-75,207,150,71,'#245a51','#cddebd',10);box(g,141,-36,126,72,33,'#fff1c1');
      dot(g,0,9,216,'#1e504d');clearShade(g);
      dot(g,0,-5,216,glaze);dot(g,0,-5,202,'#fffae6');
      dot(g,0,-5,193,radial(g,-58,-84,339,'#faffee','#e1e3ca','#bec8b4','#627968'));
      border(g,0,-5,194,'#ce9854',5);border(g,0,-5,207,'#fffdea',6);
      border(g,0,-5,140,'#657c5e38',6);
      turn(g,-1,-5,1,.36,()=>{bloom(g,0,1,52,'#e99636');for(const s of [-1,1])oval(g,s*52,39,15,29,'#48765d',s*.84)});
      g.restore()
    })
  }
  function tools(g){
    g.translate(443,321);
    shadow(g,()=>box(g,-410,-263,820,528,47,lin(g,-400,-200,352,198,'#895337','#bf8557','#995932','#734323'),'#e3b175',6));
    box(g,-389,-239,778,484,33,'#5e371f');
    for(let j=0;j<3;j++)box(g,-381,-226+157*j,762,144,17,lin(g,-375,0,366,0,'#3d554c','#516b5d','#27443f'));
    const steel=(y)=>lin(g,0,y-58,0,y+52,'#9a9b91','#e9ede0','#fffbe9','#77858a','#dce7e3','#869791');
    for(let i=0;i<3;i++)turn(g,0,-156+158*i,1,(i-1)*.024,()=>{
      const metal=steel(0);
      shadow(g,()=>{
        box(g,-175,-15,483,32,15,metal);box(g,22,-30,297,60,26,lin(g,0,-31,0,31,'#763315','#ca8649','#eda569','#804422','#532913'));
        box(g,5,-30,31,60,5,metal);
        for(const x of [66,260])dot(g,x,0,6,'#ffe8ac');
        if(i===0){
          oval(g,-228,0,103,58,metal);
          oval(g,-228,-1,93,49,lin(g,-237,-50,-212,47,'#69757a','#bdcac5','#f6f7e6'));
          ring(g,-262,3,37,'#ffffff80',3,2.56,4.1)
        }else if(i===1){
          box(g,-243,-53,106,106,45,metal);
          for(let j=-1.5;j<=1.5;j++)box(g,-330,j*25-10,127,19,9,metal)
        }else{
          box(g,-337,-39,260,78,[47,16,12,16],metal);
          poly(g,[[-319,28],[-108,28]],'#fff8dfb8',4)
        }
      })
    })
  }
  function biscuits(g){
    g.translate(379,373);
    shadow(g,()=>box(g,-313,-305,626,615,86,'#873120','#bf6b35',9));
    box(g,-309,-308,618,604,83,lin(g,-285,-272,280,238,'#ffe29b','#fcab4d','#a84c23','#ffe499'));
    box(g,-291,-292,582,573,71,'#63372b');
    const rng=rngFrom(9115);
    for(let j=0;j<9;j++){
      const x=(j%3-1)*184,y=(floor(j/3)-1)*181;
      turn(g,x,y,1,rng()*.5,()=>{
        dot(g,0,6,91,'#261d18');dot(g,0,0,89,'#efcf9b');
        for(let k=0;k<34;k++)turn(g,0,0,1,k*TAU/34,()=>poly(g,[[0,-89],[0,-65]],k%2?'#78462492':'#ffeec6',5));
        const choco=j%2===1;
        dot(g,0,3,78,'#783920');dot(g,0,-3,76,radial(g,-18,-28,98,...(choco?['#ce8e4a','#9a4823','#693117']:['#ffe4a5','#eeb364','#b5652c'])));
        for(let k=0;k<60;k++){
          const a=rng()*TAU,r=sqrt(rng())*72;
          oval(g,r*cos(a),r*sin(a)-4,rng()*3,1.5,k%2?'#75381f61':'#fff2c099',a)
        }
        if(choco){
          for(let k=0;k<7;k++){
            const a=k*2.12,r=k*9;
            oval(g,r*cos(a),r*sin(a),10,8,'#5b2717',a);
            dot(g,r*cos(a)-3,r*sin(a)-2,3,'#9d5432')
          }
        }else{
          star(g,0,-3,52,'#c76b28',6);
          star(g,-1,-4,47,'#f5bf74',6);
          dot(g,0,-3,21,radial(g,-6,-12,22,'#ffb764','#da4623','#aa2c14'))
        }
      })
    }
  }
  function cargoArt(i){
    if(!contents.has(i)){
      const [w,h,draw]=[[720,810,g=>GAMES.bowl.portrait(g)],[340,900,pin],[900,614,tin],
        [750,744,cup],[886,642,tools],[758,746,biscuits]][i];
      contents.set(i,surface(w,h,g=>{draw(g);g.globalAlpha=.045;g.globalCompositeOperation="source-atop";g.fillStyle=g.createPattern(grainTile,"repeat");g.fillRect(0,0,w,h)}))
    }
    return contents.get(i)
  }
  function image(i){
    if(!sources.has(i)){
      const art=cargoArt(i);
      const packed=i!==4?art:surface(art.height,art.width,g=>{
        g.translate(art.height,0);g.rotate(PI/2);g.drawImage(art,0,0)
      });
      sources.set(i,packed.toDataURL('image/webp',.94))
    }
    return sources.get(i)
  }
  function beam(g,x,y,w,h,seed=9){
    const rand=rngFrom(seed);
    box(g,x,y,w,h,4,lin(g,x,y,x,y+h,'#e6a158','#b77543','#834327','#572b1b'));
    for(let i=0;i<w/5;i++){
      const a=x+rand()*w,b=y+rand()*h;
      poly(g,[[a,b],[min(x+w,a+rand()*70),b+.8]],i%2?'#fde5992b':'#4925142b',1.2)
    }
    box(g,x,y,w,3,1,'#f9c17d')
  }
  function plate(g,x,y,w,h,label,selected=false){
    box(g,x-w*.5,y-h*.5+4,w,h,5,'#351e15');
    box(g,x-w*.5,y-h*.5,w,h,5,selected?'#347769':'#f1d093',selected?'#94d9ba':'#ae6d34',2);
    for(const dx of [-1,1])dot(g,x+dx*(w/2-12),y,3.5,selected?'#194d43':'#9b5c29');
    textAt(g,label,x,y,25,selected?'#fff1be':'#4a311e',800,'center',w-37)
  }
  function parcelFace(g,i,held){
    const [w,h,dx,dy]=[[170,136,24,24],[85,172,18,16],[174,85,31,37],[144,141,30,26],[176,113,24,18],[158,128,26,29]][i];
    const left=-w/2-dx/2,right=left+w,base=0,top=-h;
    const body=['#d79957','#dca061','#bf8550','#dfa971','#b57543','#cb5844'][i];
    const hi=i===5?'#ee8b6b':'#edbb7f',lo=i===5?'#79362c':'#86502d';
    const seam=(x,len=16,col='#f8ddb57a')=>{
      box(g,x-len/2,top,len,h,0,col);
      poly(g,[[x-len/2,top],[x-len/2,base]],'#fce3b760',1.3);
      poly(g,[[x-len/2,top],[x+dx-len/2,top-dy],[x+dx+len/2,top-dy],[x+len/2,top]],col)
    };
    oval(g,3,-6,w*.72,18,'#1d0f09a6');
    poly(g,[[left,top],[left+dx,top-dy],[right+dx,top-dy],[right,top]],lin(g,left,top-dy,right,top,hi,body,hi));
    poly(g,[[right,base],[right+dx,base-dy],[right+dx,top-dy],[right,top]],lin(g,right,top,right+dx,top,lo,body,lo));
    box(g,left,top,w,h,2,lin(g,left,top,left+w*.8,base,hi,body,body,lo));
    if(i===3){
      for(const dir of [1,-1])poly(g,[[left+9,dir>0?top+9:-9],[right-9,dir>0?-9:top+9]],dir<0?'#f6ce8bbe':'#9651309e',18)
    }else if(i===2){
      for(let j=0;j<4;j++)seam(left+20+j*45,12)
    }else if(i===4){
      const pts=[[left+8,top+22],[right-18,top+22],[right-18,top+52],[left+22,top+52],[left+22,-19],[right-11,-19]];
      poly(g,pts,'#fbe6bc88',14)
    }else if(i===5){
      seam(-16,18,'#ffc551');
      box(g,left,top+h*.47,w,16,0,'#ffcc4f');
      for(const dir of [-1,1]){
        oval(g,-16+dir*17,top-11,22,12,'#f1ad39',-.35*dir);
        oval(g,-16+dir*17,top-13,13,6,'#ae5730',-.35*dir)
      }
      dot(g,-16,top-7,10,'#ffde8b')
    }else{
      seam(-dx/2,i===1?17:26);
      if(i===1){seam(left+14,9);seam(right-14,9)}
      if(!i){
        for(let j=0;j<4;j++)box(g,left+6,top+17+j*29,w-12,12,1,'#ffe3af56');
        poly(g,[[-dx/2,top],[-dx/2,-1]],'#673f2788',2)
      }
    }
    poly(g,[[left,top],[right,top],[right+dx,top-dy]],'#ffffe462',2);
    poly(g,[[right,top],[right,-1]],'#46220d4f',2);
    const x=i===1?-10:i===5?27:left+38;
    const y=i===2?-40:i===5?-91:-h*.52;
    turn(g,x,y,i===2||i===5?.79:1,i%2?.045:-.045,()=>{
      box(g,-27,-30,54,62,3,'#f8ecc8');
      box(g,-24,-26,48,13,2,'#2b5c4e');
      textAt(g,zero(i+1),0,1,24,'#624424',850);
      for(let n=0;n<13;n++)box(g,-18+n*3,17,n%3===0?2:1,10,0,'#533e2b')
    });
    if(i!==1&&i!==5){
      turn(g,right-37,-h*.43,.8,0,()=>{
        border(g,0,0,27,'#79412888',2.7);paw(g,0,1,.5,'#793d25a1')
      })
    }
    if(held){
      box(g,-70,-47,140,46,12,'#163f36f5','#e9be70',2);
      textAt(g,'接着撕',0,-23,24,bright)
    }
  }
  function scene(g,items){
    const rand=rngFrom(498);
    box(g,0,0,750,1024,0,lin(g,0,0,0,1024,'#274f4e','#45695b','#1f4641'));
    // Clerestory windows and the ribs under a tin roof.
    for(let j=0;j<6;j++){
      const x=13+j*123;
      box(g,x,11,113,149,7,'#e7c18d');
      box(g,x+5,16,103,140,3,lin(g,x,0,x,157,'#5db9c3','#ace4cf','#fff1bb'));
      oval(g,x+21,53+cos(j*3)*12,49,7,'#fff8d799');
      for(let k=0;k<3;k++)box(g,x+6+k*34,129-rand()*32,31,51,1,'#689e92');
      box(g,x+55,13,6,134,1,'#b97542');box(g,x+2,69,108,6,1,'#b97542')
    }
    for(const x of [177,569])poly(g,[[x,0],[x,43]],'#4b351f',6);
    shadow(g,()=>{
      box(g,126,26,498,102,15,'#203e35','#a5643b',7);
      box(g,136,36,478,82,9,'#24594b','#efbe72',3);
      textAt(g,'海 风 仓 库',310,76,46,bright,850);
      box(g,454,49,139,54,11,'#f8d87c');
      textAt(g,items.filter(b=>b?.cleared).length+' / '+items.length,524,77,32,'#25483e',850);
      star(g,164,76,10,gold,4)
    });
    beam(g,0,142,750,36);
    for(const y of [175,439]){
      box(g,0,y,750,242,0,lin(g,0,y,0,y+244,'#2f1b17','#664233','#905936'));
      for(let i=0;i<18;i++){
        box(g,12+i*42,y,39,211,0,i%3?'#ffca8f0a':'#edac8020');
        box(g,12+i*42,y,1.7,211,0,'#4523194d')
      }
      for(let x of [9,247,478,714]){
        box(g,x,y,26,218,1,lin(g,x,0,x+26,0,'#ae7046','#c18852','#6c402c'));
        for(let j=0;j<7;j++)dot(g,x+12,y+16+j*28,3.8,'#532f22')
      }
      for(const x of centers){
        poly(g,[[x-109,y+215],[x-87,y+171],[x+85,y+171],[x+108,y+215]],lin(g,0,y+167,0,y+215,'#6e4225','#da9d62'))
      }
      beam(g,4,y+211,742,53,y);
      box(g,4,y+257,742,8,1,'#361c159e')
    }
    for(let i=0;i<items.length;i++){
      const x=centers[i%3],y=i<3?377:641,opened=items[i]?.cleared;
      if(opened) {
        turn(g,x,y-95,1,-.1,()=>{
          border(g,0,0,54,'#e3d9a65c',5);
          border(g,0,0,45,'#e3d9a638',1.6);
          poly(g,[[-23,-4],[-6,14],[25,-20]],'#fedfae98',9)
        });
        textAt(g,'已入厨',x,y-26,23,'#ffd999d1')
      }else{
        const partial=items[i]?.tapes.some(([p])=>p>0);
        turn(g,x,y,1,0,()=>parcelFace(g,i,partial))
      }
      plate(g,x,y+33,202,42,(opened?'再拆':Parcels.boxes[i].name)+' · '+Parcels.boxes[i].count+'条',opened)
    }
    drawKitchen(g,items);
    g.save();g.globalCompositeOperation='screen';
    poly(g,[[10,0],[162,0],[530,1014],[245,1014]],lin(g,0,0,411,1014,'#ffd89e20','#ffd89e08'));
    poly(g,[[203,0],[278,0],[662,1014],[571,1014]],'#ffe3bb06');
    g.restore();
    paperGrain(g,0,0,750,1024,.21)
  }
  function drawKitchen(g,items){
    box(g,0,711,750,313,0,lin(g,0,711,0,1024,'#143e33','#2c6456','#315344'));
    for(let j=0;j<12;j++)box(g,j*68,710,3,247,0,'#142e2736');
    for(const x of [12,727])box(g,x,703,12,264,3,'#ba7943');
    textAt(g,'厨 房 置 物 架',375,753,28,'#ffedc0',800);
    for(const x of [64,528]){poly(g,[[x,753],[x+158,753]],'#f0d69b92',2);star(g,x+79,753,7,'#fecc6d',4)}
    const y=920;
    beam(g,0,y,750,41);
    for(let i=0;i<items.length;i++){
      const x=85+i*116,done=items[i]?.cleared;
      if(done){
        const cv=cargoArt(i),k=min(126/cv.width,142/cv.height);
        oval(g,x,y-7,49,10,'#1a1d1780');
        shadow(g,()=>g.drawImage(cv,x-cv.width*k/2,y+4-cv.height*k,cv.width*k,cv.height*k))
      }else{
        g.save();g.setLineDash([8,7]);border(g,x,y-60,34,'#ffe3a85c',3);g.restore();
        textAt(g,zero(i+1),x,y-60,22,'#fff7bf9e')
      }
    }
    for(let i=0;i<items.length;i++){
      const x=85+i*116;
      textAt(g,Parcels.boxes[i].name,x,y+19,21,bright,700,'center',106)
    }
    textAt(g,items.every(c=>c?.cleared)?'六箱都拆好啦 · 点货位还能再撕':'挑一箱带回厨房 · 拆到一半也能换箱',375,991,24,'#ffedcf')
  }
  function paint(items){
    const canvas=$('shelfArt'),g=canvas.getContext('2d');
    g.save();g.scale(canvas.width/750,canvas.height/1024);scene(g,items);g.restore()
  }
  function hall(width,height,k){
    if(!width||!height||!k)return;
    const canvas=$('depotBackdrop'),pixel=min(2,devicePixelRatio||1,1920/max(width,height));
    const design=[width,height,pixel].join('/');
    if(canvas.dataset.size===design)return;
    canvas.dataset.size=design;
    canvas.width=round(width*pixel);canvas.height=round(height*pixel);
    const g=canvas.getContext('2d');
    g.translate(canvas.width/2,canvas.height/2);
    g.scale(pixel*k,pixel*k);
    const w=width/2/k,h=height/2/k,rand=rngFrom(7211);
    box(g,-w,-h,w*2,h*2,0,lin(g,0,-h,0,h,'#212e30','#466155','#755133','#44352b'));
    // The clerestory continues around the room on wide screens.
    for(const sign of [-1,1]){
      g.save();g.scale(sign,1);
      for(let x=375;x<w;x+=256){
        for(let y=-540;y<512;y+=253){
          box(g,x,y,256,233,0,lin(g,x,y,x,y+233,'#201b12','#432e21','#7e5338'));
          for(let j=0;j<2;j++){
            const hh=90+rand()*99;
            const a=x+12+j*111;
            box(g,a,y+227-hh,105,hh,3,lin(g,a,0,a+100,0,'#c89b61','#b28a4f','#865d33'));
            box(g,a+38,y+227-hh,21,hh,0,'#ffe1a957');
            box(g,a+13,y+234-hh,41,34,3,'#e6d3a3a3');
            if(rand()>.62)paw(g,a+51,y+201,.49,'#70391d')
          }
          beam(g,x,y+226,256,27,24)
        }
        box(g,x+235,-512,23,1024,0,'#583621');
        box(g,x+235,-512,5,1024,0,'#aa7b4a')
      }
      if(w>375)box(g,375,-512,w-375,1024,0,lin(g,375,0,w,0,'#112322b5','#1f272993','#172525d5'));
      g.restore()
    }
    if(h>512){
      for(let y=-528;y>=-h-75;y-=48)beam(g,-w,y-46,2*w,48,round(-y));
      box(g,-w,-h,2*w,h-512,0,lin(g,0,-h,0,-511,'#1c2625db','#162e29a3'));
      for(let x=-w;x<w;x+=41)poly(g,[[x,-h],[x*.83,-511]],'#170d0719',4);
      for(const sign of [-1,1]){
        poly(g,[[sign*w,-512],[sign*70,-h]],'#392b21',17);
        poly(g,[[sign*w,-508],[sign*70,-h+5]],'#986d44',4)
      }
      beam(g,-w,-526,2*w,14);
      const drop=min(65,(h-512)*.54);
      for(const x of [-244,244]){
        const y=-h+drop;
        poly(g,[[x,-h],[x,y]],'#1a1d15',5);
        dot(g,x,y+30,142,radial(g,x,y+30,142,'#ffdb838e','#f7ca5400'));
        dot(g,x,y+16,14,'#fff1a8');
        box(g,x-10,y-15,20,20,4,'#394139');
        poly(g,[[x-12,y-10],[x+12,y-10],[x+39,y+17],[x-39,y+17]],'#2c604e');
        box(g,x-41,y+14,82,7,3,'#d8aa58');
        oval(g,x,y+21,34,2.5,'#ffea95')
      }
      const depth=h-512;
      box(g,-w,512,2*w,depth,0,lin(g,0,512,0,h,'#492f21','#9c6841','#bf8752','#90643f'));
      for(let x=-690;x<760;x+=114){
        poly(g,[[x,512],[x*(1+depth/250),h]],'#4229199e',2);
        poly(g,[[x+2,512],[x*(1+depth/250)+3,h]],'#f0b7794d',2);
      }
      for(let j=0;j<230;j++){
        const x=(rand()-.5)*750,y=rand()*depth;
        poly(g,[[x,512+y],[x*(1+rand()*.22),512+y+rand()*26]],'#f2b37f1e',1)
      }
      for(const x of [-225,225])for(let i=0;i<4;i++){
        const dx=x+(78+i*20)*Math.sign(x);
        poly(g,[[dx,535],[dx+Math.sign(x)*19,559]],'#edc55f9c',8)
      }
    }
    paperGrain(g,-w,-h,w*2,h*2,.21)
  }
  return {paint,image,types,centers,hall}
})();

// Ordinary runs and optional warehouse visits share the same physical inventory.
// Reopening a completed gift makes a separate unscored copy of its tapes.
let visitingWarehouse=false;
function readyBoxes(){return db.stock.filter(a=>a?.cleared).length}
function sizeWarehouse(){
  const area=$('stageArea').getBoundingClientRect();
  const k=min(area.width/750,area.height/1024);
  Depot.hall(area.width,area.height,k);
  $('warehouseScene').style.width=750*k+'px';
  $('warehouseScene').style.height=1024*k+'px'
}
function updateInventory(){
  const done=db.stock.filter(a=>a?.cleared);
  const m=R.metrics[0];
  m.moves=done.reduce((a,b)=>a+b.strokes,0);
  m.first=m.first===true||done.some(box=>box.strokes===box.tapes.length);
}
function storeCrate(raw){
  if(!Number.isInteger(R.crate)||R.crate<0||R.practice)return;
  const current=Parcels.validate(JSON.parse(raw),R.crate);
  if(!db.stock[R.crate]?.cleared)db.stock[R.crate]=current;
  if(current.cleared)updateInventory()
}
function hideWarehouse(){
  for(const id of ['rack','warehouseFoot','stockroom','previewTray'])$(id).hidden=true
}
function showWarehouse(){
  clearTransition();dropScene();Q=null;engine=null;S=null;T='box';
  app.classList.remove('onBench');
  $('board').hidden=$('embed').hidden=$('vista').hidden=$('rack').hidden=true;
  $('playFoot').hidden=$('linger').hidden=$('leaveLoop').hidden=$('previewTray').hidden=true;
  $('help').hidden=false;
  $('reset').hidden=true;
  $('stockroom').hidden=$('warehouseFoot').hidden=false;
  $('levelName').textContent='海风仓库';
  $('progress').hidden=true;
  const count=readyBoxes(),canGo=count>=L.minimum;
  $('warehouseStatus').textContent=visitingWarehouse?(count===db.stock.length?'每箱都拆开了':'慢慢拆，随时都能走'):
    canGo?'可以去厨房了':'任选 '+L.minimum+' 箱，先拆喜欢的';
  $('warehouseDetail').textContent=visitingWarehouse?'已拆 '+count+' / '+db.stock.length+' 箱':
    canGo?'也可以继续留在仓库拆箱':'还需 '+(L.minimum-count)+' 箱 · 不限时间';
  $('dispatch').hidden=!visitingWarehouse&&!canGo;
  $('dispatch').innerHTML=(visitingWarehouse?'回委托簿':'去揭盆标')+icon('right');
  $('bins').replaceChildren();
  for(let i=0;i<db.stock.length;i++){
    const btn=document.createElement('button'),row=floor(i/3);
    btn.type='button';btn.dataset.bin=i;
    const ref=Parcels.boxes[i],parcel=db.stock[i];
    const label=(parcel?.cleared?'再拆':parcel?.strokes?'接着拆':'拆开')+ref.name+' · '+Depot.types[i]+' · '+ref.count+' 条';
    btn.setAttribute('aria-label',label);btn.title=label;
    btn.style.cssText='left:'+((Depot.centers[i%3]-110)/7.5)+'%;top:'+((174+row*264)/10.24)+'%;width:29.33%;height:25.4%';
    btn.onclick=()=>takeCrate(i);
    $('bins').append(btn)
  }
  sizeWarehouse();Depot.paint(db.stock);persist()
}
function rackReturn(){
  if(!active||T!=='box'||R.finished)return;
  if(R.practice){R=practiceSource;practiceSource=null}
  elapsed();R.embedded={};R.crate=-1;R.solved=false;lastTime=performance.now();
  updateInventory();showWarehouse()
}
function takeCrate(i){
  if(!active||T!=='box'||$('stockroom').hidden||!Parcels.boxes[i])return;
  const saved=db.stock[i];
  unlockAudio();beep('move');
  if(saved?.cleared){
    practiceSource=R;
    const retryBox=!visitingWarehouse && recordFor(L.id).done && !recordFor(L.id).stars[0];
    R={...practiceSource,practice:true,retryBox,metrics:practiceSource.metrics.map(m=>({...m})),
       stepTimes:practiceSource.stepTimes.slice(),variant:(saved.variation+1)%4}
  }
  R.crate=i;R.embedded=saved&&!saved.cleared?{raw:JSON.stringify(saved)}:{};
  R.solved=false;lastTime=performance.now();startStep();
  if(R.retryBox)note('补星挑战 · 每条胶带一笔揭开',2400)
}
$('rack').onclick=rackReturn;
$('dispatch').onclick=()=>{
  if(!active||T!=='box'||$('stockroom').hidden)return;
  if(visitingWarehouse){home();return}
  if(readyBoxes()<L.minimum)return;
  updateInventory();stepForward()
};
$('previewTray').onclick=()=>{
  if(!active||L.key!=='lemon-tart')return;
  const dish={...R.work};
  if(R.solved) dish[T]=S;
  if(R.extra)dish.frost=recordFor(L.id).art;
  screen='tray';
  popDialog('下午茶托盘','已经做好 '+Object.keys(dish).length+' 样',
    '<figure class="workPhoto trayView"><canvas width="720" height="810" id="trayArt"></canvas></figure>'+
    actions(btn('回到工作台','close')));
  const g=$('trayArt').getContext('2d');drawTimber(g,720,810,'frost');GAMES.jam.tray(g,dish)
};
