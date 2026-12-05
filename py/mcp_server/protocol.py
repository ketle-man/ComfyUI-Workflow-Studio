"""JSON-RPC handling for the MCP endpoint (initialize-based protocol revisions).

Supported revisions: 2025-11-25, 2025-06-18, 2025-03-26 (Streamable HTTP, JSON responses,
no Mcp-Session-Id). The 2026-07-28 stateless revision is not implemented yet: its
server/discover probe gets a "method not found" so dual-era clients fall back to initialize.
"""

import logging
import re
import time

from ..config import PLUGIN_DIR
from . import tools as T

logger = logging.getLogger(__name__)

SUPPORTED_VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26"]
LATEST = SUPPORTED_VERSIONS[0]

INSTRUCTIONS = (
    "Tools for ComfyUI-Workflow-Studio: browse the workflow library, models, prompt presets, styles, "
    "wildcards and the output Gallery, translate prompts, and queue ComfyUI graphs. "
    "Gallery paths are absolute paths as returned by the gallery tools. "
    "To generate: get_workflow_raw (API-format workflows can be queued as-is), edit inputs, queue_prompt, "
    "then poll get_queue_status / get_generation_history. Write tools appear only when the user enabled them."
)


def _server_version() -> str:
    try:
        m = re.search(r'^version\s*=\s*"([^"]+)"', (PLUGIN_DIR / "pyproject.toml").read_text(encoding="utf-8"), re.M)
        return m.group(1) if m else "0"
    except OSError:
        return "0"


SERVER_INFO = {"name": "comfyui-workflow-studio", "title": "ComfyUI Workflow Studio", "version": _server_version()}

# JSON-RPC error codes
PARSE_ERROR, INVALID_REQUEST, METHOD_NOT_FOUND, INVALID_PARAMS, INTERNAL_ERROR = -32700, -32600, -32601, -32602, -32603


def error(id_, code, message):
    return {"jsonrpc": "2.0", "id": id_, "error": {"code": code, "message": message}}


def result(id_, res):
    return {"jsonrpc": "2.0", "id": id_, "result": res}


async def handle(msg: dict, api: "T.Api", allow_write: bool):
    """Return (http_status, response_dict_or_None). None means 202 Accepted (notification)."""
    if not isinstance(msg, dict) or msg.get("jsonrpc") != "2.0" or not isinstance(msg.get("method"), str):
        return 400, error(msg.get("id") if isinstance(msg, dict) else None, INVALID_REQUEST, "Invalid JSON-RPC request")

    method = msg["method"]
    params = msg.get("params") or {}
    if "id" not in msg:  # notification (notifications/initialized, notifications/cancelled, ...)
        return 202, None
    id_ = msg["id"]

    if method == "initialize":
        requested = params.get("protocolVersion")
        version = requested if requested in SUPPORTED_VERSIONS else LATEST
        return 200, result(id_, {
            "protocolVersion": version,
            "capabilities": {"tools": {"listChanged": False}, "resources": {}, "prompts": {}},
            "serverInfo": SERVER_INFO,
            "instructions": INSTRUCTIONS,
        })
    if method == "ping":
        return 200, result(id_, {})
    if method == "logging/setLevel":
        return 200, result(id_, {})

    if method == "tools/list":
        return 200, result(id_, {"tools": [T.tool_descriptor(t) for t in T.visible_tools(allow_write)]})
    if method == "tools/call":
        return 200, await _call_tool(id_, params, api, allow_write)

    if method == "resources/list":
        return 200, result(id_, {"resources": [
            {k: r[k] for k in ("uri", "name", "title", "description")} | {"mimeType": "application/json"}
            for r in T.RESOURCES]})
    if method == "resources/templates/list":
        return 200, result(id_, {"resourceTemplates": []})
    if method == "resources/read":
        r = T.RESOURCE_MAP.get(params.get("uri"))
        if not r:
            return 200, error(id_, -32002, f"Resource not found: {params.get('uri')}")
        try:
            data = await r["read"](api)
        except T.ToolError as e:
            return 200, error(id_, INTERNAL_ERROR, str(e))
        return 200, result(id_, {"contents": [{"uri": r["uri"], "mimeType": "application/json", "text": T.to_text(data)}]})

    if method == "prompts/list":
        return 200, result(id_, {"prompts": [{k: p[k] for k in ("name", "title", "description", "arguments")}
                                             for p in T.PROMPTS]})
    if method == "prompts/get":
        p = T.PROMPT_MAP.get(params.get("name"))
        if not p:
            return 200, error(id_, INVALID_PARAMS, f"Unknown prompt: {params.get('name')}")
        missing = [a["name"] for a in p["arguments"] if a.get("required") and not (params.get("arguments") or {}).get(a["name"])]
        if missing:
            return 200, error(id_, INVALID_PARAMS, f"Missing prompt arguments: {', '.join(missing)}")
        return 200, result(id_, {"description": p["description"], "messages": [
            {"role": "user", "content": {"type": "text", "text": T.render_prompt(p, params.get("arguments"))}}]})

    # server/discover (2026-07-28 probe) and anything else: unknown method.
    status = 404 if method == "server/discover" else 200
    return status, error(id_, METHOD_NOT_FOUND, f"Method not found: {method}")


async def _call_tool(id_, params, api, allow_write):
    name = params.get("name")
    t = T.TOOL_MAP.get(name)
    if t is None:
        return error(id_, INVALID_PARAMS, f"Unknown tool: {name}")
    if t["group"] == "write" and not allow_write:
        return _tool_result(id_, f"'{name}' is a write tool. Turn on 'Allow write tools' in the Workflow Studio "
                                 "Settings tab (MCP Server section) to use it.", True)
    args = params.get("arguments") or {}
    problem = T.validate(t["inputSchema"], args)
    if problem:
        return _tool_result(id_, f"Invalid arguments: {problem}", True)
    t0 = time.monotonic()
    try:
        data = await t["handler"](api, args)
        logger.info("[WFS MCP] %s ok (%.0f ms)", name, (time.monotonic() - t0) * 1000)
        return _tool_result(id_, T.to_text(data), False)
    except T.ToolError as e:
        logger.info("[WFS MCP] %s failed: %s", name, str(e)[:200])
        return _tool_result(id_, str(e), True)
    except Exception as e:  # pragma: no cover - unexpected bug
        logger.exception("[WFS MCP] %s crashed", name)
        return _tool_result(id_, f"Internal error: {e}", True)


def _tool_result(id_, text, is_error):
    res = {"content": [{"type": "text", "text": text}]}
    if is_error:
        res["isError"] = True
    return result(id_, res)
