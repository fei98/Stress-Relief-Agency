
// Loose cords snap to separated pins so a collapsed cluster never counts as untangled.
const pinXY=([x,y])=>[54+x*612,78+y*612];
const pinCoord=p=>[clamp(.1+.2*round(((p[0]-54)/612-.1)*5),.1,.9),clamp(.1+.2*round(((p[1]-78)/612-.1)*5),.1,.9)];
const lineCount=s=>MachineKit.crossings(s.points,s.edges);
GAMES.knot={
  init:id=>MachineKit.knot(id),
  guide(s){
    return ['把线结挪到空钉，解开交叉','还有 '+lineCount(s).length+' 处交叉　·　红线提示冲突',
      '优先把同时牵着两根红线的结往外围拉。绳子不能相互重叠，可以在空钉之间反复调整。',
      '从左到右数列，从上往下数行，按原始位置移动。'+s.answer.map(([i,x,y])=>i+1+' 号结到第 '+(1+round((y-.1)*5))+' 行第 '+(1+round((x-.1)*5))+' 列').join('，')+'。']
  },
  draw(g,s,q){
    const mesh=s.points.map(a=>a.slice());
    if(q&&q.moved)mesh[q.i]=[clamp((q.pos[0]-54)/612,.02,.98),clamp((q.pos[1]-78)/612,.02,.98)];
    const points=mesh.map(pinXY),red=new Set(MachineKit.crossings(mesh,s.edges).flat());
    slate(g,40,730,L.id===26?'metal':L.id===20?'dark':'wood');
    g.save();
    g.globalAlpha=.15;emblem(g,L.id===16?'纸鸢':L.id===20?'火焰':'太阳',360,380,5);g.restore();
    for(let j=0;j<5;j++)for(let i=0;i<5;i++){
      const v=pinXY([i*.2+.1,j*.2+.1]);
      dot(g,...v,14,'#342e266e');dot(g,v[0],v[1]-3,10,'#ecce93');dot(g,v[0],v[1]-4,6,'#c58d5a')
    }
    if(q){const p=pinXY(pinCoord(q.pos));ring(g,...p,39,WHITE,3)}
    s.edges.forEach(([a,b],i)=>{
      const polyline=[points[a],points[b]];
      poly(g,polyline,'#281d18b8',16);poly(g,polyline,red.has(i)?'#ff8365':'#90e9c3',9);
      g.setLineDash([5,13]);poly(g,polyline,'#fff9d785',3.2);g.setLineDash([])
    });
    points.forEach(([x,y],i)=>{
      const held=q?.i===i;
      tactile(g,x,y,held?39:33,held?'#96ddca':'#ffdf97',held?'#3b815e':'#ab6c2b');
      textAt(g,i+1,x,y,29,INK)
    });
    textAt(g,red.size?'把红色交叉线都理成绿色':'线结都松开了',360,713,25,CREAM)
  },
  down(s,p){const i=nearest(s.points.map(pinXY),p,55);return i<0?null:{i,before:lineCount(s).length}},
  up(s,q,p){
    const point=pinCoord(p);
    if(s.points.some(a=>dist(a,point)<.1)){note('这里已有一个结，试试空钉');return}
    s.points[q.i]=point;const result=lineCount(s).length;
    moveCount(true,result<q.before);
    if(result<q.before)burst(...pinXY(point),9,MINT);
    if(!result)solve()
  }
};
const poseGoal=id=>id===17?[[142,220],[509,259],[565,453]]:[[132,252],[514,277],[507,468],[597,397]];
function projectPose(p,v){return [360+(p[0]-360)*v,370+(p[1]-370)*v]}
const lightAt=v=>128+v*464;
function poseScale(s){return 1+(s.lamp-s.needed)*.50}
function puppet(g,p,ghost,scale=1){
  const ink=ghost?'#f8d075':'#3d2927',joint=ghost?'#f3ae52':'#cf623a';
  const [tail,head,fore,toe]=p;
  g.save();g.translate(360,370);g.scale(scale,scale);g.translate(-360,-370);
  if(ghost)g.globalAlpha=.7;
  const ta=Math.atan2(tail[1]-380,tail[0]-251);
  turn(g,251,380,1,ta,()=>{
    const d=dist([251,380],tail);
    g.beginPath();g.moveTo(-16,-4);g.bezierCurveTo(d*.22,-124,d*.72,0,d,-5);g.bezierCurveTo(d*.84,47,d*.34,67,-16,20);g.closePath();g.fillStyle=ink;g.fill();
    poly(g,[[d*.63,-13],[d*.73,4],[d*.66,25],[d*.8,15],[d*.84,32],[d,0]],joint)
  });
  poly(g,[[259,393],[237,459],[185,519],[232,522]],ink,32);
  poly(g,[[316,395],[325,487],[303,546],[352,546]],ink,33);
  poly(g,[[433,394],[421,492],[407,538],[458,538]],ink,31);
  oval(g,345,376,121,68,ink,-.14);
  poly(g,[[401,365],head],ink,72);
  poly(g,[[421,385],fore],ink,31);
  if(toe){poly(g,[fore,toe],ink,24);oval(g,...toe,25,13,ink,-.32)}
  else oval(g,...fore,31,15,ink);
  turn(g,...head,1,.16+.43*Math.atan2(head[1]-344,head[0]-429),()=>{
    poly(g,[[-58,3],[-68,-98],[-18,-52],[28,-94],[44,-20],[106,5],[35,49],[-37,58]],ink);
    poly(g,[[-52,-29],[-55,-73],[-27,-39]],joint);poly(g,[[1,-41],[22,-69],[24,-35]],joint);
    oval(g,21,-10,11,8,'#fff5bf',-.2);dot(g,25,-9,4,ink);dot(g,100,4,9,ink);
    poly(g,[[27,25],[38,30],[73,13]],joint,5);
    for(let i=0;i<4;i++)dot(g,4+i*8,32,2.5,CREAM)
  });
  ring(g,321,375,36,joint,5);star(g,321,375,28,joint,7);
  for(let i=0;i<10;i++)dot(g,262+i*16,411-3.3*i,3.4,CREAM);
  for(let [x,y] of [[251,380],[429,344],[421,385],[285,404]]){dot(g,x,y,12,joint);dot(g,x,y,5,CREAM)}
  g.restore()
}
function poseOK(s,i){return dist(s.p[i],s.goal[i])<2}
GAMES.shadow={
  init(id){
    const goal=poseGoal(id);
    const p=id===17?[[105,443],[488,367],[429,528]]:[[144,501],[452,352],[462,510],[551,522]];
    return {goal,p,lamp:.09,needed:id===17?.74:.56}
  },
  guide(s){
    const count=s.p.filter((_,i)=>poseOK(s,i)).length;
    return ['调灯位，拖动关节对上金色剪影', '关节 '+count+' / '+s.p.length+'　·　'+(s.lamp===s.needed?'灯位已对齐':'先把底部灯珠拖向金线'),
    '灯的位置决定影子的大小。明亮的空心环是目标，红色铜钉能拖动。'+(L.id===20?'上臂会带动前爪，最后再调脚爪。':''),
    '先把灯珠拖到金线，再将尾梢拖到左上、头部到右上、前肢到右下。'+(L.id===20?'先摆肘，再把末端爪尖拖到更右上方的空环。':'')+'每个实心钉对准同编号的虚线环。']
  },
  draw(g,s,q){
    const scale=poseScale(s);
    slate(g,48,715,'dark');
    shadowBox(g,58,94,604,497,25,'#85533a');
    box(g,60,88,600,493,20,radial(g,352,337,383,'#fff6cf','#ffdfa1','#c18b54'));
    paperGrain(g,66,95,586,473,.33);
    for(const x of [71,636])box(g,x,92,13,486,4,'#b75538');
    for(let i=0;i<15;i++)oval(g,92+38*i,94,25,25,'#8f3433');
    puppet(g,s.goal,true);
    for(const x of s.p){const p=projectPose(x,scale);poly(g,[p,[p[0]+14,578]],'#613a2497',4)}
    puppet(g,s.p,false,scale);
    s.p.forEach((v,i)=>{
      const p=projectPose(v,scale),ok=poseOK(s,i)&&s.lamp===s.needed;
      if(!ok){
        g.setLineDash([6,7]);ring(g,...s.goal[i],31,'#955c19',4);g.setLineDash([]);
        dot(g,...s.goal[i],19,'#ffd06f');textAt(g,i+1,...s.goal[i],23,INK)
      }
      tactile(g,...p,27,ok?MINT:'#ee8861',ok?'#31805d':'#8b3520');
      textAt(g,i+1,...p,23,INK)
    });
    const y=657;
    box(g,112,y-9,496,18,9,'#271c28');
    const x=lightAt(s.needed);
    poly(g,[[x,y-32],[x,y+32]],'#ffdd62',6);star(g,x,y-41,12,GOLD,4);
    tactile(g,lightAt(s.lamp),y,31,s.lamp===s.needed?MINT:'#fff0a5','#cb7835');
    textAt(g,'灯影大小',360,717,23,CREAM);textAt(g,'小',80,y,24);textAt(g,'大',642,y,24)
  },
  down(s,p){
    if(abs(p[1]-657)<59&&abs(p[0]-lightAt(s.lamp))<73)return {i:-1};
    const i=nearest(s.p.map(v=>projectPose(v,poseScale(s))),p,51);
    return i<0?null:{i,old:s.p.map(v=>v.slice())}
  },
  move(s,q,p){
    if(q.i===-1){s.lamp=clamp((p[0]-128)/464);if(abs(s.lamp-s.needed)<.052)s.lamp=s.needed;return}
    const v=projectPose(p,1/poseScale(s)),i=q.i;
    const area=[[115,258,176,492],[430,521,230,403],[401,572,353,514],[468,609,335,521]][i];
    const next=[clamp(v[0],area[0],area[1]),clamp(v[1],area[2],area[3])];
    s.p[i]=dist(next,s.goal[i])<36?s.goal[i].slice():next;
    if(i===2&&s.p[3]){
      s.p[3]=[clamp(q.old[3][0]+s.p[i][0]-q.old[i][0],s.p[i][0]+41,615),clamp(q.old[3][1]+s.p[i][1]-q.old[i][1],305,520)]
    }
  },
  up(s,q,p){
    const ok=q.i===-1?s.lamp===s.needed:poseOK(s,q.i);
    moveCount(ok,q.i===-1&&ok);if(ok)burst(...p,8);
    if(s.lamp===s.needed&&s.p.every((_,i)=>poseOK(s,i)))solve()
  }
};



