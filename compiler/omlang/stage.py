"""Composing a picture: a background, a frame, a title, a caption, a legend.

`scene` sits on top of the drawing operations, like `glyph` does: every shape
here is a line, a circle or a text, so it works in both engines and needs no
new SVG support.
"""

from . import scene as _scene
from .values import BuiltinRef


def _fn(name, function):
    return BuiltinRef(name, function)


def _canvas():
    target = _scene.current_scene()
    return target["width"], target["height"]


def _ink(colour):
    if isinstance(colour, str) and colour:
        _scene.push_op("color", [colour])


def background(colour=None):
    """Fill the whole canvas with a colour and start a fresh drawing."""
    target = _scene.reset_scene()
    target["ops"].append({"op": "clear", "args": [colour if isinstance(colour, str) else None]})
    return None


def frame(x, y, w, h, ink=None):
    """A rectangle border: four lines, nothing filled in."""
    _ink(ink)
    _scene.push_op("line", [x, y, x + w, y])
    _scene.push_op("line", [x + w, y, x + w, y + h])
    _scene.push_op("line", [x + w, y + h, x, y + h])
    _scene.push_op("line", [x, y + h, x, y])
    return None


def divider(y, ink=None):
    """A line right across the canvas at height y."""
    width, _height = _canvas()
    _ink(ink)
    _scene.push_op("line", [0, y, width, y])
    return None


def title(words, ink=None):
    """A centred title at the top of the canvas."""
    width, _height = _canvas()
    _ink(ink)
    _scene.push_op("text", [str(words), width / 2, 28, "center", 20])
    return None


def caption(words, ink=None):
    """A centred line at the bottom of the canvas."""
    width, height = _canvas()
    _ink(ink)
    _scene.push_op("text", [str(words), width / 2, height - 12, "center", 12])
    return None


def legend(names, inks=None):
    """A row of dots with their names along the top-left."""
    if not isinstance(names, list):
        return None
    for index, name in enumerate(names):
        colour = None
        if isinstance(inks, list) and index < len(inks):
            colour = inks[index]
        _ink(colour)
        _scene.push_op("circle", [16 + index * 96, 18, 5])
        _scene.push_op("text", [str(name), 26 + index * 96, 22, "left", 12])
    return None


SCENE = {
    "background": _fn("scene.background", background),
    "frame": _fn("scene.frame", frame),
    "divider": _fn("scene.divider", divider),
    "title": _fn("scene.title", title),
    "caption": _fn("scene.caption", caption),
    "legend": _fn("scene.legend", legend),
}
