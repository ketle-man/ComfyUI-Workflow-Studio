/**
 * Image Prompt Creator（別パック ComfyUI-Image-Prompt-Creator）のノードを含むワークフローへの対応。
 * - GenerateUI の Prompt タブに、ノードの内容と「エディタを開く」を表示する
 * - 実行の直前に、ノードの JSON から見本の絵を描いて渡す（ノードの image 出力。絵を描けるのはブラウザだけ）
 * プロンプト化と描画は相手の static/js/host.js に任せる。入っていない・古いときは、実行だけを今までどおり行う。
 */

import { t } from "./i18n.js";
import { escapeHtml } from "./util.js";

const NODE_TYPE = "ImagePromptCreator";
const PAGE = "/image_prompt_creator";
const OUTPUT = { positive: 0, negative: 1, image: 3 };

let _host = null;
/** 相手の窓口。無ければ null（あとから入ることもあるので、失敗は覚えない） */
async function _loadHost() {
    try {
        return (_host ??= await import(`${PAGE}/static/js/host.js`));
    } catch {
        return null;
    }
}

const _isLinkTo = (value, id, slot) => Array.isArray(value) && value.length === 2 && String(value[0]) === String(id) && value[1] === slot;
const _feeds = (workflow, id, slot) => Object.values(workflow).some((n) => Object.values(n?.inputs || {}).some((v) => _isLinkTo(v, id, slot)));

const _replaceLinks = (workflow, id, role, text) => {
    for (const node of Object.values(workflow)) {
        for (const [key, value] of Object.entries(node?.inputs || {})) {
            if (_isLinkTo(value, id, OUTPUT[role])) node.inputs[key] = text;
        }
    }
};

/** ワークフロー（API形式）の中の Image Prompt Creator ノードの ID */
export function ipcNodeIds(workflow) {
    return Object.keys(workflow || {}).filter((id) => workflow[id]?.class_type === NODE_TYPE);
}

/** role（positive / negative）のプロンプトを、このノードが出しているか */
export function ipcFeedsRole(workflow, role) {
    return ipcNodeIds(workflow).some((id) => _feeds(workflow, id, OUTPUT[role]));
}

/** 外から渡されたプロンプトを優先する実行用: ノードからの配線を text に置き換える。workflow は複製を渡すこと */
export function overrideIpcPrompt(workflow, role, text) {
    for (const id of ipcNodeIds(workflow)) _replaceLinks(workflow, id, role, text);
}

/** メタデータ抽出用: ノードからの配線を、ノードが出すプロンプトに置き換えた複製を返す */
export async function withIpcText(workflow) {
    const ids = ipcNodeIds(workflow), host = ids.length ? await _loadHost() : null;
    if (!host) return workflow;
    const out = structuredClone(workflow);
    for (const id of ids) {
        let info;
        try { info = host.describe(out[id].inputs?.prompt_json); } catch { continue; } // 配線や壊れた JSON は読めない
        for (const role of ["positive", "negative"]) _replaceLinks(out, id, role, info[role]);
    }
    return out;
}

/**
 * 送信用のワークフローを返す。image 出力を使っているノードには、描いた絵の名前を入れる（元の workflow は変えない）。
 * 描けなかったときは空にする。JSON の誤りや、絵が無いことは、実行時にノードが知らせる。
 */
export async function withIpcImages(workflow, baseUrl = "") {
    const ids = ipcNodeIds(workflow);
    if (!ids.length) return workflow;
    const out = { ...workflow };
    for (const id of ids) {
        const inputs = workflow[id].inputs || {};
        let image = "";
        // prompt_json がほかのノードから来る場合、中身は実行するまで分からない
        if (_feeds(workflow, id, OUTPUT.image) && !Array.isArray(inputs.prompt_json)) {
            const host = await _loadHost();
            try {
                image = await host?.placeImage(inputs.prompt_json, (body) => fetch(`${baseUrl}/api/upload/image`, { method: "POST", body })) ?? "";
            } catch (e) {
                console.error("[WFS] Image Prompt Creator: failed to draw the image", e);
            }
        }
        out[id] = { ...workflow[id], inputs: { ...inputs, image } };
    }
    return out;
}