// Each route has a short two-drag solution, but chaining all six is possible.
const FILM_SPECS = [
  [[.18,.32,.078],[.46,.30,.072],[.74,.28,.075],[.29,.86,.082],[.56,.84,.073],[.81,.82,.075]],
  [[.21,.18,.076],[.33,.46,.083],[.45,.74,.068],[.78,.35,.08],[.76,.67,.07],[.74,.97,.067]]
];
const FB_WIDTH = 1, FB_HEIGHT = 1.2, FB_EDGE_PAD = 0.02;
const FB_JITTER = 0.012, FB_GRAB_PAD = 0.025, FB_EPS = 1e-9; // Touch and math tolerances.

function fbLayoutIndex(layout) {
  const n = Number(layout);
  if (!Number.isFinite(n)) return 0;
  const count = FILM_SPECS.length;
  const i = Math.trunc(n) % count;
  return i < 0 ? i + count : i;
}

function fbClamp(value, lo, hi) { return Math.max(lo, Math.min(hi, value)); }

// Earliest t in [0, 1] where p + t*d enters the target circle, or null.
function fbHitTime(x, y, dx, dy, cx, cy, radius) {
  const fx = x - cx;
  const fy = y - cy;
  const c = fx * fx + fy * fy - radius * radius;
  if (c <= 1e-12) return 0;
  const a = dx * dx + dy * dy;
  if (a <= 1e-18) return null;
  const b = fx * dx + fy * dy;
  if (b >= 0) return null;
  const disc = b * b - a * c;
  if (disc < -1e-12) return null;
  const t = (-b - Math.sqrt(Math.max(0, disc))) / a;
  return t >= 0 && t <= 1 ? t : null;
}

