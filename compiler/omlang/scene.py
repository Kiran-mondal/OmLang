"""Drawing: a run records commands instead of pixels.

The same scene can be drawn by the browser IDE, exported as SVG here, or
ignored entirely.
"""

from xml.sax.saxutils import escape

from .errors import OmLangError

DEFAULT_WIDTH = 480
DEFAULT_HEIGHT = 320
DEFAULT_INK = "#58a6ff"
MAX_OPS = 10000

_active = None


def begin_scene():
    global _active
    _active = {"width": DEFAULT_WIDTH, "height": DEFAULT_HEIGHT, "ops": []}
    return _active


def current_scene():
    global _active
    if _active is None:
        begin_scene()
    return _active


def reset_scene():
    global _active
    width = _active["width"] if _active else DEFAULT_WIDTH
    height = _active["height"] if _active else DEFAULT_HEIGHT
    _active = {"width": width, "height": height, "ops": []}
    return _active


def push_op(op, args):
    scene = current_scene()
    if len(scene["ops"]) >= MAX_OPS:
        # it used to drop the rest silently, which looked like a broken picture
        raise OmLangError(
            f"The drawing already has {MAX_OPS} shapes; the picture stops there",
            None, "Limit",
        )
    scene["ops"].append({"op": op, "args": args})


def _num(value):
    """A coordinate as text: whole numbers without a trailing .0."""
    if isinstance(value, float) and value.is_integer():
        return str(int(value))
    return str(value)


def to_svg(scene):
    """Render a scene as a standalone SVG document."""
    width = scene["width"]
    height = scene["height"]
    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" '
        f'viewBox="0 0 {width} {height}">',
        f'  <rect width="{width}" height="{height}" fill="#0d1117"/>',
    ]

    ink = DEFAULT_INK
    for entry in scene["ops"]:
        op = entry["op"]
        args = entry["args"]
        if op == "clear":
            parts.append(f'  <rect width="{width}" height="{height}" fill="{escape(str(args[0] or "#0d1117"))}"/>')
        elif op == "color":
            ink = args[0] or DEFAULT_INK
        elif op == "rect":
            x, y, w, h = args
            parts.append(f'  <rect x="{_num(x)}" y="{_num(y)}" width="{_num(w)}" height="{_num(h)}" fill="{escape(str(ink))}"/>')
        elif op == "circle":
            x, y, r = args
            parts.append(f'  <circle cx="{_num(x)}" cy="{_num(y)}" r="{_num(max(0, r))}" fill="{escape(str(ink))}"/>')
        elif op == "line":
            x1, y1, x2, y2 = args
            parts.append(
                f'  <line x1="{_num(x1)}" y1="{_num(y1)}" x2="{_num(x2)}" y2="{_num(y2)}" '
                f'stroke="{escape(str(ink))}" stroke-width="2"/>'
            )
        elif op == "text":
            value, x, y = args[0], args[1], args[2]
            align = args[3] if len(args) > 3 else "left"
            size = args[4] if len(args) > 4 else 14
            anchor = {"right": "end", "center": "middle"}.get(align, "start")
            parts.append(
                f'  <text x="{_num(x)}" y="{_num(y)}" fill="{escape(str(ink))}" font-size="{_num(size)}" '
                f'font-family="monospace" text-anchor="{anchor}" '
                f'dominant-baseline="text-before-edge">{escape(str(value))}</text>'
            )

    parts.append("</svg>")
    return "\n".join(parts)
