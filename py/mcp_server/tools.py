"""Tool, resource and prompt definitions for the built-in MCP server.

Every tool calls Workflow Studio's (or ComfyUI's) own HTTP API over loopback, so the same
validation (filenames, allowed gallery roots, SSRF guards ...) applies as for the web UI.

Groups:
  read  - never changes user data (always listed)
  run   - starts work or frees VRAM but does not edit files (always listed)
  write - edits, renames or deletes user data (listed only when "Allow write tools" is on)
"""

import asyncio
import json
import logging
import re
import time
from urllib.parse import quote, urlencode

import aiohttp

logger = logging.getLogger(__name__)

MAX_TEXT = 100_000  # characters per tool result; larger results are cut with a note

MODEL_TYPES = ["checkpoint", "lora", "vae", "controlnet", "unet", "textencoder", "hypernetwork", "embedding"]
_SECRET_KEY_RE = re.compile(r"(api[_-]?key|token|secret|password)", re.I)


class ToolError(Exception):
    """Error shown to the model as a tool result with isError=true."""


# ── loopback client ────────────────────────────────────────────────────────

class Api:
    def __init__(self, base: str):
        self.base = base.rstrip("/")
        self._output_dir = None

    async def request(self, method: str, path: str, *, query=None, body=None, timeout: float = 30):
        url = self.base + path
        if query:
            q = {k: v for k, v in query.items() if v is not None and v != ""}
            if q:
                url += ("&" if "?" in url else "?") + urlencode(q)
        kw = {}
        if body is not None:
            kw["data"] = json.dumps(body, ensure_ascii=False).encode("utf-8")
            kw["headers"] = {"Content-Type": "application/json"}
        try:
            async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=timeout)) as s:
                async with s.request(method, url, **kw) as res:
                    text = await res.text()
                    if res.status >= 400:
                        raise ToolError(f"HTTP {res.status} {path}: {text[:500]}")
                    try:
                        return json.loads(text)
                    except ValueError:
                        return {"text": text}
        except TimeoutError:
            raise ToolError(f"Timed out after {timeout:.0f}s: {path}")
        except aiohttp.ClientError as e:
            raise ToolError(f"Request failed: {path}: {e}")

    def get(self, path, query=None, timeout=30):
        return self.request("GET", path, query=query, timeout=timeout)

    def post(self, path, body=None, timeout=30):
        return self.request("POST", path, body=body if body is not None else {}, timeout=timeout)

    async def output_dir(self) -> str:
        if not self._output_dir:
            r = await self.get("/api/wfm/settings/output-dir")
            self._output_dir = (r or {}).get("current") or (r or {}).get("default") or ""
            if not self._output_dir:
                raise ToolError("Could not determine the ComfyUI output folder")
        return self._output_dir


# ── helpers ────────────────────────────────────────────────────────────────

def _s(desc, **kw):
    return {"type": "string", "description": desc, **kw}


def _b(desc):
    return {"type": "boolean", "description": desc}


def _i(desc, **kw):
    return {"type": "integer", "description": desc, **kw}


def _n(desc, **kw):
    return {"type": "number", "description": desc, **kw}


def _arr(desc):
    return {"type": "array", "items": {"type": "string"}, "description": desc}


def _obj(props=None, required=None):
    o = {"type": "object", "properties": props or {}, "additionalProperties": False}
    if required:
        o["required"] = required
    return o


def _model_type(desc="Model type"):
    return _s(f"{desc}: {', '.join(MODEL_TYPES)}", enum=MODEL_TYPES)


def _match(text, needle):
    return needle.lower() in str(text or "").lower()


def _strip_secrets(obj):
    if isinstance(obj, dict):
        return {k: ("***" if _SECRET_KEY_RE.search(k) and v else _strip_secrets(v)) for k, v in obj.items()}
    if isinstance(obj, list):
        return [_strip_secrets(v) for v in obj]
    return obj


def _compact_workflow(w):
    a = w.get("analysis") or {}
    m = w.get("metadata") or {}
    return {
        "filename": w.get("filename"),
        "format": a.get("format"),
        "modelTypes": m.get("modelTypesOverride") or a.get("modelTypes") or [],
        "inputs": a.get("inputs"),
        "outputs": a.get("outputs"),
        "tags": m.get("tags") or [],
        "favorite": bool(m.get("favorite")),
        "summary": m.get("summary") or "",
        "memo": m.get("memo") or "",
    }


