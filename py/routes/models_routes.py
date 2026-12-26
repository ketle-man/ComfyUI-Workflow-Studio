"""Model metadata API routes."""

import asyncio
import logging
import mimetypes

from aiohttp import web

from ..config import is_safe_rel
from ..services.models_service import ModelsService
from ..services.civitai_service import CivitaiService

logger = logging.getLogger(__name__)

_service = ModelsService()
_civitai = CivitaiService()


def setup_routes(app: web.Application):
    """Register all model management API routes."""
    app.router.add_get("/api/wfm/models/metadata", handle_get_metadata)
    app.router.add_post("/api/wfm/models/metadata", handle_save_metadata)
    app.router.add_get("/api/wfm/models/preview", handle_get_preview)
    app.router.add_get("/api/wfm/models/preview-keys", handle_get_preview_keys)
    app.router.add_get("/api/wfm/models/groups", handle_get_groups)
    app.router.add_post("/api/wfm/models/groups", handle_save_groups)
    app.router.add_post("/api/wfm/models/civitai/fetch", handle_civitai_fetch)
    app.router.add_get("/api/wfm/models/civitai/cache", handle_civitai_cache)
    app.router.add_post("/api/wfm/models/civitai/batch", handle_civitai_batch)
    app.router.add_post("/api/wfm/models/change-preview", handle_change_preview)
    app.router.add_get("/api/wfm/models/filepath", handle_get_filepath)
    app.router.add_get("/api/wfm/models/disabled", handle_get_disabled)
    app.router.add_post("/api/wfm/models/toggle", handle_toggle_model)
    app.router.add_post("/api/wfm/models/group-toggle", handle_toggle_group)
    app.router.add_post("/api/wfm/models/delete", handle_delete_models)
    app.router.add_get("/api/wfm/models/subdirs", handle_get_subdirs)
    app.router.add_post("/api/wfm/models/move", handle_move_models)
    app.router.add_get("/api/wfm/models/files", handle_list_model_files)


# ── Model Metadata ─────────────────────────────────────────


async def handle_get_metadata(request: web.Request) -> web.Response:
    """GET /api/wfm/models/metadata"""
    try:
        result = await asyncio.to_thread(_service.get_all_metadata)
        return web.json_response(result)
    except Exception as e:
        logger.error("Error loading model metadata: %s", e)
        return web.json_response({"error": str(e)}, status=500)


async def handle_save_metadata(request: web.Request) -> web.Response:
    """POST /api/wfm/models/metadata"""
    try:
        body = await request.json()
        model_name = body.get("modelName", "")
        if not model_name:
            return web.json_response({"error": "modelName is required"}, status=400)
        updates = {k: v for k, v in body.items() if k != "modelName"}
        result = await asyncio.to_thread(_service.update_metadata, model_name, updates)
        return web.json_response({"status": "ok", "metadata": result})
    except Exception as e:
        logger.error("Error saving model metadata: %s", e)
        return web.json_response({"error": str(e)}, status=500)


# ── Model Groups ──────────────────────────────────────────


async def handle_get_groups(request: web.Request) -> web.Response:
    """GET /api/wfm/models/groups?type=checkpoint"""
    model_type = request.query.get("type", "")
    try:
        result = await asyncio.to_thread(_service.get_model_groups, model_type or None)
        return web.json_response(result)
    except Exception as e:
        logger.error("Error loading model groups: %s", e)
        return web.json_response({"error": str(e)}, status=500)


async def handle_save_groups(request: web.Request) -> web.Response:
    """POST /api/wfm/models/groups

    Body: { "model_type": "checkpoint", "groups": { "groupName": [...] } }
    """
    try:
        body = await request.json()
        model_type = body.get("model_type", "")
        groups = body.get("groups", {})
        if not model_type:
            return web.json_response({"error": "model_type required"}, status=400)
        result = await asyncio.to_thread(_service.save_model_groups, groups, model_type)
        return web.json_response({"status": "ok", "groups": result})
    except Exception as e:
        logger.error("Error saving model groups: %s", e)
        return web.json_response({"error": str(e)}, status=500)


