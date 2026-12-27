// Original thumbnail drawings, also used as small stamps on the final page.
function studioMark(g,k){
  const metal='#93542a',body='#47806f',teal='#225445',cream='#fff6db',amber='#ffbf33';
  const spin=(x,y,angle,fn)=>turn(g,x,y,1,angle,fn);
  switch(k){
    case '雨船':
      sail(g,0,1,.86);for(const dx of [-23,0,23])ring(g,dx,25,14,'#36898d',5,.25,2.89);
      for(const x of [-33,-20])oval(g,x,-24,3,10,'#6097a1',.45);break;
    case '皂印':
      box(g,-39,-39,78,84,18,'#c85b43');box(g,-39,-45,78,82,18,'#f69271');
      box(g,-30,-37,60,66,13,null,'#ffdeb1',3);
      spin(0,0,0,()=>{g.scale(.52,.52);emblem(g,'贝壳',0,-8)});break;
    case '金叶':
      g.rotate(.69);oval(g,0,-5,30,43,lin(g,-24,-10,30,41,'#a3591f','#edaf2e','#f9c441','#c17518'));
      poly(g,[[0,-42],[0,50]],'#874524',4);for(let j=-1;j<=1;j++)for(let x of [-1,1])poly(g,[[0,j*18+8],[21*x,j*18-9]],'#fff0a2',2.6);
      break;
    case '鱼牌':
      ring(g,-39,-11,12,metal,4);fish(g,9,4,.84,'#d89036');ring(g,0,0,39,'#ac6828',2.5,.9,2.1);break;
    case '星灯罩':
      poly(g,[[-27,-39],[27,-39],[43,20],[-43,20]],'#b25f36');
      poly(g,[[-17,-37],[15,-37],[25,19],[-25,19]],'#e68f43');
      star(g,1,-10,20,'#ffe994');box(g,-4,20,8,20,2,teal);box(g,-25,38,50,9,4,metal);break;
    case '螺印':
      dot(g,0,0,44,'#347b73');ring(g,0,0,37,'#f7d782',3);
      poly(g,Array.from({length:81},(_,j)=>[cos(j*.19)*j*.36,sin(j*.19)*j*.36]),'#ffdfab',5);break;
    case '航星':
      dot(g,0,0,45,'#20504b');ring(g,0,0,42,'#edbc58',4);
      star(g,0,0,37,'#fff2bb',8);star(g,0,0,32,'#d99434',4);star(g,0,0,16,'#fff0a2',4);break;
    case '窗':
      box(g,-44,-46,88,89,9,body);
      for(const x of [-37,3])for(const y of [-39,1]){
        box(g,x,y,34,36,3,lin(g,0,y,0,y+35,'#70d4e8','#daffef'));
        poly(g,[[x+4,y+20],[x+21,y+4]],'#fff9e1bf',3)
      }
      box(g,-50,41,100,9,4,'#aa5b26');bloom(g,24,17,15,'#fa7f3d');box(g,12,27,24,14,3,'#c35830');break;
    case '皂花':
      oval(g,-26,23,28,13,body,.55);oval(g,27,20,26,14,teal,-.7);
      for(let i=0;i<10;i++)spin(0,-2,i*2.41,()=>{
        const r=40-i*2.6;
        oval(g,0,-r*.4,r*.68,r*.7,i%2?'#d76347':'#e47753');
        ring(g,0,-r*.4,r*.65,'#ffd091',3,3.6,6.2)
      });
      dot(g,0,-5,8,amber);break;
    case '风铃':
      poly(g,[[0,-51],[0,-29]],teal,3);box(g,-41,-31,82,13,6,metal);
      for(let i=0;i<3;i++){
        const x=(i-1)*29;
        poly(g,[[x,-22],[x,39-i*6]],metal,2);
        box(g,x-8,-11,16,36+(i%2)*16,7,['#468c88','#e88535','#338a6b'][i]);
        poly(g,[[x-3,-5],[x-3,14]],'#fff2a4',2);
        dot(g,x,39-i*6,6,'#be6e2b')
      }
      break;
    case '毛线':
      for(let n of [-1,1])poly(g,[[n*42,-43],[-n*35,37]],metal,5);
      dot(g,0,5,42,'#c45335');
      g.save();g.beginPath();g.arc(0,5,42,0,TAU);g.clip();
      for(let j=-4;j<7;j++)poly(g,[[-47,3+j*9],[41,-22+j*9]],'#ff9a5a',6);
      for(let j=-3;j<2;j++){
        g.beginPath();g.moveTo(-40,j*8);g.quadraticCurveTo(-14,j*9+43,48,45+j*7);
        g.lineWidth=9;g.strokeStyle='#b43e2e';g.stroke();g.lineWidth=5;g.strokeStyle='#ee6c41';g.stroke()
      }
      g.restore();break;
    case '蜡烛':
      for(let [x,y,c] of [[-22,4,'#4a9f94'],[13,-11,'#de6332']]){
        box(g,x-18,y,36,45-y,6,c);oval(g,x,y,18,6,'#ffe1ac');
        poly(g,[[x,y],[x,y-11]],metal,2);
        oval(g,x,y-21,10,18,'#ff9c1e',.17);oval(g,x,y-16,5,11,'#fff8bf')
      }
      break;
    case '陶罐':
      g.beginPath();g.moveTo(-24,-41);g.bezierCurveTo(-9,2,-67,-15,-30,43);
      g.lineTo(30,43);g.bezierCurveTo(71,-14,8,2,24,-41);g.closePath();
      g.fillStyle=lin(g,-40,0,40,0,'#1d453e','#8bc7a0','#3f907f','#20463b');g.fill();
      box(g,-28,-46,56,10,4,metal);oval(g,0,-44,24,4,'#552e27');
      poly(g,[[-33,4],[32,4]],amber,4);poly(g,[[-37,14],[38,14]],cream,3);
      star(g,0,28,10,amber,4);break;
    case '彩玻灯':
      ring(g,0,-37,14,metal,6);box(g,-34,-26,68,65,5,'#713927');
      box(g,-28,-20,56,52,1,'#2a9690');
      poly(g,[[0,-20],[27,9],[0,32],[-27,8]],'#ffb932');
      poly(g,[[0,-20],[27,9],[0,32],[-27,8]],metal,3,true);star(g,0,6,14,'#fffadd',6);
      box(g,-43,35,86,10,5,metal);poly(g,[[-45,-21],[-18,-36],[18,-36],[45,-21]],'#b66129');break;
  }
}