// Earliest t at which the center leaves the padded card, or Infinity.
function fbExitTime(x, y, dx, dy, radius) {
  const pad = Math.max(FB_EDGE_PAD, radius * .65);
  const x0 = pad, x1 = FB_WIDTH - pad;
  const y0 = pad, y1 = FB_HEIGHT - pad;
  if(x<=x0||x>=x1||y<=y0||y>=y1)return 0;
  let t = Infinity;
  if (dx > 1e-15) t = Math.min(t, (x1 - x) / dx);
  else if (dx < -1e-15) t = Math.min(t, (x0 - x) / dx);
  if (dy > 1e-15) t = Math.min(t, (y1 - y) / dy);
  else if (dy < -1e-15) t = Math.min(t, (y0 - y) / dy);
  return t;
}

class FilmBubbles {
  constructor(layout = 0) { this.reset(layout); }

  reset(layout = this.layout) {
    this.layout = fbLayoutIndex(layout);
    this.bubbles = FILM_SPECS[this.layout].map(([x, y, r], id) => ({ id, x, y, r, count: 1 }));
    this.activeId = null;
    this.strokes = 0;
    this.merges = 0;
    this.escaped = 0;
    this.done = false;
    this.events = [];
    this._drag = null;
  }

  begin(x, y) {
    if (this.activeId !== null || this.done || !Number.isFinite(x) || !Number.isFinite(y)) return false;
    let chosen = null;
    let best = Infinity;
    for (const b of this.bubbles) {
      const d = Math.hypot(b.x - x, b.y - y);
      if (d <= b.r + FB_GRAB_PAD + FB_EPS && d < best) {
        chosen = b;
        best = d;
      }
    }
    if (!chosen) return false;
    this.activeId = chosen.id;
    // Keep the touch offset so grabbing an edge or merging never snaps the bubble.
    this._drag = { ox: chosen.x - x, oy: chosen.y - y, ax: x, ay: y, counted: false };
    return true;
  }

