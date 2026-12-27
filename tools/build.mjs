// Assemble a deterministic, dependency-free page for both file:// and HTTP.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {adaptCarton} from './parcels.mjs';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n').trimEnd();
const source=f=>read('game/'+f);
const catalog=JSON.parse(source('levels.json'));
function edit(str,from,to){
  if(!str.includes(from))throw Error('Missing embedded scene hook: '+from);
  return str.replace(from,()=>to)
}
function section(s,start,end,body){
  const a=s.indexOf(start),b=s.indexOf(end,a+start.length);
  if(a<0||b<0)throw Error('Missing embedded section: '+start);
  return s.slice(0,a)+body+'\n'+s.slice(b)
}
function embedded(consoleMode){
  let s=read('demo/'+(consoleMode?'childhood':'parcel-trio')+'.html');
  const bridge=`
    const bootConfig=__AGENCY_SCENE_BOOT__;
    let firstTouch=bootConfig.first??null,chain=bootConfig.chain||0;
    function sendToBook(data){
      if(data.finished)document.querySelector('footer').style.visibility='hidden';
      parent.postMessage({channel:'sra-v2',id:bootConfig.id,...data},'*')
    }
    const slot={
      getItem(){return bootConfig.raw||null},
      setItem(_,raw){bootConfig.raw=raw;sendToBook({raw,first:firstTouch,chain})}
    };
    window.addEventListener('message',ev=>{
      if(ev.source!==parent||ev.data?.channel!=='sra-v2')return;
      const a=ev.data.action;
      if(a==='sound'&&!!ev.data.on!==soundOn)el('sound').click();
      if(a==='reset'){firstTouch=null;chain=0;el('reset').click()}
      if(a==='pause')${consoleMode?'pauseGame':'pause'}();
      if(a==='assist')el('help')?.click();
    });
    function reportReady(){
      // Restarting behind a closing dialog can create a temporary 1 x 1 surface.
      // Wait for real layout before accepting the first touch in the new scene.
      function attach(){
        const rect=canvas.getBoundingClientRect();
        if(rect.width<4||rect.height<4){requestAnimationFrame(attach);return}
        resize();
        requestAnimationFrame(()=>sendToBook({ready:true}))
      }
      requestAnimationFrame(attach)
    }
  `;
  s=edit(s,'<script>', '<script>\n'+source('webview.js')+'\n');
  s=edit(s,"const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;","const reduced=__AGENCY_REDUCED__;");
  s=s.replaceAll('localStorage.','slot.');
  // The inner documents have opaque origins and cannot reliably unlock Web Audio.
  // Keep the scene's sound cues, using the context unlocked by the outer page.
  const audioStart=s.indexOf('function initAudio(){');
  const audioEnd=s.indexOf('src.start()',s.indexOf('function pop(out,n){',audioStart));
  if(audioStart<0||audioEnd<0)throw Error('Missing embedded audio functions');
  const audioClose=s.indexOf('\n}',audioEnd);
  if(audioClose<0)throw Error('Missing embedded audio function end');
  s=s.slice(0,audioStart)+`
    function foley(rate){if(soundOn)sendToBook({fx:'peel',rate,strain:grabbed?.sim.strain||0})}
    function pop(out){if(soundOn)sendToBook({fx:out?'pop':'tick'})}
    el('sound').onclick=()=>{soundOn=!soundOn};
  `+s.slice(audioClose+2);
  s=edit(s,'let soundOn=false,audioCtx=null,volume=null,filterNode=null;','let soundOn=false;');
  s=edit(s,'if(soundOn)initAudio();','');
  if(consoleMode){
    const start=s.indexOf('function chime(kind){'),end=s.indexOf('\n}',start);
    if(start<0||end<0)throw Error('Missing repair sound cue');
    s=s.slice(0,start)+`function chime(kind){
      if(soundOn)sendToBook({fx:kind==='spark'||kind==='tick'?kind:'snap'})
    }`+s.slice(end+2)
  }
  s=edit(s,'</style>','header{display:none!important}#reward,#result{display:none!important}footer{bottom:max(10px,env(safe-area-inset-bottom))!important}'+
    (consoleMode?'header{display:block!important;height:29px;top:3px;left:0;right:0;padding:0}header nav,.brand,#storyTitle{display:none!important}#job{width:100%;top:0;max-width:300px}#steps{max-width:210px}#titleLine{gap:7px}#titleLine b{font-size:14px}':'')+'</style>');
  if(consoleMode){
    s=edit(s,'\nrestore();',bridge+`
      if(bootConfig.raw)restore();else startJob(bootConfig.variant%4);
      if(finished)sendToBook({finished:true,flags,times:stepTimes});
      if(bootConfig.sound)el('sound').click();
      reportReady();
    `);
    s=edit(s,'renderUI();layoutDevice();saveState()','renderUI();layoutDevice();saveState();sendToBook({finished:true,flags,times:stepTimes})');
  }else{
    // Keep the original playable demo intact. Share its WebGL mesh, camera,
    // input and material layers with a dedicated multi-strip carton controller.
    // Do not paint the demo's unused laminated cards or upload band textures.
    s=section(s,'// Three original plates','// Torn paper,','');
    s=section(s,'    if(index===1){\n      g.save();g.translate(8,-14);','    g.restore()\n  })\n}\nfunction tapeData()',
      '    if(cargo)g.drawImage(cargo,-513,-578,1026,1156);');
    s=edit(s,'inside:texture(insideTexture(0)),inside2:texture(insideTexture(1)),band:texture(bandTexture()),card:texture(plates[2])',
      "inside:texture(surface(2,2,g=>{g.fillStyle='#dbad67';g.fillRect(0,0,2,2)}))");
    s=edit(s,'stage===1?texs.inside2:texs.inside','texs.inside');
    s=edit(s,'按住<b>黄色拉片</b>，向上撕开','按住<b>黄色拉片</b>，顺箭头撕');
    s=section(s,'const layouts=[','let stage=0','');
    s=section(s,'function setupAxes(t) {','function place(t,v){','');
    s=section(s,'function blocking(t){','function posterBounds()','');
    s=section(s,'const LEVELS=','function render(){',source('parcels.js')+'\n'+source('carton.js'));
    s=edit(s,'draw(stuck,horizontal?9:2,horizontal?texs.band:texs.tape);','draw(stuck,2,texs.tape);');
    s=edit(s,'draw(free,horizontal?10:3,horizontal?texs.band:texs.tape,gl.TRIANGLES);','draw(free,3,texs.tape,gl.TRIANGLES);');
    s=edit(s,'t.elapsed+=dt*speed;t.fly=',"if(!t.snapped){t.snapped=true;if(soundOn)sendToBook({fx:'snap'})}t.elapsed+=dt*speed;t.fly=");
    s=edit(s,'const t=tapes.find(t=>t.horizontal===horizontal&&!t.sim.done);',
      'const t=tapes.find(t=>t.horizontal===horizontal&&!t.sim.done&&(!horizontal||Math.sign(t.b[0])===directions[e.code][0]));');
    s=edit(s,"const pad=max(24,scale*(t.radius+.125));","const pad=max(28,scale*(t.radius+.16));");
    s=edit(s,"    grabbed=null\n  }\n  active=null;", "    if(grabbed.blocked)message('先揭开压在中缝上的横封');grabbed=null\n  }\n  active=null;");
    s=edit(s,'  const m=t.sim;\n  if(m.held)t.aim=', '  const m=t.sim;\n  if(t.fly>=1)return false;\n  if(m.held)t.aim=');
    s=edit(s,'function insideTexture(index=0){','function insideTexture(index=0,cargo=null){');

    s=edit(s,'loadSave();beginStage(savedStage);',bridge+`
      const parcelContent=new Image();
      parcelContent.onload=()=>{
        gl.activeTexture(gl.TEXTURE0);
        const old=texs.inside;
        texs.inside=texture(insideTexture(0,parcelContent));
        gl.deleteTexture(old);invalidate(3)
      };
      parcelContent.src=bootConfig.cargo;
      beginStage();
      if(revealed)sendToBook({finished:true,quality:strokes===tapes.length,strokes});
      if(bootConfig.sound)el('sound').click();
      reportReady();
    `);
    s=edit(s,"if(e.code==='KeyA'){if(!e.repeat)el('albumButton').click();return}","if(e.code==='KeyA')return;");
    s=edit(s,"if(revealed&&e.code==='Enter'){if(!e.repeat)again();return}","if(revealed&&e.code==='Enter')return;");
    s=edit(s,"if(e.code==='KeyR'){if(!e.repeat)beginStage(stage,'restart');return}","if(e.code==='KeyR'){if(!e.repeat)sendToBook({restart:true});return}");
  }
  if(consoleMode)s=s.replaceAll("'委托完成'","'掌机已修好'");
  if(!consoleMode)s=adaptCarton(s,source,edit,section);
  new Function(s.split('<script>')[1].split('</script>')[0]);
  return s
}
const scenes={parcel:embedded(false),repair:embedded(true)};
const moduleNames=['webview','paint','landscape','workbench','parcels','labels','tart','tea','arcade','rain','soap','ice','yarn','wax','clay','glass','campaign','savecheck','vault','platform','cloud','book','center','audio','warehouse','souvenirs','controller'];
// Validate the catalog against the exact set of modules in this build, without DOM access.
const registry=moduleNames.slice(moduleNames.indexOf('workbench')+1,moduleNames.indexOf('savecheck'));
vm.runInNewContext('const GAMES=Object.create(null);\n'+registry.map(n=>source(n+'.js')).join('\n')+
  '\nCampaign.checkBook(BOOK,GAMES);',{BOOK:catalog});
const body=moduleNames.map(n=>source(n+'.js')).join('\n\n');
const js="(() => {\n'use strict';\nconst BOOK="+JSON.stringify(catalog)+";\nconst SCENES="+JSON.stringify(scenes)+";\n"+body+"\n})();";
new Function(js);
const html=source('shell.html').replace('/* STYLE */',()=>source('theme.css')+'\n'+source('center.css')+'\n'+source('warehouse.css')+'\n'+source('collection.css')).replace('/* SCRIPT */',()=>js.replaceAll('</script','<\\/script'))+'\n';
const dest=path.join(root,'index.html');
if(process.argv.includes('--check')){
  if(!fs.existsSync(dest)||html!==read('index.html')+'\n')throw new Error('Run node tools/build.mjs to refresh index.html');
}else fs.writeFileSync(dest,html,'utf8');
console.log('Ready: '+catalog.levels.length+' commissions, '+Buffer.byteLength(html)+' bytes.');