# ── CivitAI Integration ──────────────────────────────────


async def handle_civitai_fetch(request: web.Request) -> web.Response:
    """POST /api/wfm/models/civitai/fetch

    Body: { "type": "checkpoint", "name": "model.safetensors" }
    Calculates SHA256 hash and fetches model info from CivitAI.
    """
    try:
        body = await request.json()
        model_type = body.get("type", "")
        model_name = body.get("name", "")
        if not model_type or not model_name:
            return web.json_response({"error": "type and name required"}, status=400)
        if not is_safe_rel(model_name):
            return web.json_response({"error": "Invalid model name"}, status=400)

        # Resolve file path
        from ..services.models_service import _get_model_dirs
        dirs = _get_model_dirs(model_type)
        file_path = None
        for d in dirs:
            candidate = d / model_name
            if candidate.is_file():
                file_path = candidate
                break

        if not file_path:
            return web.json_response({"error": "Model file not found"}, status=404)

        # Check if we already have a cached hash in metadata
        meta = _service.get_all_metadata()
        model_meta = meta.get(model_name, {})
        sha256 = model_meta.get("sha256")

        if not sha256:
            # Calculate hash (can be slow for large files)
            sha256 = await asyncio.to_thread(
                CivitaiService.calculate_sha256, file_path
            )
            if not sha256:
                return web.json_response({"error": "Failed to calculate hash"}, status=500)
            # Cache the hash (+ size/mtime so a replaced file invalidates it) in model metadata
            try:
                st = file_path.stat()
                hash_meta = {"sha256": sha256, "sha256Size": st.st_size, "sha256Mtime": st.st_mtime}
            except OSError:
                hash_meta = {"sha256": sha256}
            await asyncio.to_thread(_service.update_metadata, model_name, hash_meta)

        # Fetch from CivitAI
        info = await asyncio.to_thread(_civitai.fetch_by_hash, sha256)
        if not info:
            await asyncio.to_thread(
                _service.update_metadata, model_name, {"civitaiNotFound": True}
            )
            return web.json_response({
                "status": "not_found",
                "sha256": sha256,
                "message": "Model not found on CivitAI"
            })

        # Auto-set preview if none exists and CivitAI has images
        preview_saved = False
        if info.get("images"):
            has_preview = await asyncio.to_thread(_service.find_preview_image, model_type, model_name)
            if not has_preview:
                image_url = info["images"][0]
                preview_path = file_path.parent / (file_path.stem + ".preview.png")
                preview_saved = await asyncio.to_thread(
                    CivitaiService.download_image, image_url, preview_path
                )
                if preview_saved:
                    logger.info("Auto-saved preview for %s from CivitAI", model_name)

        if model_meta.get("civitaiNotFound"):
            await asyncio.to_thread(
                _service.update_metadata, model_name, {"civitaiNotFound": False}
            )
        return web.json_response({
            "status": "ok",
            "sha256": sha256,
            "civitai": info,
            "preview_saved": preview_saved,
        })
    except Exception as e:
        logger.error("CivitAI fetch error: %s", e)
        return web.json_response({"error": str(e)}, status=500)


async def handle_civitai_cache(request: web.Request) -> web.Response:
    """GET /api/wfm/models/civitai/cache - Return all cached CivitAI data."""
    try:
        result = await asyncio.to_thread(_civitai.get_all_cached)
        return web.json_response(result)
    except Exception as e:
        logger.error("Error loading CivitAI cache: %s", e)
        return web.json_response({"error": str(e)}, status=500)


