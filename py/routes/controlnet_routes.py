"""ControlNet preprocessor preset API routes (GenerateUI > ControlNet)."""

import asyncio
import logging

from aiohttp import web

from ..config import CONTROLNET_PRESET_DIR
from ..services.controlnet_preset_service import ControlNetPresetService

logger = logging.getLogger(__name__)

_service = ControlNetPresetService(CONTROLNET_PRESET_DIR)


def setup_routes(app: web.Application):
    app.router.add_get("/api/wfm/controlnet/presets", handle_list)
    app.router.add_post("/api/wfm/controlnet/presets/save", handle_save)
    app.router.add_post("/api/wfm/controlnet/presets/delete", handle_delete)
    app.router.add_get("/api/wfm/controlnet/presets/thumbnail", handle_thumbnail)


async def _run(func, *args) -> web.Response:
    try:
        return web.json_response(await asyncio.to_thread(func, *args))
    except ValueError as e:
        return web.json_response({"error": str(e)}, status=400)
    except Exception as e:
        logger.error("ControlNet preset error: %s", e)
        return web.json_response({"error": str(e)}, status=500)


async def _json_object(request: web.Request) -> dict:
    try:
        body = await request.json()
    except ValueError:
        body = None
    return body if isinstance(body, dict) else {}


async def handle_list(request: web.Request) -> web.Response:
    return await _run(_service.list_presets)


async def handle_save(request: web.Request) -> web.Response:
    return await _run(_service.save_preset, await _json_object(request))


async def handle_delete(request: web.Request) -> web.Response:
    body = await _json_object(request)

    def delete():
        _service.delete_preset(body.get("id"))
        return {"status": "ok"}

    return await _run(delete)


async def handle_thumbnail(request: web.Request) -> web.Response:
    try:
        path = _service.thumbnail_path(request.query.get("id", ""))
    except ValueError:
        path = None
    if path is None:
        return web.Response(status=404)
    return web.Response(body=await asyncio.to_thread(path.read_bytes), content_type="image/webp")