async def _workflow_list(api):
    raw = await api.get("/api/wfm/workflows")
    # Hide Studio's own bookkeeping files such as .index.json
    return [w for w in (raw if isinstance(raw, list) else []) if not str(w.get("filename", "")).startswith(".")]


# ── tool handlers ──────────────────────────────────────────────────────────

async def t_list_workflows(api, a):
    items = await _workflow_list(api)
    if a.get("search"):
        items = [w for w in items if _match(w.get("filename"), a["search"])
                 or _match((w.get("metadata") or {}).get("memo"), a["search"])
                 or _match((w.get("metadata") or {}).get("summary"), a["search"])]
    if a.get("tag"):
        items = [w for w in items if a["tag"] in ((w.get("metadata") or {}).get("tags") or [])]
    if a.get("favorite"):
        items = [w for w in items if (w.get("metadata") or {}).get("favorite")]
    items.sort(key=lambda w: w.get("mtime") or 0, reverse=True)
    total = len(items)
    items = items[: a.get("limit", 100)]
    if not a.get("detail"):
        items = [_compact_workflow(w) for w in items]
    return {"total": total, "returned": len(items), "workflows": items}


async def t_get_workflow_raw(api, a):
    return await api.get("/api/wfm/workflows/raw", {"filename": a["filename"]})


async def t_analyze_workflow(api, a):
    return await api.post("/api/wfm/workflows/analyze", {"filename": a["filename"]}, timeout=120)


async def t_system_stats(api, a):
    return await api.get("/system_stats")


async def t_list_node_classes(api, a):
    info = await api.get("/object_info", timeout=120)
    needle = a.get("search", "")
    rows = []
    for name, d in (info or {}).items():
        if needle and not (_match(name, needle) or _match(d.get("display_name"), needle) or _match(d.get("category"), needle)):
            continue
        rows.append({"class": name, "display_name": d.get("display_name"), "category": d.get("category")})
    total = len(rows)
    return {"total": total, "returned": min(total, a.get("limit", 100)), "nodes": rows[: a.get("limit", 100)]}


async def t_object_info(api, a):
    return await api.get("/object_info/" + quote(a["node_class"], safe=""))


async def t_queue_prompt(api, a):
    body = {"prompt": a["prompt"]}
    if a.get("client_id"):
        body["client_id"] = a["client_id"]
    return await api.post("/prompt", body, timeout=60)


async def t_queue_status(api, a):
    return await api.get("/queue")


async def t_history(api, a):
    if a.get("prompt_id"):
        return await api.get("/history/" + quote(a["prompt_id"], safe=""))
    return await api.get("/history", {"max_items": a.get("max_items", 5)})


async def t_prepare_vram(api, a):
    body = {k: a[k] for k in ("mode", "target_gb", "urls") if k in a}
    body.setdefault("mode", "auto")
    return await api.post("/api/wfm/vram/prepare", body, timeout=120)


async def t_translate(api, a):
    body = {k: a[k] for k in ("text", "target_lang", "source_lang", "protect_quotes") if k in a}
    return await api.post("/api/wfm/translate/prompt", body, timeout=180)


async def t_list_model_files(api, a):
    files = await api.get("/api/wfm/models/files", {"type": a["type"]})
    files = files if isinstance(files, list) else []
    if a.get("search"):
        files = [f for f in files if _match(f, a["search"])]
    limit = a.get("limit", 500)
    return {"total": len(files), "returned": min(len(files), limit), "files": files[:limit]}


async def t_models_metadata(api, a):
    meta = await api.get("/api/wfm/models/metadata")
    rows = []
    for name, m in (meta or {}).items():
        if a.get("search") and not (_match(name, a["search"]) or _match(m.get("memo"), a["search"])
                                    or any(_match(t, a["search"]) for t in m.get("tags") or [])):
            continue
        if a.get("favorite") and not m.get("favorite"):
            continue
        rows.append({"name": name, "tags": m.get("tags") or [], "favorite": bool(m.get("favorite")),
                     "memo": m.get("memo") or "", "badges": m.get("badges") or [],
                     "civitaiNotFound": bool(m.get("civitaiNotFound"))})
    limit = a.get("limit", 100)
    return {"total": len(rows), "returned": min(len(rows), limit), "models": rows[:limit]}


