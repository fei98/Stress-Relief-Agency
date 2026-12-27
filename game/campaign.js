// A commission owns its steps, rewards and artwork. New stories append stable keys.
const Campaign = (() => {
  const stagesPerPage = 3;
  const embedded = {box:'parcel', console:'repair'};
  function ensure(test,message) {
    if (!test) throw new Error('Invalid campaign: '+message);
  }
  function checkBook(book,engines) {
    const levels=book.levels, chapters=book.chapters;
    ensure(book.edition==='workshop' && levels?.length && chapters?.length,'edition');
    const seen=new Set(), sequences=new Set(), focus=new Set();
    levels.forEach((level,i)=>{
      const {id,key,steps,goals,chapter,actions,souvenir}=level;
      ensure(id===i+1 && /^[a-z][a-z0-9-]*$/.test(key) && !seen.has(key),'stable key '+id);
      seen.add(key);
      ensure(Number.isInteger(chapter) && chapters[chapter] &&
        (i===0 ? chapter===0 : [chapter-1,chapter].includes(levels[i-1].chapter)),'chapter '+key);
      ensure(level.name && level.ask && level.reply && level.icon && level.tag && level.insight &&
        level.focus && !focus.has(level.focus),'missing or repeated focus '+key);
      focus.add(level.focus);
      ensure(steps.length && steps.every(name=>/^[a-z][a-z0-9]*$/.test(name)) &&
        !sequences.has(steps.join('/')),'repeated sequence '+key);
      sequences.add(steps.join('/'));
      ensure(steps.length===actions.length && (!level.pauses || level.pauses.length===steps.length),'action count '+key);
      if(steps.includes('console'))ensure(steps[0]==='console' && level.substeps?.length===7,'repair sequence '+key);
      if(level.extra)ensure(steps.indexOf(level.extra.start)>0 &&
        steps.indexOf(level.extra.end)>=steps.indexOf(level.extra.start),'revisit '+key);
      if(steps.includes('box'))ensure(Number.isInteger(level.minimum) && level.minimum>0 &&
        level.minimum<=Parcels.boxes.length,'warehouse '+key);
      ensure(steps.every((s,i)=>s!=='box'||i===0),'the parcel must open first');
      ensure(goals.length===5 && souvenir?.name && souvenir.icon && souvenir.note &&
        Number.isInteger(souvenir.goal) && goals[souvenir.goal],'souvenir '+key);
      if(level.batch){
        const {total,need,items,unit}=level.batch;
        ensure(Number.isInteger(total)&&Number.isInteger(need)&&need>=1&&need<total&&items.length&&unit&&
          steps.length===1&&level.artwork===steps[0]&&goals.every((g,n)=>g.badge===n),
          'collection data '+key);
      }
      for(const goal of goals) {
        ensure(goal.label && (level.batch ? Number.isInteger(goal.badge) : goal.flag ? steps[0]==='console' &&
          ['peel','precise','film','bright','photo'].includes(goal.flag) :
          goal.unassisted===true || (Number.isInteger(goal.step) && steps[goal.step] &&
            (goal.skill || goal.cleanBox || ['moves','chain','errors'].some(n=>Number.isInteger(goal[n]))))),'goal '+key);
      }
      if(level.artwork)ensure(level.artwork===steps[steps.length-1],'artwork '+key);
      if(!engines)return;
      for(const kind of steps) {
        if(embedded[kind])continue;
        ensure(Object.hasOwn(engines,kind) && ['init','draw','guide','down','validate']
          .every(fn=>typeof engines[kind][fn]==='function'), 'missing engine '+kind);
      }
      for(const goal of goals)if(goal.skill)ensure(goal.step===steps.length-1 &&
          typeof engines[steps[goal.step]][goal.skill]==='function','skill '+key);
      if(level.batch)ensure(['progress','badges','restart'].every(method=>typeof engines[steps[0]][method]==='function'),'collection handlers '+key);
      if(level.artwork)ensure(typeof engines[level.artwork].portrait==='function','missing portrait '+key);
    });
    return true;
  }
  checkBook(BOOK);
  const pages=[];
  for(const d of BOOK.levels) {
    let last=pages[pages.length-1];
    if(!last || last.chapter!==d.chapter || last.orders.length===stagesPerPage){
      last={chapter:d.chapter,orders:[]};
      pages.push(last);
    }
    last.orders.push(d);
  }
  const total=BOOK.levels.length;
  const totalStars=BOOK.levels.reduce((n,d)=>n+d.goals.length,0);
  const keys=BOOK.levels.map(d=>d.key);
  const pageOf=id=>pages.findIndex(p=>p.orders.some(d=>d.id===id));
  const level=id=>Number.isInteger(id) && id>=1 && id<=total ? BOOK.levels[id-1] : null;
  const collected=(data,id)=>!!data.entries[id]?.stars[level(id).souvenir.goal];
  const next=data=>BOOK.levels.find(d=>!data.entries[d.id]?.done)?.id || null;
  function canEnter(data,id) {
    const item=level(id);
    if(!item)return false;
    for(let n=1;n<id;n++)if(!data.entries[n]?.done)return false;
    return true;
  }
  function suggested(data) {
    if(data.drafts[data.last] && canEnter(data,data.last))return data.last;
    return next(data) || data.last;
  }
  function status(d,state){
    const engine=GAMES[d.steps[0]],parts=engine.progress(state);
    const done=parts.filter(Boolean).length;
    return {done,parts,ready:done>=d.batch.need&&(!engine.canDeliver||engine.canDeliver(state))}
  }
  function evaluate(d,run) {
    if(d.batch)return GAMES[d.artwork].badges(run.s);
    return d.goals.map(goal=>{
      if(goal.flag)return !!run.special?.[goal.flag];
      if(goal.unassisted)return !run.assisted;
      const m=run.metrics[goal.step];
      if(goal.cleanBox)return m.first===true;
      if(goal.skill)return !!GAMES[d.steps[goal.step]][goal.skill](run.s);
      return m.moves>0 && (goal.moves==null || m.moves<=goal.moves) &&
        (goal.errors==null || m.errors<=goal.errors) && (goal.chain==null || m.chain>=goal.chain);
    });
  }
  return {checkBook,embedded,pages,pageOf,level,total,totalStars,keys,next,suggested,canEnter,collected,status,evaluate};
})();
