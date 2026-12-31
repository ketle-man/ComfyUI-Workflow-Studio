/**
 * Confirmation code (py/services/owner_check.py)
 *
 * Changing folders or the G'MIC-Qt path, tagging folders outside the Gallery, and the MCP token and
 * switches need a one-time code that the server writes to owner_code.txt in the plugin folder. It is asked once per browser.
 */

import { t } from "./i18n.js";

const SESSION_KEY = "wfs_owner_session";
const UNLOCK_URL = "/api/wfm/owner/unlock";

let asking = null;

function send(url, options) {
    const session = localStorage.getItem(SESSION_KEY);
    return fetch(url, { ...options, headers: { ...options.headers, ...(session ? { "X-WFS-Owner": session } : {}) } });
}

/** fetch() that asks for the confirmation code when the server wants it, then sends the request again. */
export async function ownerFetch(url, options = {}) {
    const res = await send(url, options);
    if (res.status !== 403) return res;
    const data = await res.clone().json().catch(() => ({}));
    if (data.error_code !== "owner_code_required") return res;
    asking ??= askCode().finally(() => { asking = null; });
    await asking;
    return send(url, options);
}

async function unlock(body) {
    const res = await fetch(UNLOCK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        const known = { wrong_code: "ownerCodeWrong", code_not_saved: "ownerCodeNotSaved" }[data.error_code];
        throw new Error(known ? t(known) : data.error || `HTTP ${res.status}`);
    }
    return data;
}

/** Resolves once the right code was entered; rejects when the user cancels. */
async function askCode() {
    const { file } = await unlock({});
    const dialog = document.createElement("dialog");
    dialog.className = "wfm-owner-dialog";
    dialog.innerHTML = `
        <form method="dialog">
            <h3></h3>
            <p class="wfm-owner-hint"></p>
            <code class="wfm-owner-file"></code>
            <input class="wfm-input" type="text" autocomplete="off" spellcheck="false" maxlength="20" placeholder="XXXX-XXXX">
            <p class="wfm-owner-msg" role="alert"></p>
            <div class="wfm-owner-buttons">
                <button type="button" class="wfm-btn wfm-btn-sm" data-act="resend"></button>
                <span style="flex:1"></span>
                <button type="button" class="wfm-btn wfm-btn-sm" data-act="cancel"></button>
                <button type="submit" class="wfm-btn wfm-btn-primary wfm-btn-sm"></button>
            </div>
        </form>`;
    const $ = (selector) => dialog.querySelector(selector);
    const input = $("input"), msg = $(".wfm-owner-msg");
    $("h3").textContent = t("ownerCodeTitle");
    $(".wfm-owner-hint").textContent = t("ownerCodeHint");
    $(".wfm-owner-file").textContent = file;
    input.setAttribute("aria-label", t("ownerCodeTitle"));
    $("[data-act=resend]").textContent = t("ownerCodeResend");
    $("[data-act=cancel]").textContent = t("ownerCodeCancel");
    $("[type=submit]").textContent = t("ownerCodeOk");
    document.body.appendChild(dialog);
    dialog.showModal();
    input.focus();
    try {
        await new Promise((resolve, reject) => {
            const cancel = () => reject(new Error(t("ownerCodeCancelled")));
            $("form").addEventListener("submit", async (e) => {
                e.preventDefault();
                if (!input.value.trim()) return;
                try {
                    localStorage.setItem(SESSION_KEY, (await unlock({ code: input.value })).session);
                    resolve();
                } catch (err) {
                    msg.textContent = err.message;
                }
            });
            $("[data-act=resend]").addEventListener("click", async () => {
                try {
                    await unlock({});
                    msg.textContent = t("ownerCodeResent");
                } catch (err) {
                    msg.textContent = err.message;
                }
            });
            $("[data-act=cancel]").addEventListener("click", cancel);
            dialog.addEventListener("cancel", cancel);   // Esc
        });
    } finally {
        dialog.remove();
    }
}
