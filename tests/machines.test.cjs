const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../game/machines.js'), 'utf8');
const sandbox = { Array };
vm.createContext(sandbox);
vm.runInContext(`${source}\n;globalThis.MachineKit = MachineKit;`, sandbox, { filename: 'machines.js' });
// Normalize data-only return values between the VM and host.
const kit = Object.fromEntries(Object.entries(sandbox.MachineKit).map(([name,fn]) =>
  [name,(...args) => structuredClone(fn(...args))]
));
const { balance, torque, dial, rotate, gears, mesh, knot, crossings } = kit;

const snapshot = (...values) => JSON.stringify(values);

const permutations = (items, length) => {
  const out = [];
  const used = new Array(items.length).fill(false);
  const current = [];
  const walk = () => {
    if (current.length === length) {
      out.push(current.slice());
      return;
    }
    for (let i = 0; i < items.length; i++) {
      if (used[i]) continue;
      used[i] = true;
      current.push(items[i]);
      walk();
      current.pop();
      used[i] = false;
    }
  };
  walk();
  return out;
};

const inRange = (point) =>
  point[0] >= 0.1 - 1e-12 && point[0] <= 0.9 + 1e-12 &&
  point[1] >= 0.1 - 1e-12 && point[1] <= 0.9 + 1e-12;

const assertSpaced = (points, minimum = 0.16) => {
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const distance = Math.hypot(points[i][0] - points[j][0], points[i][1] - points[j][1]);
      assert.ok(distance > minimum, `points ${i} and ${j} are too close: ${distance}`);
    }
  }
};

test('source is self-contained and exports only through MachineKit', () => {
  assert.deepEqual(Object.keys(kit).sort(), ['balance', 'crossings', 'dial', 'gears', 'knot', 'mesh', 'rotate', 'torque']);
  assert.doesNotMatch(source, /\b(?:import|require|export)\b/);
  assert.doesNotMatch(source, /\b(?:document|window|console)\b/);
});

test('balance layouts use valid hooks, fixed bias, and many full placements', () => {
  const levels = [6, 10, 24, 29];
  const minimumSolutions = { 6: 4, 10: 10, 24: 8, 29: 4 };
  let previousBias = 0;

  for (const level of levels) {
    const board = balance(level);
    assert.ok(board);
    const before = snapshot(board);
    const count = level === 6 ? 3 : 4;

    assert.equal(board.weights.length, count);
    assert.deepEqual(board.slots, [-3, -2, -1, 1, 2, 3]);
    assert.equal(new Set(board.weights).size, count);
    board.weights.forEach((weight) => assert.ok(Number.isInteger(weight) && weight >= 1 && weight <= 7));

    if (level === 6) {
      assert.equal(board.offset, 0);
    } else {
      assert.notEqual(board.offset, 0);
      assert.ok(Math.abs(board.offset) > previousBias);
    }
    previousBias = Math.abs(board.offset);

    assert.equal(board.answer.length, count);
    board.answer.forEach((hook) => assert.ok(board.slots.includes(hook)));
    assert.equal(new Set(board.answer).size, count);
    assert.ok(board.answer.some((hook) => hook < 0) && board.answer.some((hook) => hook > 0));
    assert.equal(torque(board, board.answer), 0);

    const valid = permutations(board.slots, count).filter((positions) => torque(board, positions) === 0);
    assert.ok(valid.length >= minimumSolutions[level], `level ${level} has only ${valid.length} placements`);
    assert.ok(valid.some((positions) => positions.every((hook, i) => hook === board.answer[i])));
    assert.equal(snapshot(board), before);
  }

  const offsets = [10, 24, 29].map((level) => balance(level).offset);
  assert.ok(offsets.some((value) => value > 0) && offsets.some((value) => value < 0));

  const first = balance(10);
  const second = balance(10);
  first.weights[0] = 99;
  first.answer[0] = 99;
  first.slots[0] = 99;
  assert.notEqual(second.weights[0], 99);
  assert.notEqual(second.answer[0], 99);
  assert.notEqual(second.slots[0], 99);
});