async def t_model_groups(api, a):
    return await api.get("/api/wfm/models/groups", {"type": a.get("type")})


async def t_list_prompts(api, a):
    rows = await api.get("/api/wfm/prompts")
    rows = rows if isinstance(rows, list) else []
    if a.get("search"):
        rows = [p for p in rows if any(_match(p.get(k), a["search"]) for k in ("name", "text", "category"))]
    if a.get("category"):
        rows = [p for p in rows if p.get("category") == a["category"]]
    return rows


async def t_list_styles(api, a):
    rows = await api.get("/api/wfm/styles")
    rows = rows if isinstance(rows, list) else []
    if a.get("search"):
        rows = [s for s in rows if _match(s.get("name"), a["search"]) or _match(s.get("prompt"), a["search"])]
    limit = a.get("limit", 200)
    return {"total": len(rows), "returned": min(len(rows), limit), "styles": rows[:limit]}


async def t_list_wildcards(api, a):
    return await api.get("/api/wfm/wildcards")


async def t_wildcard_content(api, a):
    return await api.get("/api/wfm/wildcards/content", {"filename": a["filename"]})


def _prune_tree(node, depth):
    """Compact folder node: path relative to the root, image counts, and `depth` levels of children
    (deeper levels are replaced by subfolder_count)."""
    out = {"path": node.get("path") or "", "images": node.get("image_count"), "images_total": node.get("image_count_total")}
    kids = node.get("children") or []
    if kids:
        if depth <= 0:
            out["subfolder_count"] = len(kids)
        else:
            out["children"] = [_prune_tree(c, depth - 1) for c in kids]
    return out


_ABS_RE = re.compile(r"^([A-Za-z]:[\\/]|[\\/])")


async def _folder(api, folder):
    """Absolute folder as is; empty -> output folder; relative -> under the output folder."""
    if not folder:
        return await api.output_dir()
    if _ABS_RE.match(folder):
        return folder
    return (await api.output_dir()).rstrip("/\\") + "/" + folder.lstrip("/\\")


async def t_gallery_folders(api, a):
    root = await _folder(api, a.get("root"))
    tree = await api.get("/wfm/gallery/folders", {"root": root}, timeout=120)
    if not isinstance(tree, dict):
        return tree
    pruned = _prune_tree(tree, a.get("depth", 1))
    return {"root": tree.get("abs_path") or root, "images": pruned["images"], "images_total": pruned["images_total"],
            "subfolders": pruned.get("children", []), "note": "Subfolder paths are relative to root."}


async def t_gallery_images(api, a):
    q = {"folder": await _folder(api, a.get("folder")),
         "search": a.get("search"), "sort": a.get("sort"), "tag": a.get("tag"), "group": a.get("group")}
    if "favorite" in a:
        q["favorite"] = "true" if a["favorite"] else "false"
    if "recursive" in a:
        q["recursive"] = "true" if a["recursive"] else "false"
    raw = await api.get("/wfm/gallery/images", q, timeout=120)
    images = raw.get("images") if isinstance(raw, dict) else []
    limit = a.get("limit", 50)
    return {"total": (raw or {}).get("total", len(images or [])), "returned": min(len(images or []), limit),
            "images": (images or [])[:limit]}


async def t_image_meta(api, a):
    return await api.get("/wfm/gallery/image/meta", {"path": a["path"]})


async def t_semantic_search(api, a):
    body = {"query": a["query"], "folder": await _folder(api, a.get("folder")),
            "recursive": a.get("recursive", True), "limit": a.get("limit", 20), "min_score": a.get("min_score", 0)}
    return await api.post("/wfm/gallery/semantic/search", body, timeout=180)


async def t_tagger_search(api, a):
    return await api.get("/wfm/tagger/db/search", {"q": a["q"]})


async def t_node_sets(api, a):
    return await api.get("/api/wfm/node-sets")


async def t_skills(api, a):
    return await api.get("/api/wfm/skills")


async def t_skill_content(api, a):
    return await api.get("/api/wfm/skills/content", {"filename": a["filename"]})


async def t_settings(api, a):
    return _strip_secrets(await api.get("/api/wfm/settings"))


# write group

