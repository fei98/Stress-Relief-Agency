// The top frame owns the only audio context, including sounds from sandboxed scenes.
const {soundLabel, unlockAudio, beep, peelSound, stopPeelAudio, getEffectVolume, setEffectVolume} = (() => {
  const key = 'sra.device.volume';
  const initial = 82;
  const button = $('sound');
  function readVolume(name, fallback) {
    try {
      const raw = localStorage.getItem(name);
      if (raw !== null && /^([1-9]?\d|100)$/.test(raw)) return Number(raw);
    } catch { /* Private browsing may block device preferences. */ }
    return fallback;
  }
  let volume = readVolume(key, initial);
  let previous = volume || readVolume(key + '.last', initial) || initial;
  let mixer = null, hidden = document.hidden;

  // Duration, target RMS (100 ms for impacts, full buffer for loops), retrigger interval.
  const cues = {
    pop:     [.106, .163, .014],
    tick:    [.054, .087, .026],
    snap:    [.162, .152, .033],
    move:    [.100, .091, .043],
    wrong:   [.198, .107, .100],
    glass:   [.399, .128, .098],
    collect: [.359, .141, .106],
    spark:   [.264, .125, .065],
    squeeze: [.186, .126, .094],
    drip:    [.161, .120, .062],
    cream:   [.94, .117, 0],
    peel:    [1.53, .206, 0]
  };

  // Each material is rendered once at the device sample rate. Short pulses excite
  // decaying, inharmonic resonances; filtered noise supplies the surface texture.
  function sample(ctx, kind) {
    const [length, target] = cues[kind], rate = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, Math.ceil(length * rate), rate);
    const data = buffer.getChannelData(0);
    const tau = 2 * Math.PI / rate;
    const fall = seconds => Math.exp(-1 / (rate * seconds));
    let seed = 31331;
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    function ring(at, amp, start, end, decay, sweep = .01) {
      const first = Math.floor(at * rate), last = Math.min(data.length, first + Math.ceil(decay * rate * 6));
      const sustain = fall(decay), glide = fall(sweep), attack = fall(.00065);
      let phase = 0, delta = start - end, ramp = 1;
      for (let i = first; i < last; i++) {
        phase += tau * (end + delta);
        data[i] += Math.sin(phase) * amp * (1 - ramp);
        delta *= glide;
        amp *= sustain;
        ramp *= attack;
      }
    }
    function texture(at, amp, low, high, decay, attack = .00045) {
      const first = Math.floor(at * rate), last = Math.min(data.length, first + Math.ceil(decay * rate * 6));
      const a = 1 - Math.exp(-tau * low), b = 1 - Math.exp(-tau * high);
      const sustain = fall(decay), rise = fall(attack);
      let slow = 0, fast = 0, ramp = 1;
      for (let i = first; i < last; i++) {
        const n = 2 * rand() - 1;
        slow += (n - slow) * a;
        fast += (n - fast) * b;
        data[i] += (fast - slow) * amp * (1 - ramp);
        amp *= sustain;
        ramp *= rise;
      }
    }
    switch (kind) {
      case 'pop':
        texture(0, 1.5, 1510, 7900, .0037);
        ring(.0004, .78, 1180, 219, .017, .0041);
        ring(.001, .44, 1860, 513, .009, .003);
        texture(.004, .72, 380, 2300, .013);
        ring(.009, .37, 283, 542, .014, .007);
        break;
      case 'tick':
        texture(0, 1.8, 1540, 8100, .0032);
        ring(0, .57, 1710, 1390, .005);
        ring(0, .32, 3200, 3070, .004);
        ring(.0058, .54, 734, 524, .006);
        texture(.006, .57, 900, 4700, .005);
        break;
      case 'snap':
        texture(0, .96, 540, 6380, .009);
        ring(0, .27, 1490, 1466, .008);
        ring(.001, .31, 521, 481, .018);
        texture(.036, 1.91, 544, 6150, .007);
        ring(.036, .34, 361, 332, .021, .002);
        ring(.038, .24, 1150, 1136, .014);
        ring(.039, .12, 2980, 2971, .019);
        texture(.055, .37, 451, 4310, .004);
        break;
      case 'move':
        texture(0, .94, 620, 3740, .009);
        ring(.001, .85, 595, 333, .014);
        ring(.001, .4, 1040, 890, .009);
        ring(.008, .18, 211, 172, .016);
        break;
      case 'wrong':
        texture(.002, 1.25, 240, 1790, .035, .006);
        ring(0, .79, 455, 159, .045, .031);
        ring(.004, .30, 718, 356, .039, .023);
        break;
      case 'glass':
      case 'spark':
      case 'collect': {
        const base = kind === 'glass' ? 894 : kind === 'spark' ? 1500 : 1167;
        texture(0, 1.6, 780, 6000, .006);
        ring(.0005, .69, base * 1.03, base, length * .197, .0012);
        ring(.001, .31, base * 2.31, base * 2.33, length * .124);
        ring(.001, .16, base * 3.63, base * 3.61, length * .071);
        if (kind === 'glass') ring(0, .32, 433, 418, .025);
        else ring(.006, .19, base * .59, base * 1.007, .032, .013);
        break;
      }
      case 'drip':
        texture(0, .87, 680, 3580, .012);
        ring(.001, .9, 425, 1560, .027, .014);
        ring(.002, .27, 1120, 2490, .013);
        ring(.028, .21, 616, 1080, .017);
        break;
      case 'squeeze':
        texture(0, .73, 235, 2360, .054, .019);
        texture(.007, .14, 1530, 5100, .044, .012);
        ring(.019, .25, 357, 847, .027, .015);
        ring(.069, .21, 569, 1184, .018, .012);
        for (let i = 0; i < 17; i++) {
          const at = .002 + rand() * .119, pitch = 186 + rand() * 943;
          const amount = (.14 + rand() * .29) * (1 - at * 5);
          ring(at, amount, pitch, pitch * 1.61, .005 + rand() * .007);
          texture(at, amount, 470, 5920, .002);
        }
        break;
      case 'cream':
        // Soft flow with short air pockets, never a click per pointer movement.
        texture(0, .43, 225, 1490, 7, .004);
        for (let at = .001; at < length; at += .003 + rand() * .014) {
          const pitch = 195 + rand() * 440;
          const amount = .058 + rand() * .162;
          ring(at, amount, pitch, pitch * .71, .004 + rand() * .007);
          texture(at, amount * 1.7, 610, 3170, .003);
        }
        break;
      case 'peel': {
        // An irregular train of adhesive releases over a quieter paper rasp.
        let grit = 0;
        const release = fall(.0016);
        for (let i = 0; i < data.length; i++) {
          if (rand() < 380 / rate) grit += rand() ** 3;
          data[i] = (2 * rand() - 1) * (.23 + grit);
          grit *= release;
        }
        for (let at = .004; at < length; at += .005 + rand() * .024) {
          const pitch = 570 + rand() * 2130;
          ring(at, .1 + rand() * .36, pitch, pitch * .47, .0025);
        }
        break;
      }
    }
    const windowSize = kind === 'peel' || kind === 'cream' ? data.length : Math.round(.1 * rate);
    let power = 0;
    for (let i = 0; i < Math.min(windowSize, data.length); i++) power += data[i] ** 2;
    const scale = target / Math.sqrt(power / windowSize);
    const end = Math.max(1, Math.round(.006 * rate));
    for (let i = 0; i < data.length; i++) {
      data[i] *= scale * Math.min(1, (data.length - i - 1) / end);
    }
    return buffer;
  }

  function enabled() { return db.sound && volume > 0 && !hidden; }
  function gainValue() { return enabled() ? (volume / 100) ** 1.45 : 0; }

  function createMixer(ctx) {
    const bus = ctx.createGain(), master = ctx.createGain(), limiter = ctx.createWaveShaper();
    const curve = new Float32Array(4097);
    // Leave room before the shaper's ±1 input limits for simultaneous impacts.
    bus.gain.value = 1 / 3;
    for (let i = 0; i < curve.length; i++) curve[i] = .88 * Math.tanh(4.26 * (i / 2048 - 1));
    limiter.curve = curve;
    master.gain.value = gainValue();
    bus.connect(limiter);
    limiter.connect(master);
    master.connect(ctx.destination);
    const buffers = new Map(), voices = new Set(), next = new Map();
    let stream = null;
    // Prepare the long adhesive texture away from the first drag, if possible.
    if (window.requestIdleCallback) window.requestIdleCallback(() => {
      if (ctx.state !== 'closed' && enabled() && !buffers.has('peel')) buffers.set('peel', sample(ctx, 'peel'));
    });
    function source(kind) {
      if (!buffers.has(kind)) buffers.set(kind, sample(ctx, kind));
      const node = ctx.createBufferSource();
      node.buffer = buffers.get(kind);
      return node;
    }
    function adjust() {
      master.gain.setTargetAtTime(gainValue(), ctx.currentTime, .004);
    }
    function play(kind) {
      if (kind === 'cream') { glide('cream', 1, 0); return; }
      const now = ctx.currentTime;
      if (now < (next.get(kind) || 0) || voices.size >= 12) return;
      next.set(kind, now + cues[kind][2]);
      if (kind !== 'move') next.set('move', now + .025);
      const node = source(kind);
      const wobble = kind === 'tick' || kind === 'pop' ? .09 : .042;
      node.playbackRate.value = 1 + (Math.random() * 2 - 1) * wobble;
      node.connect(bus);
      voices.add(node);
      node.onended = () => voices.delete(node);
      node.start();
    }
    function stopStream() {
      if (!stream) return;
      const {node, gain} = stream, now = ctx.currentTime;
      stream = null;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0, now, .004);
      node.stop(now + .025);
    }
    function glide(kind, rate, strain) {
      if (stream && stream.kind !== kind) stopStream();
      if (!(rate > 0)) { stopStream(); return; }
      const tape = kind === 'peel';
      if (!stream || stream.until <= ctx.currentTime) {
        const node = source(kind), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
        node.loop = true;
        filter.type = tape ? 'bandpass' : 'lowpass';
        filter.Q.value = .63;
        filter.frequency.value = 1720;
        gain.gain.value = 0;
        node.connect(filter);
        filter.connect(gain);
        gain.connect(bus);
        node.start();
        stream = {node, filter, gain, kind};
        node.onended = () => { if (stream?.node === node) stream = null; };
      }
      const {node, filter, gain} = stream, now = ctx.currentTime;
      const speed = Math.min(1.7, Math.sqrt(rate)), pull = Math.max(0, Math.min(1, strain));
      node.playbackRate.setTargetAtTime(tape ? .78 + .25 * speed : .93 + Math.random() * .14, now, .018);
      filter.frequency.setTargetAtTime(tape ? 1260 + 1040 * speed + 490 * pull : 2100, now, .012);
      // If the last pointer signal is lost, the loop fades and stops on its own.
      const release = now + (tape ? .053 : .13);
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(tape ? .66 + 1.32 * speed + .23 * pull : 1.06, now, .009);
      gain.gain.setTargetAtTime(0, release, .018);
      stream.until = release + .113;
      node.stop(stream.until);
    }
    function silence() {
      stopStream();
      for (const node of voices) node.stop(ctx.currentTime + .014);
      voices.clear();
      next.clear();
      adjust();
    }
    return {ctx, adjust, play, glide, stopStream, silence};
  }

  function unlockAudio() {
    if (!enabled()) return null;
    try {
      if (!mixer || mixer.ctx.state === 'closed') {
        const Context = window.AudioContext || window.webkitAudioContext;
        if (!Context) return null;
        try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
        mixer = createMixer(new Context({latencyHint:'interactive'}));
      }
      const ctx = mixer.ctx;
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
      return ctx;
    } catch { return null; }
  }
  function beep(type) {
    if (!enabled() || !mixer || type === 'peel' || !Object.prototype.hasOwnProperty.call(cues, type)) return;
    mixer.play(type);
  }
  function peelSound(rate, strain = 0) {
    if (!enabled() || !mixer || mixer.ctx.state !== 'running') return;
    if (Number.isFinite(rate) && Number.isFinite(strain)) mixer.glide('peel', rate, strain);
  }
  function stopPeelAudio() { mixer?.stopStream(); }
  function getEffectVolume() { return volume; }
  function soundLabel() {
    if (!volume) db.sound = false;
    button.innerHTML = icon(db.sound ? 'sound' : 'mute');
    button.title = db.sound ? '关闭音效' : '开启音效';
    button.setAttribute('aria-label', button.title);
    button.setAttribute('aria-pressed', String(!!db.sound));
    if (enabled()) mixer?.adjust();
    else mixer?.silence();
  }
  function setEffectVolume(value, preview = false) {
    if (!Number.isFinite(value)) return;
    const next = Math.max(0, Math.min(100, Math.round(value)));
    if (next !== volume) {
      volume = next;
      if (volume) previous = volume;
      try {
        localStorage.setItem(key, String(volume));
        if (volume) localStorage.setItem(key + '.last', String(previous));
      } catch { /* Keep the in-memory volume. */ }
    }
    const changed = db.sound !== (volume > 0);
    db.sound = volume > 0;
    soundLabel();
    if (changed) { send('sound'); persist(); }
    if (preview && db.sound) { unlockAudio(); beep('pop'); }
  }
  button.onclick = () => {
    // A continuous slide to zero passes through barely audible intermediate values.
    if (!volume) { setEffectVolume(previous >= 35 ? previous : initial, true); return; }
    db.sound = !db.sound;
    soundLabel();
    if (db.sound) { unlockAudio(); beep('snap'); }
    send('sound');
    persist();
  };
  function pause() {
    hidden = true;
    mixer?.silence();
  }
  function resume() {
    hidden = document.hidden;
    if (mixer && enabled()) { unlockAudio(); mixer.adjust(); }
  }
  window.addEventListener('pagehide', pause);
  window.addEventListener('pageshow', resume);
  document.addEventListener('visibilitychange', () => document.hidden ? pause() : resume());
  document.addEventListener('pointerdown', () => {
    if (mixer && mixer.ctx.state !== 'running') unlockAudio();
  }, {capture:true, passive:true});
  return {soundLabel, unlockAudio, beep, peelSound, stopPeelAudio, getEffectVolume, setEffectVolume};
})();
