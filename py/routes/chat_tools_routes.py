"""Studio tools for the AI TOOL Chat (works with the MCP server switched off).

GET  /api/wfm/chat-tools        {tools: [{name, title, description, inputSchema, group}]}
POST /api/wfm/chat-tools/call   {name, arguments} -> {ok, text, count}
"""

import logging

from aiohttp import web

from ..mcp_server import chat_tools, security
from ..mcp_server.tools import Api
from .mcp_routes import _loopback_base

logger = logging.getLogger(__name__)


def setup_routes(app):
    app.router.add_get("/api/wfm/chat-tools", handle_list)
    app.router.add_post("/api/wfm/chat-tools/call", handle_call)


def _denied(request):
    # Same rule as the MCP management API: ComfyUI may run with --enable-cors-header.
    if not security.same_origin_or_loopback(request.headers.get("Origin", ""), request.headers.get("Host", "")):
        logger.warning("[WFS Chat] rejected Origin %s / Host %s", request.headers.get("Origin"), request.headers.get("Host"))
        return web.json_response({"error": "Origin or Host not allowed"}, status=403)
    return None


async def handle_list(request: web.Request) -> web.Response:
    return _denied(request) or web.json_response({"tools": chat_tools.descriptors()})


async def handle_call(request: web.Request) -> web.Response:
    denied = _denied(request)
    if denied:
        return denied
    # JSON only, so another site cannot trigger it with a simple (preflight-free) form post.
    if request.content_type != "application/json":
        return web.json_response({"error": "Content-Type must be application/json"}, status=415)
    try:
        body = await request.json()
    except ValueError:
        return web.json_response({"error": "invalid JSON"}, status=400)
    if not isinstance(body, dict) or not isinstance(body.get("name"), str):
        return web.json_response({"error": "name is required"}, status=400)
    if body["name"] not in chat_tools.CHAT_TOOLS:
        return web.json_response({"error": f"Unknown tool: {body['name']}"}, status=404)
    args = body.get("arguments")
    return web.json_response(await chat_tools.call(body["name"], {} if args is None else args,
                                                   Api(_loopback_base(request))))