test('torque supports offsets and unhung items without changing inputs', () => {
  const board = { weights: [2, 3, 5], offset: 4 };
  const positions = [1, 0, -2];
  const before = snapshot(board, positions);
  assert.equal(torque(board, positions), -4);
  assert.equal(torque(board, [0, 0, 0]), 4);
  assert.equal(snapshot(board, positions), before);
});

test('dial layouts satisfy link rules and their scripts reach the goal', () => {
  const counts = { 9: 2, 13: 3, 19: 3, 25: 4, 28: 3, 30: 4 };

  for (const [level, count] of Object.entries(counts)) {
    const board = dial(Number(level));
    const before = snapshot(board);
    assert.ok(board);
    assert.equal(board.mod, 8);
    assert.equal(board.start.length, count);
    assert.equal(board.goal.length, count);
    assert.equal(board.links.length, count);

    for (let i = 0; i < count; i++) {
      assert.ok(Number.isInteger(board.start[i]) && board.start[i] >= 0 && board.start[i] <= 7);
      assert.ok(Number.isInteger(board.goal[i]) && board.goal[i] >= 0 && board.goal[i] <= 7);
      assert.notEqual(board.start[i], board.goal[i]);
      assert.equal(board.links[i].length, count);
      assert.equal(board.links[i][i], 1);
      board.links[i].forEach((value) => assert.ok(Number.isInteger(value) && value >= -1 && value <= 1));
    }

    assert.ok(Number.isInteger(board.main) && board.main >= 0 && board.main < count);
    assert.ok(Array.isArray(board.answer) && board.answer.length >= 1 && board.answer.length <= count);
    assert.equal(board.answer[0][0], board.main);
    const used = new Set();
    let state = board.start.slice();
    for (const move of board.answer) {
      assert.equal(move.length, 2);
      const [index, steps] = move;
      assert.ok(Number.isInteger(index) && index >= 0 && index < count);
      assert.ok(Number.isInteger(steps) && steps !== 0 && Math.abs(steps) <= 4);
      assert.ok(!used.has(index), `dial ${index} was moved twice`);
      used.add(index);
      state = rotate(board, state, index, steps);
      assert.notEqual(state, board);
      state.forEach((value) => assert.ok(Number.isInteger(value) && value >= 0 && value <= 7));
    }
    assert.deepEqual(state, board.goal);
    assert.equal(snapshot(board), before);
  }

  const reverse = dial(19);
  assert.ok(reverse.main > 0);
  assert.ok(reverse.links.some((row) => row.includes(-1)));

  const skip = dial(25);
  assert.equal(skip.links[0][1], 0);
  assert.notEqual(skip.links[0][2], 0);

  const fan = dial(28);
  assert.ok(fan.links[0].slice(1).filter((value) => value !== 0).length >= 2);

  const alternatives = [
    [28, [[0, 3], [1, -2], [2, -4]]],
    [30, [[1, 2], [3, -3], [0, -4], [2, 1]]]
  ];
  for (const [level, moves] of alternatives) {
    const board = dial(level);
    let state = board.start.slice();
    for (const [index, steps] of moves) state = rotate(board, state, index, steps);
    assert.deepEqual(state, board.goal);
  }

  const first = dial(28);
  const second = dial(28);
  first.links[0][0] = 99;
  first.answer[0][0] = 99;
  assert.notEqual(second.links[0][0], 99);
  assert.notEqual(second.answer[0][0], 99);
});

test('rotate applies linked signed steps without changing inputs', () => {
  const board = dial(9);
  const values = [0, 7];
  const before = snapshot(board, values);

  assert.deepEqual(rotate(board, values, 0, 1), [1, 0]);
  assert.deepEqual(rotate(board, values, 0, -1), [7, 6]);
  assert.deepEqual(rotate(board, [7, 7], 0, 1), [0, 0]);
  assert.deepEqual(rotate(board, [0, 0], 0, 4), [4, 4]);
  assert.deepEqual(rotate(board, [0, 0], 0, -4), [4, 4]);
  assert.deepEqual(rotate(board, [2, 3], 1, 3), [2, 6]);
  assert.deepEqual(rotate(board, [2, 3], 0, 0), [2, 3]);
  assert.equal(snapshot(board, values), before);

  const rotated = rotate(board, values, 0, 1);
  assert.notEqual(rotated, values);
  rotated[0] = 99;
  assert.deepEqual(values, [0, 7]);
});

