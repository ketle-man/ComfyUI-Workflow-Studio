"""Built-in MCP server endpoint and its Settings-tab management API.

POST /wfm/mcp            MCP Streamable HTTP endpoint (JSON responses, no sessions)
GET|DELETE /wfm/mcp      405 (no server-initiated SSE stream, no sessions)
GET  /api/wfm/mcp/status   enabled / allow_write / has_token for the Settings tab
POST /api/wfm/mcp/config   {enabled?, allow_write?}
POST /api/wfm/mcp/token    {action: "show" | "regenerate"} -> {token}

The two POST routes need the confirmation code (services/owner_check.py).
"""

import asyncio
import ipaddress
import json
import logging

from aiohttp import web

from ..mcp_server import protocol, security
from ..mcp_server.tools import Api
from ..config import PLUGIN_DIR
from ..services.owner_check import is_owner
from ..services.request_guard import OWNER_CODE_REQUIRED

logger = logging.getLogger(__name__)

ENDPOINT = "/wfm/mcp"


def setup_routes(app):
    app.router.add_post(ENDPOINT, handle_mcp)
    app.router.add_get(ENDPOINT, handle_not_allowed)
    app.router.add_delete(ENDPOINT, handle_not_allowed)
    app.router.add_get("/api/wfm/mcp/status", handle_status)
    app.router.add_post("/api/wfm/mcp/config", handle_config)
    app.router.add_post("/api/wfm/mcp/token", handle_token)


def _flags():
    # Kept in DATA_DIR/mcp_config.json, not settings.json: the generic settings API, settings
    # import and backup restore have no Origin check, so they must not be able to switch MCP on.
    return security.load_flags()


def _rpc_error(status, code, message, headers=None):
    return web.json_response({"jsonrpc": "2.0", "id": None, "error": {"code": code, "message": message}},
                             status=status, headers=headers)


def _loopback_base(request) -> str:
    """Base URL for calling our own server: the socket this request arrived on, never the Host header."""
    sock = request.transport.get_extra_info("sockname") if request.transport else None
    host, port = "127.0.0.1", 8188
    if sock:
        port = sock[1]
        try:
            ip = ipaddress.ip_address(sock[0])
            if not ip.is_unspecified:
                host = f"[{ip}]" if ip.version == 6 else str(ip)
        except ValueError:
            pass
    return f"http://{host}:{port}"


async def handle_not_allowed(request):
    return web.Response(status=405, headers={"Allow": "POST"})


async def handle_mcp(request: web.Request) -> web.Response:
    enabled, allow_write = await asyncio.to_thread(_flags)
    if not enabled:
        return web.json_response({"error": "MCP server is disabled (Workflow Studio Settings tab)"}, status=404)
    if not security.origin_allowed(request.headers.get("Origin", "")):
        logger.warning("[WFS MCP] rejected Origin %s", request.headers.get("Origin"))
        return _rpc_error(403, -32600, "Origin not allowed")
    if not await asyncio.to_thread(security.check_token, request.headers.get("Authorization", "")):
        return _rpc_error(401, -32600, "Missing or invalid bearer token", {"WWW-Authenticate": "Bearer"})
    if request.content_type != "application/json":
        return _rpc_error(415, -32600, "Content-Type must be application/json")

    try:
        msg = json.loads(await request.text())
    except (ValueError, UnicodeDecodeError):
        return _rpc_error(400, protocol.PARSE_ERROR, "Parse error")
    if isinstance(msg, list):
        return _rpc_error(400, protocol.INVALID_REQUEST, "JSON-RPC batches are not supported")

    version = request.headers.get("MCP-Protocol-Version")
    if version and version not in protocol.SUPPORTED_VERSIONS and (not isinstance(msg, dict) or msg.get("method") != "initialize"):
        return _rpc_error(400, protocol.INVALID_REQUEST,
                          f"Unsupported MCP-Protocol-Version {version}; supported: {', '.join(protocol.SUPPORTED_VERSIONS)}")

    status, body = await protocol.handle(msg, Api(_loopback_base(request)), allow_write)
    if body is None:
        return web.Response(status=202)
    return web.json_response(body, status=status, dumps=lambda o: json.dumps(o, ensure_ascii=False))


# ── Settings tab API ──────────────────────────────────────────────────────

def _management_denied(request):
    if not security.same_origin_or_loopback(request.headers.get("Origin", ""), request.headers.get("Host", "")):
        logger.warning("[WFS MCP] management API rejected Origin %s / Host %s",
                       request.headers.get("Origin"), request.headers.get("Host"))
        return web.json_response({"error": "Origin or Host not allowed (open Workflow Studio via localhost "
                                           "or an IP address, or list the host name in WFS_MCP_ALLOWED_HOSTS)"},
                                 status=403)
    return None


async def _change_denied(request):
    """Whoever holds the token can use every MCP tool, so showing it and changing the switches is for the owner."""
    denied = _management_denied(request)
    if denied:
        return denied
    # JSON only, so another site cannot trigger it with a simple (preflight-free) form post.
    if request.content_type != "application/json":
        return web.json_response({"error": "Content-Type must be application/json"}, status=415)
    if not await asyncio.to_thread(is_owner, request):
        return web.json_response({"error": "The MCP settings need the confirmation code",
                                  "error_code": OWNER_CODE_REQUIRED}, status=403)
    return None


async def handle_status(request):
    denied = _management_denied(request)
    if denied:
        return denied
    enabled, allow_write = await asyncio.to_thread(_flags)
    tok = await asyncio.to_thread(security.get_token, False)
    return web.json_response({"enabled": enabled, "allow_write": allow_write, "endpoint": ENDPOINT,
                              "has_token": bool(tok),
                              "protocol_versions": protocol.SUPPORTED_VERSIONS,
                              "bridge_script": str(PLUGIN_DIR / "tools" / "wfs_mcp_stdio.py")})


async def handle_config(request):
    denied = await _change_denied(request)
    if denied:
        return denied
    try:
        body = await request.json()
    except ValueError:
        return web.json_response({"error": "invalid JSON"}, status=400)
    if not isinstance(body, dict):
        return web.json_response({"error": "invalid JSON"}, status=400)
    patch = {}
    for key in ("enabled", "allow_write"):
        if key in body:
            if not isinstance(body[key], bool):
                return web.json_response({"error": f"{key} must be a boolean"}, status=400)
            patch[key] = body[key]
    if patch:
        await asyncio.to_thread(security.save_flags, patch.get("enabled"), patch.get("allow_write"))
    if patch.get("enabled"):
        await asyncio.to_thread(security.get_token, True)  # make sure a token exists
    return await handle_status(request)


async def handle_token(request):
    denied = await _change_denied(request)
    if denied:
        return denied
    try:
        body = await request.json()
    except ValueError:
        return web.json_response({"error": "invalid JSON"}, status=400)
    action = body.get("action") if isinstance(body, dict) else None
    if action == "show":
        tok = await asyncio.to_thread(security.get_token, True)
    elif action == "regenerate":
        tok = await asyncio.to_thread(security.regenerate_token)
        logger.info("[WFS MCP] token regenerated")
    else:
        return web.json_response({"error": "action must be 'show' or 'regenerate'"}, status=400)
    return web.json_response({"token": tok})
