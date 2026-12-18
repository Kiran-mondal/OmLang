"""A turtle that walks the scene, the way the teaching turtles do.

State lives per run: the first call after a new scene starts puts the turtle at
the origin with the pen down and its nose pointing right.
"""

import math

from . import scene as _scene
from .values import BuiltinRef

DEFAULT_INK = "#58a6ff"

_state = {"scene": None, "x": 0.0, "y": 0.0, "heading": 0.0, "pen": True, "ink": DEFAULT_INK}


def _home():
    """Start at the bottom-left of the canvas, pointing right."""
    target = _scene.current_scene()
    if _state["scene"] is target:
        return target
    _state["scene"] = target
    _state["x"] = 24.0
    _state["y"] = target["height"] - 24.0
    _state["heading"] = 0.0
    _state["pen"] = True
    _state["ink"] = DEFAULT_INK
    return target


def reset():
    _state["scene"] = None


def forward(distance):
    """Move forward, drawing a line when the pen is down. 0 degrees points right."""
    _home()
    if not isinstance(distance, (int, float)) or isinstance(distance, bool):
        return None
    radians = math.radians(_state["heading"])
    x0, y0 = _state["x"], _state["y"]
    x1 = x0 + math.cos(radians) * distance
    y1 = y0 - math.sin(radians) * distance
    if _state["pen"]:
        _scene.push_op("color", [_state["ink"]])
        _scene.push_op("line", [round(x0, 2), round(y0, 2), round(x1, 2), round(y1, 2)])
    _state["x"], _state["y"] = x1, y1
    return None


def back(distance):
    return forward(-distance if isinstance(distance, (int, float)) else 0)


def turn(degrees):
    """Turn anticlockwise; negative turns clockwise."""
    _home()
    if isinstance(degrees, (int, float)) and not isinstance(degrees, bool):
        _state["heading"] = (_state["heading"] + degrees) % 360
    return None


def right(degrees):
    return turn(-degrees if isinstance(degrees, (int, float)) else 0)


def pen_up():
    _home()
    _state["pen"] = False
    return None


def pen_down():
    _home()
    _state["pen"] = True
    return None


def color(value):
    _home()
    if isinstance(value, str):
        _state["ink"] = value
    return None


def go(x, y):
    """Jump to a point without drawing."""
    _home()
    if isinstance(x, (int, float)) and isinstance(y, (int, float)):
        _state["x"], _state["y"] = float(x), float(y)
    return None


def line_to(x, y):
    """Draw a straight line from here to (x, y) and stay there.

    `go` jumps without drawing; this is the one that leaves a mark, which is
    what a parametric curve needs.
    """
    _home()
    if not isinstance(x, (int, float)) or not isinstance(y, (int, float)):
        return None
    x0, y0 = _state["x"], _state["y"]
    if _state["pen"]:
        _scene.push_op("color", [_state["ink"]])
        _scene.push_op("line", [round(x0, 2), round(y0, 2), round(x, 2), round(y, 2)])
    _state["x"], _state["y"] = float(x), float(y)
    return None


def position():
    _home()
    return [_state["x"], _state["y"]]


def heading():
    _home()
    return _state["heading"]


TURTLE = {
    "forward": BuiltinRef("turtle.forward", forward),
    "back": BuiltinRef("turtle.back", back),
    "turn": BuiltinRef("turtle.turn", turn),
    "right": BuiltinRef("turtle.right", right),
    "pen_up": BuiltinRef("turtle.pen_up", pen_up),
    "pen_down": BuiltinRef("turtle.pen_down", pen_down),
    "color": BuiltinRef("turtle.color", color),
    "go": BuiltinRef("turtle.go", go),
    "line_to": BuiltinRef("turtle.line_to", line_to),
    "position": BuiltinRef("turtle.position", position),
    "heading": BuiltinRef("turtle.heading", heading),
}