test('gears layouts fit both fixed wheels and have one full order', () => {
  const counts = { 9: 3, 23: 4, 29: 4 };

  for (const [level, count] of Object.entries(counts)) {
    const board = gears(Number(level));
    assert.ok(board);
    const before = snapshot(board);
    assert.equal(board.sizes.length, count);
    assert.equal(new Set(board.sizes).size, count);
    board.sizes.forEach((radius) => assert.ok(Number.isInteger(radius) && radius >= 2 && radius <= 6));
    assert.ok(Number.isInteger(board.left) && board.left >= 2 && board.left <= 4);
    assert.ok(Number.isInteger(board.right) && board.right >= 2 && board.right <= 4);
    assert.equal(board.gaps.length, count + 1);
    board.gaps.forEach((gap) => assert.ok(Number.isInteger(gap) && gap > 0));

    assert.equal(board.answer.length, count);
    assert.deepEqual(board.answer.slice().sort((a, b) => a - b), Array.from({ length: count }, (_, i) => i));
    const radii = board.answer.map((index) => board.sizes[index]);
    assert.equal(board.left + radii[0], board.gaps[0]);
    for (let k = 1; k < count; k++) assert.equal(radii[k - 1] + radii[k], board.gaps[k]);
    assert.equal(radii[count - 1] + board.right, board.gaps[count]);
    assert.deepEqual(mesh(board, board.answer), new Array(count + 1).fill(true));

    const orders = permutations(Array.from({ length: count }, (_, i) => i), count);
    const fitting = orders.filter((order) => mesh(board, order).every(Boolean));
    assert.equal(fitting.length, 1);
    assert.deepEqual(fitting[0], board.answer);
    assert.equal(snapshot(board), before);
  }

  const first = gears(29);
  const second = gears(29);
  first.sizes[0] = 0;
  first.gaps[0] = 0;
  first.answer[0] = 0;
  assert.notEqual(second.sizes[0], 0);
  assert.notEqual(second.gaps[0], 0);
  assert.notEqual(second.answer[0], 0);
});

test('mesh reports each adjacent pair, including empty slots, without mutation', () => {
  const board = gears(9);
  const boardBefore = snapshot(board);

  const none = [-1, -1, -1];
  const noneBefore = snapshot(none);
  assert.deepEqual(mesh(board, none), [false, false, false, false]);
  assert.equal(snapshot(none), noneBefore);

  const leftEmpty = [-1, 0, 1];
  const leftBefore = snapshot(leftEmpty);
  assert.deepEqual(mesh(board, leftEmpty), [false, false, true, true]);
  assert.equal(snapshot(leftEmpty), leftBefore);

  const middleEmpty = [2, -1, 1];
  const middleBefore = snapshot(middleEmpty);
  assert.deepEqual(mesh(board, middleEmpty), [true, false, false, true]);
  assert.equal(snapshot(middleEmpty), middleBefore);

  const wrong = [0, 2, 1];
  const wrongBefore = snapshot(wrong);
  const result = mesh(board, wrong);
  assert.deepEqual(result, [false, true, false, true]);
  result.forEach((value) => assert.equal(typeof value, 'boolean'));
  assert.equal(snapshot(wrong), wrongBefore);
  assert.equal(snapshot(board), boardBefore);
});

