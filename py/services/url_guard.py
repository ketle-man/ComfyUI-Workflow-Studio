"""Outbound URL guard for backend proxies (SSRF mitigation).

Several routes (Ollama chat, Tagger VLM, Eagle, Unsloth relay) connect to a backend whose
address is supplied by the browser. Without a check, any caller that can reach ComfyUI could
make the server connect to an arbitrary host (cloud metadata, LAN services, file://).

Allowed targets:
  - loopback hosts (localhost / 127.0.0.1 / ::1) on the default port of the service: any other port
    belongs to some other program on this PC, whose answers must not be readable through us
  - hosts listed by the operator in the WFS_ALLOWED_BACKEND_HOSTS environment variable
    (comma-separated "host" or "host:port"; e.g. "192.168.1.20:11434,gpu-box,localhost:9000")

Only http(s) URLs without credentials, query or fragment are accepted (callers append a fixed API
path, which a "?" in the base URL would turn into a parameter), loopback URLs must not have a path
either, and redirects are never followed.

UNSLOTH_API_KEY is only sent to the Unsloth server itself (see unsloth_auth_headers).
"""

import os
import urllib.request
from urllib.parse import urlparse

LOOPBACK_HOSTS = {"localhost", "127.0.0.1", "::1"}
ALLOWED_HOSTS_ENV = "WFS_ALLOWED_BACKEND_HOSTS"
UNSLOTH_URL_ENV = "UNSLOTH_BASE_URL"
UNSLOTH_DEFAULT_URL = "http://localhost:8888"

LLM_PORTS = frozenset({11434, 1234, 13305, 8888})   # Ollama / LM Studio / Lemonade / Unsloth
EAGLE_PORTS = frozenset({41595})

HINT = (
    "Backend URL must be localhost with the default port of the service (Ollama 11434, LM Studio 1234, "
    "Lemonade 13305, Unsloth 8888, Eagle 41595) and no path. To use another port or host, add it to "
    f"{ALLOWED_HOSTS_ENV} in the .env file in the Workflow Studio folder (e.g. localhost:9000 or "
    "192.168.1.20:11434) and restart ComfyUI."
)


def _operator_allowlist():
    raw = os.environ.get(ALLOWED_HOSTS_ENV, "")
    return {item.strip().lower() for item in raw.split(",") if item.strip()}


def _unsloth_loopback_port():
    """Port of UNSLOTH_BASE_URL when it is on this PC (set by the operator, so it is trusted)."""
    try:
        host, port = _endpoint(os.environ.get(UNSLOTH_URL_ENV, "").strip())
        return port if host == "loopback" else None
    except ValueError:
        return None


def is_allowed_backend_url(url, ports=LLM_PORTS):
    """True if url is an http(s) URL without credentials whose host and port are permitted.
    ports: loopback ports of the kind of service the caller talks to."""
    try:
        parsed = urlparse((url or "").strip())
        if parsed.scheme not in ("http", "https") or not parsed.hostname:
            return False
        if parsed.username or parsed.password or "?" in url or "#" in url:
            return False
        host = parsed.hostname.lower()
        port = parsed.port or (443 if parsed.scheme == "https" else 80)
        allow = _operator_allowlist()
        if host in LOOPBACK_HOSTS:
            if parsed.path.strip("/"):
                return False
            return (port in ports or port == _unsloth_loopback_port()
                    or any(h in allow or f"{h}:{port}" in allow for h in LOOPBACK_HOSTS))
        return host in allow or f"{host}:{port}" in allow
    except Exception:
        return False


def require_backend_url(url, ports=LLM_PORTS):
    """Return url stripped of trailing slashes, or raise ValueError(HINT)."""
    url = (url or "").strip()
    if not is_allowed_backend_url(url, ports):
        raise ValueError(HINT)
    return url.rstrip("/")


def _endpoint(url):
    p = urlparse(url)
    host = (p.hostname or "").lower()
    return ("loopback" if host in LOOPBACK_HOSTS else host, p.port or (443 if p.scheme == "https" else 80))


def unsloth_auth_headers(url):
    """Authorization header for a request to url, or {} when there is no key or url is not the
    Unsloth server. The URL comes from the browser, so the key must not follow it to whatever else
    listens on an allowed host. A non-default address is set by the operator in UNSLOTH_BASE_URL."""
    key = os.environ.get("UNSLOTH_API_KEY", "").strip()
    try:
        if key and _endpoint(url) == _endpoint(os.environ.get(UNSLOTH_URL_ENV, "").strip() or UNSLOTH_DEFAULT_URL):
            return {"Authorization": f"Bearer {key}"}
    except ValueError:
        pass
    return {}


def unsloth_rejected_message():
    """Explains an HTTP 401 for a request that was sent without the key."""
    if os.environ.get("UNSLOTH_API_KEY", "").strip():
        return ("Unsloth rejected the request (HTTP 401). UNSLOTH_API_KEY was not sent because this URL is not the "
                f"known Unsloth address. Set {UNSLOTH_URL_ENV} (e.g. http://localhost:8890) in the plugin's .env "
                "and restart ComfyUI.")
    return ("Unsloth rejected the request without an API key (HTTP 401). Either set UNSLOTH_API_KEY "
            "in the plugin's .env (copy .env.example) and restart ComfyUI, or turn on Keyless API "
            "access -> \"Chat and inference\" in Unsloth Desktop's Settings -> API.")


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


_opener = urllib.request.build_opener(_NoRedirect)


def urlopen(req, timeout):
    """urllib urlopen that never follows redirects (a 3xx surfaces as HTTPError)."""
    return _opener.open(req, timeout=timeout)
