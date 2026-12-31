"""Confirmation code: proves that a request comes from someone who can open the plugin folder.

Some settings decide which files the API can reach (folders, the G'MIC-Qt path, tagging any folder)
or who can use the MCP tools (token, switches), and the API has no login. The peer address cannot tell the owner's browser from others: a relay on
this machine (reverse proxy, tailscale serve) makes every visitor look local. So the browser asks for
a one-time code, the server writes it to CODE_FILE, and whoever can read that file types it in.
The browser then keeps a session, so the code is needed once per browser.

Both files are in the plugin folder, not in DATA_DIR: ComfyUI's own /userdata API reads and writes
everything below user/default. Not on the console either: ComfyUI serves that at /internal/logs.
"""

import hashlib
import hmac
import json
import logging
import os
import secrets
import threading
import time

from ..config import PLUGIN_DIR

logger = logging.getLogger(__name__)

HEADER = "X-WFS-Owner"
CODE_FILE = PLUGIN_DIR / "owner_code.txt"
SESSIONS_FILE = PLUGIN_DIR / "owner_sessions.json"   # {sha256 of the session: expiry}
CODE_TTL = 300
SESSION_TTL = 180 * 24 * 3600
_MAX_SESSIONS = 50
_CODE_CHARS = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"   # no 0/O, 1/I

_lock = threading.Lock()
_code = None   # (code, monotonic expiry)


def _write_private(path, text: str) -> None:
    tmp = path.with_name(path.name + ".tmp")
    fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        f.write(text)
    os.replace(tmp, path)


def _load_sessions() -> dict:
    try:
        data = json.loads(SESSIONS_FILE.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}
    now = time.time()
    if not isinstance(data, dict):
        return {}
    return {k: v for k, v in data.items() if isinstance(v, (int, float)) and v > now}


def _digest(session: str) -> str:
    return hashlib.sha256(session.encode("utf-8")).hexdigest()


def request_code() -> bool:
    """Write a one-time code to CODE_FILE. A code that is still valid is written again rather than
    replaced, so other clients cannot invalidate it by asking. False when it cannot be written."""
    global _code
    with _lock:
        now = time.monotonic()
        if not _code or _code[1] <= now:
            _code = ("".join(secrets.choice(_CODE_CHARS) for _ in range(8)), now + CODE_TTL)
        try:
            _write_private(CODE_FILE, f"{_code[0][:4]}-{_code[0][4:]}\n")
        except OSError as e:
            logger.error("Confirmation code could not be written to %s: %s", CODE_FILE, e)
            return False
        return True


def redeem_code(value) -> str:
    """The right code (usable once) -> a new session, else ''. 32^8 codes and 5 minutes: guessing is
    hopeless, so wrong tries do not cancel the code (that would let others block it)."""
    global _code
    given = "".join(c for c in str(value or "")[:40].upper() if c.isalnum())
    with _lock:
        if (not _code or _code[1] <= time.monotonic()
                or not hmac.compare_digest(given.encode("utf-8"), _code[0].encode("utf-8"))):
            return ""
        _code = None
        try:
            CODE_FILE.unlink(missing_ok=True)
        except OSError:
            pass   # the code in it no longer works
        sessions = _load_sessions()
        while len(sessions) >= _MAX_SESSIONS:
            del sessions[min(sessions, key=sessions.get)]
        session = secrets.token_urlsafe(32)
        sessions[_digest(session)] = time.time() + SESSION_TTL
        _write_private(SESSIONS_FILE, json.dumps(sessions))
        return session


def is_owner(request) -> bool:
    """True for a request from a browser in which the confirmation code was entered."""
    session = request.headers.get(HEADER, "")
    if not session or len(session) > 200:
        return False
    with _lock:
        return _digest(session) in _load_sessions()