  move(x, y) {
    if (this.activeId === null || !this._drag || !Number.isFinite(x) || !Number.isFinite(y)) return false;
    const drag = this._drag;
    if (Math.hypot(x - drag.ax, y - drag.ay) < (drag.counted ? 0.0001 : FB_JITTER)) return false;
    drag.ax = x;
    drag.ay = y;
    if (!drag.counted) {
      drag.counted = true;
      this.strokes += 1;
    }
    this._dragTo(x + drag.ox, y + drag.oy);
    return true;
  }

  end() { this.activeId = null; this._drag = null; }

  drain() { const out = this.events; this.events = []; return out; }

  _dragTo(tx, ty) {
    for (let guard = 0; guard < 32 && this.activeId !== null; guard += 1) {
      const active = this.bubbles.find((b) => b.id === this.activeId);
      if (!active) return;
      const dx = tx - active.x;
      const dy = ty - active.y;
      let hit = null;
      let hitT = Infinity;
      for (const other of this.bubbles) {
        if (other.id === active.id) continue;
        const t = fbHitTime(active.x, active.y, dx, dy, other.x, other.y, active.r + other.r);
        if (t !== null && t < hitT) {
          hit = other;
          hitT = t;
        }
      }
      const exitT = fbExitTime(active.x, active.y, dx, dy, active.r);
      const reachesEdge = exitT <= 1 + FB_EPS;
      if (hit && (!reachesEdge || hitT <= exitT + FB_EPS)) {
        active.x += dx * hitT;
        active.y += dy * hitT;
        active.r = Math.hypot(active.r, hit.r);
        active.count += hit.count;
        this.bubbles = this.bubbles.filter((b) => b.id !== hit.id);
        this.merges += 1;
        this.events.push({ type: 'merge', id: active.id, x: active.x, y: active.y, r: active.r, count: active.count });
        continue;
      }
      if (reachesEdge) {
        active.x = fbClamp(active.x + dx * exitT, FB_EDGE_PAD, FB_WIDTH - FB_EDGE_PAD);
        active.y = fbClamp(active.y + dy * exitT, FB_EDGE_PAD, FB_HEIGHT - FB_EDGE_PAD);
        this.events.push({ type: 'escape', id: active.id, x: active.x, y: active.y, r: active.r, count: active.count });
        this.escaped += active.count;
        this.bubbles = this.bubbles.filter((b) => b.id !== active.id);
        this.activeId = null;
        this._drag = null;
        this.done = this.bubbles.length === 0;
        return;
      }
      active.x = tx;
      active.y = ty;
      return;
    }
  }
}