async def t_save_wf_meta(api, a):
    return await api.post("/api/wfm/workflows/metadata", a)


async def t_rename_wf(api, a):
    return await api.post("/api/wfm/workflows/rename", {"filename": a["filename"], "newStem": a["new_stem"]})


async def t_delete_wf(api, a):
    return await api.post("/api/wfm/workflows/delete", {"filename": a["filename"]})


async def t_reanalyze_all(api, a):
    return await api.post("/api/wfm/workflows/reanalyze-all", {}, timeout=600)


async def t_update_model_meta(api, a):
    body = {"modelName": a["model_name"]}
    body.update({k: a[k] for k in ("tags", "favorite", "memo", "badges") if k in a})
    return await api.post("/api/wfm/models/metadata", body)


async def t_civitai_fetch(api, a):
    # Hashing a multi-GB checkpoint can take minutes.
    return await api.post("/api/wfm/models/civitai/fetch", {"type": a["type"], "name": a["name"]}, timeout=600)


async def t_toggle_model(api, a):
    return await api.post("/api/wfm/models/toggle",
                          {"model_type": a["type"], "model_name": a["name"], "enabled": a["enabled"]})


async def t_create_prompt(api, a):
    return await api.post("/api/wfm/prompts", a)


async def t_create_style(api, a):
    return await api.post("/api/wfm/styles", a)


async def t_save_wildcard(api, a):
    return await api.post("/api/wfm/wildcards/save", a)


async def t_toggle_favorite(api, a):
    return await api.post("/wfm/gallery/image/favorite", {"path": a["path"]})


# ── registry ───────────────────────────────────────────────────────────────

def _tool(name, title, group, description, schema, handler, **ann):
    annotations = {"title": title, "readOnlyHint": group == "read"}
    if group != "read":
        annotations["destructiveHint"] = bool(ann.pop("destructive", False))
    annotations.update(ann)
    return {"name": name, "title": title, "group": group, "description": description,
            "inputSchema": schema, "annotations": annotations, "handler": handler}


_FILENAME = _s("Workflow filename including .json, as returned by list_workflows")
_IMG_PATH = _s("Absolute image path as returned by list_gallery_images")
_LIMIT = lambda d: _i(f"Maximum results to return (default {d})", minimum=1, maximum=1000)

