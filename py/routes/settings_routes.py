"""Settings API routes."""

import asyncio
import io
import json
import logging
import shutil
import tempfile
import re
import zipfile
from pathlib import Path

from aiohttp import web

from ..services.settings_service import SettingsService
from ..services.gmic_path import SETTING_KEY as _GMIC_KEY, GmicPathError, check_change
from ..services.owner_check import is_owner
from ..services.request_guard import OWNER_CODE_REQUIRED, FOLDER_SETTING_KEYS, folder_change_refused, may_change_folders
from ..config import DEFAULT_WORKFLOWS_DIR, DATA_DIR, VIDEO_EDIT_PROJECT_DIR, is_safe_rel
from ..mcp_server.security import PROTECTED_FILES as _MCP_PROTECTED_FILES, is_protected_entry, is_protected_path

logger = logging.getLogger(__name__)

_service = SettingsService()

# Data files included in export/import
_DATA_FILES = [
    "settings.json",
    "metadata.json",
    "node_metadata.json",
    "node_sets.json",
    "prompts.json",
    "model_metadata.json",
    "gallery_metadata.json",
    "tagger_settings.json",
    "civitai_cache.json",
    "semantic_settings.json",
]

# Browser-side settings (localStorage, same origin as ComfyUI) carried in both backups:
# workflow/preset groups, badge palette, appearance, AI/decision/VRAM settings, presets...
# The client collects and restores them; the server only validates and stores them as
# "__browser_storage" (JSON bundle) or _BROWSER_STORAGE_ENTRY (ZIP).
_BROWSER_STORAGE_KEY_RE = re.compile(r"^(?:wfm|ie)_[A-Za-z0-9_-]{1,100}$")
_BROWSER_STORAGE_TRANSIENT = {"wfm_pending_workflow", "wfm_library_filter_request"}
_BROWSER_STORAGE_MAX = 5 * 1024 * 1024  # localStorage itself is ~5 MB per origin
_BROWSER_STORAGE_ENTRY = "_browser_storage.json"


def _clean_browser_storage(obj) -> dict:
    """Keep only plugin keys with string values; drop transient keys. Raises on bad size."""
    if not isinstance(obj, dict):
        return {}
    out = {k: v for k, v in obj.items()
           if isinstance(k, str) and isinstance(v, str)
           and _BROWSER_STORAGE_KEY_RE.match(k) and k not in _BROWSER_STORAGE_TRANSIENT}
    if sum(len(k) + len(v) for k, v in out.items()) > _BROWSER_STORAGE_MAX:
        raise ValueError("browser storage data is too large")
    return out


def setup_routes(app: web.Application):
    """Register settings API routes."""
    app.router.add_get("/api/wfm/settings", handle_get)
    app.router.add_post("/api/wfm/settings", handle_post)
    app.router.add_get("/api/wfm/settings/workflows-dir", handle_get_workflows_dir)
    app.router.add_post("/api/wfm/settings/workflows-dir", handle_set_workflows_dir)
    app.router.add_get("/api/wfm/settings/models-dir", handle_get_models_dir)
    app.router.add_post("/api/wfm/settings/models-dir", handle_set_models_dir)
    app.router.add_get("/api/wfm/settings/output-dir", handle_get_output_dir)
    app.router.add_post("/api/wfm/settings/output-dir", handle_set_output_dir)
    app.router.add_get("/api/wfm/settings/export", handle_export)
    app.router.add_post("/api/wfm/settings/import", handle_import)
    app.router.add_get("/api/wfm/settings/export-full", handle_export_full)
    app.router.add_post("/api/wfm/settings/export-full", handle_export_full)
    app.router.add_post("/api/wfm/settings/import-full", handle_import_full)
    app.router.add_get("/api/wfm/styles", handle_get_styles)
    app.router.add_post("/api/wfm/styles", handle_create_style)
    app.router.add_put("/api/wfm/styles/{name}", handle_update_style)
    app.router.add_delete("/api/wfm/styles/{name}", handle_delete_style)


# Never sent to the browser. The Settings tab only needs to know whether a key is stored.
_SECRET_KEYS = ("civitai_api_key",)


def _public(settings: dict) -> dict:
    out = {k: v for k, v in settings.items() if k not in _SECRET_KEYS}
    out.update({f"{k}_set": bool(settings.get(k)) for k in _SECRET_KEYS})
    return out


async def handle_get(request: web.Request) -> web.Response:
    """GET /api/wfm/settings - Get all settings."""
    try:
        data = await asyncio.to_thread(_service.load)
        return web.json_response(_public(data))
    except Exception as e:
        logger.error("Error loading settings: %s", e)
        return web.json_response({"error": str(e)}, status=500)


def _gmic_path() -> str:
    data = _service.load()
    return (data.get(_GMIC_KEY) or "") if isinstance(data, dict) else ""