function sparkP(b){return [76+568*b.x,66+568*b.y]}
function sparkIn(p){return [(p[0]-76)/568,(p[1]-66)/568]}
GAMES.stars={
  init(){const f=new FilmBubbles(R.variant%2);return {...f}},
  guide(s){return ['把微光拖向采光板的任一边缘','已收集 '+s.escaped+' / 6　·　靠近的光团会合并',
    '尽量在到边缘前吸收同一排的微光，转弯也能把它们留在手里。','从最左一团出发，经过上排三团到达右边缘。再从下面一排的右端出发向左推。换成竖版布局时沿两列由上到下分别划过。']},
  draw(g,s,q){
    slate(g,33,741,'metal');
    g.save();g.beginPath();g.roundRect(76,66,568,682,18);g.clip();
    box(g,76,65,568,686,10,lin(g,78,60,600,717,'#172642','#412d63','#86649a'));
    const r=rngFrom(92);
    for(let i=0;i<125;i++)dot(g,76+r()*568,66+r()*682,1+r()*2,'#fff8e4a1');
    turn(g,358,400,1,-.3,()=>{
      dot(g,0,0,127,radial(g,-44,-62,179,'#f8dbac','#c98e9b','#74497c'));
      oval(g,0,18,228,41,'#ecd0a14f');
      g.save();g.scale(1,.18);ring(g,0,83,205,'#ffeeaac0',11,0,PI);g.restore()
    });
    for(const b of s.bubbles){
      const [x,y]=sparkP(b),z=b.r*568;
      dot(g,x,y,z*1.65,radial(g,x,y,z*1.65,'#fffbcbe8','#ffd96a9d','#ffcd5c00'));
      star(g,x,y,z,CREAM,5);star(g,x,y,z*.55,'#fffdf6');
      ring(g,x,y,z+2,b.id===s.activeId?WHITE:'#ffecb36c',3);
      if(b.count>1)textAt(g,b.count,x,y,26,'#b97729')
    }
    g.restore();box(g,76,66,568,682,18,null,CREAM,5)
  },
  down(s,p){const f=Object.assign(new FilmBubbles(),s);if(!f.begin(...sparkIn(p)))return null;return {f}},
  move(s,q,p){
    const f=q.f;if(!f.move(...sparkIn(p)))return;
    for(const e of f.drain()){stat().chain=max(stat().chain,e.count);burst(...sparkP(e),14);beep('pop')}
    Object.assign(s,f);feedback()
  },
  up(s,q){
    q.f.end();Object.assign(s,q.f);stat().moves=s.strokes;
    if(s.done)solve()
  }
};