TOOLS = [
    # workflows
    _tool("list_workflows", "List Workflows", "read",
          "List workflows in the Studio library, newest first, with model types, input/output counts, tags and memo. "
          "Use detail=true for the full analysis object.",
          _obj({"search": _s("Filter by filename, memo or summary"), "tag": _s("Only workflows with this tag"),
                "favorite": _b("Only favorites"), "limit": _LIMIT(100),
                "detail": _b("Return full analysis/metadata objects (larger)")}),
          t_list_workflows),
    _tool("get_workflow_raw", "Get Workflow JSON", "read",
          "Return the full ComfyUI workflow JSON (UI or API format) of a library workflow.",
          _obj({"filename": _FILENAME}, ["filename"]), t_get_workflow_raw),
    _tool("analyze_workflow", "Analyze Workflow", "read",
          "Run the Studio graph analyzer on a workflow: model loaders, prompts, inputs/outputs and missing nodes.",
          _obj({"filename": _FILENAME}, ["filename"]), t_analyze_workflow),
    # ComfyUI
    _tool("get_system_stats", "ComfyUI System Stats", "read",
          "ComfyUI version, Python/PyTorch versions, RAM and GPU VRAM.", _obj(), t_system_stats),
    _tool("list_node_classes", "List Node Classes", "read",
          "Search installed ComfyUI node classes by class name, display name or category.",
          _obj({"search": _s("Text to look for (e.g. 'sampler', 'lora')"), "limit": _LIMIT(100)}),
          t_list_node_classes),
    _tool("get_object_info", "Get Node Definition", "read",
          "Full input/output definition of one ComfyUI node class (widgets, combo choices, defaults).",
          _obj({"node_class": _s("Node class name, e.g. KSampler")}, ["node_class"]), t_object_info),
    _tool("get_queue_status", "Queue Status", "read",
          "Running and pending jobs in the ComfyUI queue.", _obj(), t_queue_status),
    _tool("get_generation_history", "Generation History", "read",
          "Outputs of a finished prompt (by prompt_id) or of the most recent runs.",
          _obj({"prompt_id": _s("Prompt ID returned by queue_prompt"),
                "max_items": _i("Recent runs to return when prompt_id is omitted (default 5)", minimum=1, maximum=100)}),
          t_history),
    _tool("queue_prompt", "Queue Prompt", "run",
          "Queue an API-format ComfyUI graph ({node_id: {class_type, inputs}}) for execution and return its prompt_id. "
          "Workflows with partner API nodes (paid cloud models) spend credits. Poll get_queue_status / "
          "get_generation_history for the result.",
          _obj({"prompt": {"type": "object", "description": "API-format graph keyed by node ID"},
                "client_id": _s("Optional client ID for progress tracking")}, ["prompt"]),
          t_queue_prompt, openWorldHint=True),
    _tool("prepare_vram", "Prepare VRAM", "run",
          "Free GPU memory before heavy generation by unloading Ollama models that sit in VRAM "
          "(CPU-resident models are kept).",
          _obj({"mode": _s("auto: unload only until target_gb is free (default). all: unload every model",
                           enum=["auto", "all"]),
                "target_gb": _n("Free VRAM to reach in GB (mode=auto)", minimum=0),
                "urls": _arr("Extra Ollama base URLs; http://127.0.0.1:11434 is always included")}),
          t_prepare_vram),
    _tool("translate_prompt", "Translate Prompt", "read",
          "Translate a prompt (e.g. Japanese to English) with the Studio's translation backend. Prompt syntax such as "
          "(word:1.2), <lora:...>, {a|b}, __wildcards__ and BREAK is preserved. The first call may load the model.",
          _obj({"text": _s("Text to translate"), "target_lang": _s("Target language code (default en)"),
                "source_lang": _s("Source language code (default: Studio setting)"),
                "protect_quotes": _b("Keep text inside 「」『』“” and \"\" untranslated")}, ["text"]),
          t_translate),
    # models
    _tool("list_model_files", "List Model Files", "read",
          "Model files installed for one model type (paths relative to the model folder).",
          _obj({"type": _model_type(), "search": _s("Filter by filename"), "limit": _LIMIT(500)}, ["type"]),
          t_list_model_files),
    _tool("get_models_metadata", "Model Metadata", "read",
          "Studio metadata of models (tags, favorite, memo, badges).",
          _obj({"search": _s("Filter by name, memo or tag"), "favorite": _b("Only favorites"), "limit": _LIMIT(100)}),
          t_models_metadata),
    _tool("get_model_groups", "Model Groups", "read",
          "User-defined model groups (Batch/Stack and custom groups).",
          _obj({"type": _model_type("Model type (omit for all)")}), t_model_groups),
    # prompts / styles / wildcards
    _tool("list_prompts", "List Prompt Presets", "read",
          "Saved prompt presets: name, text (positive), negText (negative), category, tags.",
          _obj({"search": _s("Filter by name, text or category"), "category": _s("Only this category")}),
          t_list_prompts),
    _tool("list_styles", "List Styles", "read",
          "Prompt style templates ({prompt} placeholder) used by GenerateUI and the Style Catalog.",
          _obj({"search": _s("Filter by name or prompt"), "limit": _LIMIT(200)}), t_list_styles),
    _tool("list_wildcards", "List Wildcards", "read", "Wildcard files (.txt/.yaml) managed by the Studio.",
          _obj(), t_list_wildcards),
    _tool("get_wildcard_content", "Read Wildcard", "read", "Content of one wildcard file.",
          _obj({"filename": _s("Wildcard filename as returned by list_wildcards (e.g. lighting.txt)")}, ["filename"]),
          t_wildcard_content),
    # gallery / tagger
    _tool("list_gallery_folders", "Gallery Folders", "read",
          "Folder tree of the Gallery (default root: ComfyUI output folder) with image counts.",
          _obj({"root": _s("Folder to start from: absolute, or relative to the ComfyUI output folder (default: output folder)"),
                "depth": _i("Levels of subfolders to include (default 1); deeper levels show only subfolder_count. "
                            "Pass a subfolder path as root to go deeper", minimum=0, maximum=10)}),
          t_gallery_folders),
    _tool("list_gallery_images", "Gallery Images", "read",
          "Images/videos in a Gallery folder with size, time, tags and favorite flag. Item paths are absolute.",
          _obj({"folder": _s("Folder: absolute, or relative to the ComfyUI output folder as listed by list_gallery_folders "
                           "(default: output folder)"),
                "search": _s("Filter by filename or embedded prompt"),
                "sort": _s("Sort order (default date_desc)", enum=["date_desc", "date_asc", "name_asc", "name_desc"]),
                "favorite": _b("Only favorites"), "tag": _s("Only this Gallery tag"), "group": _s("Only this group"),
                "recursive": _b("Include subfolders"), "limit": _LIMIT(50)}),
          t_gallery_images),
    _tool("get_image_metadata", "Image Metadata", "read",
          "Embedded generation data of an output image (prompt, seed, sampler, models, LoRAs) plus Gallery tags/memo.",
          _obj({"path": _IMG_PATH}, ["path"]), t_image_meta),
    _tool("semantic_search_gallery", "Semantic Gallery Search", "read",
          "Find Gallery images by visual meaning (natural language). The folder must be indexed in the Gallery tab first.",
          _obj({"query": _s("What to look for, e.g. 'a cat on a sofa'"),
                "folder": _s("Folder: absolute or relative to the ComfyUI output folder (default: output folder)"),
                "recursive": _b("Include subfolders (default true)"), "limit": _LIMIT(20),
                "min_score": _n("Minimum similarity -1..1 (default 0)", minimum=-1, maximum=1)}, ["query"]),
          t_semantic_search),
    _tool("search_tagger_db", "Search Tagger DB", "read",
          "Search images tagged in the Tagger tab by tag text.",
          _obj({"q": _s("Tag text, e.g. '1girl' or 'cityscape'")}, ["q"]), t_tagger_search),
    # studio
    _tool("list_node_sets", "List Node Sets", "read", "Saved node sets (reusable node groups).", _obj(), t_node_sets),
    _tool("list_ai_skills", "List AI Skills", "read", "AI TOOL Chat skills (built-in and custom).", _obj(), t_skills),
    _tool("get_ai_skill_content", "Read AI Skill", "read", "Markdown content of one AI skill.",
          _obj({"filename": _s("Skill filename, e.g. workflow-doctor.md")}, ["filename"]), t_skill_content),
    _tool("get_studio_settings", "Studio Settings", "read",
          "Workflow Studio server settings. API keys and tokens are masked.", _obj(), t_settings),
    # write
    _tool("save_workflow_metadata", "Save Workflow Metadata", "write",
          "Update tags, memo, summary, favorite or badges of a workflow. Only the fields you pass change.",
          _obj({"filename": _FILENAME, "tags": _arr("Tags (replaces the list)"), "memo": _s("Memo"),
                "summary": _s("Short summary"), "favorite": _b("Favorite"),
                "badges": _arr("Badge labels (replaces the list)")}, ["filename"]),
          t_save_wf_meta, idempotentHint=True),
    _tool("rename_workflow", "Rename Workflow", "write",
          "Rename a workflow file together with its thumbnail and metadata.",
          _obj({"filename": _FILENAME, "new_stem": _s("New name without .json")}, ["filename", "new_stem"]),
          t_rename_wf, destructive=True),
    _tool("delete_workflow", "Delete Workflow", "write",
          "Delete a workflow file and its thumbnail/metadata. Cannot be undone.",
          _obj({"filename": _FILENAME}, ["filename"]), t_delete_wf, destructive=True),
    _tool("reanalyze_all_workflows", "Re-analyze All Workflows", "write",
          "Re-run the analyzer for every workflow in the library (slow on large libraries).",
          _obj(), t_reanalyze_all, idempotentHint=True),
    _tool("update_model_metadata", "Update Model Metadata", "write",
          "Update tags, favorite, memo or badges of a model. Only the fields you pass change.",
          _obj({"model_name": _s("Model name as returned by list_model_files / get_models_metadata"),
                "tags": _arr("Tags (replaces the list)"), "favorite": _b("Favorite"), "memo": _s("Memo"),
                "badges": _arr("Badge labels (replaces the list)")}, ["model_name"]),
          t_update_model_meta, idempotentHint=True),
    _tool("fetch_civitai_info", "Fetch CivitAI Info", "write",
          "Hash a local model file and fetch its CivitAI page data (trigger words, base model, preview) into the Studio.",
          _obj({"type": _model_type(), "name": _s("Model filename")}, ["type", "name"]),
          t_civitai_fetch, openWorldHint=True),
    _tool("toggle_model_enabled", "Enable/Disable Model", "write",
          "Disable (rename to *.disabled so ComfyUI hides it) or re-enable a model file.",
          _obj({"type": _model_type(), "name": _s("Model filename"), "enabled": _b("true to enable, false to disable")},
               ["type", "name", "enabled"]),
          t_toggle_model, destructive=True),
    _tool("create_prompt", "Create Prompt Preset", "write", "Save a new prompt preset.",
          _obj({"name": _s("Preset name"), "text": _s("Positive prompt"), "negText": _s("Negative prompt"),
                "category": _s("Category"), "tags": _arr("Tags"), "favorite": _b("Favorite")}, ["name", "text"]),
          t_create_prompt),
    _tool("create_style", "Create Style", "write",
          "Create a prompt style template. Put {prompt} where the user's prompt goes.",
          _obj({"name": _s("Style name (must be unique)"), "prompt": _s("Positive template containing {prompt}"),
                "negative_prompt": _s("Negative template"), "file": _s("Existing style file to add to (default custom.json)")},
               ["name", "prompt"]),
          t_create_style),
    _tool("save_wildcard", "Save Wildcard", "write",
          "Create or overwrite a wildcard file (one entry per line, or YAML).",
          _obj({"filename": _s("Wildcard filename, e.g. lighting.txt"), "content": _s("File content")},
               ["filename", "content"]),
          t_save_wildcard, destructive=True, idempotentHint=True),
    _tool("toggle_gallery_favorite", "Toggle Gallery Favorite", "write",
          "Toggle the favorite flag of a Gallery image.", _obj({"path": _IMG_PATH}, ["path"]), t_toggle_favorite),
]

