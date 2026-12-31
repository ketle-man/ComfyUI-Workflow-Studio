"""Token storage and request checks for the MCP endpoint.

The token and the on/off switches live in their own files (not settings.json) so that
GET/POST /api/wfm/settings, settings export/import and full backups never carry or change
them: only the management API (/api/wfm/mcp/*) can, after the confirmation code.
"""

import hmac
import ipaddress
import json
import os
import secrets
import threading
from urllib.parse import urlsplit

from ..config import DATA_DIR

TOKEN_FILE = DATA_DIR / "mcp_token.txt"
CONFIG_FILE = DATA_DIR / "mcp_config.json"
# Files that hold MCP secrets/switches: never exported, never restored from a backup.
PROTECTED_FILES = ("mcp_token.txt", "mcp_config.json")
_lock = threading.Lock()


def load_flags() -> tuple:
    """(enabled, allow_write). Both default to False."""
    try:
        data = json.loads(CONFIG_FILE.read_text(encoding="utf-8"))
    except (FileNotFoundError, ValueError, OSError):
        data = {}
    if not isinstance(data, dict):
        data = {}
    return bool(data.get("enabled") is True), bool(data.get("allow_write") is True)


def save_flags(enabled=None, allow_write=None) -> tuple:
    with _lock:
        cur_enabled, cur_write = load_flags()
        data = {"enabled": cur_enabled if enabled is None else bool(enabled),
                "allow_write": cur_write if allow_write is None else bool(allow_write)}
        CONFIG_FILE.parent.mkdir(parents=True, exist_ok=True)
        tmp = CONFIG_FILE.with_suffix(".tmp")
        tmp.write_text(json.dumps(data), encoding="utf-8")
        os.replace(tmp, CONFIG_FILE)
        return data["enabled"], data["allow_write"]


def is_protected_entry(name: str) -> bool:
    """True when a ZIP entry name would land on one of PROTECTED_FILES. Windows drops trailing
    dots and spaces from a path segment and ':' opens an alternate data stream, so compare the
    last segment the way the filesystem will."""
    last = str(name or "").replace("\\", "/").rsplit("/", 1)[-1]
    last = last.split(":", 1)[0].rstrip(". ").lower()
    return last in PROTECTED_FILES


def is_protected_path(target) -> bool:
    """True when a resolved path is TOKEN_FILE or CONFIG_FILE itself. Name matching alone
    misses Windows 8.3 short names (MCP_TO~1.TXT is mcp_token.txt), so compare the real
    paths (realpath expands short names of existing files) and, when both exist, the files."""
    for p in (TOKEN_FILE, CONFIG_FILE):
        try:
            if os.path.normcase(os.path.realpath(target)) == os.path.normcase(os.path.realpath(p)):
                return True
        except (OSError, ValueError):
            pass
        try:
            if os.path.exists(target) and p.exists() and os.path.samefile(target, p):
                return True
        except (OSError, ValueError):
            pass
    return False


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


def _allowed_host_names() -> set:
    raw = os.environ.get("WFS_ALLOWED_HOSTS", "") + "," + os.environ.get("WFS_MCP_ALLOWED_HOSTS", "")
    return {h.strip().lower() for h in raw.split(",") if h.strip()}


def host_allowed(host_header: str) -> bool:
    """Host header check against DNS rebinding: a rebinding attack reaches us under the
    attacker's domain name, so accept only loopback names, IP literals (LAN access with
    --listen) and names listed in WFS_ALLOWED_HOSTS or WFS_MCP_ALLOWED_HOSTS (comma-separated)."""
    try:
        host = urlsplit("//" + (host_header or "")).hostname or ""
    except ValueError:
        return False
    if not host:
        return False
    if _is_loopback_host(host):
        return True
    try:
        ipaddress.ip_address(host)
        return True
    except ValueError:
        pass
    return host in _allowed_host_names()


def same_origin_or_loopback(origin: str, host_header: str) -> bool:
    """For the Settings-tab management API (token show/regenerate, enable switch).
    ComfyUI may run with --enable-cors-header, which lets any website call its API, so a
    browser request must come from the Studio page itself (same origin) or from loopback.
    The Host must also pass host_allowed(), or a DNS-rebinding page (Origin == Host ==
    attacker's domain, resolving to 127.0.0.1) would count as same origin."""
    if not host_allowed(host_header):
        return False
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