async def handle_civitai_batch(request: web.Request) -> web.Response:
    """POST /api/wfm/models/civitai/batch - SSE stream for batch CivitAI fetch.

    Body: { "type": "checkpoint", "models": ["model1.safetensors", ...] }
    Streams SSE events: progress, result, done.
    """
    import json as _json

    try:
        body = await request.json()
    except Exception:
        return web.Response(status=400, text="Invalid JSON body")

    model_type = body.get("type", "")
    model_names = body.get("models", [])
    if not model_type or not model_names:
        return web.Response(status=400, text="type and models required")

    # Resolve file paths
    from ..services.models_service import _get_model_dirs
    dirs = _get_model_dirs(model_type)
    model_files = []
    for name in model_names:
        if not is_safe_rel(name):
            continue
        for d in dirs:
            p = d / name
            if p.is_file():
                model_files.append((name, p))
                break

    if not model_files:
        return web.Response(status=404, text="No model files found")

    # Set up SSE response
    response = web.StreamResponse(
        status=200,
        headers={
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
        },
    )
    await response.prepare(request)

    def send_sse(event, data):
        """Format SSE message (returns bytes)."""
        msg = f"event: {event}\ndata: {_json.dumps(data, ensure_ascii=False)}\n\n"
        return msg.encode("utf-8")

    # Run batch fetch in thread with progress callback via queue
    import queue
    progress_q = queue.Queue()

    def on_progress(current, total, model_name, status):
        progress_q.put({"current": current, "total": total, "model": model_name, "status": status})

    # 保存済みsha256（size/mtime付き）を渡して再ハッシュを避ける
    import time as _time
    all_meta0 = _service.get_all_metadata()
    known = {}
    for n, _p in model_files:
        m = all_meta0.get(n) or {}
        if m.get("sha256"):
            known[n] = {"sha256": m["sha256"], "size": m.get("sha256Size"), "mtime": m.get("sha256Mtime")}

    # 未計算のものは Lora Manager が保持済みのsha256を借りる（サイズ一致時のみ。ハッシュ計算を省く）
    if len(known) < len(model_files):
        from ..services.lora_manager_bridge import fetch_lm_hashes, _norm
        # Hostヘッダは信用せず、自分自身のループバック＋実際のポートへ接続する（Host偽装/DNSリバインディング対策）
        sockname = request.transport.get_extra_info("sockname") if request.transport else None
        port = sockname[1] if sockname else (request.url.port or 8188)
        origin = f"http://127.0.0.1:{port}"
        lm = await asyncio.to_thread(fetch_lm_hashes, origin, model_type)
        for n, p in model_files:
            if n in known:
                continue
            e = lm.get(_norm(p))
            try:
                if e and e.get("size") is not None and int(e["size"]) == p.stat().st_size:
                    known[n] = {"sha256": e["sha256"], "size": int(e["size"]), "mtime": None}
            except OSError:
                pass

    # ハッシュ確定ごとに溜め、5秒おきにメタデータへ書き出す（途中で止めても計算済み分が残る）
    pending_hashes = {}
    last_flush = [_time.monotonic()]

    def flush_hashes():
        if not pending_hashes:
            return
        try:
            all_meta = _service.get_all_metadata()
            for mname, (sha, size, mtime) in list(pending_hashes.items()):
                entry = all_meta.setdefault(mname, {"tags": [], "favorite": False, "memo": ""})
                entry["sha256"] = sha
                entry["sha256Size"] = size
                entry["sha256Mtime"] = mtime
            _service._save_metadata(all_meta)
            pending_hashes.clear()
        except Exception as e:
            logger.warning("Failed to flush hashes: %s", e)
        last_flush[0] = _time.monotonic()

    def on_hash(name, sha, size, mtime):
        pending_hashes[name] = (sha, size, mtime)
        if _time.monotonic() - last_flush[0] > 5:
            flush_hashes()

    # Start batch in background thread
    import threading
    cancel = threading.Event()
    loop = asyncio.get_event_loop()
    fetch_task = loop.run_in_executor(
        None, lambda: _civitai.batch_fetch(model_files, on_progress, known, on_hash, cancel=cancel)
    )

    # Stream progress events
    try:
        while not fetch_task.done():
            # Drain queue
            while not progress_q.empty():
                try:
                    p = progress_q.get_nowait()
                    await response.write(send_sse("progress", p))
                except queue.Empty:
                    break
            await asyncio.sleep(0.1)

        # Drain remaining events
        while not progress_q.empty():
            try:
                p = progress_q.get_nowait()
                await response.write(send_sse("progress", p))
            except queue.Empty:
                break
    except (ConnectionResetError, asyncio.CancelledError) as e:
        # クライアント切断（再読み込み・タブ遷移）: 重いハッシュ計算を打ち切り、計算済み分だけ保存して終了
        logger.info("civitai batch: client disconnected, cancelling (%s)", type(e).__name__)
        cancel.set()
        try:
            await asyncio.shield(fetch_task)
        except Exception:
            pass
        await asyncio.to_thread(flush_hashes)
        if isinstance(e, asyncio.CancelledError):
            raise
        return response

    # Get results and update metadata
    try:
        results = fetch_task.result()
    finally:
        await asyncio.to_thread(flush_hashes)
    meta_updates = {}
    for model_name, result in results.items():
        sha256 = result.get("sha256")
        if sha256:
            meta_updates[model_name] = sha256

    # Bulk update sha256 (+ CivitAI not-found marker) in metadata
    if meta_updates:
        all_meta = _service.get_all_metadata()
        for mname, sha in meta_updates.items():
            if mname not in all_meta:
                all_meta[mname] = {"tags": [], "favorite": False, "memo": ""}
            all_meta[mname]["sha256"] = sha
            r = results[mname]
            if r.get("civitai"):
                all_meta[mname].pop("civitaiNotFound", None)
            elif not r.get("fetch_failed") and not r.get("error"):
                all_meta[mname]["civitaiNotFound"] = _service._now_iso()
        _service._save_metadata(all_meta)

    # Auto-set previews for models without preview image
    # (ネットワークI/Oなのでイベントループを塞がないようスレッドで並列実行)
    await response.write(send_sse("progress", {
        "current": len(model_files), "total": len(model_files), "model": "", "status": "previews",
    }))
    dirs = _get_model_dirs(model_type)

    def _save_previews():
        jobs = []
        for model_name, result in results.items():
            civitai = result.get("civitai")
            if not civitai or not civitai.get("images"):
                continue
            if _service.find_preview_image(model_type, model_name):
                continue
            model_file = None
            for d in dirs:
                p = d / model_name
                if p.is_file():
                    model_file = p
                    break
            if not model_file:
                continue
            jobs.append((model_name, civitai["images"][0],
                         model_file.parent / (model_file.stem + ".preview.png")))
        if not jobs:
            return 0
        from concurrent.futures import ThreadPoolExecutor
        with ThreadPoolExecutor(max_workers=2) as pool:
            oks = list(pool.map(lambda j: CivitaiService.download_image(j[1], j[2]), jobs))
        for (mname, _u, _p), ok in zip(jobs, oks):
            if ok:
                logger.info("Auto-saved preview for %s from CivitAI", mname)
        return sum(1 for ok in oks if ok)

    preview_saved_count = await asyncio.to_thread(_save_previews)

    # Send final result
    summary = {
        "total": len(model_files),
        "found": sum(1 for r in results.values() if r.get("civitai")),
        "not_found": sum(1 for r in results.values() if r.get("sha256") and not r.get("civitai")),
        "errors": sum(1 for r in results.values() if r.get("error")),
        "needs_hash": sum(1 for r in results.values() if r.get("needs_hash")),
        "hashes": {name: r.get("sha256") for name, r in results.items() if r.get("sha256")},
        "preview_saved": preview_saved_count,
    }
    await response.write(send_sse("done", summary))
    await response.write_eof()
    return response


