"""Token storage and request checks for the MCP endpoint.

The token lives in its own file (not settings.json) so that GET /api/wfm/settings,
settings export and full backups never carry it.
"""

import hmac
import ipaddress
import os
import secrets
import threading
from urllib.parse import urlsplit

from ..config import DATA_DIR

TOKEN_FILE = DATA_DIR / "mcp_token.txt"
_lock = threading.Lock()


def get_token(create: bool = True) -> str:
    """Return the current token, creating one on first use."""
    with _lock:
        try:
            tok = TOKEN_FILE.read_text(encoding="utf-8").strip()
        except FileNotFoundError:
            tok = ""
        if not tok and create:
            tok = _write_new_token()
        return tok


def regenerate_token() -> str:
    with _lock:
        return _write_new_token()


def _write_new_token() -> str:
    tok = "wfs_" + secrets.token_urlsafe(32)
    TOKEN_FILE.parent.mkdir(parents=True, exist_ok=True)
    tmp = TOKEN_FILE.with_suffix(".tmp")
    tmp.write_text(tok, encoding="utf-8")
    os.replace(tmp, TOKEN_FILE)
    return tok


def check_token(auth_header: str) -> bool:
    """Constant-time comparison of 'Authorization: Bearer <token>'."""
    if not auth_header:
        return False
    scheme, _, value = auth_header.strip().partition(" ")
    if scheme.lower() != "bearer" or not value.strip():
        return False
    expected = get_token(create=False)
    if not expected:
        return False
    return hmac.compare_digest(value.strip().encode("utf-8"), expected.encode("utf-8"))


def _is_loopback_host(host: str) -> bool:
    host = (host or "").strip().strip("[]").lower()
    if host == "localhost" or host.endswith(".localhost"):
        return True
    try:
        return ipaddress.ip_address(host).is_loopback
    except ValueError:
        return False


def same_origin_or_loopback(origin: str, host_header: str) -> bool:
    """For the Settings-tab management API (token show/regenerate, enable switch).
    ComfyUI may run with --enable-cors-header, which lets any website call its API, so a
    browser request must come from the Studio page itself (same origin) or from loopback."""
    if not origin:
        return True  # not a browser cross-site request
    if origin_allowed(origin):
        return True
    try:
        return urlsplit(origin).netloc.lower() == (host_header or "").lower()
    except ValueError:
        return False


def origin_allowed(origin: str) -> bool:
    """MCP spec: servers MUST validate Origin to stop DNS rebinding.
    No Origin header (non-browser clients) is fine; a browser Origin must be loopback."""
    if not origin:
        return True
    if origin == "null":
        return False
    try:
        host = urlsplit(origin).hostname or ""
    except ValueError:
        return False
    return _is_loopback_host(host)
