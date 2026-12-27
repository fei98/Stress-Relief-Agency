// Validate the v2 campaign only. Identity, transport metadata and credentials live elsewhere.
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
        check(keys.length <= (array ? 720 : 64));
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

  // Rehydrate immutable geometry from trusted level definitions, never from user strings.
  function layout(saved, model, changing) {
    for (const [key, value] of Object.entries(model)) {
      if (key !== changing) same(saved[key], value);
    }
    return model;
  }

  function validateLine(saved, id) {
    const model = layout(saved, RouteKit.path(id));
    const {n, blocked, route, all, marks} = model;
    check(Array.isArray(saved.line) && saved.line.length > 0 && saved.line.length <= n * n);
    const line = distinct(saved.line.map(i => integer(i, 0, n * n - 1)));
    check(line[0] === route[0]);
    let mark = 0;
    line.forEach((cell, index) => {
      check(!blocked.includes(cell));
      if (marks.includes(cell)) check(marks[mark++] === cell);
      if (cell === route[route.length - 1]) {
        check(index === line.length - 1 && mark === marks.length);
        if (all) check(line.length + blocked.length === n * n);
      }
      if (index > 0) {
        const last = line[index - 1];
        check(Math.abs(cell % n - last % n) + Math.abs(Math.floor(cell / n) - Math.floor(last / n)) === 1);
      }
    });
    return {...model, line};
  }

  // Earlier v2 archives used smaller optical paths in three levels.
  const earlyMirrors = {
    20: [1, 16, 19, 9],
    28: [1, 21, 24, 14, 12],
    30: [1, 25, 29, 17, 15, 3]
  };
  function validateTurns(saved, id) {
    const model = RouteKit.turns(id);
    const early = earlyMirrors[id];
    if (early && saved.solution?.length === early.length && saved.solution[1]?.[0] === early[1]) {
      model.cells.fill(0);
      for (const cell of early) model.cells[cell] = 1;
      model.solution = early.map(cell => [cell, 1]);
    }
    layout(saved, model, 'cells');
    const cells = list(saved.cells, model.cells.length, (v, i) => {
      const allowed = [0, 1, 2, 3].some(q => RouteKit.rotate(model.kind, model.cells[i], q) === v);
      check(allowed);
      return v;
    });
    return {...model, cells};
  }

  function validateKnot(saved, id) {
    const b = layout(saved, MachineKit.knot(id), 'points');
    const points = list(saved.points, b.points.length, pair => list(pair, 2, coord => {
      const pin = (coord - .1) * 5;
      check(Math.abs(pin - Math.round(pin)) < 1e-7);
      return number(coord, .0999999, .9000001);
    }));
    distinct(points.map(([x, y]) => Math.round(x * 10) * 10 + Math.round(y * 10)));
    return {...b, points};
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

  const dyes = {
    12: [[[2, 4, 2], '共 8 格 · 从左到右 1 ∶ 2 ∶ 1']],
    22: [[[2, 3, 5], '共 10 格 · 从左到右 2 ∶ 3 ∶ 5'], [[5, 2, 4], '共 11 格 · 左比中多 3，右比中多 2']],
    27: [[[3, 6, 4], '共 13 格 · 中是左的两倍，右比左多 1']]
  };

  function board(saved, step, id, variant, solved) {
    record(saved);
    const [kind, option] = step.split('.');
    switch (kind) {
      case 'path': return validateLine(saved, id);
      case 'pipe':
      case 'mirror': return validateTurns(saved, id);
      case 'knot': return validateKnot(saved, id);
      case 'dial': {
        const b = layout(saved, MachineKit.dial(id));
        return {...b, values: list(saved.values, b.start.length, v => integer(v, 0, b.mod - 1))};
      }
      case 'balance': {
        const b = layout(saved, MachineKit.balance(id));
        const pos = list(saved.pos, b.weights.length, v => integer(v, -3, 3));
        return {...b, pos: distinct(pos, 0)};
      }
      case 'gear': {
        const b = layout(saved, MachineKit.gears(id));
        const fill = list(saved.fill, b.sizes.length, v => integer(v, -1, b.sizes.length - 1));
        return {...b, fill: distinct(fill, -1)};
      }
      case 'rub': {
        const bits = list(saved.bits, 720, v => integer(v, 0, 1));
        const cleared = bits.reduce((a, b) => a + b, 0);
        // At the automatic cleanup threshold the display counter is rounded to 720.
        check(saved.count === cleared || (saved.count === 720 && cleared >= 623));
        return {type: same(saved.type, option), bits, count: saved.count};
      }
      case 'sort': {
        const cards = same(saved.cards, variant % 2 ? [1, 3, 0, 2] : [3, 0, 1, 2]);
        const sent = list(saved.sent, 4, v => integer(v, 0, 1));
        return {cards, sent};
      }
      case 'slice': {
        const choices = id === 8 ? [[2, 5, 3], [4, 2, 4]] : [[6, 4, 2], [2, 6, 4]];
        const parts = same(saved.parts, choices[variant % 2]);
        const total = same(saved.total, parts.reduce((a, b) => a + b));
        check(Array.isArray(saved.cuts) && saved.cuts.length <= 2);
        const cuts = distinct(saved.cuts.slice());
        check(cuts.every(cut => cut === parts[0] || cut === parts[0] + parts[1]));
        return {parts, total, cuts};
      }
      case 'mosaic': {
        const cols = same(saved.cols, id === 11 ? 2 : 3);
        const rows = same(saved.rows, id >= 25 ? 3 : 2);
        const size = rows * cols;
        const tile = v => integer(v, 0, size - 1);
        const order = distinct(list(saved.order, size, tile));
        check(Array.isArray(saved.done) && saved.done.length <= size);
        return {cols, rows, order, done: distinct(saved.done.map(tile))};
      }
      case 'mix': {
        const [target, label] = dyes[id][option === '1' ? 1 : 0];
        return {goal: same(saved.goal, target.slice()), clue: same(saved.clue, label),
          v: list(saved.v, 3, x => integer(x, 0, 6))};
      }
      case 'shadow': {
        const target = id === 17 ? [[142,220],[509,259],[565,453]] : [[132,252],[514,277],[507,468],[597,397]];
        return {
          goal: same(saved.goal, target), needed: same(saved.needed, id === 17 ? .74 : .56),
          p: list(saved.p, target.length, point => list(point, 2, v => number(v, 0, 720))),
          lamp: unit(saved.lamp)
        };
      }
      case 'stars': {
        const field = validateBubbles(saved, 'bubbles', 6, 1.2);
        const done = same(saved.done, field.bubbles.length === 0);
        check(solved === done);
        // A restored pointer cannot resume its original touch session.
        return {...field, layout: same(saved.layout, variant % 2), done, activeId: null, events: [], _drag: null};
      }
      default: throw new Error('Unsupported campaign step');
    }
  }

  function parcel(raw, stage) {
    check(raw.v === 1 && raw.stage === stage);
    const cleared = list(raw.cleared, 3, bool);
    if (stage > 0) check(cleared[stage - 1]);
    const attempts = list(raw.attempts, 3, (a, i) => {
      if (a === null) return null;
      if (i === 2) return validateBubbles(a, 'list', 5, 1.2);
      const tapes = list(a.tapes, i + 1, t => ({band: bool(t.band), p: unit(t.p), drawn: unit(t.drawn)}));
      check(tapes.some(t => !t.band) && (i === 0 || tapes.some(t => t.band)));
      return {strokes: count(a.strokes), tapes};
    });
    check(attempts[stage]);
    const bests = list(raw.bests, 3, count);
    const variants = list(raw.variants, 3, v => integer(v, 0, 3));
    const routeBest = list(raw.routeBest, 3, (row, i) => list(row, i ? 4 : 0, count));
    return {v: 1, cleared, bests, stage, variants, attempts, routeBest};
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

  function embedded(data, id) {
    record(data);
    if (!own(data, 'raw')) return {};
    check(typeof data.raw === 'string' && data.raw.length < 75000);
    const raw = record(JSON.parse(data.raw));
    inspect(raw);
    const state = id === 15 ? consoleGame(raw) : parcel(raw, id - 1);
    return {raw: JSON.stringify(state), first: data.first == null ? null : bool(data.first),
      chain: integer(data.chain === undefined ? 0 : data.chain, 0, 5)};
  }

  // A saved transition resumes by awarding the next step immediately.
  // Verify it against the board instead of trusting a lone completion flag.
  function transitionIsReady(run, id, step) {
    const s = run.s;
    switch (step.split('.')[0]) {
      case 'box':
      case 'cross':
      case 'bubble': {
        const parcel = JSON.parse(run.embedded.raw);
        const pending = parcel.attempts[id - 1];
        return id === 3 ? pending.escaped === 5 : pending.tapes.every(t => t.p >= .985);
      }
      case 'console': {
        const c = JSON.parse(run.embedded.raw);
        return c.phase === 6 && c.finished && c.mini[0] === 6;
      }
      case 'rub': return s.count >= 623;
      case 'sort': return s.sent.every(Boolean);
      case 'slice': return s.cuts.length === 2;
      case 'mosaic': return s.done.length === s.order.length;
      case 'path': return s.line[s.line.length - 1] === s.route[s.route.length - 1];
      case 'pipe':
      case 'mirror': return RouteKit.trace(s).done;
      case 'balance': return s.pos.every(Boolean) && MachineKit.torque(s, s.pos) === 0;
      case 'gear': return MachineKit.mesh(s, s.fill).every(Boolean);
      case 'dial': return s.values.every((v, i) => s.goal[i] === v);
      case 'mix': return s.v.every((v, i) => s.goal[i] === v);
      case 'knot': return MachineKit.crossings(s.points, s.edges).length === 0;
      case 'shadow':
        return s.lamp === s.needed && s.p.every(([x,y], i) =>
          Math.hypot(x - s.goal[i][0], y - s.goal[i][1]) < 2);
      case 'stars': return s.done;
      default: return false;
    }
  }

  function metric(m) {
    const moves = count(m.moves);
    const out = {moves, errors: integer(m.errors, 0, moves), first: m.first === null ? null : bool(m.first),
      chain: integer(m.chain, 0, 6)};
    if (own(m, 'helped')) out.helped = bool(m.helped);
    return out;
  }

  function draft(d, id) {
    const steps = BOOK.levels[id - 1].steps;
    const k = integer(d.k, 0, steps.length - 1);
    const variant = count(d.variant);
    const solved = bool(d.solved);
    const frame = id <= 3 || id === 15;
    const out = {
      k, s: frame ? same(d.s, null) : board(d.s, steps[k], id, variant, solved),
      metrics: list(d.metrics, steps.length, metric), found: bool(d.found), assisted: bool(d.assisted),
      seal: bool(d.seal), time: time(d.time), variant, previous: integer(d.previous, 0, 5),
      embedded: frame ? embedded(d.embedded, id) : {}, finished: same(d.finished, false), solved
    };
    if (own(d, 'stepTimes')) out.stepTimes = list(d.stepTimes, steps.length, time);
    if (id === 15 && solved) {
      out.special = list(d.special, 5, bool);
      out.times = list(d.times, 7, time);
    }
    if (solved) check(transitionIsReady(out, id, steps[k]));
    return out;
  }

  function entry(e) {
    const result = {stars: list(e.stars, 5, bool), plays: count(e.plays), done: bool(e.done)};
    if (own(e, 'lastTime')) result.lastTime = time(e.lastTime);
    return result;
  }

  function parse(value) {
    inspect(record(value));
    check(value.v === 2);
    return {v: 2, chapter: integer(value.chapter, 0, BOOK.chapters.length - 1),
      last: integer(value.last, 1, BOOK.levels.length), sound: bool(value.sound),
      entries: levelMap(value.entries, entry), drafts: levelMap(value.drafts, draft)};
  }

  return {parse};
})();
