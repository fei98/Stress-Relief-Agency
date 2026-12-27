// Shared by the campaign, the isolated WebGL scene and backup validation.
const Parcels=(()=>{
  const boxes=[
    {
      name:'调理盆',count:5,
      guide:'横封压在中缝上。两侧的金黄拉片朝向不同，先看清箭头。',
      answer:'先从左右两侧顺着黄耳揭完四条横封，先后不限。再抓住下方的拉片，一直向上撕开中缝。'
    },
    {
      name:'木擀面杖',count:3,
      guide:'这只长箱的两道护条从相反的端头起手。沿着箱身长拉，遇到粘得紧的地方继续用力。',
      answer:'先从两端的黄色拉片往相反的方向抽掉两侧长胶。再沿箱子中间的长缝，顺黄色箭头一直拉到另一头。'
    },
    {
      name:'烤盘',count:4,
      guide:'扁箱上的四道宽封条互相独立。从任意一个黄色拉片开始，顺着箭头拉向另一侧。',
      answer:'按从上到下的顺序逐行揭开即可。哪边有拉片，就从哪边按住向对面拉。也可以先揭完同一侧的两条。'
    },
    {
      name:'咖啡杯',count:3,
      guide:'先找交叉处花纹连续、没有被盖住的斜带。顺着它对角拉，不要直上直下地撕。',
      answer:'先顺最上面的花纹护带斜拉到对面的角，再揭下面那条斜胶。最后从箱子中间的黄耳直拉到底。'
    },
    {
      name:'餐具',count:5,
      guide:'上一段胶尾藏着下一段的黄耳。顺着折角一段段拆，每到一角就松手换方向。',
      answer:'从唯一露出的黄色拉片开始。先横拉，然后下拉，再反向横拉，再下拉，最后横拉到底。每个转角都要重新抓住黄耳。'
    },
    {
      name:'曲奇',count:5,
      guide:'外层是两条印花礼带，下面还藏着一层封箱纸。每拆一层，都能找到新的起手点。',
      answer:'先横拉上层礼带，再竖拉另一条。等包装纸展开，揭掉内盒的两条短横封，再顺中缝上的黄耳一直拉到底。'
    }
  ].map(Object.freeze);
  function check(condition) {
    if(!condition)throw new Error('Invalid parcel save');
  }
  // Coordinates are on the lid, measured from its center; +y points away
  // from the camera. Each first point is the free tab, not the peel root.
  function layout(crate,variation=0,wide=0){
    check(Number.isInteger(crate) && crate>=0 && crate<boxes.length);
    check(Number.isInteger(variation) && variation>=0 && variation<4);
    check(Number.isFinite(wide) && wide>=0 && wide<=1);
    const [width,half,height,yaw,pitch]=[
      [1.58+.38*wide,2.09,1.12,.115+.09*wide,1.06-.128*wide],
      [1.04+.16*wide,2.64,.79,-.103-.052*wide,1.18-.11*wide],
      [2.45,1.68,.42,.086+.053*wide,1.18-.13*wide],
      [1.89,1.94,1.61,-.126-.073*wide,1.069-.087*wide],
      [1.39+.08*wide,2.37,.74,.097+.07*wide,1.22-.15*wide],
      [1.94,2.02,.94,-.12-.038*wide,1.14-.093*wide]
    ][crate];
    const side=variation%2?-1:1,up=variation>=2?-1:1;
    const seals=[];
    function strip(ax,ay,bx,by,r,extras={}){
      seals.push({from:[ax,ay],to:[bx,by],r,ink:false,wait:[],...extras});
    }
    const w=width,h=half;
    if(crate===0){
      strip(0,-h-.098,0,h-.095,.303,{wait:[4,3,2,1]});
      const braces=[[1.41,1,.220,-.068,.99],[.46,-1,.244,.081,.79],
        [-.47,1,.185,.025,.73],[-1.34,-1,.254,-.065,.99]];
      for(const [y,sign,r,skew,span] of braces){
        const run=(variation>=2?1.69-span:span)*w;
        const dx=side*sign*Math.cos(skew*side),dy=side*sign*Math.sin(skew*side);
        strip((-run+.028)*dx,y+(-run+.028)*dy,(run-.09)*dx,y+(run-.09)*dy,r);
      }
    }else if(crate===1){
      strip(0,(-h+.08)*up,0,(h-.14)*up,.226,{wait:[1,2],hidden:true});
      for(const sign of [-1,1]){
        strip(.68*sign,sign*side*(h-.23),.29*sign,-sign*side*(h-.12),.204);
      }
    }else if(crate===2){
      for(let i=0;i<4;i++){
        const sign=(i%2?-1:1)*side,y=(1.5-i)*.815;
        const trim=(i+(variation>=2?1:0))%2?.27:0;
        strip((-w+.17+trim)*sign,y,(w-.11-trim)*sign,y,.259+(i%2)*.027);
      }
    }else if(crate===3){
      strip(0,(-h+.11)*up,0,(h-.08)*up,.244,{wait:[2,1]});
      strip(-1.51*side,-1.52*up,1.63*side,1.64*up,.257,{wait:[2]});
      strip(-1.51*side,1.52*up,1.63*side,-1.64*up,.265,{ink:true});
    }else if(crate===4){
      const x=(w-.34)*side,top=1.91,mid=variation>=2?.25:-.10;
      const points=[[-x,top],[x,top],[x,mid],[-x,mid],[-x,-top],[x,-top]];
      for(let i=0;i<5;i++)strip(...points[i],...points[i+1],.234,
        {hidden:i>0,wait:i?[i-1]:[]});
    }else{
      strip(0,(-h+.1)*up,0,(h-.1)*up,.25,{wait:[1,2]});
      strip(-1.63*side,.83,1.50*side,.83,.25);
      strip(1.63*side,-.83,-1.50*side,-.83,.25);
      strip(0,(-h+.14)*up,0,(h-.11)*up,.27,{ink:true,wait:[4]});
      strip((-w+.12)*side,.02,(w-.11)*side,.02,.286,{ink:true});
    }
    return {width,half,height,yaw,pitch,seals,
      order:[[1,2,3,4,0],[1,2,0],[0,1,2,3],[2,1,0],[0,1,2,3,4],[4,3,1,2,0]][crate]};
  }
  function validate(raw,crate=0){
    check(Number.isInteger(crate) && crate>=0 && crate<boxes.length);
    check(raw && typeof raw==='object' && !Array.isArray(raw));
    const legacy=raw.v===2 && crate===0;
    const fields=['v','variation','strokes','cleared','tapes'];
    if(!legacy)fields.push('crate');
    check(Object.keys(raw).length===fields.length &&
      fields.every(key=>Object.prototype.hasOwnProperty.call(raw,key)));
    check(legacy || (raw.v===3 && raw.crate===crate));
    const {variation,strokes,cleared}=raw;
    check(Number.isInteger(variation) && variation>=0 && variation<4);
    check(Number.isInteger(strokes) && strokes>=0 && strokes<=1000000000);
    check(typeof cleared==='boolean');
    check(Array.isArray(raw.tapes) && raw.tapes.length===boxes[crate].count);
    const tapes=Array.from(raw.tapes,pair=>{
      check(Array.isArray(pair) && pair.length===2);
      const [p,pulled]=pair;
      check(Number.isFinite(p) && Number.isFinite(pulled) && p>=0 && p<=pulled && pulled<=1);
      return [p,pulled];
    });
    if(cleared)check(strokes>=tapes.length && tapes.every(([p])=>p>=.985));
    if(crate!==0){
      const {seals}=layout(crate,variation);
      for(const [i,[p,pulled]] of tapes.entries()){
        if(pulled===0)continue;
        if(seals[i].hidden)check(seals[i].wait.every(j=>tapes[j][0]>=.985));
        if(crate===5 && i<3)check(tapes[3][0]>=.985 && tapes[4][0]>=.985);
        if(p>=.985)check(seals[i].wait.every(j=>tapes[j][0]>=.49));
      }
    }
    return {v:raw.v,...(legacy?{}:{crate}),variation,strokes,cleared,tapes};
  }
  return Object.freeze({boxes:Object.freeze(boxes),layout,validate});
})();
