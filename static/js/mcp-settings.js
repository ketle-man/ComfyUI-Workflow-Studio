/**
 * Settings tab section for the built-in MCP server (py/routes/mcp_routes.py).
 * The token is kept on the server (not in settings.json) and only fetched when the user
 * asks to show or copy it.
 */

import { showToast } from "./app.js";
import { t } from "./i18n.js";
import { ownerFetch } from "./owner-check.js";
import { escapeHtml } from "./util.js";

let _status = null;
let _token = ""; // only set after "Show"/"Regenerate"

async function _api(path, body) {
    const res = await ownerFetch(path, body === undefined ? {} : {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
}

async function _copy(text) {
    try {
        await navigator.clipboard.writeText(text);
    } catch {
        // http:// on a LAN address is not a secure context: fall back to a hidden textarea
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand("copy");
        ta.remove();
        if (!ok) throw new Error("copy");
    }
}

function _endpointUrl() {
    return `${location.origin}${_status?.endpoint || "/wfm/mcp"}`;
}

function _snippets(token) {
    const url = _endpointUrl();
    const tok = token || "<token>";
    const script = (_status?.bridge_script || "tools/wfs_mcp_stdio.py").replace(/\\/g, "/");
    return {
        claudeCode: `claude mcp add --transport http workflow-studio ${url} --header "Authorization: Bearer ${tok}"`,
        stdio: JSON.stringify({
            mcpServers: {
                "workflow-studio": {
                    command: "python",
                    args: [script, "--url", url],
                    env: { WFS_MCP_TOKEN: tok },
                },
            },
        }, null, 2),
    };
}

export function mcpSettingsHtml() {
    const small = "color:var(--wfm-text-secondary);font-size:11px;display:block;margin-top:4px;";
    const pre = "background:var(--wfm-bg-secondary,#1e1e1e);padding:6px 8px;border-radius:4px;font-size:11px;white-space:pre-wrap;word-break:break-all;margin:4px 0;";
    return `
        <details class="wfm-settings-section" id="wfm-mcp-settings">
            <summary class="wfm-settings-summary">${t("mcpSection")}</summary>
            <div class="wfm-form-group">
                <small style="${small}margin-top:0;margin-bottom:6px;">${t("mcpIntro")}</small>
                <label style="display:flex;align-items:center;gap:6px;cursor:pointer;">
                    <input type="checkbox" id="wfm-mcp-enabled">
                    <span>${t("mcpEnable")}</span>
                </label>
                <label style="display:flex;align-items:center;gap:6px;cursor:pointer;margin-top:4px;">
                    <input type="checkbox" id="wfm-mcp-allow-write">
                    <span>${t("mcpAllowWrite")}</span>
                </label>
                <small style="${small}">${t("mcpAllowWriteHint")}</small>
            </div>
            <div id="wfm-mcp-body">
                <div class="wfm-form-group">
                    <label>${t("mcpEndpoint")}</label>
                    <code id="wfm-mcp-endpoint" style="color:var(--wfm-primary);word-break:break-all;"></code>
                </div>
                <div class="wfm-form-group">
                    <label>${t("mcpToken")}</label>
                    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                        <code id="wfm-mcp-token" style="word-break:break-all;"></code>
                        <button class="wfm-btn wfm-btn-sm" id="wfm-mcp-token-show">${t("mcpTokenShow")}</button>
                        <button class="wfm-btn wfm-btn-sm" id="wfm-mcp-token-copy">${t("mcpTokenCopy")}</button>
                        <button class="wfm-btn wfm-btn-sm" id="wfm-mcp-token-regen">${t("mcpTokenRegenerate")}</button>
                    </div>
                    <small style="${small}">${t("mcpTokenHint")}</small>
                </div>
                <div class="wfm-form-group">
                    <label>${t("mcpSetupClaudeCode")}</label>
                    <pre id="wfm-mcp-snippet-cc" style="${pre}"></pre>
                    <button class="wfm-btn wfm-btn-sm" data-mcp-copy="claudeCode">${t("mcpCopyCommand")}</button>
                </div>
                <div class="wfm-form-group">
                    <label>${t("mcpSetupStdio")}</label>
                    <pre id="wfm-mcp-snippet-stdio" style="${pre}"></pre>
                    <button class="wfm-btn wfm-btn-sm" data-mcp-copy="stdio">${t("mcpCopyCommand")}</button>
                    <small style="${small}">${t("mcpSetupStdioHint")}</small>
                </div>
                <small style="${small}">${t("mcpSecurityHint")}</small>
            </div>
        </details>`;
}

function _render() {
    const root = document.getElementById("wfm-mcp-settings");
    if (!root || !_status) return;
    root.querySelector("#wfm-mcp-enabled").checked = !!_status.enabled;
    root.querySelector("#wfm-mcp-allow-write").checked = !!_status.allow_write;
    root.querySelector("#wfm-mcp-body").style.opacity = _status.enabled ? "" : "0.55";
    root.querySelector("#wfm-mcp-endpoint").textContent = _endpointUrl();
    root.querySelector("#wfm-mcp-token").textContent = _token || (_status.has_token ? "•".repeat(12) : t("mcpTokenNone"));
    const sn = _snippets(_token);
    root.querySelector("#wfm-mcp-snippet-cc").textContent = sn.claudeCode;
    root.querySelector("#wfm-mcp-snippet-stdio").textContent = sn.stdio;
}

async function _fetchToken(action) {
    const data = await _api("/api/wfm/mcp/token", { action });
    _token = data.token;
    _status = { ..._status, has_token: true };
    return _token;
}

export async function initMcpSettings() {
    const root = document.getElementById("wfm-mcp-settings");
    if (!root) return;
    try {
        _status = await _api("/api/wfm/mcp/status");
    } catch (err) {
        showToast(`${t("mcpLoadError")}: ${escapeHtml(err.message)}`, "error");
        return;
    }
    _render();

    const saveFlag = async (key, value, el) => {
        try {
            _status = await _api("/api/wfm/mcp/config", { [key]: value });
            _render();
            showToast(t(key === "enabled" ? (value ? "mcpEnabledOn" : "mcpEnabledOff") : "mcpSaved"), "success");
        } catch (err) {
            el.checked = !value;
            showToast(`${t("saveError")}: ${err.message}`, "error");
        }
    };
    root.querySelector("#wfm-mcp-enabled").addEventListener("change", (e) => saveFlag("enabled", e.target.checked, e.target));
    root.querySelector("#wfm-mcp-allow-write").addEventListener("change", (e) => saveFlag("allow_write", e.target.checked, e.target));

    root.querySelector("#wfm-mcp-token-show").addEventListener("click", async () => {
        try {
            if (_token) {
                _token = ""; // toggle back to the mask
            } else {
                await _fetchToken("show");
            }
            _render();
        } catch (err) {
            showToast(`${t("mcpLoadError")}: ${err.message}`, "error");
        }
    });
    const copyWithToken = async (makeText, doneKey) => {
        let tok = _token;
        try {
            tok ||= await _fetchToken("show");
        } catch (err) {
            showToast(err.message, "error"); // e.g. the confirmation code was cancelled
            return;
        }
        _render();
        try {
            await _copy(makeText(tok));
            showToast(t(doneKey), "success");
        } catch {
            showToast(t("copyFailed"), "error");
        }
    };
    root.querySelector("#wfm-mcp-token-copy").addEventListener("click", async () => {
        await copyWithToken((tok) => tok, "copiedToClipboard");
    });
    root.querySelector("#wfm-mcp-token-regen").addEventListener("click", async () => {
        if (!confirm(t("mcpTokenRegenerateConfirm"))) return;
        try {
            await _fetchToken("regenerate");
            _render();
            showToast(t("mcpTokenRegenerated"), "success");
        } catch (err) {
            showToast(`${t("saveError")}: ${err.message}`, "error");
        }
    });
    root.querySelectorAll("[data-mcp-copy]").forEach((btn) => {
        btn.addEventListener("click", async () => {
            await copyWithToken((tok) => _snippets(tok)[btn.dataset.mcpCopy], "mcpCopiedWithToken");
        });
    });
}
