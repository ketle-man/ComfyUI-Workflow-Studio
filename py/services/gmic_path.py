"""Checks for the G'MIC-Qt executable path (settings.json: gmic_qt_path).

The path is launched as is, and the settings API has no authentication, so it must never
name an arbitrary program. Same rules as Comic Creator v1.82.2:
- validate_gmic_path(): file name, location and form of the path. Run on save AND right before launch.
- check_change(): the path may only be changed after the confirmation code (see owner_check).
"""

import os
import re

from ..config import DATA_DIR, PLUGIN_DIR, is_unc

SETTING_KEY = "gmic_qt_path"
_NAME_RE = re.compile(r"^gmic[-_]?qt[\w.-]*$", re.IGNORECASE)


class GmicPathError(ValueError):
    """code is mapped to a translated message by the Settings tab (gmicErr_<code>)."""

    def __init__(self, code: str, message: str):
        super().__init__(message)
        self.code = code


def _writable_dirs() -> list:
    """Folders that files can be written to through an HTTP API. Nothing in them may be launched."""
    import folder_paths

    dirs = [DATA_DIR, PLUGIN_DIR, getattr(folder_paths, "models_dir", None)]
    for getter in ("get_input_directory", "get_output_directory", "get_temp_directory", "get_user_directory"):
        fn = getattr(folder_paths, getter, None)
        if fn:
            dirs.append(fn())
    return [os.path.normcase(os.path.realpath(str(d))) for d in dirs if d]


def validate_gmic_path(path) -> str:
    """Return the real path of the G'MIC-Qt executable ("" stays ""). Raises GmicPathError."""
    if not path:
        return ""
    if not isinstance(path, str) or "\x00" in path:
        raise GmicPathError("not_absolute", "Enter the full path of the G'MIC-Qt executable")
    # Reject network paths before touching the file system: on Windows even isfile() connects to
    # the host with the account's credentials. Only drive-letter paths are accepted, because
    # forms such as \??\UNC\host\... also reach the network with a single leading backslash.
    if is_unc(path):
        raise GmicPathError("network", "Network paths are not allowed")
    if not (re.match(r"[A-Za-z]:[\\/]", path) if os.name == "nt" else os.path.isabs(path)):
        raise GmicPathError("not_absolute", "Enter the full path of the G'MIC-Qt executable")
    if not os.path.isfile(path):
        raise GmicPathError("not_found", "G'MIC-Qt executable not found at the specified path")
    real = os.path.realpath(path)
    if is_unc(real):
        raise GmicPathError("network", "Network paths are not allowed")
    for p in (path, real):
        name = os.path.basename(p)
        if not _NAME_RE.match(name) or (os.name == "nt" and not name.lower().endswith(".exe")):
            raise GmicPathError("not_gmic", "Specify the G'MIC-Qt executable (gmic_qt.exe)")
    folded = os.path.normcase(real)
    if any(folded.startswith(d.rstrip(os.sep) + os.sep) for d in _writable_dirs()):
        raise GmicPathError("writable_dir", "Files inside ComfyUI's input/output/models folders or "
                                            "the Workflow Studio folder cannot be used")
    return real


def check_change(new, current, owner: bool) -> None:
    """Raise GmicPathError unless the stored path may be changed from current to new."""
    if new == current:
        return
    if not owner:
        raise GmicPathError("owner_code_required", "Changing the G'MIC-Qt path needs the confirmation code")
    validate_gmic_path(new)
