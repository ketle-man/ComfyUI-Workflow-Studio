"""ControlNet preprocessor presets (GenerateUI > ControlNet): <id>.json + optional <id>.webp."""

import base64
import binascii
import io
import json
import logging
import re
import uuid
from datetime import datetime, timezone
from pathlib import Path

logger = logging.getLogger(__name__)

_ID_RE = re.compile(r"[0-9a-f]{32}")
_THUMB_SIZE = (160, 160)
_MAX_THUMB_BYTES = 4 * 1024 * 1024


class ControlNetPresetService:
    def __init__(self, preset_dir: Path):
        self.preset_dir = preset_dir

    def _path(self, preset_id: str, ext: str) -> Path:
        if not isinstance(preset_id, str) or not _ID_RE.fullmatch(preset_id):
            raise ValueError("Invalid preset id")
        return self.preset_dir / f"{preset_id}{ext}"

    def list_presets(self) -> list[dict]:
        presets = []
        for path in self.preset_dir.glob("*.json"):
            if not _ID_RE.fullmatch(path.stem):
                continue
            try:
                data = json.loads(path.read_text(encoding="utf-8"))
                data["id"] = path.stem
                data["has_thumbnail"] = path.with_suffix(".webp").is_file()
                presets.append(data)
            except (OSError, ValueError, TypeError) as e:
                logger.warning("Skipping unreadable ControlNet preset %s: %s", path.name, e)
        return sorted(presets, key=lambda p: str(p.get("name", "")).lower())

    def save_preset(self, body: dict) -> dict:
        """Saves under the name; a preset of the same name is replaced."""
        name = str(body.get("name") or "").strip()[:100]
        preprocessor = body.get("preprocessor")
        params = body.get("params") or {}
        if not name or not isinstance(preprocessor, str) or not preprocessor:
            raise ValueError("name and preprocessor are required")
        if not isinstance(params, dict) or not all(isinstance(v, (str, int, float, bool)) for v in params.values()):
            raise ValueError("params must be an object of plain values")
        thumb = self._make_thumbnail(body["thumbnail"]) if body.get("thumbnail") else None

        same_name = next((p for p in self.list_presets() if p.get("name") == name), None)
        preset_id = same_name["id"] if same_name else uuid.uuid4().hex
        data = {
            "name": name,
            "preprocessor": preprocessor,
            "params": params,
            "invert": bool(body.get("invert")),
            "updated_at": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
        }
        self.preset_dir.mkdir(parents=True, exist_ok=True)
        self._path(preset_id, ".json").write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
        thumb_path = self._path(preset_id, ".webp")
        if thumb is not None:
            thumb_path.write_bytes(thumb)
        else:
            thumb_path.unlink(missing_ok=True)   # the old picture no longer shows these settings
        return {**data, "id": preset_id, "has_thumbnail": thumb is not None}

    def delete_preset(self, preset_id: str) -> None:
        self._path(preset_id, ".json").unlink(missing_ok=True)
        self._path(preset_id, ".webp").unlink(missing_ok=True)

    def thumbnail_path(self, preset_id: str) -> Path | None:
        path = self._path(preset_id, ".webp")
        return path if path.is_file() else None

    @staticmethod
    def _make_thumbnail(data: str) -> bytes:
        from PIL import Image

        if not isinstance(data, str) or len(data) > _MAX_THUMB_BYTES:
            raise ValueError("Invalid thumbnail")
        try:
            raw = base64.b64decode(data.split(",", 1)[-1], validate=True)
            img = Image.open(io.BytesIO(raw)).convert("RGB")
        except (binascii.Error, OSError, Image.DecompressionBombError) as e:
            raise ValueError("Invalid thumbnail") from e
        img.thumbnail(_THUMB_SIZE)
        buf = io.BytesIO()
        img.save(buf, format="WEBP", quality=85)
        return buf.getvalue()