function endpaper(level){
  const total=BOOK.levels.filter(d=>recordFor(d.id).done).length;
  const count=BOOK.levels.filter(d=>Campaign.collected(db,d.id)).length;
  const sheet=document.createElement('button');
  sheet.className='endpaper';sheet.type='button';
  sheet.innerHTML='<small>沿途印记</small><span class="sealTrail">'+BOOK.levels.map(d=>{
    const found=Campaign.collected(db,d.id);
    return '<img class="'+(found?'collected':'')+'" alt="" src="'+pic(d.souvenir.icon)+'">'
  }).join('')+'</span><span>纪念物 '+count+' / '+Campaign.total+'　·　查看纪念册 '+icon('right')+'</span>';
  sheet.onclick=()=>shelf(true);
  sheet.setAttribute('aria-label','打开纪念册，已完成 '+total+' 份委托，已收集 '+count+' 件纪念物');
  $('orders').append(sheet)
}

function gallery(art){
  if(!art.length)return '';
  return '<div class="galleryHeading">手作留影 <small>点作品可以放大</small></div><div class="gallery">'+art.map(d=>
    '<button class="workPhoto" data-view="'+d.id+'"><canvas data-art="'+d.id+'"></canvas><span>'+zero(d.id)+' · '+d.name+'</span></button>'
  ).join('')+'</div>'
}
function visitArt(id){
  const d=Campaign.level(id);
  if(!d?.artwork || !recordFor(id).art || !Campaign.canEnter(db,id))return;
  const state=recordFor(id).art;
  const line=d.batch?'已完成 '+Campaign.status(d,state).done+' / '+d.batch.total+' '+d.batch.unit:'最近一次作品';
  screen='art';
  popDialog(d.name,'我的纪念册 · '+line,'<figure class="artPrint"><canvas data-art="'+id+'"></canvas></figure>'+
    actions(btn('返回纪念册','close','pale'),'<button class="yellow" data-order="'+id+'">再去看看</button>'));
  drawArtwork(d)
}