# ── Model Preview Image ───────────────────────────────────


async def handle_get_preview_keys(request: web.Request) -> web.Response:
    """GET /api/wfm/models/preview-keys?type=checkpoint

    プレビュー画像を持つモデルのキー一覧を返す（無いモデルへの画像リクエスト＝404を避けるため）。
    """
    model_type = request.query.get("type", "")
    if not model_type:
        return web.json_response({"error": "type required"}, status=400)
    try:
        keys = await asyncio.to_thread(_service.list_preview_keys, model_type)
        return web.json_response({"keys": keys})
    except Exception as e:
        logger.error("Error listing preview keys: %s", e)
        return web.json_response({"error": str(e)}, status=500)


async def handle_get_preview(request: web.Request) -> web.Response:
    """GET /api/wfm/models/preview?type=checkpoint&name=model.safetensors"""
    model_type = request.query.get("type", "")
    model_name = request.query.get("name", "")
    if not model_type or not model_name:
        return web.Response(status=400, text="type and name are required")

    # Security: reject path traversal
    if not is_safe_rel(model_name):
        return web.Response(status=400, text="Invalid model name")

    try:
        preview_path = await asyncio.to_thread(
            _service.find_preview_image, model_type, model_name
        )
        if not preview_path:
            return web.Response(status=404)

        content_type, _ = mimetypes.guess_type(str(preview_path))
        return web.FileResponse(
            preview_path,
            headers={"Content-Type": content_type or "image/png",
                     "Cache-Control": "no-cache"},
        )
    except Exception as e:
        logger.error("Error serving model preview: %s", e)
        return web.Response(status=500, text=str(e))


