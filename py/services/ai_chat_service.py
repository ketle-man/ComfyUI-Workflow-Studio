"""Saved AI TOOL chats: one file per chat under DATA_DIR/ai_chats.

A file has two lines of JSON: the meta data (enough for the chat list) and the body
(history sent to the LLM, log of the bubbles, images). Listing reads only the first line.
"""

import json
import logging
import os
import re
import threading
from datetime import datetime, timezone
from pathlib import Path

logger = logging.getLogger(__name__)

MAX_CHATS = 100                      # the oldest ones are removed beyond this
MAX_CHAT_BYTES = 20 * 1024 * 1024    # per chat, images included
MAX_TITLE = 80
_ID_RE = re.compile(r"[a-z0-9]{12,40}")
_BODY_LISTS = ("history", "log", "images")


class ConflictError(Exception):
    """The chat was saved from somewhere else (another browser tab) in the meantime."""


class TooLargeError(Exception):
    pass


class AiChatService:
    def __init__(self, chat_dir: Path):
        self.chat_dir = chat_dir
        self._lock = threading.Lock()

    def _path(self, chat_id) -> Path:
        if not isinstance(chat_id, str) or not _ID_RE.fullmatch(chat_id):
            raise ValueError("Invalid chat id")
        return self.chat_dir / f"{chat_id}.jsonl"

    @staticmethod
    def _read_meta(path: Path) -> dict:
        with open(path, "r", encoding="utf-8") as f:
            meta = json.loads(f.readline())
        if not isinstance(meta, dict):
            raise ValueError("bad meta line")
        return {
            "id": path.stem,
            "title": str(meta.get("title") or ""),
            "created_at": str(meta.get("created_at") or ""),
            "updated_at": str(meta.get("updated_at") or ""),
        }

    def list_chats(self) -> list[dict]:
        """Newest first. Unreadable files are skipped, never deleted."""
        chats = []
        for path in self.chat_dir.glob("*.jsonl") if self.chat_dir.is_dir() else ():
            if not _ID_RE.fullmatch(path.stem):
                continue
            try:
                chats.append(self._read_meta(path))
            except (OSError, ValueError) as e:
                logger.warning("Skipping unreadable chat %s: %s", path.name, e)
        return sorted(chats, key=lambda c: c["updated_at"], reverse=True)

    def get_chat(self, chat_id) -> dict:
        path = self._path(chat_id)
        with self._lock:
            meta = self._read_meta(path)
            with open(path, "r", encoding="utf-8") as f:
                f.readline()
                body = json.loads(f.readline())
        return {**meta, "body": body}

    def save_chat(self, chat_id, title, body, base: str = "") -> dict:
        """`base` is the updated_at the caller last saw; a different one on disk is a conflict."""
        path = self._path(chat_id)
        if not isinstance(body, dict) or any(not isinstance(body.get(k), list) for k in _BODY_LISTS):
            raise ValueError("body needs the lists " + ", ".join(_BODY_LISTS))
        title = " ".join(str(title or "").split())[:MAX_TITLE]
        body_line = json.dumps(body, ensure_ascii=False)
        if len(body_line.encode("utf-8", "replace")) > MAX_CHAT_BYTES:
            raise TooLargeError(f"The chat is larger than {MAX_CHAT_BYTES // (1024 * 1024)} MB")

        with self._lock:
            now = datetime.now(timezone.utc).isoformat()
            created = now
            if path.is_file():
                try:
                    current = self._read_meta(path)
                except ValueError:
                    raise ConflictError("The saved chat is unreadable") from None  # keep the file
                if current["updated_at"] != base:
                    raise ConflictError("The chat was changed elsewhere")
                created = current["created_at"] or now
            meta = {"title": title, "created_at": created, "updated_at": now}
            self.chat_dir.mkdir(parents=True, exist_ok=True)
            tmp = path.with_name(path.name + ".tmp")
            try:
                # surrogates: a cut emoji in LLM output must not make the chat unsaveable
                with open(tmp, "w", encoding="utf-8", errors="replace", newline="\n") as f:
                    f.write(json.dumps(meta, ensure_ascii=False) + "\n" + body_line + "\n")
                os.replace(tmp, path)
            finally:
                tmp.unlink(missing_ok=True)
            self._prune(keep=chat_id)
        return {"id": chat_id, **meta}

    def _prune(self, keep: str):
        for chat in self.list_chats()[MAX_CHATS:]:
            if chat["id"] != keep:
                try:
                    self._path(chat["id"]).unlink(missing_ok=True)
                except OSError as e:
                    logger.warning("Could not remove old chat %s: %s", chat["id"], e)

    def delete_chat(self, chat_id):
        with self._lock:
            self._path(chat_id).unlink(missing_ok=True)
