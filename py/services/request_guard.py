"""Request guards for every Workflow Studio route (CSRF / DNS rebinding / stored XSS).

The API has no login, so a web page opened in the same browser must not be able to use it:
- Host: a DNS-rebinding page looks same-origin to the browser but reaches us under its own domain
  name. Only loopback names, IP addresses and names listed by the operator are accepted.
- Origin / Sec-Fetch-Site: requests started by another site are refused, also when ComfyUI runs
  with --enable-cors-header. Non-browser clients send neither header and are unaffected.
- Files that users can add (images, SVG, thumbnails) come from ComfyUI's own origin, so scripts
  inside them must not run when a file is opened directly.

- ComfyUI's own /userdata API reads and writes everything below user/default, which includes our data
  folder: settings, API keys and the MCP token. It is closed for that folder.

Settings that decide which folders the API can reach need the confirmation code (see owner_check).
"""

import asyncio
import os
from urllib.parse import unquote

from aiohttp import web

from ..config import DATA_DIR, is_unc
from ..mcp_server.security import host_allowed, same_origin_or_loopback
from .owner_check import is_owner

PAGE = "/wfm"
MCP_ENDPOINT = "/wfm/mcp"   # has its own token and Origin check
_PREFIXES = ("/api/wfm/", "/wfm/", "/wfm_data/")
_FILE_PREFIXES = ("/wfm_data/", "/wfm/gallery/image/", "/wfm/gallery/model3d/",
                  "/api/wfm/models/preview", "/api/wfm/controlnet/presets/thumbnail")
# <img>, <video> and fetch() are unaffected; only opening the file as a page is restricted
_FILE_CSP = ("default-src 'none'; img-src 'self' data:; media-src 'self'; font-src data:; "
             "style-src 'unsafe-inline'; sandbox")

REMOTE_FOLDERS_ENV = "WFS_ALLOW_REMOTE_FOLDER_SETTINGS"
FOLDER_SETTING_KEYS = ("workflows_dir", "models_dir", "gallery_output_dir")
OWNER_CODE_REQUIRED = "owner_code_required"
_USERDATA_PREFIXES = ("/userdata/", "/api/userdata/")


def _error(message: str, code: str) -> web.Response:
    return web.json_response({"status": "error", "error": message, "message": message, "error_code": code}, status=403)


def is_cross_site(request) -> bool:
    """True for a browser request started by another site (other loopback ports are trusted)."""
    origin = request.headers.get("Origin", "")
    if origin:
        return not same_origin_or_loopback(origin, request.headers.get("Host", ""))
    return request.headers.get("Sec-Fetch-Site", "") == "cross-site"


def _is_our_data(value: str) -> bool:
    """True when a /userdata file name points into DATA_DIR. realpath also expands Windows 8.3 names."""
    root = os.path.normcase(os.path.realpath(DATA_DIR))
    for name in {value, unquote(value)}:   # ComfyUI decodes a name that still contains "%" once more
        if "\x00" in name:
            return True
        path = os.path.abspath(os.path.join(DATA_DIR.parent, name))
        if is_unc(path) and not is_unc(str(DATA_DIR)):
            continue   # refused by ComfyUI; realpath would already connect to that host
        real = os.path.normcase(os.path.realpath(path))
        if real == root or real.startswith(root + os.sep):
            return True
    return False


@web.middleware
async def guard(request, handler):
    path = request.path
    if path.startswith(_USERDATA_PREFIXES):
        for value in request.match_info.values():
            if await asyncio.to_thread(_is_our_data, value):
                return _error("The Workflow Studio data folder is not available through this API", "data_folder")
        return await handler(request)
    is_page = path.rstrip("/") == PAGE
    if path == MCP_ENDPOINT or not (is_page or path.startswith(_PREFIXES)):
        return await handler(request)
    if not host_allowed(request.headers.get("Host", "")):
        message = ("Host name not allowed. Open Workflow Studio via localhost or an IP address, or add the host name "
                   "to WFS_ALLOWED_HOSTS in the .env file in the Workflow Studio folder and restart ComfyUI")
        return web.Response(status=403, text=message) if is_page else _error(message, "host_not_allowed")
    if not is_page and is_cross_site(request):   # a link to the page itself is fine
        return _error("Cross-site request blocked", "cross_site")
    return await handler(request)


async def harden_files(request, response):
    if request.path.startswith(_FILE_PREFIXES):
        response.headers["Content-Security-Policy"] = _FILE_CSP
        response.headers["X-Content-Type-Options"] = "nosniff"


def may_change_folders(request) -> bool:
    """Whoever sets these folders decides what the API can read, move and delete. May read a file."""
    if os.environ.get(REMOTE_FOLDERS_ENV, "").strip().lower() in ("1", "true", "yes"):
        return True
    return is_owner(request)


def folder_change_refused() -> web.Response:
    return _error("Changing folders needs the confirmation code", OWNER_CODE_REQUIRED)