async def handle_change_preview(request: web.Request) -> web.Response:
    """POST /api/wfm/models/change-preview - Upload/change model preview image.

    Multipart form: type, name, file
    Saves as {model_stem}.preview.png next to the model file.
    """
    from pathlib import Path as _Path

    try:
        reader = await request.multipart()
        model_type = None
        model_name = None
        image_data = None

        while True:
            part = await reader.next()
            if part is None:
                break
            if part.name == "type":
                model_type = (await part.read()).decode("utf-8")
            elif part.name == "name":
                model_name = (await part.read()).decode("utf-8")
            elif part.name == "file":
                image_data = await part.read()

        if not model_type or not model_name:
            return web.json_response({"error": "type and name required"}, status=400)
        if not is_safe_rel(model_name):
            return web.json_response({"error": "Invalid model name"}, status=400)
        if image_data is None:
            return web.json_response({"error": "file required"}, status=400)

        # Resolve model file path (also check .disabled variants)
        from ..services.models_service import _get_model_dirs
        dirs = _get_model_dirs(model_type)
        model_path = None
        for d in dirs:
            candidate = d / model_name
            if candidate.is_file():
                model_path = candidate
                break
            # disabled モデルも対象にする
            disabled_candidate = d / (model_name + ".disabled")
            if disabled_candidate.is_file():
                model_path = disabled_candidate
                break

        if not model_path:
            return web.json_response({"error": "Model file not found"}, status=404)

        # Save as {stem}.preview.png next to model file
        preview_path = model_path.parent / (model_path.stem + ".preview.png")

        def _write():
            with open(preview_path, "wb") as f:
                f.write(image_data)

        await asyncio.to_thread(_write)
        logger.info("Saved preview image: %s", preview_path)

        return web.json_response({"status": "ok"})
    except Exception as e:
        logger.error("Error changing model preview: %s", e)
        return web.json_response({"error": str(e)}, status=500)


