"""Tools offered to the AI TOOL Chat: an allow-list over the MCP tool registry.

The chat runs the same handlers as the MCP server, but local LLMs need fewer tools and much
smaller results, so list sizes and result text are capped here. Adding a tool to tools.py does
not expose it to the chat; it has to be listed in CHAT_TOOL_NAMES. Write tools are refused.
"""

import copy
import json

from . import tools as T

CHAT_TOOL_NAMES = (
    "list_workflows", "analyze_workflow",
    "list_model_files", "get_models_metadata",
    "list_prompts", "list_styles", "list_wildcards",
    "list_gallery_images", "get_image_metadata", "semantic_search_gallery",
    "get_queue_status", "get_generation_history", "get_system_stats",
)

MAX_CHAT_TEXT = 12_000  # characters per result
TIMEOUT = 30            # seconds per call
DEFAULT_LIMIT, MAX_LIMIT = 20, 50

# Arguments hidden from the chat. A text search in the Gallery reads the metadata of every image
# (25 s and more for 14,000 images), so the chat searches by content instead.
_DROP_ARGS = {"list_gallery_images": ("search",)}
_DESCRIPTIONS = {
    "list_gallery_images": "Images/videos in a Gallery folder with size, time, tags and favorite flag. Item paths are "
                           "absolute. This tool cannot search by content; use semantic_search_gallery for that.",
}


def _chat_schema(tool):
    schema = copy.deepcopy(tool["inputSchema"])
    props = schema.get("properties", {})
    for key in _DROP_ARGS.get(tool["name"], ()):
        props.pop(key, None)
    if "limit" in props:
        props["limit"].update({"description": f"Maximum results to return (default {DEFAULT_LIMIT})",
                               "minimum": 1, "maximum": MAX_LIMIT})
    return schema


def _build():
    out = {}
    for name in CHAT_TOOL_NAMES:
        tool = T.TOOL_MAP[name]
        if tool["group"] != "read":
            raise ValueError(f"chat tool '{name}' must be a read tool")
        out[name] = {**tool, "inputSchema": _chat_schema(tool),
                     "description": _DESCRIPTIONS.get(name, tool["description"])}
    return out


CHAT_TOOLS = _build()


def descriptors():
    return [{k: t[k] for k in ("name", "title", "description", "inputSchema", "group")} for t in CHAT_TOOLS.values()]


def _prepare_args(tool, args):
    """Drop nulls (LLMs send them for omitted options) and keep `limit` within the chat's range."""
    if not isinstance(args, dict):
        return args
    args = {k: v for k, v in args.items() if v is not None}
    if "limit" in tool["inputSchema"].get("properties", {}):
        limit = args.get("limit", DEFAULT_LIMIT)
        if isinstance(limit, (int, float)) and not isinstance(limit, bool):
            limit = max(1, min(MAX_LIMIT, limit))
        args["limit"] = limit
    return args


def _count(data):
    if isinstance(data, list):
        return len(data)
    if isinstance(data, dict):
        if isinstance(data.get("returned"), int):
            return data["returned"]
        lists = [v for v in data.values() if isinstance(v, list)]
        if len(lists) == 1:
            return len(lists[0])
    return None


def _to_chat_text(data):
    text = data if isinstance(data, str) else json.dumps(data, ensure_ascii=False)
    if len(text) > MAX_CHAT_TEXT:
        text = (text[:MAX_CHAT_TEXT] + f"\n... [truncated: {len(text) - MAX_CHAT_TEXT} more characters. "
                                       "Narrow the request with search or limit.]")
    return text


async def call(name, args, api):
    """Return {ok, text, count}. Failures are text for the model, not exceptions."""
    tool = CHAT_TOOLS.get(name)
    if tool is None:
        return {"ok": False, "text": f"Unknown tool: {name}", "count": None}
    counted = {}

    def fmt(data):
        counted["n"] = _count(data)
        return _to_chat_text(data)

    text, is_error = await T.run_tool(tool, _prepare_args(tool, args), api, fmt=fmt, timeout=TIMEOUT, log_tag="WFS Chat")
    return {"ok": not is_error, "text": text, "count": counted.get("n")}
