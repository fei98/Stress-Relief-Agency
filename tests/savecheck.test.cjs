// The archived v2 catalog is kept for regression tests and backup compatibility.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = name => fs.readFileSync(path.join(__dirname, '..', 'game', name), 'utf8');
const catalog = JSON.parse(source('levels.v2.json'));
const core = ['routes', 'machines', 'savecheck.v2'].map(name => source(name + '.js')).join('\n');
const validator = vm.runInNewContext(core + '\nSaveCheck', {BOOK: catalog});
const parse = value => structuredClone(validator.parse(value));
const empty = () => ({v: 2, chapter: 0, last: 1, sound: false, entries: {}, drafts: {}});
const metrics = () => ({moves: 0, errors: 0, first: null, chain: 0});

// Exercise the actual level initializers, independently of browser rendering.
const initializers = ['tactile', 'navigation', 'workshop', 'theatre']
  .map(name => source(name + '.js')).join('\n');
const runtime = vm.runInNewContext(core + '\n' + initializers + '\n;({GAMES, R})', {
  BOOK: catalog,
  R: {variant: 0},
  surface: () => null,
  rngFrom: () => () => .31,
  floor: Math.floor
});

function sample(level, k = 0, variant = 0) {
  const archive = empty();
  runtime.R.variant = variant;
  const steps = catalog.levels[level - 1].steps;
  const key = steps[k];
  const engine = runtime.GAMES[key.split('.')[0]];
  archive.last = level;
  archive.drafts[level] = {
    k, s: engine ? structuredClone(engine.init(level, key)) : null,
    metrics: steps.map(metrics), found: false, assisted: false, seal: false, time: 1.8, variant,
    previous: 0, embedded: {}, finished: false, solved: false
  };
  return archive;
}

test('all campaign stages and replay variants can resume before the first gesture', () => {
  for (const level of catalog.levels) {
    for (let k = 0; k < level.steps.length; k++) {
      for (const variant of [0, 1, 2, 3]) {
        const value = sample(level.id, k, variant);
        assert.deepEqual(parse(value), value, 'Level ' + level.id + ' / ' + k + ' / ' + variant);
      }
    }
  }
});

test('the v2 core is copied deeply without copying unrelated profile or session data', () => {
  const before = sample(5, 1);
  before.entries[2] = {done: true, plays: 1, lastTime: 32.6, stars: [false, true, false, true, true]};
  before.drafts[5].s.line = [0, 4, 5];
  before.drafts[5].metrics[1].helped = true;
  before.drafts[5].stepTimes = [.2, 1.6];
  const copied = parse({...before, profile: {name: 'extra'}, session: 'ignored'});
  assert.deepEqual(copied, before);
  copied.entries[2].stars[1] = false;
  copied.drafts[5].s.line.pop();
  assert.equal(before.entries[2].stars[1], true);
  assert.deepEqual(before.drafts[5].s.line, [0, 4, 5]);
});

test('invalid versions, scores, oversized data, inherited fields and unsafe keys are rejected', () => {
  const draft = sample(6).drafts[6];
  const bad = [
    null, [], '<html>', {...empty(), v: 3}, {...empty(), last: 0},
    {...empty(), chapter: -1}, {...empty(), entries: {'00': {}}},
    {...empty(), entries: {1: {stars: [1, 1, 1, 1, 1], plays: 1, done: true}}},
    {...empty(), drafts: {6: {...draft, time: Infinity}}},
    {...empty(), drafts: {6: {...draft, k: 99}}},
    {...empty(), drafts: {6: {...draft, metrics: []}}},
    {...empty(), drafts: {6: {...draft, assisted: 1}}},
    {...empty(), addition: ' '.repeat(75000)}, {...empty(), addition: new Array(721).fill(0)},
    {...empty(), addition: Array(30).fill('x'.repeat(74000))},
    {...empty(), addition: Array(6).fill('星'.repeat(74000))},
    {...empty(), addition: JSON.parse('{"__proto__":{"injected":true}}')},
    {...empty(), addition: {constructor: {prototype: {injected: true}}}},
    {...empty(), drafts: {6: Object.create(draft)}}
  ];
  for (const value of bad) assert.throws(() => parse(value));
  assert.equal({}.injected, undefined);
});

test('an unfinished puzzle cannot skip to the reward by flipping solved', () => {
  const save = sample(8);
  const run = save.drafts[8];
  run.s.cuts.push(2);
  run.solved = true;
  assert.throws(() => parse(save));
  run.s.cuts.push(7);
  assert.deepEqual(parse(save), save);

  const rub = sample(4);
  rub.drafts[4].s.bits.fill(1, 0, 623);
  rub.drafts[4].s.count = 720;
  rub.drafts[4].solved = true;
  assert.deepEqual(parse(rub), rub);
});