async def handle_get_filepath(request: web.Request) -> web.Response:
    """GET /api/wfm/models/filepath?type=checkpoint&name=model.safetensors

    Returns the full file path of the model.
    """
    model_type = request.query.get("type", "")
    model_name = request.query.get("name", "")
    if not model_type or not model_name:
        return web.json_response({"error": "type and name required"}, status=400)
    if not is_safe_rel(model_name):
        return web.json_response({"error": "Invalid model name"}, status=400)

    try:
        from ..services.models_service import _get_model_dirs
        dirs = _get_model_dirs(model_type)
        for d in dirs:
            candidate = d / model_name
            if candidate.is_file():
                return web.json_response({"path": str(candidate)})
        return web.json_response({"error": "Model file not found"}, status=404)
    except Exception as e:
        logger.error("Error resolving model filepath: %s", e)
        return web.json_response({"error": str(e)}, status=500)


# ── Model Enable / Disable ────────────────────────────────


async def handle_get_disabled(request: web.Request) -> web.Response:
    """GET /api/wfm/models/disabled?type=checkpoint

    Returns list of disabled model names (normalized, without .disabled suffix).
    """
    model_type = request.query.get("type", "")
    if not model_type:
        return web.json_response({"error": "type required"}, status=400)
    try:
        result = await asyncio.to_thread(_service.scan_disabled_models, model_type)
        return web.json_response(result)
    except Exception as e:
        logger.error("Error scanning disabled models: %s", e)
        return web.json_response({"error": str(e)}, status=500)


async def handle_toggle_model(request: web.Request) -> web.Response:
    """POST /api/wfm/models/toggle

    Body: { "model_type": "checkpoint", "model_name": "v1-5.safetensors", "enabled": false }
    Renames the model file to add/remove .disabled suffix.
    """
    try:
        body = await request.json()
        model_type = body.get("model_type", "")
        model_name = body.get("model_name", "")
        enabled = body.get("enabled", True)

        if not model_type or not model_name:
            return web.json_response({"error": "model_type and model_name required"}, status=400)
        if not is_safe_rel(model_name):
            return web.json_response({"error": "Invalid model name"}, status=400)

        if enabled:
            await asyncio.to_thread(_service.enable_model, model_type, model_name)
        else:
            await asyncio.to_thread(_service.disable_model, model_type, model_name)

        return web.json_response({"status": "ok", "enabled": enabled})
    except FileNotFoundError as e:
        return web.json_response({"error": str(e)}, status=404)
    except OSError as e:
        logger.error("OS error toggling model: %s", e)
        return web.json_response({"error": str(e)}, status=500)
    except Exception as e:
        logger.error("Error toggling model: %s", e)
        return web.json_response({"error": str(e)}, status=500)


async def handle_toggle_group(request: web.Request) -> web.Response:
    """POST /api/wfm/models/group-toggle

    Body: { "model_type": "checkpoint", "group_name": "MyGroup", "enabled": true }
    Enables or disables all models belonging to the specified group.
    """
    try:
        body = await request.json()
        model_type = body.get("model_type", "")
        group_name = body.get("group_name", "")
        enabled = body.get("enabled", True)

        if not model_type or not group_name:
            return web.json_response({"error": "model_type and group_name required"}, status=400)

        groups = await asyncio.to_thread(_service.get_model_groups, model_type)
        members = groups.get(group_name, [])

        ok_list = []
        error_list = []
        for model_name in members:
            if not is_safe_rel(model_name):
                continue
            try:
                if enabled:
                    await asyncio.to_thread(_service.enable_model, model_type, model_name)
                else:
                    await asyncio.to_thread(_service.disable_model, model_type, model_name)
                ok_list.append(model_name)
            except Exception as e:
                error_list.append({"model": model_name, "error": str(e)})

        return web.json_response({
            "status": "ok",
            "enabled": enabled,
            "ok": ok_list,
            "errors": error_list,
        })
    except Exception as e:
        logger.error("Error toggling group: %s", e)
        return web.json_response({"error": str(e)}, status=500)


