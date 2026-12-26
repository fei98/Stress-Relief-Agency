// Assemble a deterministic, dependency-free page for both file:// and HTTP.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n').trimEnd();
const source=f=>read('game/'+f);
const catalog=JSON.parse(source('levels.json'));
if(catalog.levels.length!==30||catalog.levels.some((v,i)=>v.id!==i+1||v.goals.length!==5))throw Error('Invalid level catalog');
function edit(str,from,to){
  if(!str.includes(from))throw Error('Missing embedded scene hook: '+from);
  return str.replace(from,()=>to)
}
function embedded(consoleMode){
  let s=read('demo/'+(consoleMode?'childhood':'parcel-trio')+'.html');
  const bridge=`
    const bootConfig=__AGENCY_SCENE_BOOT__;
    let firstTouch=bootConfig.first??null,chain=bootConfig.chain||0;
    function sendToBook(data){parent.postMessage({channel:'sra-v2',id:bootConfig.id,...data},'*')}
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
  `;
  s=s.replaceAll('localStorage.','slot.');
  s=edit(s,'</style>','header{display:none!important}#reward,#result{display:none!important}footer{bottom:max(10px,env(safe-area-inset-bottom))!important}'+
    (consoleMode?'header{display:block!important;height:29px;top:3px;left:0;right:0;padding:0}header nav,.brand,#storyTitle{display:none!important}#job{width:100%;top:0;max-width:300px}#steps{max-width:210px}#titleLine{gap:7px}#titleLine b{font-size:14px}':'')+'</style>');
  if(consoleMode){
    s=edit(s,'\nrestore();',bridge+`
      if(bootConfig.raw)restore();else startJob(bootConfig.variant%4);
      if(finished)sendToBook({finished:true,flags,times:stepTimes});
      if(bootConfig.sound)el('sound').click();
      requestAnimationFrame(()=>requestAnimationFrame(()=>sendToBook({ready:true})));
    `);
    s=edit(s,'renderUI();layoutDevice();saveState()','renderUI();layoutDevice();saveState();sendToBook({finished:true,flags,times:stepTimes})');
  }else{
    s=edit(s,'function startTape(t,x,y){',`function startTape(t,x,y){
      if(firstTouch===null)firstTouch=stage===0?hypot(x-t.handle[0],y-t.handle[1])<=max(31,scale*.50):t.onTop;`);
    s=edit(s,'for(const e of film.drain()){','for(const e of film.drain()){chain=max(chain,e.count);');
    s=edit(s,'  cleared[stage]=true;','  cleared[stage]=true;sendToBook({finished:true,quality:stage===2?chain>=3:firstTouch,strokes:count});');
    s=edit(s,'loadSave();beginStage(savedStage);',bridge+`
      if(bootConfig.raw)loadSave();
      else {savedStage=bootConfig.id-1;variants[savedStage]=savedStage===0?0:bootConfig.variant%4;
        for(let i=0;i<savedStage;i++)cleared[i]=true}
      beginStage(savedStage);
      if(revealed)sendToBook({finished:true,quality:stage===2?chain>=3:firstTouch,strokes:stage===2?film.strokes:strokes});
      if(bootConfig.sound)el('sound').click();
      requestAnimationFrame(()=>requestAnimationFrame(()=>sendToBook({ready:true})));
    `);
    s=edit(s,"if(e.code==='KeyA'){if(!e.repeat)el('albumButton').click();return}","if(e.code==='KeyA')return;");
    s=edit(s,"if(revealed&&e.code==='Enter'){if(!e.repeat)again();return}","if(revealed&&e.code==='Enter')return;");
    s=edit(s,"if(e.code==='KeyR'){if(!e.repeat)beginStage(stage,'restart');return}","if(e.code==='KeyR'){if(!e.repeat){firstTouch=null;chain=0;beginStage(stage,'restart')}return}");
  }
  new Function(s.split('<script>')[1].split('</script>')[0]);
  return s
}
const scenes={parcel:embedded(false),repair:embedded(true)};
const moduleNames=['paint','landscape','routes','machines','tactile','navigation','workshop','theatre','book','controller'];
const body=moduleNames.map(n=>source(n+'.js')).join('\n\n');
const js="(() => {\n'use strict';\nconst BOOK="+JSON.stringify(catalog)+";\nconst SCENES="+JSON.stringify(scenes)+";\n"+body+"\n})();";
new Function(js);
const html=source('shell.html').replace('/* STYLE */',()=>source('theme.css')).replace('/* SCRIPT */',()=>js.replaceAll('</script','<\\/script'))+'\n';
const dest=path.join(root,'index.html');
if(process.argv.includes('--check')){
  if(!fs.existsSync(dest)||html!==read('index.html')+'\n')throw new Error('Run node tools/build.mjs to refresh index.html');
}else fs.writeFileSync(dest,html,'utf8');
console.log('Ready: 30 commissions, '+Buffer.byteLength(html)+' bytes.');