def _tagger_models_dir() -> str:
    data = _load_data_file("tagger_settings.json")
    return (data.get("models_dir") or "") if isinstance(data, dict) else ""


def _import_keeping_paths(owner: bool, folders: bool, apply, source) -> dict:
    """Run an import, then put the protected paths back: the G'MIC-Qt path unless the new one may be
    set (see check_change), and the folder settings unless the caller may change them (folders).
    The stored values are compared after the import instead of filtering the input, because a ZIP can
    name settings.json in several ways on Windows (8.3 short names, trailing dots).
    Paths that were put back are listed in the result as "paths_ignored"."""
    ignored = []
    before = _service.load()
    before = before if isinstance(before, dict) else {}
    before_tagger = _tagger_models_dir()
    try:
        return {**apply(source), "paths_ignored": ignored}   # filled in below
    finally:
        after = _service.load()
        after = after if isinstance(after, dict) else {}
        try:
            check_change(after.get(_GMIC_KEY) or "", before.get(_GMIC_KEY) or "", owner)
        except GmicPathError as e:
            logger.warning("Import: G'MIC-Qt path in the backup ignored (%s)", e.code)
            _service.update({_GMIC_KEY: before.get(_GMIC_KEY) or ""})
            ignored.append(_GMIC_KEY)
        # Backups never contain these, so an import must not erase the stored ones
        kept = {k: before[k] for k in _SECRET_KEYS if before.get(k) and not after.get(k)}
        if kept:
            _service.update(kept)
        if not folders:
            changed = {k: before.get(k) or "" for k in FOLDER_SETTING_KEYS
                       if (after.get(k) or "") != (before.get(k) or "")}
            if changed:
                logger.warning("Import: folder settings in the backup ignored (%s)", ", ".join(changed))
                _service.update(changed)
                ignored.extend(changed)
            if _tagger_models_dir() != before_tagger:
                data = _load_data_file("tagger_settings.json")
                data["models_dir"] = before_tagger
                (DATA_DIR / "tagger_settings.json").write_text(
                    json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
                ignored.append("tagger_models_dir")


async def handle_post(request: web.Request) -> web.Response:
    """POST /api/wfm/settings - Update settings."""
    try:
        body = await request.json()
        if not isinstance(body, dict):
            return web.json_response({"error": "body must be a JSON object"}, status=400)
        body = {k: v for k, v in body.items() if k not in {f"{s}_set" for s in _SECRET_KEYS}}
        if any(k in body for k in FOLDER_SETTING_KEYS) and not may_change_folders(request):
            current = await asyncio.to_thread(_service.load)
            if any((body[k] or "") != (current.get(k) or "") for k in FOLDER_SETTING_KEYS if k in body):
                return folder_change_refused()
        if _GMIC_KEY in body:
            # This path is launched as a program, so it is not an ordinary setting
            current = await asyncio.to_thread(_gmic_path)
            await asyncio.to_thread(check_change, body[_GMIC_KEY] or "", current, is_owner(request))
        data = await asyncio.to_thread(_service.update, body)
        return web.json_response({"status": "ok", "settings": _public(data)})
    except GmicPathError as e:
        return web.json_response({"error": str(e), "error_code": e.code},
                                 status=403 if e.code == OWNER_CODE_REQUIRED else 400)
    except Exception as e:
        logger.error("Error saving settings: %s", e)
        return web.json_response({"error": str(e)}, status=500)


async def handle_get_workflows_dir(request: web.Request) -> web.Response:
    """GET /api/wfm/settings/workflows-dir - Get current and default workflows directory."""
    try:
        from ..routes.workflow_routes import _service as wf_service
        current = str(wf_service.workflows_dir)
        default = str(DEFAULT_WORKFLOWS_DIR)
        return web.json_response({
            "current": current,
            "default": default,
        })
    except Exception as e:
        logger.error("Error getting workflows dir: %s", e)
        return web.json_response({"error": str(e)}, status=500)


async def handle_set_workflows_dir(request: web.Request) -> web.Response:
    """POST /api/wfm/settings/workflows-dir - Change workflows directory."""
    try:
        body = await request.json()
        new_dir = body.get("workflows_dir", "").strip()
        if new_dir and not may_change_folders(request):   # going back to the default is always fine
            return folder_change_refused()

        if new_dir:
            p = Path(new_dir)
            if not p.is_dir():
                try:
                    p.mkdir(parents=True, exist_ok=True)
                except Exception as ex:
                    return web.json_response({
                        "error": f"Cannot create directory: {ex}",
                    }, status=400)
        else:
            # Empty = reset to default
            new_dir = ""

        # Save to settings
        await asyncio.to_thread(_service.update, {"workflows_dir": new_dir})

        # Update workflow service at runtime
        from ..routes.workflow_routes import _service as wf_service
        target = new_dir if new_dir else str(DEFAULT_WORKFLOWS_DIR)
        wf_service.update_workflows_dir(target)

        return web.json_response({
            "status": "ok",
            "workflows_dir": str(wf_service.workflows_dir),
        })
    except Exception as e:
        logger.error("Error setting workflows dir: %s", e)
        return web.json_response({"error": str(e)}, status=500)


async def handle_get_models_dir(request: web.Request) -> web.Response:
    """GET /api/wfm/settings/models-dir - 追加モデルフォルダ設定と現在有効な探索先を返す。"""
    try:
        from ..services.models_service import (
            MODEL_TYPE_FOLDER_KEYS, _get_model_dirs, parse_extra_model_roots,
        )
        saved = (await asyncio.to_thread(_service.load)).get("models_dir", "")
        effective = await asyncio.to_thread(
            lambda: {t: [str(d) for d in _get_model_dirs(t)] for t in MODEL_TYPE_FOLDER_KEYS}
        )
        return web.json_response({
            "saved": saved,
            "roots": parse_extra_model_roots(saved),
            "effective": effective,
        })
    except Exception as e:
        logger.error("Error getting models dir: %s", e)
        return web.json_response({"error": str(e)}, status=500)


async def handle_set_models_dir(request: web.Request) -> web.Response:
    """POST /api/wfm/settings/models-dir - 追加モデルフォルダを保存（`;`/改行区切りで複数可、空でリセット）。"""
    try:
        from ..services.models_service import parse_extra_model_roots
        body = await request.json()
        roots = parse_extra_model_roots(body.get("models_dir", ""))
        if roots and not may_change_folders(request):
            return folder_change_refused()
        missing = [r for r in roots if not Path(r).is_dir()]
        if missing:
            return web.json_response(
                {"error": f"Folder not found: {', '.join(missing)}"}, status=400)
        saved = ";".join(roots)
        await asyncio.to_thread(_service.update, {"models_dir": saved})

        from ..routes.models_routes import _service as models_service
        models_service._scan_cache.clear()
        return await handle_get_models_dir(request)
    except Exception as e:
        logger.error("Error setting models dir: %s", e)
        return web.json_response({"error": str(e)}, status=500)


def _get_comfyui_output_dir() -> str:
    """ComfyUIのデフォルトoutputフォルダを取得する。"""
    try:
        import folder_paths  # type: ignore
        return str(folder_paths.get_output_directory())
    except Exception:
        pass
    # fallback: config.pyのCOMFYUI_ROOTから推測
    from ..config import PLUGIN_DIR
    comfyui_root = PLUGIN_DIR.parent.parent
    output_dir = comfyui_root / "output"
    if output_dir.is_dir():
        return str(output_dir)
    return ""


async def handle_get_output_dir(request: web.Request) -> web.Response:
    """GET /api/wfm/settings/output-dir - Get gallery output directory."""
    try:
        server_settings = await asyncio.to_thread(_service.load)
        saved = server_settings.get("gallery_output_dir", "").strip()
        default_dir = await asyncio.to_thread(_get_comfyui_output_dir)
        return web.json_response({
            "current": saved or default_dir,
            "default": default_dir,
            "saved": saved,
        })
    except Exception as e:
        logger.error("Error getting output dir: %s", e)
        return web.json_response({"error": str(e)}, status=500)


async def handle_set_output_dir(request: web.Request) -> web.Response:
    """POST /api/wfm/settings/output-dir - Save gallery output directory."""
    try:
        body = await request.json()
        new_dir = body.get("gallery_output_dir", "").strip()
        if new_dir and not may_change_folders(request):
            return folder_change_refused()
        await asyncio.to_thread(_service.update, {"gallery_output_dir": new_dir})

        default_dir = await asyncio.to_thread(_get_comfyui_output_dir)
        resolved = new_dir or default_dir

        # GalleryServiceの許可ルートを更新
        from ..routes.gallery_routes import _service as gallery_service
        gallery_service.update_output_root(resolved)

        return web.json_response({
            "status": "ok",
            "current": resolved,
            "default": default_dir,
            "saved": new_dir,
        })
    except Exception as e:
        logger.error("Error setting output dir: %s", e)
        return web.json_response({"error": str(e)}, status=500)


def _load_data_file(filename: str):
    """Load a single data file, return empty dict/list if missing."""
    path = DATA_DIR / filename
    if not path.exists():
        return None
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return None


# エクスポートから除外するsettings.jsonのキー（APIキーなどの機密情報）
_SETTINGS_EXPORT_EXCLUDE = set(_SECRET_KEYS)


def _build_export_bundle() -> dict:
    """Collect all data files into a single export bundle."""
    bundle = {"__version": 1, "__source": "ComfyUI-Workflow-Studio"}
    for filename in _DATA_FILES:
        data = _load_data_file(filename)
        if data is None:
            continue
        if filename == "settings.json" and isinstance(data, dict):
            data = {k: v for k, v in data.items() if k not in _SETTINGS_EXPORT_EXCLUDE}
        bundle[filename] = data
    return bundle


async def handle_export(request: web.Request) -> web.Response:
    """GET /api/wfm/settings/export - Download all data as a single JSON bundle."""
    try:
        bundle = await asyncio.to_thread(_build_export_bundle)
        body = json.dumps(bundle, ensure_ascii=False, indent=2)
        return web.Response(
            body=body.encode("utf-8"),
            content_type="application/json",
            headers={"Content-Disposition": 'attachment; filename="wfm-data-export.json"'},
        )
    except Exception as e:
        logger.error("Error exporting data: %s", e)
        return web.json_response({"error": str(e)}, status=500)


def _apply_import_bundle(bundle: dict) -> dict:
    """Write imported bundle back to individual data files. Returns summary.
    "__browser_storage" (added by the client on export) is validated and returned for the
    browser to write into localStorage."""
    summary = {"imported": [], "skipped": [],
               "browser_storage": _clean_browser_storage(bundle.get("__browser_storage"))}
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    for filename in _DATA_FILES:
        if filename not in bundle:
            summary["skipped"].append(filename)
            continue
        try:
            path = DATA_DIR / filename
            with open(path, "w", encoding="utf-8") as f:
                json.dump(bundle[filename], f, ensure_ascii=False, indent=2)
            summary["imported"].append(filename)
        except Exception as e:
            logger.error("Import failed for %s: %s", filename, e)
            summary["skipped"].append(filename)
    return summary


async def handle_import(request: web.Request) -> web.Response:
    """POST /api/wfm/settings/import - Upload and restore a JSON bundle."""
    try:
        bundle = await request.json()
        if not isinstance(bundle, dict):
            return web.json_response({"error": "Invalid bundle format"}, status=400)
        summary = await asyncio.to_thread(
            _import_keeping_paths, is_owner(request), may_change_folders(request), _apply_import_bundle, bundle)
        return web.json_response({"status": "ok", **summary})
    except Exception as e:
        logger.error("Error importing data: %s", e)
        return web.json_response({"error": str(e)}, status=500)


# Full-backup (ZIP) export/import: unlike the flat _DATA_FILES JSON bundle above, this
# covers the whole DATA_DIR — directory-shaped data (ai_skills/, lab_plan/, video_plan/,
# style/) and the SQLite tagger.db that the JSON bundle can't represent. Excludes transient/cache
# dirs, and wildcard/ specifically because it's typically a symlink into a *different*
# custom_node's folder (comfyui-impact-pack) rather than this plugin's own data.
# models/ held the ONNX EmbeddingGemma of v0.8.2-v0.8.13 (semantic search now runs on
# Ollama), so it is a 300 MB leftover, not data.
# mcp_token.txt / mcp_config.json are the MCP server's bearer token and on/off switches: they
# never go into a backup and are never restored from one
# (a restored machine gets a fresh token when MCP is enabled there).
_FULL_BACKUP_EXCLUDE_NAMES = {"gmic_temp", "thumb_cache", "wildcard", "models", *_MCP_PROTECTED_FILES}
# Rebuildable caches, opt-in per group (see _build_full_backup_zip). The semantic index is
# on by default in the UI: rebuilding it re-embeds the whole gallery (Gemini API cost).
_SEMANTIC_CACHE_NAMES = {"semantic_index.npz"}
_TAGSPACE_CACHE_PREFIX = "tagspace_"


def _is_temp_file(name: str) -> bool:
    # Atomic-write leftovers such as gallery_metadata.json.tmp / semantic_index.tmp.npz
    return name.endswith(".tmp") or ".tmp." in name


def _add_file_to_zip(zf: zipfile.ZipFile, path: Path, base: Path):
    rel = str(path.relative_to(base)).replace("\\", "/")
    if path.name == "settings.json":
        # Same API-key scrubbing as the JSON-bundle export — fall through to a raw
        # copy if the file turns out to be unreadable/corrupt rather than skipping it.
        try:
            with open(path, "r", encoding="utf-8") as f:
                data = json.load(f)
            data = {k: v for k, v in data.items() if k not in _SETTINGS_EXPORT_EXCLUDE}
            zf.writestr(rel, json.dumps(data, ensure_ascii=False, indent=2))
            return
        except Exception:
            pass
    zf.write(path, rel)


# Two folders this plugin doesn't own but users often want backed up alongside their
# own data: ComfyUI's own default workflows dir, and the Impact Pack's wildcard
# library (a separate custom_node — the plugin's own wildcard/ is usually just a
# symlink into this same folder, see _FULL_BACKUP_EXCLUDE_NAMES above). Opt-in only
# (see handle_export_full's include_workflows/include_wildcard query params), and
# stored under an "_external/" prefix so _apply_full_backup_zip can recognize and
# skip them on restore — see that function's docstring for why.
def _default_workflows_dir() -> Path:
    from ..config import COMFYUI_ROOT
    return COMFYUI_ROOT / "user" / "default" / "workflows"


def _impact_pack_wildcard_dir() -> Path:
    from ..config import COMFYUI_ROOT
    return COMFYUI_ROOT / "custom_nodes" / "comfyui-impact-pack" / "wildcards"


def _add_external_dir_to_zip(zf: zipfile.ZipFile, src_dir: Path, zip_prefix: str):
    if not src_dir.is_dir() or src_dir.is_symlink():
        return
    for path in src_dir.rglob("*"):
        if path.is_dir() or path.is_symlink():
            continue
        rel = f"{zip_prefix}/{path.relative_to(src_dir)}".replace("\\", "/")
        zf.write(path, rel)


# Video Edit projects (video_edit_project/*.json, inside DATA_DIR so always backed up) only
# store *references* — serverRef {filename, subfolder, type:"input"} — to clips, the BGM,
# timeline sounds and overlay (PinP) clips uploaded into ComfyUI's input dir, not the media itself. Backing up just the JSON means a
# restored project on another machine (or after input/ is cleaned up) opens with its clips
# missing. Opt-in (include_video_media) because the media can be large; stored under its own
# prefix so _apply_full_backup_zip can route it back into the input dir, not DATA_DIR.
_VIDEO_MEDIA_PREFIX = "_video_edit_media/"


def _comfyui_input_dir() -> Path:
    import folder_paths
    return Path(folder_paths.get_input_directory())


def _iter_video_edit_media_refs():
    """Yields (subfolder, filename) for every input-dir file referenced by a saved Video
    Edit project (clips + BGM + timeline sounds + overlay clips). Unreadable project files
    are skipped."""
    if not VIDEO_EDIT_PROJECT_DIR.is_dir():
        return
    for path in sorted(VIDEO_EDIT_PROJECT_DIR.glob("*.json")):
        try:
            with open(path, "r", encoding="utf-8") as f:
                data = json.load(f)
        except Exception:
            continue
        # "sounds" / "pips" are top-level lists of {name, serverRef, ...} (absent in older projects).
        refs = [
            c.get("serverRef")
            for key in ("clips", "sounds", "pips")
            for c in data.get(key) or []
            if isinstance(c, dict)
        ]
        bgm = (data.get("audio") or {}).get("bgm")
        if isinstance(bgm, dict):
            refs.append(bgm.get("serverRef"))
        for ref in refs:
            if not isinstance(ref, dict) or not ref.get("filename"):
                continue
            if (ref.get("type") or "input") != "input":
                continue
            yield (ref.get("subfolder") or "").strip("/\\"), ref["filename"]


def _add_video_edit_media_to_zip(zf: zipfile.ZipFile) -> None:
    input_dir = _comfyui_input_dir().resolve()
    seen = set()
    for subfolder, filename in _iter_video_edit_media_refs():
        # プロジェクトファイルは細工できるため、UNC・絶対パス・「..」は結合・resolve() の前に
        # 文字列のまま拒否する(Windows では UNC を resolve() するだけで相手ホストへ接続する)
        if not is_safe_rel(filename) or (subfolder and not is_safe_rel(subfolder)):
            continue
        src = (input_dir / subfolder / filename).resolve()
        try:
            rel = src.relative_to(input_dir)  # a crafted project file must not reach outside input/
        except ValueError:
            continue
        if rel in seen or not src.is_file():
            continue
        seen.add(rel)
        zf.write(src, _VIDEO_MEDIA_PREFIX + str(rel).replace("\\", "/"))


def _build_full_backup_zip(include_workflows: bool = False, include_wildcard: bool = False,
                           include_video_media: bool = False, include_semantic_index: bool = False,
                           include_tagspace: bool = False, browser_storage: dict = None) -> bytes:
    """Zips everything under DATA_DIR except the excluded names above. Walks
    top-level entries first so an excluded symlinked directory (wildcard/) is never
    even opened, rather than filtering after a recursive walk has already followed it.
    Optionally also includes the two external folders above under "_external/", the
    rebuildable caches, and the browser-side settings (_BROWSER_STORAGE_ENTRY)."""
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
        for top in sorted(DATA_DIR.iterdir()):
            if top.name in _FULL_BACKUP_EXCLUDE_NAMES or top.is_symlink():
                continue
            if top.is_file():
                if _is_temp_file(top.name):
                    continue
                if top.name in _SEMANTIC_CACHE_NAMES and not include_semantic_index:
                    continue
                if top.name.startswith(_TAGSPACE_CACHE_PREFIX) and not include_tagspace:
                    continue
                _add_file_to_zip(zf, top, DATA_DIR)
            elif top.is_dir():
                for path in top.rglob("*"):
                    if path.is_dir() or path.is_symlink() or _is_temp_file(path.name):
                        continue
                    _add_file_to_zip(zf, path, DATA_DIR)
        if browser_storage:
            zf.writestr(_BROWSER_STORAGE_ENTRY, json.dumps(browser_storage, ensure_ascii=False, indent=2))

        if include_workflows:
            _add_external_dir_to_zip(zf, _default_workflows_dir(), "_external/default_workflows")
        if include_wildcard:
            _add_external_dir_to_zip(zf, _impact_pack_wildcard_dir(), "_external/wildcard")
        if include_video_media:
            _add_video_edit_media_to_zip(zf)
    return buf.getvalue()


def _apply_full_backup_zip(zip_source) -> dict:
    """Extracts a full-backup ZIP into DATA_DIR, overwriting existing files. Guards
    against Zip Slip (entries whose path resolves outside DATA_DIR via '..' or an
    absolute path) by checking each entry before writing it.

    Entries under "_external/" (default workflows dir, Impact Pack wildcards — see
    _build_full_backup_zip) are always skipped here rather than restored: they live
    outside DATA_DIR and are managed by ComfyUI core / a different custom_node, so
    auto-restoring them could silently overwrite files this plugin doesn't own. They
    stay in the ZIP for the user to copy back manually if they want them.

    Entries under "_video_edit_media/" (media referenced by Video Edit projects) are restored
    into ComfyUI's input dir instead, but never overwrite an existing file there — a file
    with the same name is assumed to be the same upload (ComfyUI dedupes uploads by renaming),
    and input/ is shared with every other workflow."""
    summary = {"extracted": [], "skipped": [], "media_restored": [], "media_existing": [],
               "browser_storage": {}}
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    base = DATA_DIR.resolve()
    input_base = None
    # zip_source: raw bytes, or a seekable file object (the upload handler spools to a temp file).
    if isinstance(zip_source, (bytes, bytearray)):
        zip_source = io.BytesIO(zip_source)
    with zipfile.ZipFile(zip_source) as zf:
        for info in zf.infolist():
            if info.is_dir():
                continue
            if info.filename.startswith("_external/"):
                summary["skipped"].append(info.filename)
                continue
            if is_protected_entry(info.filename):
                # Never accept an MCP token or switch file from a ZIP: a crafted backup could
                # plant a token its author knows (or turn MCP on) and so gain MCP access.
                # is_protected_entry also catches "mcp_token.txt." / "mcp_token.txt:x" style
                # names that Windows writes onto the same file.
                summary["skipped"].append(info.filename)
                continue
            if info.filename == _BROWSER_STORAGE_ENTRY:
                # Handed back to the browser, which writes it into localStorage.
                try:
                    if info.file_size > _BROWSER_STORAGE_MAX * 2:
                        raise ValueError("too large")
                    with zf.open(info) as src:
                        summary["browser_storage"] = _clean_browser_storage(
                            json.loads(src.read().decode("utf-8")))
                except Exception as e:
                    logger.warning("Full backup: browser storage entry ignored: %s", e)
                    summary["skipped"].append(info.filename)
                continue
            if info.filename.startswith(_VIDEO_MEDIA_PREFIX):
                media_rel = info.filename[len(_VIDEO_MEDIA_PREFIX):]
                # ZIP エントリ名は細工できるため、UNC・絶対パス・「..」は結合・resolve() の前に
                # 文字列のまま拒否する(Windows では UNC を resolve() するだけで相手ホストへ接続する)
                if not is_safe_rel(media_rel):
                    summary["skipped"].append(info.filename)
                    continue
                if input_base is None:
                    input_base = _comfyui_input_dir().resolve()
                target = (input_base / media_rel).resolve()
                try:
                    target.relative_to(input_base)
                except ValueError:
                    summary["skipped"].append(info.filename)
                    continue
                if target.exists():
                    summary["media_existing"].append(info.filename)
                    continue
                target.parent.mkdir(parents=True, exist_ok=True)
                with zf.open(info) as src, open(target, "wb") as dst:
                    shutil.copyfileobj(src, dst)
                summary["media_restored"].append(info.filename)
                continue
            if not is_safe_rel(info.filename):
                summary["skipped"].append(info.filename)
                continue
            target = (base / info.filename).resolve()
            try:
                target.relative_to(base)
            except ValueError:
                summary["skipped"].append(info.filename)
                continue
            if is_protected_path(target):
                # Same file as the MCP token / switches under another spelling, e.g. the
                # Windows 8.3 short name MCP_TO~1.TXT that is_protected_entry cannot see.
                summary["skipped"].append(info.filename)
                continue
            target.parent.mkdir(parents=True, exist_ok=True)
            with zf.open(info) as src, open(target, "wb") as dst:
                shutil.copyfileobj(src, dst)
            summary["extracted"].append(info.filename)
    return summary


async def handle_export_full(request: web.Request) -> web.Response:
    """GET|POST /api/wfm/settings/export-full - Download a ZIP of the entire data
    directory, including data the flat JSON bundle (handle_export) can't represent.
    Options (query params for GET, JSON body for POST; "1"/true):
    include_workflows / include_wildcard additionally bundle ComfyUI's default workflows
    dir / the Impact Pack's wildcard dir (see _build_full_backup_zip) — both
    restore-excluded, export-only, manual-copy-back. include_video_media adds the
    input-dir media referenced by Video Edit projects, which *is* restored (into input/,
    without overwriting). include_semantic_index / include_tagspace add the rebuildable
    caches. POST may also carry browser_storage (the page's localStorage settings)."""
    try:
        browser_storage = None
        if request.method == "POST":
            body = await request.json()
            if not isinstance(body, dict):
                return web.json_response({"error": "body must be a JSON object"}, status=400)
            opt = lambda k: body.get(k) in (True, 1, "1")
            browser_storage = _clean_browser_storage(body.get("browser_storage"))
        else:
            opt = lambda k: request.rel_url.query.get(k) == "1"
        zip_bytes = await asyncio.to_thread(
            _build_full_backup_zip, opt("include_workflows"), opt("include_wildcard"),
            opt("include_video_media"), opt("include_semantic_index"), opt("include_tagspace"),
            browser_storage)
        return web.Response(
            body=zip_bytes,
            content_type="application/zip",
            headers={"Content-Disposition": 'attachment; filename="wfm-full-backup.zip"'},
        )
    except Exception as e:
        logger.error("Error building full backup: %s", e)
        return web.json_response({"error": str(e)}, status=500)


async def handle_import_full(request: web.Request) -> web.Response:
    """POST /api/wfm/settings/import-full - Upload and restore a full-backup ZIP."""
    try:
        reader = await request.multipart()
        field = await reader.next()
        if field is None or field.name != "file":
            return web.json_response({"error": "file field required"}, status=400)
        # Stream to a temp file with read_chunk() instead of field.read(): aiohttp (3.14+)
        # enforces ComfyUI's --max-upload-size (default 100 MB) inside BodyPartReader.read(),
        # and a backup with the opt-in workflows/wildcard/Video Edit media easily exceeds it
        # ("Request Entity Too Large"). Also avoids holding the whole ZIP in memory.
        with tempfile.TemporaryFile() as tmp:
            while True:
                chunk = await field.read_chunk(1024 * 1024)
                if not chunk:
                    break
                await asyncio.to_thread(tmp.write, chunk)
            tmp.seek(0)
            summary = await asyncio.to_thread(
                _import_keeping_paths, is_owner(request), may_change_folders(request),
                _apply_full_backup_zip, tmp)
        return web.json_response({"status": "ok", **summary})
    except zipfile.BadZipFile:
        return web.json_response({"error": "Not a valid ZIP file"}, status=400)
    except Exception as e:
        logger.error("Error importing full backup: %s", e)
        return web.json_response({"error": str(e)}, status=500)


def _style_files() -> list:
    style_dir = DATA_DIR / "style"
    if not style_dir.is_dir():
        return []
    return sorted(style_dir.glob("*.json"))


def _load_styles() -> list:
    """Load all style JSON files from DATA_DIR/style/ directory.
    各エントリに定義元ファイル名を "file" として付与する（Promptタブの一覧表示・
    「このファイルへ追加」機能で使用）。"""
    styles = []
    for json_file in _style_files():
        try:
            with open(json_file, "r", encoding="utf-8") as f:
                data = json.load(f)
            if isinstance(data, list):
                for entry in data:
                    if isinstance(entry, dict):
                        entry = dict(entry)
                        entry["file"] = json_file.name
                        styles.append(entry)
        except Exception as e:
            logger.warning("Failed to load style file %s: %s", json_file.name, e)
    return styles


async def handle_get_styles(request: web.Request) -> web.Response:
    """GET /api/wfm/styles - Get all styles from style directory."""
    try:
        styles = await asyncio.to_thread(_load_styles)
        return web.json_response(styles)
    except Exception as e:
        logger.error("Error loading styles: %s", e)
        return web.json_response({"error": str(e)}, status=500)


# Promptタブ「Style」サブタブでの新規作成分の保存先。既存スタイルの編集は
# 元々そのスタイルが記載されているファイルをそのまま書き換える（他ファイルへは移動しない）。
_CUSTOM_STYLE_FILENAME = "custom.json"


def _find_style(name: str):
    """名前が一致する最初のスタイルを探し、(ファイルパス, そのファイルの全データ, インデックス) を返す。
    見つからなければ None。"""
    for json_file in _style_files():
        try:
            with open(json_file, "r", encoding="utf-8") as f:
                data = json.load(f)
        except Exception as e:
            logger.warning("Failed to load style file %s: %s", json_file.name, e)
            continue
        if not isinstance(data, list):
            continue
        for i, entry in enumerate(data):
            if isinstance(entry, dict) and entry.get("name") == name:
                return json_file, data, i
    return None


def _write_style_file(path: Path, data: list) -> None:
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")


async def handle_create_style(request: web.Request) -> web.Response:
    """POST /api/wfm/styles - 新規スタイルを作成する。
    body.file を指定すると既存のそのファイルへ追記する（Promptタブの「このファイルへ追加」用、
    ファイル名はstyleディレクトリに実在するもののみ許可しパストラバーサルを防ぐ）。
    未指定ならデフォルトのcustom.jsonへ追記する。"""
    try:
        body = await request.json()
        name = (body.get("name") or "").strip()
        prompt = body.get("prompt", "") or ""
        negative_prompt = body.get("negative_prompt", "") or ""
        target_file = (body.get("file") or "").strip()
        if not name:
            return web.json_response({"error": "name is required"}, status=400)

        def _create():
            if _find_style(name) is not None:
                return "duplicate"
            style_dir = DATA_DIR / "style"
            style_dir.mkdir(parents=True, exist_ok=True)

            if target_file:
                path = next((f for f in _style_files() if f.name == target_file), None)
                if path is None:
                    return "file_not_found"
            else:
                path = style_dir / _CUSTOM_STYLE_FILENAME

            data = []
            if path.is_file():
                try:
                    with open(path, "r", encoding="utf-8") as f:
                        loaded = json.load(f)
                    if isinstance(loaded, list):
                        data = loaded
                except Exception as e:
                    logger.warning("Failed to load %s, recreating: %s", path.name, e)
            data.append({"name": name, "prompt": prompt, "negative_prompt": negative_prompt})
            _write_style_file(path, data)
            return "ok"

        result = await asyncio.to_thread(_create)
        if result == "duplicate":
            return web.json_response({"error": f'Style "{name}" already exists'}, status=400)
        if result == "file_not_found":
            return web.json_response({"error": f'File "{target_file}" not found'}, status=400)
        return web.json_response({"ok": True})
    except Exception as e:
        logger.error("Error creating style: %s", e)
        return web.json_response({"error": str(e)}, status=500)


async def handle_update_style(request: web.Request) -> web.Response:
    """PUT /api/wfm/styles/{name} - 既存スタイルを更新する（記載元のファイルをそのまま書き換え、リネームも可）。"""
    try:
        original_name = request.match_info.get("name", "")
        body = await request.json()
        new_name = (body.get("name") or "").strip()
        prompt = body.get("prompt", "") or ""
        negative_prompt = body.get("negative_prompt", "") or ""
        if not new_name:
            return web.json_response({"error": "name is required"}, status=400)

        def _update():
            found = _find_style(original_name)
            if found is None:
                return "not_found"
            path, data, idx = found
            if new_name != original_name and _find_style(new_name) is not None:
                return "duplicate"
            data[idx] = {"name": new_name, "prompt": prompt, "negative_prompt": negative_prompt}
            _write_style_file(path, data)
            return "ok"

        result = await asyncio.to_thread(_update)
        if result == "not_found":
            return web.json_response({"error": "Style not found"}, status=404)
        if result == "duplicate":
            return web.json_response({"error": f'Style "{new_name}" already exists'}, status=400)
        return web.json_response({"ok": True})
    except Exception as e:
        logger.error("Error updating style: %s", e)
        return web.json_response({"error": str(e)}, status=500)


async def handle_delete_style(request: web.Request) -> web.Response:
    """DELETE /api/wfm/styles/{name} - スタイルを削除する（記載元のファイルから該当エントリのみ除去）。"""
    try:
        name = request.match_info.get("name", "")

        def _delete():
            found = _find_style(name)
            if found is None:
                return False
            path, data, idx = found
            del data[idx]
            _write_style_file(path, data)
            return True

        ok = await asyncio.to_thread(_delete)
        if not ok:
            return web.json_response({"error": "Style not found"}, status=404)
        return web.json_response({"ok": True})
    except Exception as e:
        logger.error("Error deleting style: %s", e)
        return web.json_response({"error": str(e)}, status=500)
