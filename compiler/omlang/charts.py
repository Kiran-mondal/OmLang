"""Charts drawn from the language's own primitives.

There is no plotting library behind this: a list of numbers is measured, mapped
onto a plot area with a linear scale, given ticks at round values, and then
drawn as rectangles, lines or dots through the same scene the `rect`, `line` and
`text` built-ins write to.
"""

import math

from . import scene as _scene
from .values import BuiltinRef

DEFAULT_INK = "#58a6ff"
AXIS_INK = "#8b949e"
LABEL_INK = "#c9d1d9"
MARGIN_LEFT = 44
MARGIN_BOTTOM = 30
MARGIN_TOP = 18
MARGIN_RIGHT = 16


def _numbers(values):
    if not isinstance(values, list):
        return []
    return [v for v in values if isinstance(v, (int, float)) and not isinstance(v, bool)]


def _plot_box(scene):
    return (
        MARGIN_LEFT,
        MARGIN_TOP,
        max(1, scene["width"] - MARGIN_LEFT - MARGIN_RIGHT),
        max(1, scene["height"] - MARGIN_TOP - MARGIN_BOTTOM),
    )


def _scale(value, lo, hi, start, length):
    """Map a data value onto a pixel range. A flat series sits on the baseline."""
    if hi == lo:
        return start
    return start + (value - lo) / (hi - lo) * length


def _nice_step(span, target_ticks=4):
    """A round tick step (1, 2 or 5 times a power of ten) for this span.

    The same arithmetic runs in the JavaScript engine, so both produce
    identical tick positions.
    """
    if span <= 0:
        return 1
    rough = span / max(1, target_ticks)
    magnitude = 10.0 ** math.floor(math.log10(rough))
    for factor in (1, 2, 5, 10):
        if factor * magnitude >= rough:
            return factor * magnitude
    return 10 * magnitude


def _ticks(lo, hi, target=4):
    step = _nice_step(hi - lo, target)
    if step <= 0:
        return [lo]
    start = step * int(lo / step)
    if start > lo:
        start -= step
    ticks = []
    value = start
    guard = 0
    while value <= hi + step * 0.5 and guard < 200:
        if value >= lo - step * 0.5:
            ticks.append(round(value, 10))
        value += step
        guard += 1
    return ticks


def _frame(values, ink):
    """Draw the axes, the ticks and their labels. Returns the drawing box."""
    target = _scene.current_scene()
    left, top, width, height = _plot_box(target)
    lo = min(values) if values else 0
    hi = max(values) if values else 1
    if hi == lo:
        hi = lo + 1

    # axis lines
    _scene.push_op("color", [AXIS_INK])
    _scene.push_op("line", [left, top, left, top + height])
    _scene.push_op("line", [left, top + height, left + width, top + height])

    # value ticks on the vertical axis
    for tick in _ticks(lo, hi):
        y = _scale(tick, lo, hi, top + height, -height)
        _scene.push_op("line", [left - 4, y, left, y])
        _scene.push_op("text", [_trim(tick), left - 8, y - 7, "right"])

    _scene.push_op("color", [ink])
    return left, top, width, height, lo, hi


def _trim(number):
    if isinstance(number, float) and number.is_integer():
        return str(int(number))
    return str(number)


def bar(values, ink=DEFAULT_INK):
    """A bar per value, scaled to the tallest one."""
    data = _numbers(values)
    if not data:
        return None
    left, top, width, height, lo, hi = _frame(data, ink)
    slot = width / len(data)
    bar_width = max(1.0, slot * 0.7)
    baseline = top + height
    for index, value in enumerate(data):
        x = left + slot * index + (slot - bar_width) / 2
        y = _scale(value, lo, hi, baseline, -height)
        _scene.push_op("rect", [round(x, 2), round(y, 2), round(bar_width, 2), round(baseline - y, 2)])
    return None


def line(values, ink=DEFAULT_INK):
    """A polyline through the values, evenly spaced."""
    data = _numbers(values)
    if len(data) < 2:
        return None
    left, top, width, height, lo, hi = _frame(data, ink)
    step = width / (len(data) - 1)
    points = [
        (left + step * index, _scale(value, lo, hi, top + height, -height))
        for index, value in enumerate(data)
    ]
    for index in range(len(points) - 1):
        x1, y1 = points[index]
        x2, y2 = points[index + 1]
        _scene.push_op("line", [round(x1, 2), round(y1, 2), round(x2, 2), round(y2, 2)])
    return None


def scatter(xs, ys, ink=DEFAULT_INK, radius=4):
    """Dots at (x, y) pairs."""
    data_x = _numbers(xs)
    data_y = _numbers(ys)
    count = min(len(data_x), len(data_y))
    if count == 0:
        return None
    data_x = data_x[:count]
    data_y = data_y[:count]
    left, top, width, height, lo, hi = _frame(data_y, ink)
    low_x, high_x = min(data_x), max(data_x)
    if low_x == high_x:
        high_x = low_x + 1
    for index in range(count):
        x = _scale(data_x[index], low_x, high_x, left, width)
        y = _scale(data_y[index], lo, hi, top + height, -height)
        _scene.push_op("circle", [round(x, 2), round(y, 2), radius])
    return None


CHART = {
    "bar": BuiltinRef("chart.bar", bar),
    "line": BuiltinRef("chart.line", line),
    "scatter": BuiltinRef("chart.scatter", scatter),
}