// ── エディタとの受け渡し ──────────────────────────────────

const _fileName = () => document.getElementById("wfm-gen-wf-name")?.dataset.filename || "";
/** 開いたあとに別のワークフローを読み込んだら、そちらへ書き込まないように、ファイル名も入れる */
const _token = (id) => `wfs|${id}|${_fileName()}`;

/**
 * エディタ（window.opener 経由）から呼ばれる関数を用意する。形は ComfyUI の画面と同じ。
 * getWorkflow: いまのワークフロー / onChange: 書き込んだあとに呼ぶ
 */
export function initIpcBridge(getWorkflow, onChange) {
    const find = (token) => {
        const workflow = getWorkflow();
        const id = ipcNodeIds(workflow).find((x) => _token(x) === token);
        return id === undefined || Array.isArray(workflow[id].inputs?.prompt_json) ? null : workflow[id];
    };
    window.imagePromptCreatorBridge = {
        read: (token) => find(token)?.inputs?.prompt_json ?? null,
        write(token, text) {
            const node = find(token);
            if (!node) return { ok: false, message: t("ipcTargetGone") };
            (node.inputs ??= {}).prompt_json = text;
            onChange();
            return { ok: true, title: `Workflow Studio: ${node._meta?.title || NODE_TYPE}` };
        },
    };
}

/** Prompt タブの先頭に置くパネル。ノードが無ければ空にする */
export async function renderIpcPanel(el, workflow) {
    if (!el) return;
    const ids = ipcNodeIds(workflow);
    el.replaceChildren();
    el.hidden = !ids.length;
    if (!ids.length) return;

    const host = await _loadHost();
    if (!el.isConnected) return; // 待っている間に描き直された
    el.innerHTML = ids.map((id) => {
        const { inputs = {}, _meta } = workflow[id];
        const head = `<strong>${escapeHtml(_meta?.title || "Image Prompt Creator")}</strong> <span class="wfm-ipc-muted">ID:${escapeHtml(id)}</span>`;
        const note = (text) => `<div class="wfm-ipc-node"><div class="wfm-ipc-body"><div class="wfm-ipc-head">${head}</div><p class="wfm-ipc-muted">${escapeHtml(text)}</p></div></div>`;
        if (!host) return note(t("ipcUnavailable"));
        if (Array.isArray(inputs.prompt_json)) return note(t("ipcLinked"));
        const open = `<button type="button" class="wfm-btn wfm-btn-sm wfm-btn-primary" data-ipc-open="${escapeHtml(id)}">${escapeHtml(t("ipcOpenEditor"))}</button>`;
        let info;
        try { info = host.describe(inputs.prompt_json); } catch (e) {
            return `<div class="wfm-ipc-node"><div class="wfm-ipc-body"><div class="wfm-ipc-head">${head}${open}</div><p class="wfm-ipc-error">${escapeHtml(t("ipcBadJson", e.message))}</p></div></div>`;
        }
        const text = (label, value) => (value ? `<p><span class="wfm-ipc-muted">${label}</span> ${escapeHtml(value)}</p>` : "");
        return `<div class="wfm-ipc-node">
            <img class="wfm-ipc-thumb" alt="" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(info.svg)}">
            <div class="wfm-ipc-body">
                <div class="wfm-ipc-head">${head}<span class="wfm-ipc-muted">${info.width}×${info.height}</span>${open}</div>
                <div class="wfm-ipc-text">${text("Positive:", info.positive) || `<p class="wfm-ipc-muted">${escapeHtml(t("ipcEmpty"))}</p>`}${text("Negative:", info.negative)}</div>
            </div></div>`;
    }).join("");
    el.querySelectorAll("[data-ipc-open]").forEach((b) => b.addEventListener("click", () => {
        const token = _token(b.dataset.ipcOpen);
        window.open(`${PAGE}?node=${encodeURIComponent(token)}`, `ipc_${token}`);
    }));
}
