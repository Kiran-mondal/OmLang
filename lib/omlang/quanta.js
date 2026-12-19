import { BUILTIN } from './Values';

// Each module file keeps its own small wrapper, as Charts.js and Turtle.js do.
const fn = (name, call) => ({ [BUILTIN]: true, name, fn: call });

const gcd = (a, b) => {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
};

const factorial = (n) => {
  const limit = Math.trunc(n);
  if (limit < 0) return 0;
  let total = 1;
  for (let i = 2; i <= limit; i += 1) total *= i;
  return total;
};

const fibonacci = (n) => {
  const limit = Math.max(0, Math.trunc(n));
  let a = 0;
  let b = 1;
  for (let i = 0; i < limit; i += 1) {
    const next = a + b;
    a = b;
    b = next;
  }
  return a;
};

const isPrime = (n) => {
  const value = Math.trunc(n);
  if (value < 2) return false;
  if (value % 2 === 0) return value === 2;
  for (let i = 3; i * i <= value; i += 2) {
    if (value % i === 0) return false;
  }
  return true;
};

const mean = (values) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0);

const median = (values) => {
  if (!values.length) return 0;
  const ordered = [...values].sort((a, b) => a - b);
  const middle = Math.floor(ordered.length / 2);
  if (ordered.length % 2) return ordered[middle];
  return (ordered[middle - 1] + ordered[middle]) / 2;
};

const mode = (values) => {
  if (!values.length) return null;
  const counts = new Map();
  values.forEach((v) => counts.set(v, (counts.get(v) || 0) + 1));
  let best = 0;
  counts.forEach((count) => { if (count > best) best = count; });
  for (const v of values) {
    if (counts.get(v) === best) return v;
  }
  return null;
};

const variance = (values) => {
  if (values.length < 2) return 0;
  const average = mean(values);
  return values.reduce((total, v) => total + (v - average) ** 2, 0) / values.length;
};

export const QUANTA = {
  c: 299792458.0,
  G: 6.6743e-11,
  h: 6.62607015e-34,
  hbar: 1.054571817e-34,
  e: 1.602176634e-19,
  k: 1.380649e-23,
  NA: 6.02214076e23,
  g: 9.80665,
  atm: 101325.0,
  ke: 8.9875517923e9,
  kinetic: fn('quanta.kinetic', (m, v) => 0.5 * m * v * v),
  potential: fn('quanta.potential', (m, h) => m * 9.80665 * h),
  force: fn('quanta.force', (m, a) => m * a),
  weight: fn('quanta.weight', (m) => m * 9.80665),
  work: fn('quanta.work', (f, d) => f * d),
  power: fn('quanta.power', (w, t) => (t ? w / t : 0)),
  density: fn('quanta.density', (m, v) => (v ? m / v : 0)),
  pressure: fn('quanta.pressure', (f, a) => (a ? f / a : 0)),
  ohm: fn('quanta.ohm', (v, r) => (r ? v / r : 0)),
  voltage: fn('quanta.voltage', (i, r) => i * r),
  wave: fn('quanta.wave', (f, wavelength) => f * wavelength),
  photon: fn('quanta.photon', (f) => 6.62607015e-34 * f),
  gravity: fn('quanta.gravity', (m1, m2, r) => (r ? (6.6743e-11 * m1 * m2) / (r * r) : 0)),
  escape: fn('quanta.escape', (m, r) => (r ? Math.sqrt((2 * 6.6743e-11 * m) / r) : 0)),
  celsius: fn('quanta.celsius', (k) => k - 273.15),
  kelvin: fn('quanta.kelvin', (c) => c + 273.15),
};

export const TALLY = {
  gcd: fn('tally.gcd', gcd),
  lcm: fn('tally.lcm', (a, b) => (a === 0 || b === 0 ? 0 : Math.abs(Math.trunc(a) * Math.trunc(b)) / gcd(a, b))),
  factorial: fn('tally.factorial', factorial),
  fibonacci: fn('tally.fibonacci', fibonacci),
  isPrime: fn('tally.isPrime', isPrime),
  primes: fn('tally.primes', (limit) => {
    const out = [];
    for (let n = 2; n <= Math.trunc(limit); n += 1) if (isPrime(n)) out.push(n);
    return out;
  }),
  mean: fn('tally.mean', mean),
  median: fn('tally.median', median),
  mode: fn('tally.mode', mode),
  variance: fn('tally.variance', variance),
  stddev: fn('tally.stddev', (values) => Math.sqrt(variance(values))),
  choose: fn('tally.choose', (n, k) => {
    if (k < 0 || k > n) return 0;
    return factorial(n) / (factorial(k) * factorial(n - k));
  }),
  permute: fn('tally.permute', (n, k) => {
    if (k < 0 || k > n) return 0;
    let total = 1;
    for (let i = 0; i < k; i += 1) total *= n - i;
    return total;
  }),
  clamp: fn('tally.clamp', (n, low, high) => (n < low ? low : n > high ? high : n)),
  lerp: fn('tally.lerp', (a, b, t) => a + (b - a) * t),
};