async def handle_delete_models(request: web.Request) -> web.Response:
    """POST /api/wfm/models/delete

    Body: { "model_type": "checkpoint", "model_names": ["a.safetensors", "b.safetensors"] }
    Deletes each model file and associated preview/sidecar files, then removes metadata.
    """
    try:
        body = await request.json()
        model_type = body.get("model_type", "")
        model_names = body.get("model_names", [])

        if not model_type or not isinstance(model_names, list) or not model_names:
            return web.json_response({"error": "model_type and model_names[] required"}, status=400)

        ok_list = []
        error_list = []
        for model_name in model_names:
            if not is_safe_rel(model_name):
                error_list.append({"model": model_name, "error": "Invalid model name"})
                continue
            try:
                result = await asyncio.to_thread(_service.delete_model, model_type, model_name)
                ok_list.append({"model": model_name, "deleted": result["deleted"]})
                logger.info("Deleted model: %s (%s files)", model_name, len(result["deleted"]))
            except FileNotFoundError as e:
                error_list.append({"model": model_name, "error": str(e)})
            except Exception as e:
                logger.error("Error deleting model %s: %s", model_name, e)
                error_list.append({"model": model_name, "error": str(e)})

        return web.json_response({"status": "ok", "ok": ok_list, "errors": error_list})
    except Exception as e:
        logger.error("Error in delete_models: %s", e)
        return web.json_response({"error": str(e)}, status=500)


_VALID_MODEL_TYPES = frozenset(
    ["checkpoint", "lora", "vae", "controlnet", "unet", "textencoder", "hypernetwork", "embedding"]
)


async def handle_get_subdirs(request: web.Request) -> web.Response:
    """GET /api/wfm/models/subdirs?type=checkpoint
    Returns list of root-level subdirectory names for the given model type.
    """
    try:
        model_type = request.rel_url.query.get("type", "")
        if model_type not in _VALID_MODEL_TYPES:
            return web.json_response({"error": "Invalid model type"}, status=400)
        result = await asyncio.to_thread(_service.get_subdirs, model_type)
        return web.json_response(result)
    except Exception as e:
        return web.json_response({"error": str(e)}, status=500)


async def handle_move_models(request: web.Request) -> web.Response:
    """POST /api/wfm/models/move

    Body: { "model_type": "checkpoint", "model_names": [...], "dest": "sdxl" }
    dest: "" = root, or a root-level subfolder name (no path separators, no "..").
    """
    try:
        body = await request.json()
        model_type = body.get("model_type", "")
        model_names = body.get("model_names", [])
        dest_subdir = body.get("dest", "")
        if model_type not in _VALID_MODEL_TYPES:
            return web.json_response({"error": "Invalid model type"}, status=400)
        if not isinstance(model_names, list) or not model_names:
            return web.json_response({"error": "model_names must be a non-empty list"}, status=400)
        if not isinstance(dest_subdir, str):
            return web.json_response({"error": "dest must be a string"}, status=400)
        result = await asyncio.to_thread(_service.move_models, model_type, model_names, dest_subdir)
        return web.json_response(result)
    except Exception as e:
        logger.error("Error in move_models: %s", e)
        return web.json_response({"error": str(e)}, status=500)


# ── Model File List ───────────────────────────────────────


async def handle_list_model_files(request: web.Request) -> web.Response:
    """GET /api/wfm/models/files?type=<model_type>
    Returns sorted list of model file names (with extension) for the given type.
    Used as a fallback when ComfyUI's /embeddings endpoint is not accessible.
    """
    from ..services.models_service import MODEL_TYPE_FOLDER_KEYS
    model_type = request.query.get("type", "")
    if not model_type or model_type not in MODEL_TYPE_FOLDER_KEYS:
        return web.json_response({"error": "invalid type"}, status=400)
    try:
        extra_only = request.query.get("extra_only") == "1"
        result = await asyncio.to_thread(_service.list_model_files, model_type, extra_only)
        return web.json_response(result)
    except Exception as e:
        logger.error("Error listing model files for %s: %s", model_type, e)
        return web.json_response({"error": str(e)}, status=500)