test('invalid moves or supplied HTML cannot leak into restored boards or hints', () => {
  const cases = [
    [4, 0, s => s.bits.pop()], [4, 1, s => s.cards.fill(0)],
    [5, 1, s => s.line = [0, 5]], [5, 1, s => s.line = [0, 1, 2, 3]],
    [6, 0, s => s.pos = [1, 1, -1]], [7, 0, s => s.cells[1] = 15],
    [8, 0, s => s.cuts = [2, 2]], [9, 0, s => s.fill = [1, 3, 0]],
    [11, 1, s => s.done = [1, 1]], [13, 1, s => s.links[0][1] = 9],
    [16, 0, s => s.points[1] = s.points[0]], [17, 0, s => s.p[0][0] = NaN],
    [22, 0, s => s.clue = '<img src=x>'], [22, 1, s => s.goal[1] = 7],
    [26, 1, s => s.bubbles[1].id = 0], [26, 1, s => s.bubbles[1].count = 4],
    [28, 1, s => s.solution[1][1] = 2], [30, 2, s => s.cells[0] = 2]
  ];
  for (const [id, step, change] of cases) {
    const save = sample(id, step);
    change(save.drafts[id].s);
    assert.throws(() => parse(save), 'Invalid state accepted at ' + id + ' / ' + step);
  }
});

test('earlier mirror layouts are preserved exactly and still validate completed paths', () => {
  const layouts = {20: [1,16,19,9], 28: [1,21,24,14,12], 30: [1,25,29,17,15,3]};
  for (const [id, indices] of Object.entries(layouts)) {
    const save = sample(+id, catalog.levels[id-1].steps.indexOf('mirror'));
    const run = save.drafts[id];
    run.s.cells.fill(0);
    run.s.solution = indices.map(i => [i, 1]);
    const corners = id === '20' ? [19] : id === '28' ? [24] : [29, 3];
    for (const i of indices) run.s.cells[i] = corners.includes(i) ? 2 : 1;
    assert.deepEqual(parse(save), save);
    for (const i of indices) run.s.cells[i] = 3 - run.s.cells[i];
    run.solved = true;
    assert.deepEqual(parse(save), save);
  }
});

test('parcel snapshots respect level identity and preserve partial pulls', () => {
  const save = sample(2);
  const run = save.drafts[2];
  const active = {strokes: 1, tapes: [{band: false,p: .365,drawn: .369},{band: true,p: 0,drawn: 0}]};
  const state = {v: 1, cleared: [true,false,false], bests: [0,0,0],stage: 1,variants: [0,0,0],
    attempts: [null, active, null],routeBest:[[],[0,0,0,0],[0,0,0,0]]};
  run.embedded = {raw: JSON.stringify(state), first: false, chain: 0};
  assert.deepEqual(JSON.parse(parse(save).drafts[2].embedded.raw),state);
  for (const raw of ['{', '{"v":1}', '{"constructor":0}', '{"v":1,"x":"\\u003cimg>"}',
    JSON.stringify({...state,stage: 0}),JSON.stringify({...state,v: 2})]) {
    run.embedded.raw = raw;
    assert.throws(() => parse(save));
  }
});

test('the handheld can resume on a later phase without restoring an old tape array', () => {
  const save = sample(15);
  const run = save.drafts[15];
  const state = {
    phase: 6, variation: 0, flags: {photo: true,precise: true,peel: false,film: true,bright: false},
    tool: 0, strokes: 0, partStatus: [], fitted: [], filmLay: 0, powerOn: true, powerSlide: 1,
    finished: false, stepTimes: [5,16,10,26,17,8,8], tapes: [], masks: null, screws: [0,0,0,0],
    film: {bubbles: [],strokes: 2,escaped: 5,merges: 3}, mini: [3,1,.5]
  };
  run.embedded = {raw: JSON.stringify(state),first: null,chain: 0};
  assert.deepEqual(JSON.parse(parse(save).drafts[15].embedded.raw),state);
  for (const invalid of [{mini:[7,1,.2]},{phase: 7},{phase: 1,masks:['1','0']},
    {phase: 3,partStatus:[0,0,0]},{phase: 4,fitted:[false,false,true]},{v: 2}]) {
    run.embedded.raw = JSON.stringify({...state,...invalid});
    assert.throws(() => parse(save));
  }
});