test('crossings excludes normal joints but catches overlaps and passes through points', () => {
  const cases = [
    { points: [[0, 0], [2, 2], [0, 2], [2, 0]], edges: [[0, 1], [2, 3]], expected: [[0, 1]] },
    { points: [[0, 0], [2, 0], [0, 2]], edges: [[0, 1], [0, 2]], expected: [] },
    { points: [[0, 0], [1, 0], [2, 0]], edges: [[0, 1], [1, 2]], expected: [] },
    { points: [[0, 0], [2, 0], [1, 0]], edges: [[0, 1], [0, 2]], expected: [[0, 1]] },
    { points: [[0, 0], [2, 0], [1, 0], [1, 2]], edges: [[0, 1], [2, 3]], expected: [[0, 1]] },
    { points: [[0, 0], [2, 0], [1, 0], [3, 0]], edges: [[0, 1], [2, 3]], expected: [[0, 1]] },
    { points: [[0, 0], [1, 0], [2, 0], [3, 0]], edges: [[0, 1], [2, 3]], expected: [] },
    { points: [[0, 0], [2, 0], [0, 0], [0, 2]], edges: [[0, 1], [2, 3]], expected: [[0, 1]] },
    { points: [[0, 0], [4, 4], [0, 4], [4, 0], [2, -1], [2, 5]], edges: [[0, 1], [2, 3], [4, 5]], expected: [[0, 1], [0, 2], [1, 2]] }
  ];

  for (const sample of cases) {
    const before = snapshot(sample.points, sample.edges);
    assert.deepEqual(crossings(sample.points, sample.edges), sample.expected);
    assert.equal(snapshot(sample.points, sample.edges), before);
  }
});

test('knot layouts are spaced, cross at first, and demo routes untangle step by step', () => {
  const levels = {
    16: { points: 7, edges: 9, maxMoves: 3 },
    20: { points: 8, edges: 11, maxMoves: 4 },
    26: { points: 10, edges: 14, maxMoves: 5 }
  };

  for (const [level, expected] of Object.entries(levels)) {
    const board = knot(Number(level));
    assert.ok(board);
    assert.equal(board.points.length, expected.points);
    assert.equal(board.edges.length, expected.edges);
    board.points.forEach((point) => {
      assert.equal(point.length, 2);
      assert.ok(inRange(point));
    });
    assertSpaced(board.points);

    const seenEdges = new Set();
    for (const edge of board.edges) {
      assert.equal(edge.length, 2);
      const [a, b] = edge;
      assert.ok(Number.isInteger(a) && a >= 0 && a < board.points.length);
      assert.ok(Number.isInteger(b) && b >= 0 && b < board.points.length);
      assert.notEqual(a, b);
      const key = a < b ? `${a}-${b}` : `${b}-${a}`;
      assert.ok(!seenEdges.has(key), `duplicate edge ${key}`);
      seenEdges.add(key);
    }

    assert.ok(board.answer.length >= 1 && board.answer.length <= expected.maxMoves);
    const state = board.points.map((point) => point.slice());
    const counts = [crossings(state, board.edges).length];
    assert.ok(counts[0] >= 3, `level ${level} should start with visible crossings`);

    for (const move of board.answer) {
      assert.equal(move.length, 3);
      const [index, x, y] = move;
      assert.ok(Number.isInteger(index) && index >= 0 && index < state.length);
      assert.ok(typeof x === 'number' && typeof y === 'number' && inRange([x, y]));
      assert.ok(Math.hypot(state[index][0] - x, state[index][1] - y) > 1e-12);
      state[index] = [x, y];
      assert.ok(state.every(inRange));
      assertSpaced(state);
      counts.push(crossings(state, board.edges).length);
    }

    for (let k = 1; k < counts.length; k++) {
      assert.ok(counts[k] < counts[k - 1], `level ${level} counts: ${counts.join(' -> ')}`);
    }
    assert.equal(counts[counts.length - 1], 0);

    const alternate = board.points.map((point) => point.slice());
    for (const move of board.answer.slice().reverse()) alternate[move[0]] = [move[1], move[2]];
    assertSpaced(alternate);
    assert.equal(crossings(alternate, board.edges).length, 0);

    const before = snapshot(board);
    crossings(state, board.edges);
    assert.equal(snapshot(board), before);
  }

  const first = knot(26);
  const second = knot(26);
  first.points[0][0] = 0;
  first.edges[0][0] = 99;
  first.answer[0][0] = 99;
  assert.notEqual(second.points[0][0], 0);
  assert.notEqual(second.edges[0][0], 99);
  assert.notEqual(second.answer[0][0], 99);
});
