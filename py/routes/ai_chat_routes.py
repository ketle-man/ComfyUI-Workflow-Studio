"""Saved chats of the AI TOOL tab.

GET  /api/wfm/ai-chats               {chats: [{id, title, created_at, updated_at}], max}
GET  /api/wfm/ai-chats/item?id=...   {id, title, created_at, updated_at, body}
POST /api/wfm/ai-chats/save          {id, title, base, body} -> meta (409: changed elsewhere, 413: too large)
POST /api/wfm/ai-chats/delete        {id}
"""

import asyncio
import logging

from aiohttp import web

from ..config import AI_CHATS_DIR
from ..mcp_server import security
from ..services.ai_chat_service import MAX_CHATS, AiChatService, ConflictError, TooLargeError

logger = logging.getLogger(__name__)

_service = AiChatService(AI_CHATS_DIR)


def setup_routes(app):
    app.router.add_get("/api/wfm/ai-chats", handle_list)
    app.router.add_get("/api/wfm/ai-chats/item", handle_get)
    app.router.add_post("/api/wfm/ai-chats/save", handle_save)
    app.router.add_post("/api/wfm/ai-chats/delete", handle_delete)


def _error(message, status):
    return web.json_response({"error": message}, status=status)


def _denied(request):
    # Chats are private: ComfyUI may run with --enable-cors-header, which lets any website call its API.
    if not security.same_origin_or_loopback(request.headers.get("Origin", ""), request.headers.get("Host", "")):
        logger.warning("[WFS Chat] rejected Origin %s / Host %s", request.headers.get("Origin"), request.headers.get("Host"))
        return _error("Origin or Host not allowed", 403)
    # JSON only, so another site cannot trigger it with a simple (preflight-free) form post.
    if request.method == "POST" and request.content_type != "application/json":
        return _error("Content-Type must be application/json", 415)
    return None


async def _run(fn, *args):
    try:
        return web.json_response(await asyncio.to_thread(fn, *args))
    except FileNotFoundError:
        return _error("Chat not found", 404)
    except ConflictError as e:
        return _error(str(e), 409)
    except TooLargeError as e:
        return _error(str(e), 413)
    except ValueError as e:
        return _error(str(e), 400)
    except OSError as e:
        logger.error("Saved chats: %s", e)
        return _error(f"Could not access the chat file: {e.strerror or e}", 500)


async def _json_body(request):
    try:
        body = await request.json()
    except ValueError:
        return None
    return body if isinstance(body, dict) else None


async def handle_list(request: web.Request) -> web.Response:
    return _denied(request) or await _run(lambda: {"chats": _service.list_chats(), "max": MAX_CHATS})


async def handle_get(request: web.Request) -> web.Response:
    return _denied(request) or await _run(_service.get_chat, request.query.get("id", ""))


async def handle_save(request: web.Request) -> web.Response:
    denied = _denied(request)
    if denied:
        return denied
    data = await _json_body(request)
    if data is None:
        return _error("invalid JSON", 400)
    return await _run(_service.save_chat, data.get("id"), data.get("title"), data.get("body"), data.get("base") or "")


async def handle_delete(request: web.Request) -> web.Response:
    denied = _denied(request)
    if denied:
        return denied
    data = await _json_body(request)
    if data is None:
        return _error("invalid JSON", 400)

    def delete():
        _service.delete_chat(data.get("id"))
        return {"status": "ok"}
    return await _run(delete)
