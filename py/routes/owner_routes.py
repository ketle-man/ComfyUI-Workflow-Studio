"""POST /api/wfm/owner/unlock: {} writes a one-time code to owner_code.txt; {code} -> {session}."""

import asyncio

from aiohttp import web

from ..services import owner_check


def setup_routes(app: web.Application):
    app.router.add_post("/api/wfm/owner/unlock", handle_unlock)


async def handle_unlock(request: web.Request) -> web.Response:
    # JSON only, so another site cannot trigger it with a simple (preflight-free) form post
    if request.content_type != "application/json":
        return web.json_response({"error": "Content-Type must be application/json"}, status=415)
    try:
        body = await request.json()
    except ValueError:
        body = None
    if not isinstance(body, dict):
        return web.json_response({"error": "invalid JSON"}, status=400)
    if "code" not in body:
        if not await asyncio.to_thread(owner_check.request_code):
            return web.json_response({"error": "The confirmation code could not be saved in the Workflow Studio folder",
                                      "error_code": "code_not_saved"}, status=503)
        return web.json_response({"status": "code_saved", "file": str(owner_check.CODE_FILE)})
    try:
        session = await asyncio.to_thread(owner_check.redeem_code, body["code"])
    except OSError as e:
        return web.json_response({"error": f"The session could not be saved: {e}", "error_code": "code_not_saved"},
                                 status=503)
    if not session:
        return web.json_response({"error": "Wrong or expired code", "error_code": "wrong_code"}, status=403)
    return web.json_response({"session": session})
