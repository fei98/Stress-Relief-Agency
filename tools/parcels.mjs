// Specialize only the embedded workshop parcel, leaving the original demo unchanged.
export function adaptCarton(s,source,edit,section){
  // Keep selection data inside the existing top-level boot configuration.
  // The material changes are restricted to the parcel scene.
  s=edit(s,'const HALF=2.09, HEIGHT=1.12;','let HALF=2.09, HEIGHT=1.12;');
  s=edit(s,'l: texture(lidTexture(false)),r:texture(lidTexture(true)),side:texture(sideTexture()),',
    'l:null,r:null,side:null,');
  s=edit(s,'return [v[0]*t.a[0]+v[1]*t.b[0],t.center[1]+',
    'return [t.center[0]+v[0]*t.a[0]+v[1]*t.b[0],t.center[1]+');
  // An iframe can receive resize events while it is hidden or being detached.
  // Never compute a camera aspect ratio or WebGL viewport from 0 / 0.
  s=edit(s,'width=bounds.width;height=bounds.height;',
    'width=max(1,bounds.width);height=max(1,bounds.height);');
  s=section(s,'  const yaw=stage===2?', '  if(active!==null||keys)cancelGrab();',
    '  const {yaw,pitch}=fitCarton(wide);');
  s=edit(s,'if(cargo)g.drawImage(cargo,-513,-578,1026,1156);',
    'if(cargo)printCargo(g,cargo,w,h);');
  s=edit(s,'draw(stuck,2,texs.tape);',
    'draw(stuck,tape.ink?9:2,tape.ink?texs.ribbon:texs.tape);if(!exposed(tape)){gl.depthMask(true);return}');
  s=edit(s,'draw(free,3,texs.tape,gl.TRIANGLES);',
    'draw(free,tape.ink?10:3,tape.ink?texs.ribbon:texs.tape,gl.TRIANGLES);');
  s=edit(s,'    for(const t of tapes)if(t.fly<1)tapeMesh(t)',
    '    drawSleeve();for(const t of toDraw())tapeMesh(t)');
  s=edit(s,'  if(stage===2)moving=animateFilm(dt);',
    '  if(unwrap(dt,speed))moving=true;');
  s=edit(s,'    if(t.sim.done)continue;\n    const pad=max(28,scale*(t.radius+.16));',
    '    if(t.sim.done||!exposed(t))continue;\n    const pad=max(28,scale*(t.radius+.16));');
  s=section(s,'  const reach=t.horizontal?', '  startX=x;startY=y;',
    '  measureStroke(t,x,y,a,b);');
  s=section(s,'  const sign=t.horizontal?Math.sign(t.b[0]):1;', '  invalidate(9)',
    '  pullStrip(t,dx,dy);');
  s=edit(s,"if(grabbed.blocked)message('先揭开压在中缝上的横封')",
    'if(grabbed.blocked)message(blockedCue(grabbed))');
  s=section(s,'  const horizontal=grabbed.horizontal;', '\n}',`
  const [x,y]=grabbed.axis;
  advance(startX+stroke*x*keyTravel,startY+stroke*y*keyTravel)`);
  s=section(s,"    const horizontal=e.code==='ArrowLeft'||e.code==='ArrowRight';",
    '    started=begin(...t.handle,t)',`
    const t=keyStrip(directions[e.code]);
    if(!t)return;`);
  return s;
}
