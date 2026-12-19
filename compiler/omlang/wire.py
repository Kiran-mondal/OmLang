"""The `wire` module: reading from the network.

A language that can open a connection can also send a file somewhere, so this
is deliberately narrow: a URL, a timeout, a size cap, and text back. No raw
sockets, no listening, no arbitrary ports. The browser engine cannot do this
synchronously and says so rather than pretending.
"""

import urllib.error
import urllib.request

from .errors import OmLangError
from .values import BuiltinRef

TIMEOUT = 10          # seconds
MAX_BYTES = 1_000_000  # 1 MB, so a runaway download cannot fill memory
USER_AGENT = "OmLang/0.8 (a small language; +https://omlang.quarry.dpdns.org)"


def _fn(name, function):
    return BuiltinRef(name, function)


def _fetch(url, data=None):
    if not isinstance(url, str) or not url.startswith(("http://", "https://")):
        raise OmLangError(
            f"wire needs an http or https address, got '{url}'", None, "Runtime")
    request = urllib.request.Request(url, data=data, headers={"User-Agent": USER_AGENT})
    try:
        with urllib.request.urlopen(request, timeout=TIMEOUT) as response:
            body = response.read(MAX_BYTES)
            return body.decode("utf-8", "replace"), response.status
    except urllib.error.HTTPError as error:
        return "", error.code
    except urllib.error.URLError as error:
        raise OmLangError(f"wire could not reach {url}: {error.reason}", None, "Runtime")
    except TimeoutError:
        raise OmLangError(f"wire gave up on {url} after {TIMEOUT} seconds", None, "Runtime")


def get(url):
    """The page at a URL, as text."""
    body, _ = _fetch(url)
    return body


def post(url, body):
    """Send a body, return what comes back."""
    text, _ = _fetch(url, data=str(body).encode("utf-8"))
    return text


def status(url):
    """The HTTP status code, without keeping the body."""
    _, code = _fetch(url)
    return code


WIRE = {
    "get": _fn("wire.get", get),
    "post": _fn("wire.post", post),
    "status": _fn("wire.status", status),
    "timeout": TIMEOUT,
    "maxBytes": MAX_BYTES,
}
