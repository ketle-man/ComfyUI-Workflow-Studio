#!/usr/bin/env python3
"""stdio <-> HTTP bridge for Workflow Studio's built-in MCP server.

For MCP clients that can only launch a local command (stdio transport). It forwards each
JSON-RPC line from stdin to POST <url> and writes the reply to stdout. Standard library only,
so any Python 3.9+ works (ComfyUI's own Python is fine).

    python wfs_mcp_stdio.py --url http://127.0.0.1:8188/wfm/mcp
    (token from the WFS_MCP_TOKEN environment variable, or --token)

Example client config:
    {"command": "python", "args": ["C:/.../tools/wfs_mcp_stdio.py", "--url", "http://127.0.0.1:8188/wfm/mcp"],
     "env": {"WFS_MCP_TOKEN": "wfs_..."}}
"""

import argparse
import json
import os
import sys
import urllib.error
import urllib.request


def log(msg):
    # Write to file descriptor 2 directly: some Python distributions (e.g. StabilityMatrix's
    # sitecustomize) point sys.stderr at stdout, and anything but JSON on stdout breaks stdio MCP.
    try:
        os.write(2, f"[wfs-mcp-stdio] {msg}\n".encode("utf-8", "replace"))
    except OSError:
        pass


def write(obj):
    sys.stdout.buffer.write(json.dumps(obj, ensure_ascii=False).encode("utf-8") + b"\n")
    sys.stdout.buffer.flush()


def rpc_error(id_, code, message):
    return {"jsonrpc": "2.0", "id": id_, "error": {"code": code, "message": message}}


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--url", default=os.environ.get("WFS_MCP_URL", "http://127.0.0.1:8188/wfm/mcp"))
    ap.add_argument("--token", default=os.environ.get("WFS_MCP_TOKEN", ""),
                    help="Bearer token (prefer the WFS_MCP_TOKEN environment variable)")
    ap.add_argument("--timeout", type=float, default=900, help="Seconds to wait for one reply (default 900)")
    args = ap.parse_args()
    if not args.token:
        log("No token. Set WFS_MCP_TOKEN (Settings tab > MCP Server > Show token).")
    log(f"forwarding to {args.url}")

    protocol_version = None
    for raw in sys.stdin.buffer:
        line = raw.strip()
        if not line:
            continue
        try:
            msg = json.loads(line.decode("utf-8"))
        except ValueError:
            write(rpc_error(None, -32700, "Parse error"))
            continue
        id_ = msg.get("id") if isinstance(msg, dict) else None
        is_request = isinstance(msg, dict) and "id" in msg

        headers = {"Content-Type": "application/json", "Accept": "application/json, text/event-stream"}
        if args.token:
            headers["Authorization"] = f"Bearer {args.token}"
        if protocol_version:
            headers["MCP-Protocol-Version"] = protocol_version
        req = urllib.request.Request(args.url, data=line, headers=headers, method="POST")
        try:
            with urllib.request.urlopen(req, timeout=args.timeout) as res:
                body = res.read()
                status = res.status
        except urllib.error.HTTPError as e:
            body, status = e.read(), e.code
        except Exception as e:  # connection refused, timeout ...
            log(f"request failed: {e}")
            if is_request:
                write(rpc_error(id_, -32603, f"Cannot reach Workflow Studio at {args.url}: {e}. "
                                             "Is ComfyUI running and MCP enabled in the Settings tab?"))
            continue

        if not is_request:  # notification: 202 with no body
            continue
        try:
            reply = json.loads(body.decode("utf-8")) if body else None
        except ValueError:
            reply = None
        if not isinstance(reply, dict) or ("result" not in reply and "error" not in reply):
            text = body.decode("utf-8", "replace")[:300] if body else ""
            reply = rpc_error(id_, -32603, f"HTTP {status} from Workflow Studio: {text}")
        if reply.get("id") is None:
            reply["id"] = id_  # transport-level errors (401/403/415) come without an id
        if msg.get("method") == "initialize" and isinstance(reply.get("result"), dict):
            protocol_version = reply["result"].get("protocolVersion")
        write(reply)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        pass
