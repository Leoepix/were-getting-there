/* Explicit metric-world import only. Loading this script never reads or writes a ride. */
'use strict';
const ScaleSave = (() => {
  const version = 2;
  function validate(record, key) {
    if (key !== 'wgt' && key !== 'wgt-dev') throw Error('Unsupported save key');
    if (!record || typeof record !== 'object' || Array.isArray(record) ||
        (key === 'wgt' && record.v !== 1)) throw Error('Unsupported save');
    if (![undefined, 1, version].includes(record.coordinateVersion)) throw Error('Unsupported coordinate version');
  }

  // Input is a JSON save. Only explicitly known map coordinates can be projected.
  function convert(record, project, {key = 'wgt', resolvePlayer} = {}) {
    validate(record, key);
    const s = JSON.parse(JSON.stringify(record));
    if (s.coordinateVersion === version) return s;
    const pair = (p, field) => {
      if (!Array.isArray(p) || !Number.isFinite(p[0]) || !Number.isFinite(p[1]))
        throw Error('Invalid coordinates at ' + field);
      return [p[0], p[1]];
    };
    function move(p, field, i = 0) {
      const source = Array.isArray(p) ? p.slice(i) : [p.x, p.z];
      const [x, z] = pair(source, field);
      let result = pair(project(x, z, field), field);
      if (field === 'pos' && resolvePlayer) result = pair(resolvePlayer(...result), field);
      if (Array.isArray(p)) [p[i], p[i + 1]] = result;
      else [p.x, p.z] = result;
    }
    function list(items, field) {
      if (items === undefined) return [];
      if (!Array.isArray(items)) throw Error('Invalid list at ' + field);
      return items;
    }
    if (key === 'wgt-dev') {
      for (const pin of list(s.pins, 'pins')) move(pin, 'pins');
    } else {
      if (s.pos != null) move(s.pos, 'pos');
      if (s.wp != null) move(s.wp, 'wp');
      for (const line of list(s.plus?.r, 'plus.r')) {
        if (!Array.isArray(line.p)) throw Error('Invalid line');
        for (const point of line.p) move(point, 'plus.r.p');
      }
      for (const prop of list(s.sb?.put, 'sb.put')) move(prop, 'sb.put', 1);
      // Legacy track mileage displays as dist / 300 km. Metric builds use dist / 1000.
      if (s.stats?.dist != null) {
        if (!Number.isFinite(s.stats.dist) || !Number.isFinite(s.stats.dist / .3))
          throw Error('Invalid track distance');
        s.stats.dist /= .3;
      }
    }
    s.coordinateVersion = version;
    return s;
  }

  // Keep the source key as the backup. The first ordinary gameplay save commits
  // the imported ride under the isolated preview key, only after Continue.
  function read(storage, scale, source = 'wgt') {
    if (source !== 'wgt' && source !== 'wgt-dev') throw Error('Unsupported save key');
    const key = source === 'wgt' ? scale.save : scale.dev;
    const current = storage.getItem(key);
    if (!scale.metric || current !== null) return current;
    const legacy = storage.getItem(source);
    if (legacy === null) return null;
    const project = (x,z) => typeof Far !== 'undefined' && x < Far.legacyEdge
      ? [x + Far.shift,z] : scale.fromLegacy(x,z);
    return JSON.stringify(convert(JSON.parse(legacy), project, {key: source}));
  }

  function nearest(x, z, safe) {
    if (safe(x,z)) return [x,z];
    for (let r = 1; r <= 32; r++) {
      const samples = Math.ceil(2 * Math.PI * r);
      for (let i = 0; i < samples; i++) {
        const angle = i * 2 * Math.PI / samples;
        const X = x + r * Math.sin(angle), Z = z + r * Math.cos(angle);
        if (safe(X,Z)) return [X,Z];
      }
    }
    return null;
  }

  // Game.begin calls this after dropping the title train. Stream around the
  // destination first, since title-screen colliders belong to a different tile.
  function prepareResume(save) {
    if (!save.pos) return;
    const [x,z] = save.pos;
    const extent = (TN - 1) * TG;
    const inBounds = (X,Z) => X >= Math.min(TX0, Far.C[0] - 832) && X < TX0 + extent &&
      Z >= TZ0 && Z < TZ0 + extent && (X >= TX0 || (Z >= -1500 && Z <= 2100));
    if (!inBounds(x,z)) { save.pos = null; return; }
    const p = V3(x,0,z);
    if (x < TX0) Far.see(x);
    streamWorld(null, 0, p, true);
    Game.stations(0, true, p);
    streamNear(p,90);
    const safe = nearest(x, z, (X,Z) => {
      if (!inBounds(X,Z)) return false;
      const y = groundY(X,Z);
      if (!Number.isFinite(y)) return false;
      if (isWater(X,Z) && !deckAt(X,Z,y) && pierY(X,Z)<-999 && terr(X,Z)<=waterY(X,Z)+.1) return false;
      const q = {x:X, y:y+.1, z:Z};
      return !solidAt(X,Z,.4) && !collide(q,.4) && !collideLive(q,.4,y);
    });
    // Null follows the regular transit-stop fallback, never a guessed position.
    if (safe) [save.pos[0],save.pos[1]] = safe;
    else save.pos = null;
  }
  return {version, convert, read, prepareResume};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = ScaleSave;
