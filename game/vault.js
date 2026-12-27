// Portable data never contains the platform account, device credentials or sync cursor.
const Vault = (() => {
  const maxBytes = 1024 * 1024;
  const format = 'sra-logbook';
  const avatars = ['猫', '纸船', '灯塔', '月亮', '星星', '花'];
  const guestKey = 'sra.logbook.v3';
  const legacyKey = 'sra.logbook.v2';
  const emptyHead = () => ({revision: 0, at: 0, fingerprint: ''});

  function check(value) {
    if (!value) throw new Error('Invalid save data');
  }

  function identifier() {
    const bytes = new Uint8Array(8);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
  }

  function fresh(name = '海风旅人') {
    return {
      v: 4, keys: Campaign.keys.slice(), stock: Array(Parcels.boxes.length).fill(null), chapter: 0, last: 1, entries: {}, drafts: {}, sound: true,
      profile: {id: identifier(), name, avatar: 0},
      savedAt: Date.now(), generation: identifier(), sync: null
    };
  }

  function validDate(t) {
    return Number.isSafeInteger(t) && t > 0 && t <= 8640000000000000;
  }

  function cleanName(value) {
    check(typeof value === 'string');
    const name = value.trim();
    check(name && Array.from(name).length <= 16 && !/[\u0000-\u001f\u007f<>\u202a-\u202e\u2066-\u2069]/.test(name));
    return name;
  }

  function profile(p) {
    check(p && typeof p.id === 'string' && /^[a-f0-9]{16}$/.test(p.id));
    check(Number.isInteger(p.avatar) && p.avatar >= 0 && p.avatar < avatars.length);
    return {id: p.id, name: cleanName(p.name), avatar: p.avatar};
  }

  function playerKey(player) {
    check(typeof player === 'string' && /^[0-9a-f]{64}$/.test(player));
    return 'sra.player.v3.' + player;
  }

  function head(data) {
    const {revision, at, fingerprint} = data;
    check(Number.isSafeInteger(revision) && revision >= 0);
    if (revision === 0) check(at === 0 && fingerprint === '');
    else check(validDate(at) && typeof fingerprint === 'string' && /^[a-f0-9]{64}$/.test(fingerprint));
    return {revision, at, fingerprint};
  }

  function readLocal(raw, account = false) {
    const parsed = JSON.parse(raw);
    const game = SaveCheck.parse(parsed);
    const p = profile(parsed.profile);
    const generation = parsed.generation;
    const savedAt = parsed.savedAt;
    check(typeof generation === 'string' && /^[a-f0-9]{16}$/.test(generation) && validDate(savedAt));
    let sync = null;
    if (account) {
      check(parsed.sync && typeof parsed.sync.dirty === 'boolean');
      sync = {
        base: head(parsed.sync.base), dirty: parsed.sync.dirty, review: parsed.sync.review === true,
        syncedAt: validDate(parsed.sync.syncedAt) ? parsed.sync.syncedAt : 0
      };
    }
    return {...game, profile: p, savedAt, generation, sync};
  }

  // Only cosmetic data and the sound preference may cross campaign boundaries.
  function legacyPacket(raw) {
    check(typeof raw === 'string' && bytes(raw) <= maxBytes);
    const previous = JSON.parse(raw);
    check(previous?.v === 2 && previous.entries && previous.drafts);
    const {v,chapter,last,entries,drafts,sound} = previous;
    const p = previous.profile ? profile(previous.profile) : fresh().profile;
    return {format,version:1,savedAt:validDate(previous.savedAt)?previous.savedAt:Date.now(),
      profile:p,progress:{v,chapter,last,entries,drafts,sound:typeof sound==='boolean'?sound:true}};
  }

  function firstVisit(raw) {
    const next = fresh();
    if(raw) {
      try {
        const old = legacyPacket(raw);
        next.profile = old.profile;
        next.sound = old.progress.sound;
      } catch { /* Damaged legacy data never blocks the new campaign. */ }
    }
    return next;
  }

  function bytes(text) {
    return new TextEncoder().encode(text).length;
  }

  function portable(data) {
    const packet = {
      format, version: 2, savedAt: data.savedAt, profile: profile(data.profile),
      progress: SaveCheck.parse(data)
    };
    check(validDate(packet.savedAt) && bytes(JSON.stringify(packet)) <= maxBytes);
    return packet;
  }

  function fromPacket(packet) {
    check(packet && packet.format === format && packet.version === 2 && validDate(packet.savedAt));
    check(bytes(JSON.stringify(packet)) <= maxBytes);
    return {
      ...SaveCheck.parse(packet.progress), profile: profile(packet.profile),
      savedAt: packet.savedAt, generation: identifier(), sync: null
    };
  }

  function decode(text) {
    check(typeof text === 'string' && text.length <= maxBytes && bytes(text) <= maxBytes);
    return fromPacket(JSON.parse(text.replace(/^\uFEFF/, '')));
  }

  function sameHead(a,b) {
    return a.revision === b.revision && a.fingerprint === b.fingerprint;
  }

  function summarize(data) {
    const entries = Object.entries(data.entries);
    return {
      done: entries.filter(([,e]) => e.done).length,
      stars: entries.reduce((sum,[,e]) => sum + e.stars.filter(Boolean).length,0),
      relics: entries.filter(([id]) => Campaign.collected(data,+id)).length,
      drafts: Object.keys(data.drafts).length
    };
  }

  function content(data) {
    // Ignore local metadata, viewing a chapter and device sound preferences.
    return JSON.stringify([data.profile, data.entries, data.drafts, data.stock]);
  }

  function write(store,key,data) {
    const raw = JSON.stringify(data);
    store.setItem(key,raw);
    check(store.getItem(key) === raw);
  }

  function replace(store,key,data,expected,damaged=false) {
    const previous = store.getItem(key);
    if (expected !== undefined && previous !== expected) throw new Error('Save changed');
    if (previous) {
      // If preserving the old slot fails, abort before updating the live slot.
      const backupKey = key + (damaged ? '.damaged' : '.previous');
      store.setItem(backupKey,previous);
      check(store.getItem(backupKey) === previous);
    }
    data.generation = identifier();
    write(store,key,data);
  }

  return {guestKey, legacyKey, firstVisit, legacyPacket, avatars, fresh, identifier, head, emptyHead, sameHead, portable, fromPacket,
    playerKey, cleanName, readLocal, decode, maxBytes, summarize, content, write, replace};
})();
