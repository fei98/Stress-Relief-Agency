// Validate only the current workshop. Legacy saves stay in their own slots.
const SaveCheck = (() => {
  const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
  const unsafe = new Set(['__proto__', 'constructor', 'prototype']);
  const limit = 1024 * 1024;

  function check(condition) {
    if (!condition) throw new Error('Invalid campaign save');
  }

  function record(value) {
    check(value !== null && typeof value === 'object' && !Array.isArray(value));
    const proto = Object.getPrototypeOf(value);
    check(proto === null || Object.getPrototypeOf(proto) === null);
    return value;
  }

  // Bound nesting and work before interpreting either the outer or the embedded payload.
  function inspect(root) {
    let budget = limit;
    function chargeString(value) {
      // Count UTF-8 bytes, including JSON quoting, even when TextEncoder is unavailable.
      budget -= 2;
      for (const ch of value) {
        const code = ch.codePointAt(0);
        if (code < 32 || code === 34 || code === 92 || (code >= 0xd800 && code <= 0xdfff)) {
          budget -= JSON.stringify(ch).length - 2;
        } else if (code < 128) budget--;
        else if (code < 2048) budget -= 2;
        else budget -= code < 65536 ? 3 : 4;
      }
    }
    function visit(value, depth) {
      check(depth < 18 && budget >= 0);
      if (value === null || typeof value === 'boolean') {
        budget -= value === false ? 5 : 4;
      } else if (typeof value === 'number') {
        check(Number.isFinite(value));
        budget -= String(value).length;
      } else if (typeof value === 'string') {
        check(value.length < 75000 && !/[<>]/.test(value));
        chargeString(value);
      } else {
        const array = Array.isArray(value);
        if (!array) record(value);
        const keys = Reflect.ownKeys(value).filter(key => !array || key !== 'length');
        check(keys.length <= (array ? 720 : Math.max(64, Campaign.total)));
        if (array) check(value.length === keys.length);
        budget -= 2 + Math.max(0, keys.length - 1);
        for (const key of keys) {
          check(typeof key === 'string' && key.length <= 64 && !unsafe.has(key));
          const desc = Object.getOwnPropertyDescriptor(value, key);
          check(desc.enumerable && own(desc, 'value'));
          if (array) check(Number.isInteger(+key) && +key >= 0 && +key < value.length && key === String(+key));
          else {
            chargeString(key);
            budget--;
          }
          visit(desc.value, depth + 1);
        }
      }
      check(budget >= 0);
    }
    visit(root, 0);
  }

  function number(value, low = 0, high = Number.MAX_SAFE_INTEGER) {
    check(Number.isFinite(value) && low <= value && value <= high);
    return value;
  }
  function integer(value, low, high) {
    check(Number.isSafeInteger(value));
    return number(value, low, high);
  }
  function bool(value) {
    check(typeof value === 'boolean');
    return value;
  }
  const unit = value => number(value, 0, 1);
  const count = value => integer(value, 0, 1000000000);
  const time = value => number(value, 0, 10000000000);
  function list(values, size, parse) {
    check(Array.isArray(values) && values.length === size);
    return values.map((v, i) => parse(v, i));
  }
  function distinct(values, except) {
    const seen = values.filter(v => v !== except);
    check(new Set(seen).size === seen.length);
    return values;
  }
  function levelMap(table, parse) {
    const result = {};
    for (const [key, item] of Object.entries(record(table))) {
      const id = integer(Number(key), 1, BOOK.levels.length);
      check(String(id) === key && BOOK.levels[id - 1].id === id);
      result[key] = parse(record(item), id);
    }
    return result;
  }

  function same(value, expected) {
    if (Array.isArray(expected)) {
      list(value, expected.length, (v, i) => same(v, expected[i]));
    } else {
      check(value === expected);
    }
    return expected;
  }

  function validateBubbles(saved, field, total, height) {
    check(Array.isArray(saved[field]) && saved[field].length <= total);
    const bubbles = saved[field].map(b => ({
      id: integer(b.id, 0, total - 1), count: integer(b.count, 1, total),
      x: unit(b.x), y: number(b.y, 0, height), r: number(b.r, .036, .23)
    }));
    distinct(bubbles.map(b => b.id));
    const escaped = integer(saved.escaped, 0, total);
    check(bubbles.reduce((n, b) => n + b.count, escaped) === total);
    return {[field]: bubbles, escaped, merges: integer(saved.merges, 0, total - 1), strokes: count(saved.strokes)};
  }

  function consoleGame(raw) {
    check(!own(raw, 'v'));
    const phase = integer(raw.phase, 0, 6);
    const variation = integer(raw.variation, 0, 3);
    const flags = {};
    for (const k of ['photo', 'precise', 'peel', 'film', 'bright']) flags[k] = bool(raw.flags[k]);
    const masks = phase === 1 ? list(raw.masks, 2, (v, i) => {
      check(typeof v === 'string' && v.length === [1416, 102][i] && /^[01]+$/.test(v));
      return v;
    }) : same(raw.masks, null);
    // Earlier stages are not reconstructed when loading directly into a later phase.
    const tapes = list(raw.tapes, phase > 0 && !raw.tapes.length ? 0 : 2, pair => list(pair, 2, unit));
    const partStatus = list(raw.partStatus, phase === 3 || raw.partStatus.length ? 3 : 0, v => integer(v, 0, 3));
    if (phase === 3) {
      const intact = [1, 2, 0][variation % 3];
      check(partStatus.every((v, i) => (v === 3) === (i === intact)));
    }
    const fitted = list(raw.fitted, phase === 4 || raw.fitted.length ? 3 : 0, bool);
    if (fitted[2]) check(fitted[0] && fitted[1]);
    const mini = list(raw.mini, 3, (v, i) => {
      if (i === 0) return integer(v, 0, 6);
      if (i === 1) return count(v);
      return unit(v);
    });
    return {
      phase, variation, flags, tool: integer(raw.tool, 0, 1), strokes: count(raw.strokes),
      partStatus, fitted, filmLay: unit(raw.filmLay), powerOn: bool(raw.powerOn),
      powerSlide: unit(raw.powerSlide), finished: bool(raw.finished), stepTimes: list(raw.stepTimes, 7, time),
      tapes, masks, screws: list(raw.screws, 4, unit),
      film: validateBubbles(raw.film, 'bubbles', 5, 300 / 512), mini
    };
  }

  function metric(m) {
    const moves = count(m.moves);
    const out = {moves, errors: integer(m.errors, 0, moves), first: m.first === null ? null : bool(m.first),
      chain: integer(m.chain, 0, 6)};
    if (own(m, 'helped')) out.helped = bool(m.helped);
    return out;
  }


  function embedded(data,kind,crate) {
    record(data);
    if(!own(data,'raw'))return {};
    check(typeof data.raw==='string' && data.raw.length<75000);
    const raw=record(JSON.parse(data.raw));
    inspect(raw);
    const value=kind==='console'?consoleGame(raw):Parcels.validate(raw,crate);
    return {raw:JSON.stringify(value),first:data.first==null?null:bool(data.first),chain:0};
  }

  function works(data, level, before) {
    if(!data)return {};
    const out={};
    for(const key of Object.keys(record(data))) {
      const index=level.steps.indexOf(key);
      check(['jam','jelly','contacts','buttons'].includes(key) && index>=0 && index<before);
      out[key]=GAMES[key].validate(record(data[key]),true);
    }
    return out;
  }

  // Keep a partially drawn v0.2 tart at its original working surface. New recipes
  // can be added to that artwork after delivery without repainting the tart.
  function upgrade(d,level) {
    const stages={unpack:3,'lemon-tart':3,handheld:1};
    const oldSize=stages[level.key];
    if(!oldSize)return d;
    const copy={...d,metrics:list(d.metrics,oldSize,metric),stepTimes:list(d.stepTimes,oldSize,time)};
    integer(copy.k,0,oldSize-1);
    const blank=()=>({moves:0,errors:0,first:null,chain:0});
    if(level.key==='unpack') {
      copy.crate=copy.k===0?0:-1;
      if(copy.k>0){
        copy.imported=true;
        copy.metrics[0].first=copy.metrics[0].moves===5;
      }
    }
    if(level.key==='lemon-tart') {
      copy.metrics.splice(2,0,blank(),blank());copy.stepTimes.splice(2,0,0,0);
      if(copy.k===2){copy.k=4;copy.imported=true}
    }
    if(level.key==='handheld') {
      for(let i=1;i<level.steps.length;i++){copy.metrics.push(blank());copy.stepTimes.push(0)}
    }
    return copy;
  }

  function draft(input,id,legacy,entries,stock) {
    const level=Campaign.level(id),{steps}=level;
    const d=legacy?upgrade(input,level):input;
    const k=integer(d.k,0,steps.length-1),kind=steps[k];
    const solved=bool(d.solved),frame=!!Campaign.embedded[kind];
    const metrics=list(d.metrics,steps.length,metric);
    const extra=d.extra===true;
    const start=extra?steps.indexOf(level.extra?.start):0;
    if(extra)check(entries[id]?.done && (level.key!=='lemon-tart'||entries[id].art) && start>0 && k>=start && k<=steps.indexOf(level.extra.end));
    const imported=d.imported===true;
    if(imported)check(!extra&&((level.key==='unpack'&&k>0)||(level.key==='lemon-tart'&&kind==='frost')));
    check(metrics.slice(start,k).every((m,i)=>m.moves>0 ||
      (imported && ['jam','jelly'].includes(steps[start+i]))));
    check(metrics.slice(k+1).every(m=>!m.moves&&!m.errors&&!m.chain));
    const crate=kind==='box'?integer(d.crate??0,-1,Parcels.boxes.length-1):-1;
    const out={
      k, s: frame?same(d.s,null):GAMES[kind].validate(record(d.s),solved),
      metrics,assisted:bool(d.assisted),time:time(d.time),variant:count(d.variant),
      stepTimes:list(d.stepTimes,steps.length,time),embedded:frame?embedded(d.embedded,kind,crate):{},
      solved,finished:same(d.finished,false),work:works(d.work,level,k)
    };
    if(level.batch&&solved)check(Campaign.status(level,out.s).ready);
    if(extra)out.extra=true;
    if(imported)out.imported=true;
    if(kind==='box') {
      out.crate=crate;
      if(crate<0)check(!out.embedded.raw&&!solved);
      if(out.embedded.raw) {
        const raw=JSON.parse(out.embedded.raw);
        if(solved)check(raw.cleared);
        if(!stock[crate]?.cleared)stock[crate]=raw;
      }else check(!solved);
    }
    if(level.key==='unpack' && k>0 && !imported)check(stock.filter(a=>a?.cleared).length>=level.minimum);
    if(kind==='console' && solved){
      const raw=JSON.parse(out.embedded.raw);
      check(raw.phase===6 && raw.finished && raw.mini[0]===6);
      out.metrics[0].moves=Math.max(1,out.metrics[0].moves);
      out.special=raw.flags;
      out.times=raw.stepTimes;
    }
    if(steps[0]==='console' && k>0 && !extra){
      out.special={};record(d.special);
      for(const g of level.goals)out.special[g.flag]=bool(d.special[g.flag]);
      out.times=list(d.times,level.substeps.length,time);
    }
    for(let index=start;index<k;index++){
      const key=steps[index];
      if(['jam','jelly','contacts','buttons'].includes(key)&&!imported)check(own(out.work,key))
    }
    return out;
  }

  function entry(e,id) {
    check(e.done===true && count(e.plays)>0);
    const level=Campaign.level(id);
    const result={stars:list(e.stars,level.goals.length,bool),plays:e.plays,done:true};
    if(own(e,'lastTime'))result.lastTime=time(e.lastTime);
    if(level.batch)check(own(e,'art'));
    if(own(e,'art')){
      check(!!level.artwork);
      result.art=GAMES[level.artwork].validate(record(e.art),true);
      if(level.batch)check(Campaign.status(level,result.art).ready);
    }
    if(own(e,'work'))result.work=works(e.work,level,level.steps.length);
    return result;
  }

  function parse(value) {
    inspect(record(value));
    check((value.v===3 || value.v===4) && Array.isArray(value.keys) && value.keys.length>0 && value.keys.length<=Campaign.total);
    check(value.keys.every((name,i)=>name===Campaign.keys[i]));
    const stock=value.v===3?Array(Parcels.boxes.length).fill(null):
      list(value.stock,Parcels.boxes.length,(box,i)=>box===null?null:Parcels.validate(box,i));
    const entries=levelMap(value.entries,entry);
    const result={v:4,keys:Campaign.keys.slice(),chapter:integer(value.chapter,0,Campaign.pages.length-1),
      last:integer(value.last,1,value.keys.length),sound:bool(value.sound),stock,entries,
      drafts:levelMap(value.drafts,(d,id)=>draft(d,id,value.v===3,entries,stock))};
    // A valid save has a contiguous completed prefix, followed by at most one new order.
    for(const id of Object.keys(result.entries).concat(Object.keys(result.drafts))) {
      check(+id<=value.keys.length && Campaign.canEnter(result,+id));
    }
    check(Campaign.canEnter(result,result.last));
    if(value.keys.length<Campaign.total&&Campaign.next(result)===value.keys.length+1&&!result.drafts[result.last]){
      result.chapter=Campaign.pageOf(value.keys.length+1);
    }
    return result;
  }

  return {parse};
})();