TOOL_MAP = {t["name"]: t for t in TOOLS}


def visible_tools(allow_write: bool):
    return [t for t in TOOLS if allow_write or t["group"] != "write"]


def tool_descriptor(t):
    return {k: t[k] for k in ("name", "title", "description", "inputSchema", "annotations")}


# ── input validation (the subset of JSON Schema used above) ────────────────

_TYPES = {"string": str, "boolean": bool, "object": dict, "array": list}


def validate(schema, args):
    if not isinstance(args, dict):
        return "arguments must be an object"
    props = schema.get("properties", {})
    for req in schema.get("required", []):
        if req not in args or args[req] is None:
            return f"missing required argument '{req}'"
    for k, v in args.items():
        p = props.get(k)
        if p is None:
            return f"unknown argument '{k}'"
        typ = p.get("type")
        if typ in ("integer", "number"):
            if isinstance(v, bool) or not isinstance(v, (int, float)) or (typ == "integer" and int(v) != v):
                return f"'{k}' must be {'an integer' if typ == 'integer' else 'a number'}"
            if "minimum" in p and v < p["minimum"]:
                return f"'{k}' must be >= {p['minimum']}"
            if "maximum" in p and v > p["maximum"]:
                return f"'{k}' must be <= {p['maximum']}"
        elif typ in _TYPES and not isinstance(v, _TYPES[typ]):
            return f"'{k}' must be a {typ}"
        if typ == "array" and not all(isinstance(x, str) for x in v):
            return f"'{k}' must be a list of strings"
        if "enum" in p and v not in p["enum"]:
            return f"'{k}' must be one of: {', '.join(map(str, p['enum']))}"
    return None


