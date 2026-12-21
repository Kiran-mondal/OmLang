"""Shapes a program would otherwise have to build from lines.

`glyph` sits on top of the scene: every shape here is drawn with the same
line, circle and rectangle operations a program already has, so it works in
both engines and needs no new SVG support.
"""

import math

from . import scene as _scene
from .values import BuiltinRef


def _fn(name, function):
    return BuiltinRef(name, function)


def polygon(points, ink=None):
    """A closed shape through the points, given as [[x, y], [x, y], ...]."""
    if not isinstance(points, list) or len(points) < 2:
        return None
    if ink:
        _scene.push_op("color", [ink])
    for i in range(len(points) - 1):
        a, b = points[i], points[i + 1]
        _scene.push_op("line", [a[0], a[1], b[0], b[1]])
    first, last = points[0], points[-1]
    _scene.push_op("line", [last[0], last[1], first[0], first[1]])
    return None


def star(cx, cy, outer, inner, points=5, ink=None):
    """A star with the given number of points."""
    if ink:
        _scene.push_op("color", [ink])
    count = max(3, int(points))
    path = []
    for i in range(count * 2):
        radius = outer if i % 2 == 0 else inner
        angle = math.pi * i / count - math.pi / 2
        path.append([cx + math.cos(angle) * radius, cy + math.sin(angle) * radius])
    return polygon(path)


def arc(cx, cy, radius, start=0, end=360, steps=24, ink=None):
    """A curve around a centre, from one angle to another, in degrees."""
    if ink:
        _scene.push_op("color", [ink])
    count = max(2, int(steps))
    span = (end - start) / count
    previous = None
    for i in range(count + 1):
        angle = math.radians(start + span * i)
        point = [cx + math.cos(angle) * radius, cy + math.sin(angle) * radius]
        if previous is not None:
            _scene.push_op("line", [previous[0], previous[1], point[0], point[1]])
        previous = point
    return None


def wedge(cx, cy, radius, start=0, end=90, steps=18, ink=None):
    """A pie slice: the arc, plus the two lines back to the centre."""
    if ink:
        _scene.push_op("color", [ink])
    count = max(2, int(steps))
    span = (end - start) / count
    previous = None
    for i in range(count + 1):
        angle = math.radians(start + span * i)
        point = [cx + math.cos(angle) * radius, cy + math.sin(angle) * radius]
        if previous is not None:
            _scene.push_op("line", [previous[0], previous[1], point[0], point[1]])
        else:
            _scene.push_op("line", [cx, cy, point[0], point[1]])
        previous = point
    _scene.push_op("line", [cx, cy, previous[0], previous[1]])
    return None


def ring(cx, cy, radius, thickness=6, steps=36, ink=None):
    """A circle drawn as a ring of dots, so it reads as an outline."""
    if ink:
        _scene.push_op("color", [ink])
    count = max(8, int(steps))
    for i in range(count):
        angle = 2 * math.pi * i / count
        x = cx + math.cos(angle) * radius
        y = cy + math.sin(angle) * radius
        _scene.push_op("circle", [x, y, thickness / 2])
    return None


def arrow(x1, y1, x2, y2, head=12, ink=None):
    """A line with a head at the far end."""
    if ink:
        _scene.push_op("color", [ink])
    _scene.push_op("line", [x1, y1, x2, y2])
    angle = math.atan2(y2 - y1, x2 - x1)
    for turn in (math.radians(150), math.radians(-150)):
        hx = x2 + math.cos(angle + turn) * head
        hy = y2 + math.sin(angle + turn) * head
        _scene.push_op("line", [x2, y2, hx, hy])
    return None


def grid(cols, rows, left, top, cell, gap=0, ink=None):
    """A grid of dots, which is the fastest way to show a coordinate space."""
    if ink:
        _scene.push_op("color", [ink])
    for r in range(int(rows)):
        for c in range(int(cols)):
            x = left + c * (cell + gap)
            y = top + r * (cell + gap)
            _scene.push_op("circle", [x, y, cell / 6])
    return None


GLYPH = {
    "polygon": _fn("glyph.polygon", polygon),
    "star": _fn("glyph.star", star),
    "arc": _fn("glyph.arc", arc),
    "wedge": _fn("glyph.wedge", wedge),
    "ring": _fn("glyph.ring", ring),
    "arrow": _fn("glyph.arrow", arrow),
    "grid": _fn("glyph.grid", grid),
}
