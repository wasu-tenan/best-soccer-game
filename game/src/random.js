// Seeded RNG: a tiny mulberry32 so demo states and crowd dots render
// identically on every run. The live match uses Math.random; the
// deterministic ?shot= scenes always pass seed 1.

export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Deterministic pick from a list, for crowd dots and confetti colours.
export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}