def to_text(result) -> str:
    text = result if isinstance(result, str) else json.dumps(result, ensure_ascii=False, indent=1)
    if len(text) > MAX_TEXT:
        text = text[:MAX_TEXT] + f"\n... [truncated: {len(text) - MAX_TEXT} more characters. Narrow the request with search/limit.]"
    return text


async def run_tool(tool, args, api, *, fmt=to_text, timeout=None, log_tag="WFS MCP"):
    """Validate, run and format one tool call. Returns (text, is_error); never raises for tool failures."""
    problem = validate(tool["inputSchema"], args)
    if problem:
        return f"Invalid arguments: {problem}", True
    name = tool["name"]
    t0 = time.monotonic()
    try:
        data = await asyncio.wait_for(tool["handler"](api, args), timeout)
        logger.info("[%s] %s ok (%.0f ms)", log_tag, name, (time.monotonic() - t0) * 1000)
        return fmt(data), False
    except ToolError as e:
        logger.info("[%s] %s failed: %s", log_tag, name, str(e)[:200])
        return str(e), True
    except asyncio.TimeoutError:
        logger.info("[%s] %s timed out after %ss", log_tag, name, timeout)
        return f"Timed out after {timeout}s: {name}", True
    except Exception as e:  # pragma: no cover - unexpected bug
        logger.exception("[%s] %s crashed", log_tag, name)
        return f"Internal error: {e}", True


