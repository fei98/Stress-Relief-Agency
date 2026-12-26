const MachineKit = (() => {
  const SLOTS = [-3, -2, -1, 1, 2, 3];
  const BALANCE = {
    6: { weights: [2, 4, 5], offset: 0, answer: [1, -3, 2] },
    10: { weights: [1, 2, 3, 4], offset: 2, answer: [3, 2, 1, -3] },
    24: { weights: [1, 2, 4, 5], offset: -6, answer: [2, 1, 3, -2] },
    29: { weights: [2, 3, 5, 7], offset: 9, answer: [-3, -2, 2, -1] }
  };

  const balance = (level) => {
    const spec = BALANCE[level];
    if (!spec) return undefined;
    return {
      weights: spec.weights.slice(),
      offset: spec.offset,
      slots: SLOTS.slice(),
      answer: spec.answer.slice()
    };
  };

  const torque = (board, positions) => {
    const offset = board.offset || 0;
    return board.weights.reduce((sum, weight, i) => sum + weight * (positions[i] || 0), offset);
  };

  const DIAL = {
    9: {
      start: [1, 4], goal: [3, 5], main: 0,
      links: [[1, 1], [0, 1]],
      answer: [[0, 2], [1, -1]]
    },
    13: {
      start: [1, 5, 5], goal: [2, 4, 6], main: 0,
      links: [[1, 1, 0], [0, 1, 1], [0, 0, 1]],
      answer: [[0, 1], [1, -2], [2, 3]]
    },
    19: {
      start: [2, 5, 5], goal: [4, 2, 7], main: 2,
      links: [[1, 0, 0], [1, 1, 0], [0, -1, 1]],
      answer: [[2, 2], [1, -1], [0, 3]]
    },
    25: {
      start: [7, 6, 0, 1], goal: [5, 1, 7, 2], main: 0,
      links: [[1, 0, 1, 0], [0, 1, 0, 1], [0, 0, 1, 1], [0, 0, 0, 1]],
      answer: [[0, -2], [1, 3], [2, 1], [3, -3]]
    },
    28: {
      start: [0, 5, 2], goal: [3, 6, 1], main: 0,
      links: [[1, 1, 1], [0, 1, 0], [0, 0, 1]],
      answer: [[0, 3], [1, -2], [2, 4]]
    },
    30: {
      start: [3, 0, 0, 5], goal: [6, 2, 5, 4], main: 1,
      links: [[1, 0, 1, 0], [1, 1, 0, 1], [0, 0, 1, 0], [1, 0, 0, 1]],
      answer: [[1, 2], [3, -3], [0, 4], [2, 1]]
    }
  };

  const dial = (level) => {
    const spec = DIAL[level];
    if (!spec) return undefined;
    return {
      mod: 8,
      start: spec.start.slice(),
      goal: spec.goal.slice(),
      links: spec.links.map((row) => row.slice()),
      answer: spec.answer.map((move) => move.slice()),
      main: spec.main
    };
  };

  const rotate = (board, values, index, steps) => {
    const mod = board.mod || 8;
    const row = board.links[index];
    const out = values.slice();
    for (let j = 0; j < out.length; j++) {
      const delta = steps * (row[j] || 0);
      out[j] = ((out[j] + delta) % mod + mod) % mod;
    }
    return out;
  };

  const GEARS = {
    9: { sizes: [5, 2, 3], left: 2, right: 3, gaps: [5, 8, 7, 5], answer: [2, 0, 1] },
    23: { sizes: [6, 3, 2, 5], left: 3, right: 4, gaps: [5, 7, 8, 9, 10], answer: [2, 3, 1, 0] },
    29: { sizes: [6, 5, 3, 4], left: 2, right: 3, gaps: [6, 10, 9, 8, 8], answer: [3, 0, 2, 1] }
  };

  const gears = (level) => {
    const spec = GEARS[level];
    if (!spec) return undefined;
    return {
      sizes: spec.sizes.slice(),
      left: spec.left,
      right: spec.right,
      gaps: spec.gaps.slice(),
      answer: spec.answer.slice()
    };
  };

  const mesh = (board, occupants) => {
    const sizes = board.sizes;
    const n = sizes.length;
    const out = new Array(n + 1);
    const fitted = (i) => Number.isInteger(i) && i >= 0 && i < n;
    out[0] = fitted(occupants[0]) && board.left + sizes[occupants[0]] === board.gaps[0];
    for (let k = 1; k < n; k++) {
      const a = occupants[k - 1];
      const b = occupants[k];
      out[k] = fitted(a) && fitted(b) && sizes[a] + sizes[b] === board.gaps[k];
    }
    out[n] = fitted(occupants[n - 1]) && sizes[occupants[n - 1]] + board.right === board.gaps[n];
    return out;
  };

  const KNOT = {
    16: {
      points: [[0.3, 0.1], [0.5, 0.7], [0.9, 0.5], [0.5, 0.3], [0.3, 0.9], [0.7, 0.7], [0.5, 0.5]],
      edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [6, 0], [6, 2], [6, 4]],
      answer: [[1, 0.7, 0.1], [3, 0.7, 0.9], [5, 0.1, 0.5]]
    },
    20: {
      points: [[0.3, 0.1], [0.3, 0.3], [0.9, 0.3], [0.3, 0.5], [0.7, 0.9], [0.7, 0.7], [0.1, 0.7], [0.7, 0.5]],
      edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0], [0, 2], [0, 4], [0, 6]],
      answer: [[1, 0.7, 0.1], [3, 0.9, 0.7], [5, 0.3, 0.9], [7, 0.1, 0.3]]
    },
    26: {
      points: [[0.3, 0.1], [0.5, 0.5], [0.9, 0.3], [0.7, 0.7], [0.9, 0.9], [0.3, 0.5], [0.1, 0.9], [0.3, 0.7], [0.1, 0.3], [0.3, 0.3]],
      edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 0], [0, 2], [0, 4], [0, 6], [0, 8]],
      answer: [[5, 0.5, 0.9], [1, 0.7, 0.1], [3, 0.9, 0.7], [7, 0.1, 0.5], [9, 0.1, 0.1]]
    }
  };

  const knot = (level) => {
    const spec = KNOT[level];
    if (!spec) return undefined;
    return {
      points: spec.points.map((point) => point.slice()),
      edges: spec.edges.map((edge) => edge.slice()),
      answer: spec.answer.map((move) => move.slice())
    };
  };

  const EPS = 1e-9;
  const cross2 = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const sign = (value) => value > EPS ? 1 : value < -EPS ? -1 : 0;
  const samePoint = (a, b) => Math.abs(a[0] - b[0]) <= EPS && Math.abs(a[1] - b[1]) <= EPS;
  const onSegment = (a, b, p) =>
    Math.abs(cross2(a, b, p)) <= EPS &&
    p[0] >= Math.min(a[0], b[0]) - EPS && p[0] <= Math.max(a[0], b[0]) + EPS &&
    p[1] >= Math.min(a[1], b[1]) - EPS && p[1] <= Math.max(a[1], b[1]) + EPS;

  const segmentsMeet = (a, b, c, d) => {
    const s1 = sign(cross2(a, b, c));
    const s2 = sign(cross2(a, b, d));
    const s3 = sign(cross2(c, d, a));
    const s4 = sign(cross2(c, d, b));
    if (s1 * s2 < 0 && s3 * s4 < 0) return true;
    if (s1 === 0 && onSegment(a, b, c)) return true;
    if (s2 === 0 && onSegment(a, b, d)) return true;
    if (s3 === 0 && onSegment(c, d, a)) return true;
    if (s4 === 0 && onSegment(c, d, b)) return true;
    return false;
  };

  const crossings = (points, edges) => {
    const out = [];
    for (let i = 0; i < edges.length; i++) {
      const [i0, i1] = edges[i];
      const a = points[i0];
      const b = points[i1];
      for (let j = i + 1; j < edges.length; j++) {
        const [j0, j1] = edges[j];
        const c = points[j0];
        const d = points[j1];
        const shared = [];
        if (i0 === j0 || i0 === j1) shared.push(i0);
        if (i1 !== i0 && (i1 === j0 || i1 === j1)) shared.push(i1);
        let conflict = false;
        if (shared.length === 0) {
          conflict = segmentsMeet(a, b, c, d);
        } else if (shared.length === 2) {
          conflict = true;
        } else {
          const origin = points[shared[0]];
          const p = i0 === shared[0] ? b : a;
          const q = j0 === shared[0] ? d : c;
          if (samePoint(origin, p) || samePoint(origin, q)) {
            conflict = true;
          } else if (sign(cross2(origin, p, q)) === 0) {
            const dot = (p[0] - origin[0]) * (q[0] - origin[0]) + (p[1] - origin[1]) * (q[1] - origin[1]);
            conflict = dot > EPS;
          }
        }
        if (conflict) out.push([i, j]);
      }
    }
    return out;
  };

  return { balance, torque, dial, rotate, gears, mesh, knot, crossings };
})();
