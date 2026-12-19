"""Physics and mathematics as built-in modules.

`quanta` holds the constants and the formulas a school course needs; `tally`
holds the arithmetic and statistics that `reckon` does not cover. Both are
written once and mirrored in the JavaScript engine by hand, because the two
implementations must agree.
"""

import math

from .values import BuiltinRef


def _fn(name, function):
    return BuiltinRef(name, function)


def _gcd(a, b):
    a, b = abs(int(a)), abs(int(b))
    while b:
        a, b = b, a % b
    return a


def _lcm(a, b):
    if a == 0 or b == 0:
        return 0
    return abs(int(a) * int(b)) // _gcd(a, b)


def _factorial(n):
    n = int(n)
    if n < 0:
        return 0
    total = 1
    for i in range(2, n + 1):
        total *= i
    return total


def _fibonacci(n):
    n = int(n)
    a, b = 0, 1
    for _ in range(max(0, n)):
        a, b = b, a + b
    return a


def _is_prime(n):
    n = int(n)
    if n < 2:
        return False
    if n % 2 == 0:
        return n == 2
    limit = int(math.isqrt(n))
    for i in range(3, limit + 1, 2):
        if n % i == 0:
            return False
    return True


def _primes(limit):
    return [n for n in range(2, int(limit) + 1) if _is_prime(n)]


def _mean(values):
    if not values:
        return 0
    return sum(values) / len(values)


def _median(values):
    if not values:
        return 0
    ordered = sorted(values)
    middle = len(ordered) // 2
    if len(ordered) % 2:
        return ordered[middle]
    return (ordered[middle - 1] + ordered[middle]) / 2


def _mode(values):
    if not values:
        return None
    counts = {}
    for value in values:
        counts[value] = counts.get(value, 0) + 1
    best = max(counts.values())
    for value in values:
        if counts[value] == best:
            return value
    return None


def _variance(values):
    if len(values) < 2:
        return 0
    average = _mean(values)
    return sum((v - average) ** 2 for v in values) / len(values)


def _choose(n, k):
    n, k = int(n), int(k)
    if k < 0 or k > n:
        return 0
    return _factorial(n) // (_factorial(k) * _factorial(n - k))


def _permute(n, k):
    n, k = int(n), int(k)
    if k < 0 or k > n:
        return 0
    total = 1
    for i in range(k):
        total *= n - i
    return total


# The constants are the SI values; a program that needs more precision should
# carry its own numbers rather than trust a language module for six digits.
QUANTA = {
    "c": 299792458.0,
    "G": 6.67430e-11,
    "h": 6.62607015e-34,
    "hbar": 1.054571817e-34,
    "e": 1.602176634e-19,
    "k": 1.380649e-23,
    "NA": 6.02214076e23,
    "g": 9.80665,
    "atm": 101325.0,
    "ke": 8.9875517923e9,
    "kinetic": _fn("quanta.kinetic", lambda m, v: 0.5 * m * v * v),
    "potential": _fn("quanta.potential", lambda m, h: m * 9.80665 * h),
    "force": _fn("quanta.force", lambda m, a: m * a),
    "weight": _fn("quanta.weight", lambda m: m * 9.80665),
    "work": _fn("quanta.work", lambda f, d: f * d),
    "power": _fn("quanta.power", lambda w, t: w / t if t else 0),
    "density": _fn("quanta.density", lambda m, v: m / v if v else 0),
    "pressure": _fn("quanta.pressure", lambda f, a: f / a if a else 0),
    "ohm": _fn("quanta.ohm", lambda v, r: v / r if r else 0),
    "voltage": _fn("quanta.voltage", lambda i, r: i * r),
    "wave": _fn("quanta.wave", lambda f, wavelength: f * wavelength),
    "photon": _fn("quanta.photon", lambda f: 6.62607015e-34 * f),
    "gravity": _fn("quanta.gravity", lambda m1, m2, r: 6.67430e-11 * m1 * m2 / (r * r) if r else 0),
    "escape": _fn("quanta.escape", lambda m, r: math.sqrt(2 * 6.67430e-11 * m / r) if r else 0),
    "celsius": _fn("quanta.celsius", lambda k: k - 273.15),
    "kelvin": _fn("quanta.kelvin", lambda c: c + 273.15),
}

TALLY = {
    "gcd": _fn("tally.gcd", _gcd),
    "lcm": _fn("tally.lcm", _lcm),
    "factorial": _fn("tally.factorial", _factorial),
    "fibonacci": _fn("tally.fibonacci", _fibonacci),
    "isPrime": _fn("tally.isPrime", _is_prime),
    "primes": _fn("tally.primes", _primes),
    "mean": _fn("tally.mean", _mean),
    "median": _fn("tally.median", _median),
    "mode": _fn("tally.mode", _mode),
    "variance": _fn("tally.variance", _variance),
    "stddev": _fn("tally.stddev", lambda values: math.sqrt(_variance(values))),
    "choose": _fn("tally.choose", _choose),
    "permute": _fn("tally.permute", _permute),
    "clamp": _fn("tally.clamp", lambda n, low, high: low if n < low else high if n > high else n),
    "lerp": _fn("tally.lerp", lambda a, b, t: a + (b - a) * t),
}