# ── resources ──────────────────────────────────────────────────────────────

async def _r_workflows(api):
    return await t_list_workflows(api, {"limit": 1000})


RESOURCES = [
    {"uri": "wfs://workflows", "name": "workflows", "title": "Workflow Library",
     "description": "All workflows (compact: model types, inputs/outputs, tags, memo).", "read": _r_workflows},
    {"uri": "wfs://prompts", "name": "prompts", "title": "Prompt Presets",
     "description": "Saved prompt presets.", "read": lambda api: t_list_prompts(api, {})},
    {"uri": "wfs://styles", "name": "styles", "title": "Style Templates",
     "description": "Prompt style templates.", "read": lambda api: t_list_styles(api, {"limit": 1000})},
    {"uri": "wfs://skills", "name": "skills", "title": "AI Skills",
     "description": "AI TOOL Chat skills.", "read": lambda api: t_skills(api, {})},
    {"uri": "wfs://settings", "name": "settings", "title": "Studio Settings",
     "description": "Server settings (secrets masked).", "read": lambda api: t_settings(api, {})},
]
RESOURCE_MAP = {r["uri"]: r for r in RESOURCES}


# ── prompts ────────────────────────────────────────────────────────────────

PROMPTS = [
    {"name": "compose_prompt", "title": "Compose Prompt",
     "description": "Write a positive/negative prompt for a subject, matched to a model family and optional Studio style.",
     "arguments": [{"name": "subject", "description": "Subject or scene", "required": True},
                   {"name": "base_model", "description": "Model family (SDXL, Illustrious, Flux.2, Qwen-Image ...)"},
                   {"name": "style_name", "description": "Studio style to apply"}],
     "template": ("Write a positive and a negative prompt for: {subject}\n"
                  "Target model family: {base_model}\n"
                  "If a style name is given ({style_name}), read it with list_styles and insert the prompt at {{prompt}}.\n"
                  "Check list_prompts for presets worth reusing. Use tag style for SDXL/Illustrious/Pony and natural "
                  "sentences for Flux/Qwen-Image. Reply with the two prompts only.")},
    {"name": "diagnose_workflow", "title": "Diagnose Workflow",
     "description": "Check a library workflow for missing nodes, broken links and wrong widget values.",
     "arguments": [{"name": "filename", "description": "Workflow filename", "required": True}],
     "template": ("Diagnose the workflow {filename}.\n"
                  "1. Read it with get_workflow_raw and run analyze_workflow.\n"
                  "2. For each node class, confirm it exists with get_object_info; list missing ones.\n"
                  "3. Check that links are consistent and that combo values (models, samplers) are valid choices.\n"
                  "4. Report problems first, then concrete fixes.")},
    {"name": "batch_plan", "title": "Plan a Batch",
     "description": "Plan a comparison batch over checkpoints, LoRAs, styles or samplers within the VRAM budget.",
     "arguments": [{"name": "goal", "description": "What to compare or catalog", "required": True},
                   {"name": "axis", "description": "Checkpoint, Lora, Style, Prompt, Sampler or Scheduler"}],
     "template": ("Plan a generation batch. Goal: {goal}. Main axis: {axis}.\n"
                  "Use list_model_files / list_styles to pick candidates and get_system_stats for VRAM. "
                  "Propose the list of runs (fixed seed, one variable at a time) and the expected time.")},
]
PROMPT_MAP = {p["name"]: p for p in PROMPTS}


def render_prompt(p, args):
    vals = {a["name"]: (args or {}).get(a["name"]) or "(not specified)" for a in p["arguments"]}
    return p["template"].format(**vals)
