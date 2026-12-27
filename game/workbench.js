// Render a continuous work surface behind the physical controls. Keep the
// expensive grain and weave off the animation canvas.
const GAMES=Object.create(null);
const drawTimber=(()=>{
  let timber=null,cloth=null;
  function wood(){
    return surface(1280,1440,(g,w,h)=>{
      const rand=rngFrom(51331);
      g.fillStyle=lin(g,0,0,w,h,'#eed8ac','#e8c796','#e4b885');g.fillRect(0,0,w,h);
      for(let k=0;k<7;k++){
        const y=k*220;
        g.save();g.translate(0,y);
        box(g,0,0,w,220,0,k%3===1?'#ffeed02c':k%3===2?'#a568290d':'#ffc67b0d');
        g.beginPath();g.rect(0,0,w,220);g.clip();
        const knot=rand()*w,heart=rand()*220;
        for(let j=0;j<265;j++){
          const py=rand()*220,offset=rand()*12,begin=w*rand()-315;
          const end=min(w,begin+30+rand()*1210);
          g.beginPath();
          for(let x=begin;x<end;x+=10){
            const dy=py-heart,spacing=(x-knot)/141;
            const warp=dy*.52*exp(-spacing*spacing-dy*dy/2700);
            const z=py+.36*sin(x*.041+offset)+3.1*sin(x*.011+py/77+k)+2.4*sin(x*.004+py*.025+k)+warp;
            if(x===begin)g.moveTo(x,z);else g.lineTo(x,z)
          }
          g.strokeStyle=j%3===1?'#fff8dd':'#79401a';
          g.globalAlpha=.015+rand()*.078;g.lineWidth=.3+rand()**4*2.7;g.stroke()
        }
        g.globalAlpha=1;g.restore();
        box(g,0,y,w,4,0,lin(g,0,y,0,y+4,'#92604143','#8b532348','#ffedcf5a'))
      }
      g.save();g.globalAlpha=.20;
      g.fillStyle=g.createPattern(grainTile,'repeat');
      g.globalCompositeOperation='soft-light';g.fillRect(0,0,w,h);g.restore()
    })
  }
  function fabric(){
    return surface(96,96,(g,w,h)=>{
      box(g,0,0,w,h,0,'#f8edcd');
      for(const a of [0,1]){
        g.save();
        if(a){g.translate(w,0);g.rotate(PI/2)}
        box(g,0,0,42,h,0,'#376c6295');
        box(g,50,0,3,h,0,'#416c5e7a');
        for(let j=0;j<w;j+=3)box(g,j,0,1.2,h,0,j%2?'#20453419':'#fff8e84d');
        g.restore()
      }
      flecks(g,w,h,22,743)
    })
  }
  function napkin(g,x,y,s,angle){
    turn(g,x,y,s,angle,()=>{
      cloth??=fabric();
      g.save();shade(g,.26,6*s,12*s);
      box(g,-480,-33,737,467,17,g.createPattern(cloth,'repeat'));
      clearShade(g);
      box(g,-480,-33,737,467,17,lin(g,168,-33,180,178,'#fff9e326','#f4ebc300','#23353619'));
      g.setLineDash([7,4]);box(g,-474,-24,721,448,12,null,'#fff6d679',2);
      g.restore()
    })
  }
  function herbs(g,x,y,s){
    turn(g,x,y,s,-.74,()=>{
      g.save();shade(g,.25,8*s,11*s);poly(g,[[0,125],[8,55],[4,-76]],'#49532c',6);
      for(let j=0;j<5;j++){
        const side=j%2?1:-1;
        turn(g,4,99-32*j,1,side*(.81+.12*cos(j)),()=>{
          const w=64+j*7;
          g.beginPath();g.moveTo(0,5);g.quadraticCurveTo(-43,-w*.56,-4,-w);
          g.quadraticCurveTo(42,-w*.58,0,5);g.fillStyle=lin(g,-22,0,22,0,'#3a6337','#5b8041','#8e9a48');g.fill();
          g.save();clearShade(g);poly(g,[[0,3],[-1,-w*.7],[-4,-w+4]],'#b5c4839c',1.3);
          for(let k=0;k<4;k++)for(let a of [-1,1])poly(g,[[0,-10-k*12],[a*(11+3*sin(k)),-22-k*12]],'#d3df892f',1.2);
          g.restore()
        })
      }
      g.restore()
    })
  }
  return function draw(g,w,h,kind){
    timber??=wood();
    const s=min(w/720,h/810);
    g.save();
    g.translate(w/2,h/2);g.rotate(-.056);
    const boardScale=max((w+.08*h)/timber.width,(h+.08*w)/timber.height);
    const tw=timber.width*boardScale,th=timber.height*boardScale;
    g.drawImage(timber,-tw/2,-th/2,tw,th);
    g.rotate(.056);
    const nw=w/s*.5,nh=h/s*.5;
    g.scale(s,s);
    napkin(g,-nw+16,nh-90,1,.37);
    if(nw>485)napkin(g,-nw+12,-nh-124,.74,-.29);
    herbs(g,nw-69,-nh+47,1.04);
    const light=lin(g,-nw,-nh,nw,nh,'#fff4b94f','#fffbd515','#c972290a','#4e2f2618');
    box(g,-nw,-nh,nw*2,nh*2,0,light);
    const edge=lin(g,-nw,0,nw,0,'#6b412412','#fffdea09','#fff6df12','#78370f0e');
    box(g,-nw,-nh,nw*2,nh*2,0,edge);
    g.restore()
  }
})();
function paintBench(canvas,kind){
  const rect=canvas.parentNode.getBoundingClientRect();
  const ratio=min(2,devicePixelRatio||1,1880/max(rect.width,rect.height));
  canvas.width=max(1,round(rect.width*ratio));canvas.height=max(1,round(rect.height*ratio));
  const draw=GAMES[kind]?.backdrop||drawTimber;
  draw(canvas.getContext('2d'),canvas.width,canvas.height,kind)
}
