// Clean glass is a surface, not a score. Each blade column carries its own
// water line. The sill catches water only when that column reaches the bottom.
(() => {
  const {sin,cos,PI,ceil,floor,round,abs,hypot,min,max,sqrt}=Math;
  const TAU=PI*2,now=()=>performance.now()*.001;
  const quiet=()=>typeof reduced!=='undefined'&&reduced;
  const cap=(v,a=0,b=1)=>max(a,min(b,v));
  const gap=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]);
  const left=72,top=153,width=576,height=480,bottom=top+height;
  const column=12,columns=width/column;
  const centers=[152,360,568],names=['海港','花房','山谷'];
  const tools=['冲水','刷泡沫','刮水'],boat=[160,584];
  // Mud runs downhill. The two amber deposits can be brushed from either
  // exposed end, but running the nozzle over resin never dissolves it.
  const dirt=[
    {mud:[
      [[202,208],[210,273],[185,339],[221,403],[208,476],[190,546]],
      [[483,234],[501,306],[477,383],[499,464],[489,548]]
    ],sap:[]},
    {mud:[],sap:[[137,419],[163,329],[222,268],[299,248],[367,290],[422,349],[501,368],[570,310]]},
    {mud:[[[315,196],[349,257],[354,329],[323,406],[355,477],[334,553]]],
      sap:[[139,464],[210,411],[282,361],[366,348],[441,377],[508,433],[574,491]]}
  ];
  function blank(i,before){
    return {mud:dirt[i].mud.map(()=>0),foam:0,edge:Array(columns).fill(0),strokes:0,
      best:before?.best||0,rinsed:before?.rinsed||false,soaped:before?.soaped||false,
      prior:((before?.rinsed?1:0)|(before?.soaped?2:0)|(before?.best?4:0))};
  }
  const fresh=()=>({pane:0,tool:0,boat:false,glass:dirt.map((_,i)=>blank(i))});
  const clean=a=>a.edge.every(y=>y===height);
  const phase=(a,i)=>a.mud.some((v,k)=>v<dirt[i].mud[k].length-1)?0:
    abs(a.foam)<dirt[i].sap.length-1?1:clean(a)?3:2;
  const progress=s=>s.glass.map(a=>a.best>0);
  const badges=s=>[s.glass.some(a=>a.rinsed),s.glass[1].soaped,
    s.glass.some(a=>a.best>0&&a.best<=3),progress(s).every(Boolean),s.boat];
  function check(ok){if(!ok)throw new Error('Invalid greenhouse save')}
  function fields(obj,keys){
    check(obj && typeof obj==='object' && !Array.isArray(obj) &&
      Object.keys(obj).length===keys.length && keys.every(k=>Object.prototype.hasOwnProperty.call(obj,k)));
  }
  function integer(n,lo,hi){check(Number.isInteger(n)&&n>=lo&&n<=hi);return n}
  function bool(v){check(typeof v==='boolean');return v}
  function list(v,n,read){check(Array.isArray(v)&&v.length===n);return Array.from(v,read)}
  function validate(s,solved){
    fields(s,['pane','tool','boat','glass']);
    const glass=list(s.glass,3,(a,i)=>{
      fields(a,['mud','foam','edge','strokes','best','rinsed','soaped','prior']);
      const maxFoam=max(0,dirt[i].sap.length-1);
      const b={mud:list(a.mud,dirt[i].mud.length,(n,k)=>integer(n,0,dirt[i].mud[k].length-1)),
        foam:integer(a.foam,-maxFoam,maxFoam),edge:list(a.edge,columns,n=>integer(n,0,height)),
        strokes:integer(a.strokes,0,1000000),best:integer(a.best,0,1000000),
        rinsed:bool(a.rinsed),soaped:bool(a.soaped),prior:integer(a.prior,0,7)};
      check(!b.foam||phase(b,i)>0);
      check(!b.strokes||phase(b,i)>=2);
      check(b.edge.some(Boolean)===(b.strokes>0));
      // Restarting before the final blade pass can preserve an already
      // earned technique without retaining a dirty surface or stale cursor.
      if(b.prior&1)check(b.rinsed);
      if(b.prior&2)check(b.soaped);
      if(b.prior&4)check(b.best>0);
      if(clean(b))check(b.best>0&&b.best<=b.strokes);
      else if(b.best)check(b.prior&4);
      if(b.rinsed)check(b.mud.length && ((b.prior&1)||b.mud.some((n,k)=>n===dirt[i].mud[k].length-1)));
      if(b.soaped)check(maxFoam>0 && ((b.prior&2)||abs(b.foam)===maxFoam));
      return b;
    });
    const out={pane:integer(s.pane,0,2),tool:integer(s.tool,0,2),boat:bool(s.boat),glass};
    check(!out.boat||glass[0].best);
    check(typeof solved==='boolean' && (!solved||progress(out).filter(Boolean).length>=2));
    return out;
  }
  const effects=new WeakMap();
  function fx(s){
    if(!effects.has(s))effects.set(s,{until:0,spray:[],launch:0});
    return effects.get(s);
  }
  const restore=s=>effects.delete(s);
  const live=s=>(effects.get(s)?.until||0)>now();
  function restart(s){
    s.glass[s.pane]=blank(s.pane,s.glass[s.pane]);
    s.tool=phase(s.glass[s.pane],s.pane);
    restore(s);
  }
  function guide(s){
    const pane=s.glass[s.pane],stage=phase(pane,s.pane);
    const mode=stage===3?'这扇窗已清透':s.tool!==stage?'选下方的「'+tools[stage]+'」':
      ['顺着泥痕从上往下冲','沿着金色污痕刷出泡沫','从水珠上沿往下刮'][stage];
    const count=progress(s).filter(Boolean).length;
    let detail=stage===3?'点上方的小窗换个景色':[
      '从泥痕顶端起手，跟着水流走',
      '沿弧线移动，泡沫能包住黏渍',
      '每一刮都把水送到窗台'
    ][stage];
    if(stage===3&&s.pane===0&&!s.boat)detail='窗台上的小船想回到海面';
    return [names[s.pane]+' · '+mode,detail+' · '+count+'/3',
      '上方三扇小窗可以随时切换。泥巴用水向下冲，金色花粉靠泡沫溶开。最后从湿玻璃上沿向下刮。左边窗台上还有一只小船。',
      '海港有两道泥，从各自顶端顺泥往下冲。花房从一端沿花粉弧线刷到另一端。山谷先冲泥再刷金色树脂。最后选刮水器，左、中、右各拖一趟到窗台。把海港窗台上的纸船拖进水里。'];
  }
  function button(p){
    const x=p[0],y=p[1];
    if(x<42||x>678)return null;
    const i=cap(round((x-152)/208),0,2);
    if(y>=15&&y<=132)return {kind:'window',i};
    if(y>=670&&y<=800)return {kind:'tool',i};
    return null;
  }
  function touch(s,tool){
    const a=s.glass[s.pane];
    return {kind:'glass',stage:phase(a,s.pane),tool,idx:s.pane,line:-1,direction:0,changed:false,
      preview:{...a,mud:a.mud.slice(),edge:a.edge.slice()},water:0,froth:0,sound:0,emitted:0};
  }
  function down(s,p){
    const b=button(p);
    if(b)return b;
    const i=s.pane,a=s.glass[i],stage=phase(a,i);
    if(stage===3){
      if(!i&&!s.boat&&gap(p,boat)<72)return {kind:'boat'};
      if(gap(p,[606,586])<48)return {kind:'retry'};
      note(!i&&!s.boat?'拖动小船，送它回到海面':'点上方的小窗，可以换一扇');
      return null;
    }
    if(p[0]<37||p[0]>684||p[1]<130||p[1]>661)return null;
    return touch(s,s.tool);
  }
  function choose(s,q,p){
    if(q.kind==='retry'){
      if(gap(p,[606,586])<50){restart(s);beep('tick');note('再洗一次，已得记录会保留')}
      return true;
    }
    if(q.kind!=='tool'&&q.kind!=='window')return false;
    const hit=button(p);
    if(hit?.kind===q.kind&&hit.i===q.i){
      if(q.kind==='tool')s.tool=q.i;
      else{s.pane=q.i;restore(s)}
      beep('tick');
    }
    return true;
  }
  // One stroke follows one deposit. Nearby parallel trails cannot be cleared
  // by scrubbing randomly across the entire pane.
  function follow(q,p){
    const a=q.preview,foam=q.tool===1;
    const spec=dirt[q.idx];
    if(q.line<0){
      if(foam){
        const path=spec.sap;
        const n=abs(a.foam);
        const sign=Math.sign(a.foam)||(gap(p,path[0])<gap(p,path[path.length-1])?1:-1);
        const start=path[sign>0?n:path.length-1-n];
        if(gap(start,p)>70)return;
        q.line=0;q.direction=sign;
      }else{
        q.line=spec.mud.findIndex((nodes,j)=>a.mud[j]<nodes.length-1&&gap(nodes[a.mud[j]],p)<70);
        if(q.line<0)return;
      }
    }
    const nodes=foam?spec.sap:spec.mud[q.line];
    const count=foam?abs(a.foam):a.mud[q.line];
    if(count>=nodes.length-1)return;
    const reverse=q.direction<0;
    const from=nodes[reverse?nodes.length-1-count:count];
    const to=nodes[reverse?nodes.length-2-count:count+1];
    const len=gap(from,to);
    const advance=((p[0]-from[0])*(to[0]-from[0])+(p[1]-from[1])*(to[1]-from[1]))/(len*len);
    if(advance<.68||gap(p,to)>57)return;
    if(foam)a.foam=q.direction*(count+1);
    else a.mud[q.line]=count+1;
    q.changed=true;
  }
  function blade(q,x,y,dy){
    if(dy<=0)return;
    const a=q.preview;
    const target=cap(round(y-top),0,height);
    let carried=0;
    for(let j=0;j<columns;j++){
      const dx=abs(x-left-(j+.5)*column);
      if(dx>116||y>top+a.edge[j]+74)continue;
      const level=target>=height-29?height:target;
      if(a.edge[j]<level){carried+=level-a.edge[j];a.edge[j]=level;q.changed=true}
    }
    // Accumulate the water that actually crossed the rubber blade. A pass over
    // dried glass produces neither a water ridge nor a second batch of foam.
    q.water=cap(q.water+carried/3290);
    if(carried&&dirt[q.idx].sap.some(([u,v])=>abs(x-u)<159&&abs(y-v)<53)){
      q.froth=cap(q.froth+carried/1103);
    }
  }
  function emit(s,q,p,t){
    if(quiet())return;
    const f=fx(s);
    if(t-q.emitted<.014)return;
    q.emitted=t;
    const count=q.tool===2?6:4;
    for(let i=0;i<count;i++){
      const r=Math.random,sg=i%2?1:-1;
      f.spray.push({at:t,x:p[0]+sg*r()*(q.tool===2?114:32),y:p[1]-8,
        vx:sg*(30+105*r()),vy:-20-r()*122,kind:q.tool,dirty:q.line>=0&&q.stage===0,
        r:q.tool===1?5+11*r():2+5*r()});
    }
    if(f.spray.length>90)f.spray.splice(0,f.spray.length-90);
    f.until=t+.63;
  }
  function move(s,q,p){
    if(q.kind==='tool'&&p[1]<=bottom&&p[1]>=top&&p[0]>=left&&p[0]<=left+width&&!clean(s.glass[s.pane])){
      Object.assign(q,touch(s,q.i),{picked:true});
    }
    if(q.kind!=='glass')return;
    const length=gap(q.prev,p);
    if(length<.01)return;
    const n=min(200,ceil(length/7));
    const t=now(),dx=p[0]-q.prev[0],dy=p[1]-q.prev[1];
    if(q.tool===q.stage)for(let j=0;j<=n;j++){
      const x=q.prev[0]+dx*j/n,y=q.prev[1]+dy*j/n;
      if(q.tool===2)blade(q,x,y,dy);
      else if(q.tool===1 || dy>=0)follow(q,[x,y]);
    }
    const loaded=q.tool!==2||q.water>0;
    if(loaded)emit(s,q,p,t);
    if(loaded&&t-q.sound>.105){
      beep(['rain','cream','wipe'][q.tool]);q.sound=t;
    }
  }
  function up(s,q,p){
    if(choose(s,q,p))return;
    if(q.kind==='boat'){
      if(p[0]>287&&p[0]<649&&p[1]>374&&p[1]<539){
        s.boat=true;
        const f=fx(s);f.launch=now();f.from=p.slice();f.until=f.launch+1.1;
        moveCount(true);beep('spark');burst(...p,14,'#ffe697');note('找回纪念物 · 雨后纸船');
      }else note('让纸船停在灯塔前的海面上');
      return;
    }
    if(q.kind!=='glass')return;
    if(q.picked)s.tool=q.tool;
    if(!q.changed){
      const cue=q.tool!==q.stage?'这里先用「'+tools[q.stage]+'」':
        ['从泥点上方起手，顺着泥痕往下冲','顺着花粉，从发亮的一端开始刷','从湿玻璃上沿起手，往下推到窗台'][q.stage];
      note(cue);return;
    }
    const prev=s.glass[q.idx],a=q.preview,r=dirt[q.idx];
    if(q.tool===0 && !prev.mud[q.line] && a.mud[q.line]===r.mud[q.line].length-1)a.rinsed=true;
    if(q.tool===1 && !prev.foam && abs(a.foam)===r.sap.length-1)a.soaped=true;
    if(q.tool===2){
      a.strokes++;
      if(clean(a)){
        a.best=a.best?min(a.strokes,a.best):a.strokes;
        const f=fx(s);f.clear=now();f.until=f.clear+.94;
        beep('spark');burst(367,326,16,'#ffe9a3');
        note((!q.idx&&!s.boat)?'海风吹来了，送小船出海吧':names[q.idx]+'窗擦干净了');
      }
    }
    s.glass[q.idx]=a;
    if(q.stage!==phase(a,q.idx)&&!clean(a))beep('drip');
    moveCount(true,true,a.best>0?1:0);
  }
  // The three views are independent paintings, cached at glass resolution.
  // Raindrops sample their underlying painting rather than a fixed gray lens.
  const art=new Map();
  function sprite(key,w,h,paint,res=1.5){
    if(!art.has(key))art.set(key,surface(round(w*res),round(h*res),(g,a,b)=>{
      g.scale(a/w,b/h);paint(g);
    }));
    return art.get(key);
  }
  function curve(g,d,c,n=0){
    const route=new Path2D(d);
    if(n){g.lineCap='round';g.lineJoin='round';g.strokeStyle=c;g.lineWidth=n;g.stroke(route)}
    else{g.fillStyle=c;g.fill(route)}
  }
  function glint(g,x,y,r,tint='#fff6c8'){
    dot(g,x,y,r*2.2,radial(g,x,y,r*2.2,tint+'88',tint+'00'));
    star(g,x,y,r,tint,4);
  }
  function sky(g,skyColor,horizon,sx,sy){
    const random=rngFrom(1331);
    box(g,0,0,width,height,0,lin(g,0,0,0,239,skyColor,'#badfde',horizon));
    dot(g,sx,sy,171,radial(g,sx,sy,171,'#fffce0','#ffeeb87d','#ffd29900'));
    dot(g,sx,sy,32,'#ffffdf');
    for(let k=0;k<13;k++){
      const x=random()*606-55,y=random()*138+11,r=15+random()*24;
      for(let j=0;j<6;j++)oval(g,x+r*(j*.5-1),y+sin(j*2)*3,r*.73,(.22+random()*.24)*r,
        k%3?'#fff8db63':'#fffaf081');
      oval(g,x+r*.4,y+r*.24,r*2.3,r*.21,'#fff0d583');
    }
    for(let i=0;i<5;i++)turn(g,161+29*i,73-19*sin(i*.6),.6+random()*.6,.1*random(),()=>{
      curve(g,'M-14 -3 Q-5 -4 0 3 Q5 -3 12 -4','#456b70',2.3);
    });
  }
  function rolling(g,y,amplitude,freq,seed,c){
    const rand=rngFrom(seed),pts=[[0,height]];
    for(let x=0;x<=594;x+=9)pts.push([x,y+amplitude*(.58*sin(seed+x*freq)+.33*sin(x*freq*2.4)+.2*rand())]);
    poly(g,pts.concat([[width,height]]),c);
  }
  function house(g,x,y,r,wall,roof){
    turn(g,x,y,r,0,()=>{
      box(g,-42,-51,84,52,1,wall);
      box(g,13,-58,29,58,0,'#52351e2e');
      box(g,-26,-76,9,21,0,'#975638');
      poly(g,[[-53,-46],[-20,-78],[28,-78],[53,-46]],roof);
      poly(g,[[-53,-46],[-22,-78],[12,-46]],wall);
      poly(g,[[-54,-46],[-22,-79],[12,-46],[53,-46]],'#783929',4);
      box(g,-29,-30,16,30,[7,7,0,0],'#435858');
      for(const dx of [-4,19]){
        box(g,dx,-32,13,17,1,'#2d6571','#fff4c0',2);
        poly(g,[[dx+7,-31],[dx+7,-16]],'#eee3ae',1.5);
      }
      dot(g,-22,-52,5,'#3e5e61');
      box(g,-42,-5,84,5,0,'#8a5a3c');
    });
  }
  function leaves(g,x,y,r,seed){
    const rand=rngFrom(seed);
    turn(g,x,y,r,0,()=>{
      for(let i=0;i<45;i++){
        const angle=TAU*rand(),u=rand()**.6;
        const dx=cos(angle)*70*u,dy=sin(angle)*33*u;
        oval(g,dx,dy,8+13*rand(),6+10*rand(),['#224e40','#386641','#507d48','#89a949','#caaf42'][i%5],angle+.51);
        poly(g,[[dx,dy],[dx+8*cos(angle),dy+8*sin(angle)]],'#fffa9b68',.9);
      }
    });
  }
  function harbor(g){
    sky(g,'#559ecb','#f9c98d',431,129);
    rolling(g,168,26,.018,143,'#9cb2ad');
    rolling(g,184,27,.021,129,'#7a9c9e');
    rolling(g,203,15,.032,73,'#638689');
    const random=rngFrom(470);
    box(g,0,204,width,276,0,lin(g,0,205,0,466,'#a4d2cb','#589dac','#3397a2','#217782','#154e61'));
    for(let i=0;i<1250;i++){
      const x=random()*width,t=random(),y=204+t*277;
      oval(g,x,y,1+t*random()*30,.2+t*.93,abs(x-431)<(35+61*t)*random()?'#fff3bfcd':
        i%3===0?'#165a6970':'#c7faf941');
    }
    poly(g,[[0,173],[85,163],[200,224],[230,234],[193,243],[0,231]],'#386464');
    for(let i=0;i<14;i++){
      const x=i*14;
      house(g,x,190+x*.2,.27+.29*random(),i%2?'#fdd9a1':'#f5ca85',i%2?'#c16845':'#ba4435');
    }
    for(let i=0;i<48;i++){
      const x=random()*190;
      oval(g,x,222+random()*27,6+14*random(),3+7*random(),i%3?'#426e5d':'#233f43');
    }
    turn(g,104,208,1.02,0,()=>{
      const white=lin(g,-29,0,34,0,'#b58b6e','#ffe8b9','#fff6d9','#d4ae89');
      poly(g,[[-21,-94],[21,-94],[34,0],[-34,0]],white);
      for(let i=0;i<2;i++){
        const w=23+5*i,y=-87+39*i;
        poly(g,[[-w,y],[w,y],[w+3,y+20],[-w-3,y+20]],lin(g,-w,0,w,0,'#a83526','#f26c44','#ca392d'));
      }
      box(g,-11,-21,22,21,[11,11,0,0],'#2c444a');
      for(const w of [-2,2])box(g,-4+w,-65,9,14,3,'#2e5965');
      box(g,-32,-99,64,8,3,'#184754');box(g,-19,-131,38,31,3,'#2f4c55');
      box(g,-14,-125,28,19,0,'#ffdf96');
      for(let j=-3;j<=3;j++)box(g,j*10-1,-111,2,12,0,'#123f4a');
      box(g,-32,-112,64,3,2,'#123f4a');
      poly(g,[[-25,-131],[0,-150],[25,-131]],'#d25134');dot(g,0,-149,4,'#f0bd55');
      glint(g,0,-116,8);
    });
    for(const [x,y,k] of [[298,236,.52],[494,276,.83],[374,219,.29]])turn(g,x,y,k,0,()=>{
      oval(g,-4,26,31,3,'#fcfadabe');
      poly(g,[[-35,8],[39,8],[22,23],[-18,23]],'#314c4d');
      poly(g,[[0,-63],[0,4],[-26,4]],'#fffbde');poly(g,[[5,-51],[26,4],[5,4]],'#f8be6a');
      poly(g,[[2,-68],[2,10]],'#424a46',2.6);
    });
    for(const x of [0,55,101,161]) {
      box(g,x,355,12,129,4,'#643d2f');
      oval(g,x+6,355,8,3,'#ffc57a');
    }
    poly(g,[[0,365],[170,363],[246,471],[0,484]],lin(g,0,355,0,480,'#e8ad69','#ae6b43','#804529'));
    for(let i=0;i<9;i++){
      const y=364+13*i;
      poly(g,[[0,y],[170+9*i,y-1]],'#72452b',2.8);
      poly(g,[[0,y+3],[170+9*i,y+2]],'#ffe09283',1.9);
    }
    for(let i=0;i<7;i++)leaves(g,582-i*27,412+i*13,.77,23+i);
  }
  function garden(g){
    sky(g,'#81bdcf','#fef4bf',293,93);
    rolling(g,167,47,.021,34,'#88ae8f');
    rolling(g,211,27,.025,24,'#529172');
    const rand=rngFrom(511);
    for(let i=0;i<46;i++)leaves(g,rand()*601,174+rand()*108,.6+rand()*.51,41+i);
    house(g,307,248,.89,'#fff1c1','#c35642');
    poly(g,[[279,245],[323,245],[451,480],[100,480]],lin(g,0,242,0,484,'#f3da94','#ecc183','#c2855a'));
    for(let j=1;j<=13;j++){
      const k=j/13,y=244+k**1.8*235;
      poly(g,[[278-179*k*k,y],[321+131*k*k,y]],'#fff6c778',1+j*.14);
      for(let i=0;i<3;i++){
        const xx=292+((j%2)*.5+i-1.7)*(18+74*k*k);
        poly(g,[[xx,y],[xx+3,y-29*k]],'#976a3a66',1.5);
      }
    }
    for(let j=0;j<4;j++){
      const r=270-55*j,cy=202+j*13;
      ring(g,288,cy,r*.84,'#164841',9-j*1.8,PI,TAU);
      ring(g,289,cy-1,r*.84,'#f6daa1af',1.4,PI,TAU);
      for(let k=0;k<7;k++){
        const a=PI+PI*k/6;
        const end=j===3?r*.74:(r-55)*.84;
        poly(g,[[288+cos(a)*r*.84,cy+sin(a)*r*.84],[288+cos(a)*end,cy+13+sin(a)*end]],'#215447',3.2);
      }
      for(const side of [-1,1])box(g,288+side*r*.84-3,cy,8-j,124,0,'#174a3b');
    }
    for(const side of [-1,1])for(let j=0;j<11;j++){
      const t=j/10,x=291+side*(87+148*t),y=264+216*t,k=.33+t;
      leaves(g,x,y,k*1.27,79+j);
      for(let f=0;f<13;f++){
        const xx=x+(rand()-.5)*177*k,yy=y-23-rand()*37*k;
        bloom(g,xx,yy,(5+11*rand())*k,['#f89870','#fff8d6','#c65669','#f0b942','#ffeacf'][f%5]);
      }
    }
    for(const side of [-1,1])for(let j=0;j<16;j++){
      const x=288+side*(317-j*14),y=11+135*Math.exp(-j*.29);
      leaves(g,x,y,.84,151+j);
      for(let k=0;k<7;k++)bloom(g,x+rand()*61-32,y+rand()*69-15,5+rand()*11,
        ['#e45b72','#fb9d88','#f9c9aa','#b74b58'][k%4]);
    }
  }
  function valley(g){
    sky(g,'#56aeca','#ffe1ad',402,70);
    const rand=rngFrom(954);
    for(const [x,y,w] of [[0,119,192],[319,104,216],[495,133,142],[181,82,183]]){
      poly(g,[[x-w,280],[x-w*.44,y+56],[x-w*.21,y+44],[x,y],[x+w*.16,y+49],
        [x+w*.52,y+68],[x+w,271]],lin(g,0,y,0,286,'#528499','#b0c4b7'));
      poly(g,[[x,y],[x+w*.16,y+49],[x+w*.52,y+68],[x+w,271],[x+30,260]],'#496d85a9');
      poly(g,[[x-w*.48,y+62],[x-w*.21,y+44],[x,y],[x+w*.16,y+49],[x+w*.32,y+60],
        [x+w*.14,y+58],[x+8,y+34],[x-17,y+73],[x-14,y+39],[x-41,y+63]],'#fff9de');
    }
    rolling(g,233,42,.016,77,'#65998d');
    rolling(g,274,69,.009,41,'#407362');
    rolling(g,300,25,.036,19,lin(g,0,316,0,480,'#c1c45c','#678b47'));
    curve(g,'M294 285 Q180 321 325 350 C474 385 204 406 182 486 L408 486 C459 414 537 365 337 340 Q227 320 312 286',
      lin(g,0,277,0,480,'#a2d8d3','#348e96','#71c6c7'));
    curve(g,'M314 286 Q224 321 337 340 C537 365 459 414 408 485','#edf6d6',4);
    for(let i=0;i<52;i++){
      const y=422+rand()*65,x=350+(rand()-.5)*112;
      oval(g,x,y,2+rand()*16,.5+rand(),i%2?'#fff3bd83':'#396b8d5e');
    }
    function fir(x,y,k){
      turn(g,x,y,k,0,()=>{
        box(g,-3,-86,7,88,0,'#673d24');
        for(let j=0;j<5;j++){
          const v=j*16,r=13+4*j;
          poly(g,[[-r,v-76],[0,v-124],[r,v-76]],j%2?'#214f48':'#285f4e');
          poly(g,[[-r,v-76],[0,v-124],[-6,v-78]],'#537e52');
        }
      });
    }
    for(let j=0;j<23;j++)fir(rand()*255,258+rand()*75,.20+rand()*.36);
    house(g,149,312,1.19,'#f3dfae','#994729');house(g,58,313,.61,'#f8d294','#b75a32');
    for(let j=0;j<24;j++)fir(408+rand()*183,294+rand()*74,.24+rand()*.83);
    for(let j=0;j<4;j++)fir(j*33,446+11*j,1.36+.39*rand());
    for(let i=0;i<522;i++){
      const x=rand()*width,y=333+rand()*157;
      if(x>225-(y-315)*.39&&x<461)continue;
      poly(g,[[x,y],[x+rand()*8,y-rand()*18]],['#ffe780','#6b903f','#347051'][i%3],2);
      if(i%6===0)bloom(g,x,y-6,rand()*7+2,i%4?'#ffdf8b':'#fffed7');
    }
  }
  function view(i){
    return sprite('land'+i,width,height,g=>{
      [harbor,garden,valley][i](g);
      paperGrain(g,0,0,width,height,.24);
    });
  }
  function droplet(g,x,y,r,a=1){
    g.save();g.translate(x,y);g.scale(1,a);
    oval(g,r*.1,r*.24,r*.95,r,'#19484e43');
    dot(g,0,0,r,radial(g,0,-.3*r,1.36*r,'#76b9c21e','#3a747c22','#103a4f73','#f9ffed66'));
    ring(g,0,0,r*.91,'#e6ffffa8',max(.7,r*.14),.47,2.39);
    oval(g,-r*.36,-r*.48,.33*r,.145*r,'#fbfffdde',-.46);
    dot(g,.42*r,.51*r,.18*r,'#f2ffffac');g.restore();
  }
  function wet(i){
    return sprite('wet'+i,width,height,g=>{
      const source=view(i),rand=rngFrom(740+i);
      const proxy=surface(101,84,h=>h.drawImage(source,0,0,101,84));
      g.drawImage(proxy,0,0,width,height);
      box(g,0,0,width,height,0,lin(g,53,0,309,height,'#9ed6e285','#bfd6d3ad','#779da4b7','#adced19b'));
      for(let j=0;j<25;j++){
        const x=rand()*width,y=rand()*height;
        curve(g,'M'+x+' '+y+' q-3 24 1 47 t1 48','#d1f0f161',.6+rand()*2.4);
      }
      for(let j=0;j<343;j++){
        const x=rand()*width,y=rand()*height,r=1.33+rand()**4*10;
        const k=.9+.65*rand();
        if(r>5){
          g.save();g.beginPath();g.ellipse(x,y,r,r*k,0,0,TAU);g.clip();
          const sx=source.width/width,sy=source.height/height;
          g.globalAlpha=.7;
          g.drawImage(source,sx*(x-r*.7),sy*(y-r*.61),sx*1.35*r,sy*1.33*r,x-r,y-r*k,2*r,2*r*k);
          g.restore();
        }
        droplet(g,x,y,r,k);
      }
    });
  }
  function wood(g,x,y,w,h,r=9,dark=false){
    const palette=dark?['#442213','#783b24','#55321d','#281c15']:
      ['#ffe2a1','#c38a49','#aa6832','#774220','#ac6b37'];
    box(g,x,y,w,h,r,lin(g,x,y,x+(w<h?w:0),y+(w<h?0:h),...palette),'#593218',2);
    const rand=rngFrom(round(x+y+w));
    for(let i=0;i<45;i++){
      const side=rand(),a=rand()*.58,b=cap(a+.08+rand()*.42);
      const pos=k=>w>h?[x+8+k*(w-16),y+5+side*(h-10)+sin(k*21+side)*1.5]:
        [x+5+side*(w-10)+sin(k*21+side)*1.5,y+8+k*(h-16)];
      poly(g,[pos(a),pos((a+b)/2),pos(b)],i%2?'#fbc48933':'#66261332',.5+rand());
    }
  }
  function frame(){
    return sprite('frame',720,810,g=>{
      shade(g,.38,14,21);
      box(g,32,11,656,759,34,'#462719');
      clearShade(g);
      wood(g,32,10,656,646,24,true);
      wood(g,37,14,646,122,17);
      for(const x of [38,644])wood(g,x,121,38,534,6);
      wood(g,47,118,626,32,6);
      wood(g,47,633,626,23,6);
      box(g,62,143,596,500,16,'#50331c','#ddab6c',2);
      box(g,67,148,586,490,12,'#142d2a','#825936',2.5);
      wood(g,20,641,680,55,15);wood(g,28,661,664,122,18,true);
      wood(g,17,651,686,26,10);
      wood(g,20,769,680,19,8);
      for(const y of [166,618])for(const x of [53,667]){
        tactile(g,x,y,8,'#ffedad','#bd752b');poly(g,[[x-4,y+2],[x+4,y-2]],'#62402a',2);
      }
      paperGrain(g,36,31,652,740,.17);
    });
  }
  function packWindow(g,s,i){
    const x=centers[i],active=s.pane===i,done=s.glass[i].best>0;
    box(g,x-99,24,198,96,13,'#182f2f',active?'#fff2a5':'#59301a',active?5:2);
    g.save();g.beginPath();g.roundRect(x-94,29,188,86,9);g.clip();
    g.drawImage(view(i),x-94,26,188,133);
    box(g,x-94,26,188,92,0,lin(g,0,26,0,118,active?'#ffffff07':'#09272f5e','#082b2fc4'));
    for(const dx of [-54,54])wood(g,x+dx-3,26,6,89,1);
    textAt(g,names[i],x,87,27,active?'#ffeca9':'#fffae8',760);
    g.restore();
    if(done){
      dot(g,x+73,47,17,'#1f6045');ring(g,x+73,47,17,'#fce898',2);
      poly(g,[[x+65,47],[x+71,54],[x+82,40]],'#fff5b5',3.6);
    }
    if(active)poly(g,[[x-15,119],[x+15,119],[x,132]],'#fff1a3');
  }
  function squeegee(g){
    shade(g,.32,7,9,2);
    box(g,-113,0,226,22,5,'#202c30');
    box(g,-110,7,220,18,4,lin(g,0,5,0,24,'#31505a','#f9fbef','#a6b4ad','#566969','#a0aba4'));
    box(g,-15,19,30,82,13,lin(g,-15,0,15,0,'#0d4a4a','#4d9683','#a3deae','#347667','#0e433d'));
    clearShade(g);
    box(g,-26,16,52,25,7,lin(g,-20,0,28,0,'#435456','#dde6d4','#849090','#eff1dc','#475d62'));
    for(const x of [-14,14]){
      dot(g,x,28,4,'#697372');ring(g,x,28,4,'#fffff0',1);
    }
    for(let i=0;i<5;i++)box(g,-13,52+i*7,26,3,1,'#15493f7c');
    ring(g,0,89,5,'#d3dfc8',2);
  }
  function nozzle(g){
    const brass=lin(g,0,-18,0,22,'#724920','#ffdc84','#f8ac47','#87551d');
    turn(g,0,0,1,.7,()=>{
      curve(g,'M114 -5 Q182 -18 167 58 T221 112','#133b33',31);
      curve(g,'M114 -5 Q182 -18 167 58 T221 112','#3c8063',23);
      box(g,41,-18,95,36,9,brass);
      box(g,64,-19,54,38,6,lin(g,0,-17,0,19,'#2b6253','#78ba8b','#204e3e'));
      for(let x=72;x<117;x+=10)box(g,x,-16,3,32,1,'#34674d');
      poly(g,[[0,-30],[41,-18],[41,18],[0,30]],brass);
      oval(g,1,0,10,30,'#533618');oval(g,-1,0,8,26,'#473c35');
      for(let y=-18;y<=18;y+=9)dot(g,-3,y,2.7,'#a8c6ac');
    });
  }
  function brush(g){
    const ink=lin(g,-53,-10,52,39,'#df6731','#faab43','#ffea79','#f4a239');
    shade(g,.31,5,9,2);
    box(g,-59,-41,118,85,23,'#bb7525');clearShade(g);
    box(g,-59,-51,118,88,24,ink,'#f6da89',2);
    const rand=rngFrom(250);
    for(let j=0;j<97;j++){
      const x=rand()*100-50,y=rand()*71-43,r=1+3*rand();
      dot(g,x,y,r,'#ad601c70');oval(g,x,y+r,r,.6,'#ffedb9bf');
    }
    for(let i=0;i<8;i++)droplet(g,46*cos(i*2.4),39*sin(i*2.4),4+rand()*6);
    box(g,-11,-41,22,70,8,lin(g,-10,0,11,0,'#225c4c','#4c967b','#215349'));
    paw(g,0,-6,.27,'#fff3b2');
  }
  function toolbox(g,s){
    for(let j=0;j<3;j++){
      const x=centers[j],on=j===s.tool;
      box(g,x-98,684,196,78,14,on?'#206254':'#4d2e20',on?'#ffe59c':'#ae7647',on?4:2);
      box(g,x-92,690,184,66,10,lin(g,0,689,0,755,'#ffea981f','#ffffff00','#09181931'));
      if(!j)turn(g,x-68,707,.32,-.29,()=>nozzle(g));
      if(j===1)turn(g,x-51,725,.56,-.24,()=>brush(g));
      if(j===2)turn(g,x-54,712,.39,-.21,()=>squeegee(g));
      textAt(g,tools[j],x+36,724,j===1?24:26,on?'#fff6b7':'#ffeac8',710);
    }
  }
  function splat(g,x,y,r,h,ink,rand){
    const pts=[];
    for(let j=0;j<36;j++){
      const a=TAU*j/36,m=.75+.07*cos(a*7)+rand()**3*.38;
      pts.push([x+m*r*cos(a),y+m*h*sin(a)]);
    }
    poly(g,pts,ink);
  }
  function clayTrail(g,i,k,progress,active){
    const path=dirt[i].mud[k];
    if(progress===path.length-1)return;
    const start=path[0][0]-128;
    const image=sprite('clay'+i+k,256,480,b=>{
      b.translate(-start,-top);
      const rand=rngFrom(473+i*170+k*10);
      const [headX,headY]=path[0];
      // Rain erodes a wide splash into a narrow rivulet of fine silt.
      const line=path.map(([x,y])=>[x+rand()*8-4,y]);
      for(let j=0;j<4;j++){
        const offset=rand()*32-16;
        splat(b,headX+offset,headY+j*11,78-j*7,49+j*2,
          ['#905c36a9','#bc885da6','#804523c7','#805137d9'][j],rand);
      }
      for(let j=1;j<line.length;j++){
        const [x0,y0]=line[j-1],[x1,y1]=line[j],amount=1-j/line.length;
        for(let n=0;n<20;n++){
          const u=(rand()-.5)*(37+82*amount);
          const x=x0+u,y=y0-7+rand()*20;
          const xn=x1+u*.81+rngSkew(rand,11),yn=y1+(rand()-.33)*64;
          const ink=['#744124c2','#af794488','#b78a59c9','#7a451dab','#b5815496'][n%5];
          curve(b,'M'+x+' '+y+' Q'+x+' '+((y+yn)*.5)+' '+xn+' '+yn,ink,3+rand()*10);
          if(n%2===0){
            const length=rand()*84,drift=rngSkew(rand,4),r=rand()*4;
            poly(b,[[xn,yn],[xn+drift,yn+length]],ink,1+r);
            oval(b,xn+drift,yn+length,1+r,2+r*1.45,ink);
          }
        }
        for(let n=0;n<153;n++){
          const u=rand(),x=x0+(x1-x0)*u,y=y0+(y1-y0)*u;
          const r=1.4+rand()**5*7;
          const xx=x+rngSkew(rand,88+77*amount),yy=y+rngSkew(rand,56);
          const ink=['#f3bc7782','#6f381cb6','#bc7641ba','#442a1e91'][n%4];
          if(n%4)splat(b,xx,yy,r,r*.83,ink,rand);
          else oval(b,xx,yy,r*.55,r*1.56,ink);
        }
      }
      b.save();b.globalCompositeOperation='source-atop';
      b.fillStyle=b.createPattern(grainTile,'repeat');
      b.globalAlpha=.16;b.fillRect(start,top,256,480);
      b.restore();
    },1.3);
    const y=progress?path[progress][1]-19:top;
    const head=active?cap(active[1],y,path[progress+1][1]):y;
    g.save();g.beginPath();g.moveTo(start,bottom);
    for(let x=start;x<=start+256;x+=4){
      const jet=active?Math.exp(-(((x-active[0])/75)**2)):0;
      const rough=progress||active?6*cos(x*.18+y)+6*sin(x*.097)+4*cos(x*.37):0;
      g.lineTo(x,y+rough+(head-y)*jet);
    }
    g.lineTo(start+256,bottom);g.closePath();g.clip();
    g.drawImage(image,start,top,256,480);g.restore();
  }
  function rngSkew(random,range){return (random()-.5)*range}
  function lather(){
    return sprite('foam',115,116,g=>{
      const rand=rngFrom(411);
      dot(g,56,56,46,radial(g,43,31,66,'#ffffff','#e2faf8','#d5faf6b6','#b3e2ed00'));
      for(let i=0;i<62;i++){
        const a=rand()*TAU,r=rand()**.6*45,x=56+cos(a)*r,y=56+sin(a)*r;
        const k=min(52-r,2+rand()**2*14);
        dot(g,x,y,k,radial(g,x-k*.26,y-k*.34,k*1.25,'#fffeeb','#f6ffff','#e1f3f8','#85b2c4ad'));
        ring(g,x,y,k,'#ffffffce',.9);
        oval(g,x+k*.23,y-k*.51,k*.36,k*.12,'#ffffffed',.25);
      }
    });
  }
  function amberStreak(g,i,done){
    const path=dirt[i].sap;
    if(!path.length)return;
    const sap=sprite('resin'+i,width,300,b=>{
      b.translate(-left,i===1?-180:-258);
      const random=rngFrom(424+i);
      poly(b,path,'#9c511bd8',34);
      poly(b,path,'#e19620cf',18);
      for(let k=1;k<path.length;k++)for(let n=0;n<98;n++){
        const t=random();
        const x=path[k-1][0]*(1-t)+path[k][0]*t+random()*67-34;
        const y=path[k-1][1]*(1-t)+path[k][1]*t+random()*78-39;
        const r=1+random()**2*11;
        dot(b,x,y,r,radial(b,x-3,y-3,r*1.31,'#ffe380','#e7951e','#a64e1dcd'));
        dot(b,x-r*.32,y-r*.4,r*.21,'#fffac798');
      }
    },1.28);
    g.drawImage(sap,left,i===1?180:258,width,300);
    const seq=done<0?path.slice().reverse():path;
    const rand=rngFrom(931);
    const foam=lather();
    for(let j=1;j<=abs(done);j++){
      const [x0,y0]=seq[j-1],[x1,y1]=seq[j];
      for(let k=0;k<=4;k++){
        const x=x0+(x1-x0)*k/4,y=y0+(y1-y0)*k/4;
        turn(g,x+rand()*14-7,y+rand()*10-5,1+rand()*.23,rand()*3,()=>{
          g.drawImage(foam,-58,-58,115,116);
        });
      }
    }
  }
  function wetClip(g,a){
    g.beginPath();g.moveTo(left,bottom);
    g.lineTo(left,top+a.edge[0]);
    for(let i=0;i<columns;i++){
      const x=left+column*(i+.5),y=top+a.edge[i];
      const yy=top+a.edge[min(columns-1,i+1)];
      g.quadraticCurveTo(x,y,x+column*.5,(y+yy)*.5);
    }
    g.lineTo(left+width,bottom);g.closePath();g.clip();
  }
  function mark(g,p,target){
    const a=atan2(target[1]-p[1],target[0]-p[0]);
    turn(g,...p,1,a,()=>{
      dot(g,0,0,25,'#143f3bd6');ring(g,0,0,24,'#ffdc7b',3.2);
      arrow(g,[-11,0],[11,0],'#fffad5',4,9);
    });
  }
  function prompts(g,a,i){
    const phaseId=phase(a,i),{mud,sap}=dirt[i];
    if(!phaseId){
      mud.forEach((path,j)=>{
        const n=a.mud[j];
        if(n<path.length-1)mark(g,path[n],path[n+1]);
      });
    }else if(phaseId===1){
      const v=abs(a.foam);
      if(a.foam>=0)mark(g,sap[v],sap[v+1]);
      if(a.foam<=0)mark(g,sap[sap.length-1-v],sap[sap.length-2-v]);
    }else if(phaseId===2){
      const runs=[];
      for(let j=0;j<columns;){
        const y=a.edge[j];
        let end=j+1;
        while(end<columns&&abs(a.edge[end]-y)<48)end++;
        if(y<height)runs.push([j,end,y]);
        j=end;
      }
      for(const [start,end,level] of runs.sort((a,b)=>b[1]-b[0]-a[1]+a[0]).slice(0,3)){
        const n=ceil((end-start)/19);
        for(let j=0;j<n;j++){
          const x=left+column*(start+(end-start)*(j+.5)/n);
          const y=min(bottom-42,top+level+32);
          mark(g,[x,y],[x,y+26]);
        }
      }
    }
  }
  function crest(g,a,i){
    for(let j=0;j<columns;j++){
      const y=a.edge[j];
      if(y<=0||y===height)continue;
      const x=left+j*column;
      poly(g,[[x,top+y],[x+column,top+y]],'#4b8a9ac4',5);
      poly(g,[[x,top+y],[x+column,top+y]],'#ebffffc9',2);
      if(j%2===1)droplet(g,x+2,y+top+7,4+(j%5),1+.1*(j%4));
      if(i>0&&y>136&&j%3===1)g.drawImage(lather(),x-26,y+top-9,53,44);
    }
  }
  function paperBoat(g,x,y,size){
    turn(g,x,y,size,-.05,()=>{
      shade(g,.38,5,8);
      poly(g,[[-58,-14],[-29,23],[37,23],[61,-14],[2,-3]],'#f7e7ac');clearShade(g);
      poly(g,[[-58,-14],[-25,20],[0,0]],'#dba763');poly(g,[[61,-14],[34,21],[-2,0]],'#ffd86e');
      poly(g,[[-32,19],[3,-20],[32,19]],'#fffbdf');poly(g,[[3,-19],[32,19],[9,19]],'#e88b42');
      poly(g,[[4,-10],[5,-44]],'#72482d',2.8);
      poly(g,[[5,-44],[31,-35],[5,-27]],'#ee5136');
    });
  }
  function activeTool(g,q,a){
    const [x,y]=q.pos;
    if(q.tool===0){
      const rand=rngFrom(floor(now()*16));
      for(let i=0;i<21;i++){
        const sx=x+70,sy=y+70;
        const u=x+(rand()-.5)*85,v=y+(rand()-.5)*75;
        poly(g,[[sx,sy],[u,v]],i%3?'#f5ffff9a':'#6dcaeecf',1+rand()*3);
      }
      turn(g,x+66,y+68,1,0,()=>nozzle(g));
    }else if(q.tool===1){
      turn(g,x,y,.95,sin(x*.032+y*.02)*.28,()=>brush(g));
    }else{
      turn(g,x,y,1,0,()=>{
        squeegee(g);
        if(!q.water)return;
        const fill=sqrt(q.water);
        oval(g,0,1,115,fill*9,'#d5fbff9a');
        for(let j=-8;j<=8;j++){
          const wobble=sin(x*.3+j*3+y*.17);
          droplet(g,j*13,1+wobble*2,fill*(6+(j+10)%5),1+.26*wobble);
          if(q.froth&&j%2===0){
            const k=sqrt(q.froth);
            g.drawImage(lather(),j*12-23*k,-11*k,51*k,(39+7*wobble)*k);
          }
        }
      });
    }
  }
  function spray(g,s,t){
    for(const p of fx(s).spray){
      const time=t-p.at;
      if(time>=.58)continue;
      const x=p.x+time*p.vx,y=p.y+time*p.vy+time*time*855;
      g.save();g.globalAlpha=cap(1-time/.58);
      if(p.kind===1)dot(g,x,y,p.r,'#feffffba');
      else if(p.dirty)oval(g,x,y,p.r,p.r*1.33,'#8d5028bf');
      else droplet(g,x,y,p.r,1+time*2);
      g.restore();
    }
  }
  function landscape(g,s,i,portrait,area){
    const a=s.glass[i];
    const [x,y,w,h]=area;
    const scale=max(w/width,h/height);
    const offset=(width*scale-w)*[.145,.53,.39][i];
    g.save();g.beginPath();g.roundRect(x,y,w,h,12);g.clip();
    g.drawImage(portrait&&!a.best?wet(i):view(i),x-offset,y+(h-height*scale)/2,width*scale,height*scale);
    if(portrait&&a.best){
      if(!i&&s.boat)paperBoat(g,x+w*.57,y+h*.71,.82);
      glint(g,x+w*.8,y+39,8);
    }
    g.restore();
  }
  function portraitGlass(g,s){
    g.save();g.drawImage(frame(),0,0,720,810);
    for(let i=0;i<3;i++){
      const x=centers[i]-99;
      wood(g,x-6,31,210,606,13,true);
      landscape(g,s,i,true,[x,38,198,589]);
      g.save();g.beginPath();g.roundRect(x,38,198,589,11);g.clip();
      poly(g,[[x,309],[x+188,38],[x+205,38],[x,361]],'#fff8c71e');g.restore();
      wood(g,x,145,198,10,2);
      textAt(g,names[i],x+99,725,30,s.glass[i].best?'#ffe4a3':'#dbc7af');
    }
    g.restore();
  }
  function paint(g,s,q,portrait){
    if(portrait)return portraitGlass(g,s);
    const i=s.pane,t=now(),f=fx(s),a=q?.preview||s.glass[i];
    g.drawImage(frame(),0,0,720,810);
    for(let j=0;j<3;j++)packWindow(g,s,j);
    landscape(g,s,i,false,[left,top,width,height]);
    g.save();g.beginPath();g.roundRect(left,top,width,height,10);g.clip();
    if(!clean(a)){
      g.save();wetClip(g,a);g.drawImage(wet(i),left,top,width,height);
      amberStreak(g,i,a.foam);
      for(let j=0;j<a.mud.length;j++)clayTrail(g,i,j,a.mud[j],q?.tool===0&&q.line===j?q.pos:null);
      g.restore();
      crest(g,a,i);
    }
    poly(g,[[left,372],[227,top],[285,top],[left,461]],'#fffed322');
    poly(g,[[left,492],[316,top],[345,top],[left,532]],'#fffed319');
    box(g,left,top,width,62,0,lin(g,0,top,0,top+62,'#10231d55','#223d3100'));
    box(g,left,bottom-65,width,65,0,lin(g,0,bottom-65,0,bottom,'#2e422400','#19292761'));
    if(!quiet()&&f.clear&&t<f.clear+.91&&clean(a)){
      const x=-109+(t-f.clear)*1044;
      poly(g,[[x,top],[x+132,top],[x-113,bottom],[x-265,bottom]],'#fffdd347');
    }
    if(!q||!q.moved)prompts(g,a,i);
    if(clean(a)&&q?.kind!=='glass'){
      if(!i){
        if(s.boat){
          const k=!quiet()&&f.launch?cap((t-f.launch)/1.1):1;
          const x=437+(1-k)*(1-k)*((f.from?.[0]||437)-437);
          const y=454+(1-k)*(1-k)*((f.from?.[1]||454)-454);
          oval(g,x,y+16,47,3,'#edffe7bf');paperBoat(g,x,y,.7+.3*(1-k));
        }else{
          const [x,y]=q?.kind==='boat'?q.pos:boat;
          paperBoat(g,x,y,1.03);glint(g,x+30,y-34,13);
          if(q?.kind==='boat'){
            oval(g,430,474,68,9,'#fff4c978');glint(g,430,449,12);
          }
        }
      }
      dot(g,604,588,31,'#123a37bf');ring(g,604,588,29,'#f7d890',3);
      ring(g,604,588,13,'#fff8d7',3,-.7,4.6);
      poly(g,[[611,574],[600,574],[604,582]],'#fff8d7');
    }
    spray(g,s,t);
    g.restore();
    box(g,left,top,width,height,10,null,'#ffd89987',2.3);
    toolbox(g,s);
    if(q?.kind==='glass'&&q.moved)activeTool(g,q,a);
  }
  GAMES.rain={init:fresh,validate,progress,badges,restore,restart,guide,down,move,up,tap:choose,live,
    draw:(g,s,q)=>paint(g,s,q,false),portrait:(g,s)=>paint(g,s,null,true)};
})();
