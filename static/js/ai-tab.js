/**
 * AI Tab - Translation, VLM, Settings
 * Supports Ollama, LM Studio, and Lemonade as backends
 */

import { showToast } from "./app.js";
import { t, getLang } from "./i18n.js";
import { readJsonStorage, getAiBackendDefaultUrl, escapeHtml, unloadAiModel } from "./util.js";
import { unloadAllOllamaModels } from "./vram-prepare.js";
import { comfyUI, notifyOutputSaved } from "./comfyui-client.js";
import { comfyEditor } from "./comfyui-editor.js";
import { comfyWorkflow } from "./comfyui-workflow.js";
import {
    getJudgeConfig, listJudgeModels, buildChecklist, judgeImage, failedItems, renderCheckCard,
    imageUrlToJpegBase64, svgToJpegBase64, parseSvgParts, parseSvgFeatures, svgChecklist, DEFAULT_JUDGE_MODEL,
} from "./chat-image-check.js";
import { renderMarkdown } from "./chat-markdown.js";
import { isPlamoModel, buildPlamoMessages, cleanPlamoOutput } from "./plamo-chat.js";
import { buildWorkflowDetailContext, buildLogsContext } from "./chat-context.js";
import { pruneUnusedSwitchBranches } from "./switch-prune.js";
import { describePromptStyle } from "./prompt-style.js";
import { repairSvg, sanitizeSvgCode, svgDataUrl } from "./chat-svg.js";
import { openLabPlanData } from "./lab-tab.js";
import { loadWorkflowIntoEditor } from "./generate-tab.js";
import {
    OPEN_WORKFLOW_TOOL, loadStudioTools, callStudioTool, selectStudioTools, toFunctionTool, buildToolRules, detectLanguage, compactOldResults, convertToolMessages, runToolLoop,
} from "./chat-tools.js";
import { newSession, listChats, loadChat, saveChat, deleteChat, packChat } from "./chat-store.js";
import { listOcrModels, supportsBoxes, runOcr, renderOcrOverlay } from "./ocr-tools.js";

const SETTINGS_KEY = "wfm_ai_settings";

const LANG_NAMES = {
    ja: "Japanese",
    en: "English",
    zh: "Chinese",
};

// ============================================
// Settings persistence
// ============================================

function loadAiSettings() {
    return readJsonStorage(SETTINGS_KEY);
}

function saveAiSettings(patch) {
    const data = { ...loadAiSettings(), ...patch };
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(data));
    return data;
}

const VLM_PROMPTS = {
    describe: "Describe this image in detail.",
    prompt: "Create a detailed Stable Diffusion image generation prompt based on this image. Output only the prompt text, nothing else.",
    tags: "Generate a list of descriptive tags for this image. Output only comma-separated tags in English, nothing else.",
};

function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = e => {
            const b64 = e.target.result.split(",")[1];
            resolve({ base64: b64, mimeType: file.type });
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

// ============================================
// Thinking mode / Max tokens (shared by callLLM / callChat / callVLM)
// ============================================

// Ollamaは `think` (bool) と `options.num_predict` で制御できるが、
// LM Studio/LemonadeはOpenAI互換APIのため max_tokens のみ標準対応。
// thinking mode切替は非対応バックエンド／モデル向けに、出力からの
// <think>タグ除去でも担保する（stripThinkingTagsを参照）。
function _applyGenOptions(body, backend, settings) {
    const maxTokens = parseInt(settings?.maxTokens, 10);
    // temperature はスキルの metadata.temperature から渡される（未指定ならモデル既定値のまま）
    const temperature = typeof settings?.temperature === "number" ? settings.temperature : null;
    if (backend === "ollama") {
        body.think = !!settings?.thinkingMode;
        if (maxTokens > 0) body.options = { ...(body.options || {}), num_predict: maxTokens };
        if (temperature != null) body.options = { ...(body.options || {}), temperature };
        // JSON Schema 制約付き出力（画像チェックのチェックリスト作成で使用）。Ollama のみ対応
        if (settings?.format) body.format = settings.format;
    } else {
        if (maxTokens > 0) body.max_tokens = maxTokens;
        if (temperature != null) body.temperature = temperature;
    }
    return body;
}

function stripThinkingTags(text) {
    return (text || "")
        .replace(/<think>[\s\S]*?<\/think>/gi, "")
        .replace(/<thinking>[\s\S]*?<\/thinking>/gi, "")
        .trim();
}

async function callVLM(url, backend, model, prompt, base64Image, mimeType, settings = {}) {
    if (backend === "ollama") {
        const res = await fetch(`${url}/api/generate`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(_applyGenOptions({ model, prompt, images: [base64Image], stream: false }, backend, settings)),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const text = (await res.json()).response || "";
        return settings.thinkingMode ? text : stripThinkingTags(text);
    } else if (backend === "unsloth") {
        const body = _applyGenOptions({
            model,
            messages: [{ role: "user", content: [
                { type: "text", text: prompt },
                { type: "image_url", image_url: { url: `data:${mimeType};base64,${base64Image}` } },
            ]}],
            stream: false,
        }, backend, settings);
        const data = await unslothProxy(url, "/v1/chat/completions", "POST", body);
        const text = _unslothContent(data.choices?.[0]?.message);
        return settings.thinkingMode ? text : stripThinkingTags(text);
    } else {
        const res = await fetch(`${url}/v1/chat/completions`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(_applyGenOptions({
                model,
                messages: [{ role: "user", content: [
                    { type: "text", text: prompt },
                    { type: "image_url", image_url: { url: `data:${mimeType};base64,${base64Image}` } },
                ]}],
                stream: false,
            }, backend, settings)),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const text = (await res.json()).choices?.[0]?.message?.content || "";
        return settings.thinkingMode ? text : stripThinkingTags(text);
    }
}

// ============================================
// Unsloth proxy (server relays the request, attaching the API key from .env
// so it never reaches the frontend — see py/routes/unsloth_routes.py)
// ============================================

async function unslothProxy(baseUrl, path, method, payload, signal) {
    const res = await fetch("/api/wfm/unsloth/proxy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ baseUrl, path, method, payload }),
        signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || `HTTP ${res.status}`);
    return data;
}

// Unlike Ollama/LM Studio/Lemonade (which inline reasoning as <think> tags
// inside content), Unsloth's OpenAI-compatible API returns it in a separate
// `reasoning_content` field. Fold it back into a <think> block so the
// existing Thinking-mode show/strip logic (_applyGenOptions/stripThinkingTags)
// still applies uniformly. Without this, a low max_tokens can make the model
// spend its whole budget reasoning and return an empty `content` with no
// visible explanation.
function _unslothContent(message) {
    const reasoning = message?.reasoning_content;
    const content = message?.content || "";
    return reasoning ? `<think>${reasoning}</think>${content}` : content;
}

// ============================================
// URL validation
// ============================================

function isValidBackendUrl(url) {
    try {
        const u = new URL(url);
        return u.protocol === "http:" || u.protocol === "https:";
    } catch {
        return false;
    }
}

// ============================================
// API helpers
// ============================================

async function fetchModels(url, backend) {
    if (backend === "ollama") {
        const res = await fetch(`${url}/api/tags`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        return (data.models || []).map((m) => m.name);
    } else if (backend === "unsloth") {
        const data = await unslothProxy(url, "/v1/models", "GET");
        return (data.data || []).map((m) => m.id);
    } else {
        // LM Studio (OpenAI-compatible)
        const res = await fetch(`${url}/v1/models`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        return (data.data || []).map((m) => m.id);
    }
}

async function testConnection(url, backend) {
    const models = await fetchModels(url, backend);
    return models.length;
}

async function callLLM(url, backend, model, prompt, settings = {}) {
    if (backend === "ollama") {
        const res = await fetch(`${url}/api/generate`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(_applyGenOptions({ model, prompt, stream: false }, backend, settings)),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const text = data.response || "";
        return settings.thinkingMode ? text : stripThinkingTags(text);
    } else if (backend === "unsloth") {
        const body = _applyGenOptions({ model, messages: [{ role: "user", content: prompt }], stream: false }, backend, settings);
        const data = await unslothProxy(url, "/v1/chat/completions", "POST", body);
        const text = _unslothContent(data.choices?.[0]?.message);
        return settings.thinkingMode ? text : stripThinkingTags(text);
    } else {
        // LM Studio (OpenAI-compatible)
        const res = await fetch(`${url}/v1/chat/completions`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(_applyGenOptions({
                model,
                messages: [{ role: "user", content: prompt }],
                stream: false,
            }, backend, settings)),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const text = data.choices?.[0]?.message?.content || "";
        return settings.thinkingMode ? text : stripThinkingTags(text);
    }
}

// ============================================
// Translation prompt builder
// ============================================

// Uses a system role (via callChat) rather than a single raw prompt string —
// local models follow "translate only, no commentary" far more reliably
// when it's a system instruction instead of buried inside the user text.
function buildTranslationMessages(text, srcLang, dstLang, settings) {
    const srcName = srcLang === "free" ? (settings.freeSrcLang || "").trim() : LANG_NAMES[srcLang];
    const dstName = dstLang === "free" ? (settings.freeDstLang || "English").trim() || "English" : LANG_NAMES[dstLang];
    // PLaMo Translate ignores instruction prompts (see plamo-chat.js)
    if (isPlamoModel(settings.model)) return buildPlamoMessages(text, srcName, dstName);
    const fromPart = srcName ? ` from ${srcName}` : "";
    const system = `You are a professional translator. Translate the text the user sends${fromPart} into ${dstName}. `
        + `Reply with ONLY the translated text and nothing else: no explanations, no notes, no preamble like "Here is the translation:", `
        + `no surrounding quotes, and do not repeat or echo the original text.`;
    return [
        { role: "system", content: system },
        { role: "user", content: text },
    ];
}

// Strips common LLM wrapping/preamble artifacts that survive despite the system prompt.
function cleanTranslationOutput(raw) {
    let s = (raw || "").trim();
    s = s.replace(/^(sure[,.]?\s*)?(here('|)s|here is)?\s*(the\s+)?translation\s*:?\s*/i, "");
    s = s.replace(/^(翻訳|译文|翻译)\s*[::]\s*/, "");
    if (s.length >= 2) {
        const first = s[0], last = s[s.length - 1];
        const pairs = { '"': '"', "'": "'", "“": "”", "「": "」" };
        if (pairs[first] === last) s = s.slice(1, -1).trim();
    }
    return s;
}

// Heuristic: if the cleaned output is (near-)identical to the input, the
// model most likely echoed the source instead of translating it.
function looksUntranslated(input, output) {
    const normalize = (s) => s.trim().toLowerCase().replace(/[\s.,!?"'。、！？「」]/g, "");
    const a = normalize(input), b = normalize(output);
    return a.length > 0 && a === b;
}

// ============================================
// Translation tab
// ============================================

function initTranslateTab() {
    const srcLangSel = document.getElementById("wfm-ai-src-lang");
    const dstLangSel = document.getElementById("wfm-ai-dst-lang");
    const swapBtn = document.getElementById("wfm-ai-trans-swap-btn");
    const inputEl = document.getElementById("wfm-ai-trans-input");
    const outputEl = document.getElementById("wfm-ai-trans-output");
    const transBtn = document.getElementById("wfm-ai-trans-btn");
    const copyBtn = document.getElementById("wfm-ai-trans-copy-btn");
    const statusEl = document.getElementById("wfm-ai-trans-status");

    if (!transBtn) return;

    // Restore saved language selections
    const saved = loadAiSettings();
    if (saved.srcLang && srcLangSel) srcLangSel.value = saved.srcLang;
    if (saved.dstLang && dstLangSel) dstLangSel.value = saved.dstLang;

    // Persist language selections
    srcLangSel?.addEventListener("change", () => saveAiSettings({ srcLang: srcLangSel.value }));
    dstLangSel?.addEventListener("change", () => saveAiSettings({ dstLang: dstLangSel.value }));

    // Swap languages
    swapBtn?.addEventListener("click", () => {
        const tmp = srcLangSel.value;
        srcLangSel.value = dstLangSel.value;
        dstLangSel.value = tmp;
        saveAiSettings({ srcLang: srcLangSel.value, dstLang: dstLangSel.value });
        // Swap text content too
        const tmpText = inputEl.value;
        inputEl.value = outputEl.value;
        outputEl.value = tmpText;
    });

    // Translate
    transBtn.addEventListener("click", async () => {
        const text = inputEl.value.trim();
        if (!text) {
            showToast(t("aiToastNoText"), "error");
            return;
        }

        const settings = loadAiSettings();
        const { backend = "ollama", backendUrl, model } = settings;
        const url = backendUrl || getAiBackendDefaultUrl(backend);

        if (!isValidBackendUrl(url)) {
            showToast(t("aiToastInvalidUrl"), "error");
            return;
        }

        if (!model) {
            _askForModel();
            return;
        }

        transBtn.disabled = true;
        statusEl.textContent = t("aiStatusTranslating");
        statusEl.className = "wfm-ai-trans-status wfm-ai-status-working";
        outputEl.value = "";

        try {
            const messages = buildTranslationMessages(text, srcLangSel.value, dstLangSel.value, settings);
            const plamo = isPlamoModel(model);
            // PLaMo has no thinking mode and translates deterministically at temperature 0
            const callSettings = plamo ? { ...settings, thinkingMode: false, temperature: 0 } : settings;
            const { content } = await callChat(url, backend, model, messages, undefined, callSettings);
            const cleaned = plamo ? cleanPlamoOutput(content) : cleanTranslationOutput(content);
            outputEl.value = cleaned;

            if (srcLangSel.value !== dstLangSel.value && looksUntranslated(text, cleaned)) {
                statusEl.textContent = t("aiStatusDone");
                statusEl.className = "wfm-ai-trans-status wfm-ai-status-error";
                showToast(t("aiToastMaybeNotTranslated"), "error");
            } else {
                statusEl.textContent = t("aiStatusDone");
                statusEl.className = "wfm-ai-trans-status wfm-ai-status-ok";
            }
        } catch (err) {
            statusEl.textContent = `${t("aiStatusConnectFail")}${err.message}`;
            statusEl.className = "wfm-ai-trans-status wfm-ai-status-error";
            showToast(t("aiToastTransFailed") + err.message, "error");
        } finally {
            transBtn.disabled = false;
        }
    });

    // Copy translated text
    copyBtn?.addEventListener("click", () => {
        const text = outputEl.value;
        if (!text) {
            showToast(t("aiToastNoCopyText"), "error");
            return;
        }
        navigator.clipboard.writeText(text).then(() => {
            showToast(t("aiToastCopied"), "success");
        });
    });
}

// ============================================
// Settings tab
// ============================================

// 接続欄に今入っている値（保存前でも、画面に見えているものを使う）
function _shownBackend() {
    return {
        backend: document.getElementById("wfm-ai-backend")?.value || "ollama",
        url: document.getElementById("wfm-ai-backend-url")?.value?.trim() || "",
    };
}

// モデル未選択のとき: 右端の Settings 欄を開いて、選ぶ場所を示す
function _askForModel() {
    showToast(t("aiToastNoModel"), "error");
    _setPaneCollapsed("settings", false);
    document.getElementById("wfm-ai-model-select")?.focus();
}

let _modelsLoaded = false;
let _modelsRequest = 0; // 続けて切り替えたとき、古いバックエンドの一覧で上書きしないための番号

// quiet: 自動で読み込むとき。結果は欄内の1行だけに出し、トーストは出さない
async function refreshModels({ quiet = false } = {}) {
    const modelSel = document.getElementById("wfm-ai-model-select");
    const refreshBtn = document.getElementById("wfm-ai-model-refresh-btn");
    const statusEl = document.getElementById("wfm-ai-model-status");
    if (!modelSel) return;

    const request = ++_modelsRequest;
    const { backend, url } = _shownBackend();
    const show = (models, error) => {
        const { model = "" } = loadAiSettings();
        modelSel.innerHTML = `<option value="">${escapeHtml(t("aiSettingsModelPlaceholder"))}</option>`;
        // 保存済みのモデルが一覧に無くても、いま使う設定なので隠さない
        const names = model && !models.includes(model) ? [model, ...models] : models;
        for (const name of names) {
            const known = models.includes(name);
            modelSel.add(new Option(known || error ? name : t("aiModelMissing", name), name, false, name === model));
        }
        if (statusEl) {
            statusEl.textContent = error || "";
            statusEl.className = `wfm-ai-model-status${error ? " wfm-ai-status-error" : ""}`;
        }
        if (error && !quiet) showToast(error, "error");
    };

    if (refreshBtn) refreshBtn.disabled = true;
    try {
        const models = await fetchModels(url, backend);
        if (request !== _modelsRequest) return;
        _modelsLoaded = models.length > 0;
        show(models, models.length ? "" : t("aiToastNoModels"));
    } catch (err) {
        if (request !== _modelsRequest) return;
        _modelsLoaded = false;
        show([], t("aiToastModelsFailed") + err.message);
    } finally {
        if (request === _modelsRequest && refreshBtn) refreshBtn.disabled = false;
    }
}

// 設定欄の値は、変えた時点で保存する（保存ボタンはない）
function initSettingsTab() {
    const saved = loadAiSettings();

    const backendSel = document.getElementById("wfm-ai-backend");
    const urlInput = document.getElementById("wfm-ai-backend-url");
    const modelSel = document.getElementById("wfm-ai-model-select");
    if (backendSel) backendSel.value = saved.backend || "ollama";
    if (urlInput) urlInput.value = saved.backendUrl || getAiBackendDefaultUrl(saved.backend || "ollama");

    const thinkingModeCheckbox = document.getElementById("wfm-ai-thinking-mode-checkbox");
    if (thinkingModeCheckbox) thinkingModeCheckbox.checked = !!saved.thinkingMode;
    const maxTokensInput = document.getElementById("wfm-ai-max-tokens");
    if (maxTokensInput && saved.maxTokens) maxTokensInput.value = saved.maxTokens;

    const setTestResult = (text, kind = "") => {
        const el = document.getElementById("wfm-ai-test-result");
        if (!el) return;
        el.textContent = text;
        el.className = `wfm-ai-test-result${kind ? ` wfm-ai-status-${kind}` : ""}`;
    };

    // バックエンドごとに URL とモデルを覚えておき、戻したときに元の設定を使えるようにする
    backendSel?.addEventListener("change", () => {
        const cur = loadAiSettings();
        const backends = { ...cur.backends, [cur.backend || "ollama"]: { url: cur.backendUrl || "", model: cur.model || "" } };
        const backend = backendSel.value;
        const url = backends[backend]?.url || getAiBackendDefaultUrl(backend);
        if (urlInput) urlInput.value = url;
        saveAiSettings({ backend, backendUrl: url, model: backends[backend]?.model || "", backends });
        setTestResult("");
        refreshModels({ quiet: true });
    });

    urlInput?.addEventListener("change", () => {
        const url = urlInput.value.trim() || getAiBackendDefaultUrl(_shownBackend().backend);
        urlInput.value = url;
        if (!isValidBackendUrl(url)) {
            setTestResult(t("aiToastInvalidUrlInput"), "error");
            return;
        }
        setTestResult("");
        saveAiSettings({ backend: _shownBackend().backend, backendUrl: url });
        refreshModels({ quiet: true });
    });

    modelSel?.addEventListener("change", () => {
        const { backend, url } = _shownBackend();
        saveAiSettings({ backend, model: modelSel.value, ...(isValidBackendUrl(url) ? { backendUrl: url } : {}) });
    });

    // Connection test
    document.getElementById("wfm-ai-test-btn")?.addEventListener("click", async () => {
        const testBtn = document.getElementById("wfm-ai-test-btn");
        const { backend, url } = _shownBackend();
        if (!isValidBackendUrl(url)) {
            setTestResult(t("aiToastInvalidUrlInput"), "error");
            return;
        }

        if (testBtn) testBtn.disabled = true;
        setTestResult(t("aiStatusConnecting"), "working");
        try {
            const count = await testConnection(url, backend);
            setTestResult(`${t("aiStatusConnectOk")} (${count} ${t("aiModels")})`, "ok");
            await refreshModels();
        } catch (err) {
            setTestResult(`${t("aiStatusConnectFail")}${err.message}`, "error");
        } finally {
            if (testBtn) testBtn.disabled = false;
        }
    });

    // Unload model
    document.getElementById("wfm-ai-unload-btn")?.addEventListener("click", async () => {
        const { backend, url } = _shownBackend();
        const model = modelSel?.value || "";
        // Ollama: unload every loaded model incl. decision models (same server step as Settings → VRAM Management)
        if (backend === "ollama") { await unloadAllOllamaModels(url); return; }
        if (!model) { showToast(t("aiUnloadNoModel"), "error"); return; }
        try {
            await unloadAiModel(url, backend, model);
            showToast(t("aiUnloadDone"), "success");
        } catch (err) {
            showToast(err.message === "UNSUPPORTED" ? t("aiUnloadUnsupported") : t("aiUnloadFailed") + err.message, "error");
        }
    });

    // Model refresh
    document.getElementById("wfm-ai-model-refresh-btn")?.addEventListener("click", () => refreshModels());

    // Free language inputs
    const freeSrcInput = document.getElementById("wfm-ai-free-src-lang");
    const freeDstInput = document.getElementById("wfm-ai-free-dst-lang");
    if (freeSrcInput && saved.freeSrcLang) freeSrcInput.value = saved.freeSrcLang;
    if (freeDstInput && saved.freeDstLang) freeDstInput.value = saved.freeDstLang;

    // Chat image generation — dedicated workflow selection (T2I)
    const chatGenCheckbox = document.getElementById("wfm-ai-chatgen-dedicated-checkbox");
    const chatGenRow      = document.getElementById("wfm-ai-chatgen-dedicated-row");
    const chatGenSelect   = document.getElementById("wfm-ai-chatgen-dedicated-select");

    if (chatGenCheckbox) chatGenCheckbox.checked = !!saved.chatGenDedicatedEnabled;
    if (chatGenRow) chatGenRow.style.display = saved.chatGenDedicatedEnabled ? "" : "none";

    chatGenCheckbox?.addEventListener("change", () => {
        if (chatGenRow) chatGenRow.style.display = chatGenCheckbox.checked ? "" : "none";
    });

    // Chat I2I generation — dedicated workflow selection
    const chatGenI2ICheckbox = document.getElementById("wfm-ai-chatgen-i2i-dedicated-checkbox");
    const chatGenI2IRow      = document.getElementById("wfm-ai-chatgen-i2i-dedicated-row");
    const chatGenI2ISelect   = document.getElementById("wfm-ai-chatgen-i2i-dedicated-select");

    if (chatGenI2ICheckbox) chatGenI2ICheckbox.checked = !!saved.chatGenI2IDedicatedEnabled;
    if (chatGenI2IRow) chatGenI2IRow.style.display = saved.chatGenI2IDedicatedEnabled ? "" : "none";

    chatGenI2ICheckbox?.addEventListener("change", () => {
        if (chatGenI2IRow) chatGenI2IRow.style.display = chatGenI2ICheckbox.checked ? "" : "none";
    });

    if (chatGenSelect) {
        fetch(`${comfyUI.baseUrl}/api/wfm/workflows`)
            .then((r) => (r.ok ? r.json() : []))
            .then((list) => {
                const filenames = (list || []).map((w) => w.filename).filter(Boolean);
                const optionsHtml = `<option value="">-- select workflow --</option>` +
                    filenames.map((f) => `<option value="${escapeHtml(f)}">${escapeHtml(f)}</option>`).join("");
                chatGenSelect.innerHTML = optionsHtml;
                if (saved.chatGenDedicatedFilename) chatGenSelect.value = saved.chatGenDedicatedFilename;
                if (chatGenI2ISelect) {
                    chatGenI2ISelect.innerHTML = optionsHtml;
                    if (saved.chatGenI2IDedicatedFilename) chatGenI2ISelect.value = saved.chatGenI2IDedicatedFilename;
                }
            })
            .catch(() => {});
    }

    // Chat image check — judge model (Ollama decision model with image input) + auto fix rounds
    const judgeSelect = document.getElementById("wfm-ai-judge-model-select");
    const judgeHint = document.getElementById("wfm-ai-judge-hint");
    const roundsSelect = document.getElementById("wfm-ai-check-rounds-select");
    if (roundsSelect) roundsSelect.value = String(getJudgeConfig(saved).autoRounds);
    const refreshJudgeModels = async () => {
        if (!judgeSelect) return;
        const cfg = getJudgeConfig(loadAiSettings());
        const wanted = judgeSelect.value || cfg.model;
        try {
            const models = await listJudgeModels(cfg.baseUrl);
            const vision = models.filter((m) => m.vision);
            const list = vision.length ? vision : models;
            judgeSelect.innerHTML = list.map((m) =>
                `<option value="${escapeHtml(m.name)}">${escapeHtml(m.name)}${m.vision ? "" : " (text only)"}</option>`).join("")
                || `<option value="${escapeHtml(DEFAULT_JUDGE_MODEL)}">${escapeHtml(DEFAULT_JUDGE_MODEL)}</option>`;
            judgeSelect.value = list.some((m) => m.name === wanted) ? wanted : (list[0]?.name || DEFAULT_JUDGE_MODEL);
            // 選んであったモデルが無くなっていたら、欄に見えているモデルを実際に使う
            if (list.length && judgeSelect.value !== cfg.model) saveAiSettings({ chatJudgeModel: judgeSelect.value });
            if (judgeHint) judgeHint.textContent = vision.length ? t("aiJudgeHint", cfg.baseUrl) : t("aiJudgeNoVision");
        } catch (e) {
            if (judgeHint) judgeHint.textContent = t("aiJudgeListFailed", e.message);
        }
    };
    if (judgeSelect) judgeSelect.value = getJudgeConfig(saved).model;
    document.getElementById("wfm-ai-judge-refresh-btn")?.addEventListener("click", refreshJudgeModels);
    refreshJudgeModels();

    // 残りの項目: [要素, 変更時に保存する値]
    const saveOnChange = [
        [freeSrcInput, () => ({ freeSrcLang: freeSrcInput.value.trim() })],
        [freeDstInput, () => ({ freeDstLang: freeDstInput.value.trim() })],
        [thinkingModeCheckbox, () => ({ thinkingMode: thinkingModeCheckbox.checked })],
        [maxTokensInput, () => ({ maxTokens: Math.max(0, parseInt(maxTokensInput.value, 10) || 0) })],
        [chatGenCheckbox, () => ({ chatGenDedicatedEnabled: chatGenCheckbox.checked })],
        [chatGenSelect, () => ({ chatGenDedicatedFilename: chatGenSelect.value })],
        [chatGenI2ICheckbox, () => ({ chatGenI2IDedicatedEnabled: chatGenI2ICheckbox.checked })],
        [chatGenI2ISelect, () => ({ chatGenI2IDedicatedFilename: chatGenI2ISelect.value })],
        [judgeSelect, () => ({ chatJudgeModel: judgeSelect.value || DEFAULT_JUDGE_MODEL })],
        [roundsSelect, () => ({ chatCheckAutoRounds: parseInt(roundsSelect.value, 10) || 0 })],
    ];
    for (const [el, patch] of saveOnChange) el?.addEventListener("change", () => saveAiSettings(patch()));

    // モデル一覧は、AI TOOL タブを開いたときに読み込む（失敗していたら、次に開いたときにやり直す）
    const loadModels = () => { if (!_modelsLoaded) refreshModels({ quiet: true }); };
    const tabBtn = document.querySelector('.wfm-tab[data-tab="ai"]');
    tabBtn?.addEventListener("click", loadModels);
    if (tabBtn?.classList.contains("active")) loadModels();
}

// ============================================
// Chat tab
// ============================================

const IMAGE_GEN_TOOLS = [{
    type: "function",
    function: {
        name: "generate_image",
        description: "Generate an image using the currently loaded ComfyUI workflow. If an image is currently attached to the conversation, this performs image-to-image generation using that image as the base; otherwise it performs text-to-image. Call this when the user asks to create, draw, paint, edit, or transform an image. All parameters besides prompt are optional — omit any the user didn't specify and the workflow's own current setting is kept. Write prompt in English unless the loaded model reads the user's language (see the prompt parameter).",
        parameters: {
            type: "object",
            properties: {
                // Small models passed the user's Japanese straight through, and SDXL drew something else (2026-12-22)
                prompt: { type: "string", description: "Positive prompt describing the desired image, written in a language the loaded image model understands. Most image models (SD1.5, SDXL, Illustrious, Pony, Flux, Anima) only understand English: translate the user's request into English and do not pass Japanese, Chinese or other non-English text through. For anime checkpoints (Illustrious, Pony) comma-separated English tags work best. Keep the user's language only when the workflow context shows a model that reads it (e.g. Qwen-Image, MOSS-Image, HunyuanImage)." },
                negative_prompt: { type: "string", description: "What to avoid in the image, in the same language as prompt. Optional." },
                steps: { type: "integer", description: "Sampling steps. Optional." },
                cfg: { type: "number", description: "Classifier-free guidance scale. Optional." },
                sampler_name: { type: "string", description: "ComfyUI sampler name (e.g. euler, dpmpp_2m, ddim). Optional." },
                scheduler: { type: "string", description: "ComfyUI scheduler name (e.g. normal, karras, simple). Optional." },
                denoise: { type: "number", description: "Denoise strength 0-1 (mainly relevant for image-to-image). Optional." },
                seed: { type: "integer", description: "Fixed seed. Omit for a random seed each time. Optional." },
                width: { type: "integer", description: "Output image width in pixels. Ignored if the workflow has a Resolution Selector node — use aspect_ratio instead for those. Optional." },
                height: { type: "integer", description: "Output image height in pixels. Ignored if the workflow has a Resolution Selector node — use aspect_ratio instead for those. Optional." },
                aspect_ratio: { type: "string", enum: ["1:1", "2:3", "3:2", "3:4", "4:3", "9:16", "16:9", "21:9"], description: "Aspect ratio preset. Only applied if the workflow has a Resolution Selector node (feeding width/height from a ratio + megapixel target); ignored otherwise. Optional." },
                batch_size: { type: "integer", description: "Number of images to generate in this single call. Optional." },
            },
            required: ["prompt"],
        },
    },
}];

// chatHistory の内部共通形式 {role, content, images?:[{base64,mimeType}]} を
// バックエンドごとのワイヤーフォーマットへ変換する（callVLM() と同じ規約）
function _formatMessagesForBackend(messages, backend) {
    return convertToolMessages(messages, backend).map((m) => {
        if (m.role === "tool" || m.tool_calls) {
            const { images, ...rest } = m;
            return rest;
        }
        if (!m.images?.length) return { role: m.role, content: m.content };
        if (backend === "ollama") {
            return { role: m.role, content: m.content, images: m.images.map((i) => i.base64) };
        }
        return {
            role: m.role,
            content: [
                { type: "text", text: m.content },
                ...m.images.map((i) => ({ type: "image_url", image_url: { url: `data:${i.mimeType};base64,${i.base64}` } })),
            ],
        };
    });
}

async function _chatHttpError(res) {
    const data = await res.json().catch(() => null);
    const detail = data?.error?.message || data?.error;
    return new Error(`HTTP ${res.status}${typeof detail === "string" && detail ? `: ${detail}` : ""}`);
}

// settings.signal（AbortSignal）を渡すと途中で中止できる
async function callChat(url, backend, model, messages, tools, settings = {}) {
    const { signal } = settings;
    const formattedMessages = _formatMessagesForBackend(messages, backend);
    if (backend === "ollama") {
        const body = _applyGenOptions({ model, messages: formattedMessages, stream: false }, backend, settings);
        if (tools) body.tools = tools;
        const res = await fetch(`${url}/api/chat`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
            signal,
        });
        if (!res.ok) throw await _chatHttpError(res);
        const message = (await res.json()).message || {};
        const content = message.content || "";
        return { content: settings.thinkingMode ? content : stripThinkingTags(content), toolCalls: message.tool_calls || null };
    } else if (backend === "unsloth") {
        const body = _applyGenOptions({ model, messages: formattedMessages, stream: false }, backend, settings);
        if (tools) { body.tools = tools; body.tool_choice = "auto"; }
        const data = await unslothProxy(url, "/v1/chat/completions", "POST", body, signal);
        const message = data.choices?.[0]?.message || {};
        const content = _unslothContent(message);
        return { content: settings.thinkingMode ? content : stripThinkingTags(content), toolCalls: message.tool_calls || null };
    } else {
        const body = _applyGenOptions({ model, messages: formattedMessages, stream: false }, backend, settings);
        if (tools) { body.tools = tools; body.tool_choice = "auto"; }
        const res = await fetch(`${url}/v1/chat/completions`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
            signal,
        });
        if (!res.ok) throw await _chatHttpError(res);
        const message = (await res.json()).choices?.[0]?.message || {};
        const content = message.content || "";
        return { content: settings.thinkingMode ? content : stripThinkingTags(content), toolCalls: message.tool_calls || null };
    }
}

function _parseToolArgs(toolCall) {
    const raw = toolCall.function?.arguments ?? toolCall.arguments;
    if (typeof raw === "string") {
        try { return JSON.parse(raw); } catch { return {}; }
    }
    return raw || {};
}

async function _loadDedicatedChatGenWorkflow(filename) {
    const resp = await fetch(`${comfyUI.baseUrl}/api/wfm/workflows/raw?filename=${encodeURIComponent(filename)}`);
    if (!resp.ok) throw new Error(`Failed to load workflow (HTTP ${resp.status})`);
    let workflow = await resp.json();
    const format = comfyWorkflow.detectFormat(workflow, filename);
    if (format === "ui") {
        workflow = await comfyWorkflow.convertUiToApi(workflow);
    } else if (format !== "api") {
        throw new Error("Unsupported or unrecognized workflow format");
    }
    return { workflow, analysis: comfyWorkflow.analyzeWorkflow(workflow) };
}

const _isDeclined = (e) => e?.isDeclined === true;
const _currentWorkflowName = () => {
    const el = document.getElementById("wfm-gen-wf-name");
    return el?.dataset?.filename || el?.textContent?.trim() || "";
};

// 会話内に「実行 / やめる」の確認カードを出し、押された結果を返す。
// signal の中止・会話の切り替えでは false で終わる（呼び出し側は signal.throwIfAborted() で見分ける）
function _confirmInChat(text, okLabel, signal) {
    return new Promise((resolve) => {
        const card = document.createElement("div");
        card.className = "wfm-ai-chat-msg wfm-ai-chat-msg-confirm";
        const body = document.createElement("div");
        body.textContent = text;
        const row = document.createElement("div");
        row.className = "wfm-ai-chat-msg-actions";
        const prevStatus = _chat.statusEl?.textContent || "";
        const settle = (accepted) => {
            if (_chat.cancelConfirm !== cancel) return;
            _chat.cancelConfirm = null;
            signal?.removeEventListener("abort", cancel);
            row.textContent = `→ ${accepted ? okLabel : t("aiChatConfirmNo")}`;
            _setChatStatus(prevStatus);
            resolve(accepted);
        };
        const cancel = () => settle(false);
        for (const [label, accepted] of [[okLabel, true], [t("aiChatConfirmNo"), false]]) {
            const btn = document.createElement("button");
            btn.className = `wfm-btn wfm-btn-sm${accepted ? " wfm-btn-primary" : ""}`;
            btn.textContent = label;
            btn.addEventListener("click", () => settle(accepted));
            row.appendChild(btn);
        }
        card.append(body, row);
        _chat.messagesEl.appendChild(card);
        _chat.messagesEl.scrollTop = _chat.messagesEl.scrollHeight;
        _chat.cancelConfirm = cancel;
        signal?.addEventListener("abort", cancel);
        _setChatStatus(t("aiChatConfirmWaiting"));
        if (signal?.aborted) cancel();
    });
}

// ComfyUI の有料APIノードが含まれるか、調べられなかったときは、実行前に確認する
async function _confirmPaidNodes(workflow, signal) {
    let paid = [];
    let unknown = true;
    try {
        const res = await fetch("/api/wfm/partner/check", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ class_types: [...new Set(Object.values(workflow).map((n) => n?.class_type).filter(Boolean))] }),
            signal,
        });
        if (res.ok) {
            const data = await res.json();
            paid = data.api_nodes;
            unknown = data.unknown.length > 0;
        }
    } catch { /* 調べられなかった扱いにして確認を出す */ }
    signal?.throwIfAborted();
    if (!paid.length && !unknown) return;
    const text = paid.length ? t("aiChatConfirmPaid", paid.join(", ")) : t("aiChatConfirmPaidUnknown");
    const accepted = await _confirmInChat(text, t("aiChatConfirmPaidBtn"), signal);
    signal?.throwIfAborted();
    if (!accepted) throw Object.assign(new Error(t("aiChatPaidDeclined")), { isDeclined: true });
}

// 縦横比を、いまの画素数を保った幅・高さ（64の倍数）に直す
function _sizeForAspect(aspect, width, height) {
    const [a, b] = String(aspect).split(":").map(Number);
    if (!(a > 0 && b > 0 && width > 0 && height > 0)) return null;
    const snap = (v) => Math.max(64, Math.round(v / 64) * 64);
    return { width: snap(Math.sqrt(width * height * a / b)), height: snap(Math.sqrt(width * height * b / a)) };
}

// opts（WFSツール経由のとき）: confirmPaid = 有料ノードを確認 / fitAspect = Resolution Selector がなければ
// 縦横比を幅・高さへ換算 / signal = 確認待ちの中止
async function generateImageFromChat(prompt, negativePrompt, params = {}, opts = {}) {
    if (!window._wfmGenerateTab?.generate) throw new Error(t("aiChatGenerateNotReady"));

    const settings = loadAiSettings();
    const isI2I = !!_toolsImage;
    // チャットの open_workflow で開いたものが今も開いていれば、専用ワークフローの設定より優先する
    const useOpened = !!_chat.openedWorkflow && _chat.openedWorkflow === comfyUI.currentWorkflow;
    let workflow, analysis;
    let workflowName = _currentWorkflowName();

    if (!useOpened && isI2I && settings.chatGenI2IDedicatedEnabled && settings.chatGenI2IDedicatedFilename) {
        workflowName = settings.chatGenI2IDedicatedFilename;
        ({ workflow, analysis } = await _loadDedicatedChatGenWorkflow(workflowName));
    } else if (!useOpened && !isI2I && settings.chatGenDedicatedEnabled && settings.chatGenDedicatedFilename) {
        workflowName = settings.chatGenDedicatedFilename;
        ({ workflow, analysis } = await _loadDedicatedChatGenWorkflow(workflowName));
    } else {
        if (!comfyUI.currentWorkflow || !comfyUI.currentAnalysis) throw new Error(t("aiChatNoWorkflowLoaded"));
        workflow = JSON.parse(JSON.stringify(comfyUI.currentWorkflow));
        analysis = comfyUI.currentAnalysis;
    }

    if (opts.confirmPaid || useOpened) await _confirmPaidNodes(workflow, opts.signal);

    if (isI2I) {
        if (!(analysis.load_image_nodes?.length > 0)) throw new Error(t("aiChatNoLoadImageNode"));
        await comfyEditor.applyImageToSlot(_toolsImage.file, 0, { workflow, analysis });
    }

    comfyEditor.setPromptText("positive", prompt || "", { workflow, analysis });
    if (negativePrompt) comfyEditor.setPromptText("negative", negativePrompt, { workflow, analysis });

    const { steps, cfg, sampler_name, scheduler, denoise, seed, batch_size, aspect_ratio } = params;
    let { width, height } = params;
    let resolvedAspectRatio = null;
    const resSelector = analysis.resolution_selector_nodes?.[0];
    if (aspect_ratio && resSelector) {
        resolvedAspectRatio = await comfyEditor.resolveAspectRatioOption(resSelector.type, aspect_ratio);
    }
    let aspectIgnored = !!aspect_ratio && !resolvedAspectRatio && width == null && height == null;
    if (aspectIgnored && opts.fitAspect && !resSelector) {
        const latentInputs = workflow[analysis.latent_nodes?.[0]?.id]?.inputs;
        const size = _sizeForAspect(aspect_ratio, latentInputs?.width, latentInputs?.height);
        if (size) {
            ({ width, height } = size);
            aspectIgnored = false;
        }
    }
    comfyEditor.setGenerationParams({
        steps, cfg, sampler_name, scheduler, denoise, seed, width, height, batch_size,
        resolvedAspectRatio, workflow, analysis,
    });

    const result = await window._wfmGenerateTab.generate(workflow, seed != null ? { seedValue: seed } : {});
    const images = result?.images || [];
    if (images.length === 0) throw new Error(t("aiChatNoImageProduced"));

    const imageUrls = images.map((img) =>
        `/api/view?filename=${encodeURIComponent(img.filename)}&subfolder=${encodeURIComponent(img.subfolder || "")}&type=${encodeURIComponent(img.type || "output")}`
    );
    return { imageUrls, images, workflowName, aspectIgnored };
}

// アシスタント応答からSVGコードを抽出する（```svg フェンス or 生の <svg>...</svg>）
function _extractSvgCode(text) {
    if (!text) return null;
    const fenced = text.match(/```(?:svg|xml)?\s*([\s\S]*?<svg[\s\S]*?<\/svg>)[\s\S]*?```/i);
    const code = fenced ? fenced[1] : text.match(/<svg[\s\S]*?<\/svg>/i)?.[0];
    if (code) return repairSvg(code.trim());
    // ```svg の中に、外側の <svg> を書かず図形だけを並べるモデルがある（ornith-1.5:9b の自転車）
    const inner = text.match(/```svg\s*(<(?!svg\b)[a-z][\s\S]*?)```/i)?.[1].replace(/<\/svg>/gi, "").trim();
    if (!inner) return null;
    // 大きさは座標の最大値から選ぶ（アイコンは 24 か 100、イラストは 400）
    const coords = [...inner.matchAll(/\s(?:x|y|x1|y1|x2|y2|cx|cy|d|points)="([^"]*)"/gi)].flatMap((m) => m[1].match(/\d+(?:\.\d+)?/g) || []);
    const max = Math.max(0, ...coords.map(Number));
    const size = [24, 100, 400].find((n) => max <= n) || Math.ceil(max);
    return repairSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">\n${inner}\n</svg>`);
}

// SVGコードをプレビュー表示し、Galleryへ保存するボタンを追加する。
// <img src="data:..."> でのレンダリングはブラウザがスクリプト実行を無効化するため安全。
function _appendSvgPreview(container, svgCode) {
    const wrapper = document.createElement("div");
    wrapper.className = "wfm-ai-chat-svg-wrapper";

    const img = document.createElement("img");
    img.src = svgDataUrl(svgCode);
    img.className = "wfm-ai-chat-svg-img";
    img.alt = "Generated SVG";
    wrapper.appendChild(img);

    const saveBtn = document.createElement("button");
    saveBtn.className = "wfm-btn wfm-btn-sm";
    saveBtn.textContent = t("aiChatSaveSvgToGallery");
    saveBtn.addEventListener("click", async () => {
        saveBtn.disabled = true;
        try {
            const res = await fetch("/wfm/gallery/image/save", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ filename: `chat_svg_${Date.now()}.svg`, imageData: svgDataUrl(sanitizeSvgCode(svgCode)) }),
            });
            const data = await res.json();
            if (!res.ok || data.error) throw new Error(data.error || `HTTP ${res.status}`);
            notifyOutputSaved();
            showToast(t("aiChatSvgSaved"), "success");
        } catch (e) {
            showToast(t("aiChatSvgSaveFailed") + e.message, "error");
        } finally {
            saveBtn.disabled = false;
        }
    });
    wrapper.appendChild(saveBtn);

    container.appendChild(wrapper);
}

// アシスタント応答から ```skill フェンスを抽出する（Skill Creator用スキルが出力する完成品ブロック）
// スキルの中に例のコードブロック（```prompt … ```）があっても途中で切らないよう、入れ子を数える。
// ラベル付きの ``` は入れ子の開始、ラベルなしの ``` は入れ子の終わり（入れ子が無ければ外側の終わり）。
// 外側を ````skill（4つ以上）で始めた場合は、同じ長さ以上のラベルなしの行だけが閉じる。
function _extractSkillBlock(text) {
    if (!text) return null;
    const lines = text.split(/\r?\n/);
    const start = lines.findIndex((l) => /^\s*`{3,}skill\b/i.test(l));
    if (start < 0) return null;
    const fence = lines[start].match(/`{3,}/)[0].length;
    const body = [];
    let depth = 0;
    for (const line of lines.slice(start + 1)) {
        const m = line.match(/^\s*(`{3,})(.*)$/);
        if (m) {
            const label = m[2].trim();
            if (fence > 3) {
                if (!label && m[1].length >= fence) return body.join("\n").trim() || null;
            } else if (label) depth++;
            else if (depth > 0) depth--;
            else return body.join("\n").trim() || null;
        }
        body.push(line);
    }
    return null; // 閉じていない（途中で切れた応答）
}

// frontmatterの name から保存用ファイル名を推測する（未設定時は my-skill.md）
function _slugifySkillName(content) {
    const m = content.match(/^---\r?\n[\s\S]*?name:\s*(.+?)\r?\n/);
    const name = (m ? m[1] : "").trim();
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    return `${slug || "my-skill"}.md`;
}

// 応答内にスキル定義ブロックがあれば「スキルとして保存」ボタンを追加する。
// クリックすると管理パネルを開き、新規スキルとしてエディタに内容を流し込む（保存前にレビュー可能）。
function _appendSkillSaveButton(container, skillContent) {
    const btn = document.createElement("button");
    btn.className = "wfm-btn wfm-btn-sm";
    btn.textContent = t("aiChatSaveAsSkill");
    btn.addEventListener("click", () => {
        const panel = document.getElementById("wfm-ai-skill-panel");
        if (panel) panel.style.display = "";
        skillOpenEditor(null, skillContent);
        const nameInput = document.getElementById("wfm-ai-skill-editor-filename");
        if (nameInput) nameInput.value = _slugifySkillName(skillContent);
    });
    container.appendChild(btn);
}

// ============================================
// ```prompt block (T2I Prompt Enhancer etc.) — parse + action buttons
// ============================================

// ```prompt フェンス内の "positive:" / "negative:" を取り出す。
// 各キーは次のキー行までを値とみなす（複数行にも対応）。キーが無い場合は全体を positive とする。
function _extractPromptBlock(text) {
    if (!text) return null;
    const m = text.match(/```prompt[^\n]*\n([\s\S]*?)```/i);
    if (!m) return null;
    const body = m[1];
    const result = { positive: "", negative: null };
    const keyRe = /^\s*(positive|negative)\s*(?:prompt)?\s*:\s*/i;
    let current = null;
    const buf = { positive: [], negative: [] };
    for (const line of body.split(/\r?\n/)) {
        const km = line.match(keyRe);
        if (km) {
            current = km[1].toLowerCase();
            buf[current].push(line.slice(km[0].length));
        } else if (current) {
            buf[current].push(line);
        } else if (line.trim()) {
            current = "positive";
            buf.positive.push(line);
        }
    }
    result.positive = buf.positive.join(" ").replace(/\s+/g, " ").trim();
    if (buf.negative.length) result.negative = buf.negative.join(" ").replace(/\s+/g, " ").trim();
    return result;
}

// プロンプトブロックの下に「GenerateUIに反映」「このプロンプトで生成」「コピー」ボタンを付ける
function _appendPromptActions(container, block, messagesEl) {
    const row = document.createElement("div");
    row.className = "wfm-ai-chat-msg-actions";

    const applyBtn = document.createElement("button");
    applyBtn.className = "wfm-btn wfm-btn-sm";
    applyBtn.textContent = t("aiChatApplyPrompt");
    applyBtn.title = t("aiChatApplyPromptTip");
    applyBtn.addEventListener("click", () => {
        if (!comfyUI.currentWorkflow || !comfyUI.currentAnalysis) {
            showToast(t("aiChatNoWorkflowLoaded"), "error");
            return;
        }
        comfyEditor.setPromptText("positive", block.positive);
        if (block.negative != null) comfyEditor.setPromptText("negative", block.negative);
        showToast(t("aiChatPromptApplied"), "success");
    });

    const genBtn = document.createElement("button");
    genBtn.className = "wfm-btn wfm-btn-sm wfm-btn-primary";
    genBtn.textContent = t("aiChatGenerateWithPrompt");
    genBtn.addEventListener("click", async () => {
        genBtn.disabled = true;
        try {
            await _withChatBusy(() => _generateWithCheck({ prompt: block.positive, negative: block.negative || "", params: {} }));
        } catch (e) {
            showToast(t("aiToastImageGenFailed") + e.message, "error");
        } finally {
            genBtn.disabled = false;
        }
    });

    const copyBtn = document.createElement("button");
    copyBtn.className = "wfm-btn wfm-btn-sm";
    copyBtn.textContent = t("aiChatCopyPrompt");
    copyBtn.addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(block.positive);
            showToast(t("aiChatPromptCopied"), "success");
        } catch (e) {
            showToast(t("errorWithMsg", e.message), "error");
        }
    });

    row.append(applyBtn, genBtn, copyBtn);
    container.appendChild(row);
}

// ============================================
// ```labplan block (Storyboard skill) — parse, convert to a Lab plan, buttons
// ============================================

const LABPLAN_MAX_SCENES = 32;

// ```labplan フェンス内の JSON を取り出す。戻り値: { data } / { error } / null（ブロック無し）
function _extractLabPlanBlock(text) {
    if (!text) return null;
    const m = text.match(/```labplan[^\n]*\n([\s\S]*?)```/i);
    if (!m) return null;
    const body = m[1];
    const start = body.indexOf("{");
    const end = body.lastIndexOf("}");
    if (start < 0 || end <= start) return { error: "The ```labplan block does not contain a JSON object." };
    try {
        return { data: JSON.parse(body.slice(start, end + 1)) };
    } catch (e) {
        return { error: "The ```labplan block is not valid JSON: " + e.message };
    }
}

// Storyboard JSON の検証。問題（英語、LLMへのフィードバック用）の配列を返す。
function _validateStoryboard(sb) {
    if (!sb || typeof sb !== "object") return ["The labplan JSON must be an object."];
    const scenes = Array.isArray(sb.scenes) ? sb.scenes : null;
    if (!scenes || scenes.length === 0) return ['The labplan JSON needs a non-empty "scenes" array.'];
    const problems = [];
    if (scenes.length > LABPLAN_MAX_SCENES) problems.push(`Use at most ${LABPLAN_MAX_SCENES} scenes (got ${scenes.length}).`);
    scenes.forEach((sc, i) => {
        if (!sc || typeof sc.positive !== "string" || !sc.positive.trim()) problems.push(`Scene ${i + 1} has no "positive" prompt.`);
    });
    if (sb.seed != null && !Number.isInteger(sb.seed)) problems.push('"seed" must be an integer or null.');
    return problems;
}

// Storyboard（scenes の配列）→ Lab の Plan JSON。1シーン = 1イテレーション、
// プロンプト列にシーンごとのキーフレーム、KSampler 列の1行目に固定 seed（指定時）。
function _storyboardToLabPlan(sb) {
    const scenes = sb.scenes.slice(0, LABPLAN_MAX_SCENES);
    const row = (atIteration, value) => ({ atIteration, value, revertToBase: false, bypassed: false });
    const seed = Number.isInteger(sb.seed) ? sb.seed : null;
    const noteLines = [String(sb.note || "").trim(), ...scenes.map((sc, i) => `${i + 1}. ${String(sc.title || "").trim() || `Scene ${i + 1}`}`)];
    return {
        name: String(sb.name || "storyboard").slice(0, 60),
        note: noteLines.filter(Boolean).join("\n"),
        batch_count: scenes.length,
        chain_image: false,
        t2i_mode: true,
        save_index_on_run: true,
        source_image: null,
        workflow_filename: null,
        columns: {
            checkpoint: [row(1, "")],
            lora: [row(1, { name: "", strengthModel: 1.0, strengthClip: 1.0, nodeBypass: false, applyToPrompt: false })],
            vae: [row(1, "")],
            prompt: scenes.map((sc, i) => row(i + 1, {
                positive: String(sc.positive || "").trim(),
                negative: String(sc.negative ?? sb.negative ?? "").trim(),
                styleApplied: false,
                styleName: "",
            })),
            ksampler: [row(1, { steps: null, cfg: null, sampler_name: "", scheduler: "", denoise: null, seed })],
        },
        results: { images: [] },
    };
}

function _appendLabPlanActions(container, sb) {
    const row = document.createElement("div");
    row.className = "wfm-ai-chat-msg-actions";
    const openBtn = document.createElement("button");
    openBtn.className = "wfm-btn wfm-btn-sm wfm-btn-primary";
    openBtn.textContent = t("aiChatOpenInLab", sb.scenes.length);
    openBtn.title = t("aiChatOpenInLabTip");
    openBtn.addEventListener("click", () => {
        openLabPlanData(_storyboardToLabPlan(sb));
        showToast(t("aiChatLabPlanOpened"), "success");
    });
    const copyBtn = document.createElement("button");
    copyBtn.className = "wfm-btn wfm-btn-sm";
    copyBtn.textContent = t("aiChatCopyLabPlan");
    copyBtn.addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(JSON.stringify(_storyboardToLabPlan(sb), null, 2));
            showToast(t("aiChatPromptCopied"), "success");
        } catch (e) {
            showToast(t("errorWithMsg", e.message), "error");
        }
    });
    row.append(openBtn, copyBtn);
    container.appendChild(row);
}

// ============================================
// Skill output auto-check (metadata.output)
// ============================================

// SVGを検証し、問題点（英語、LLMへのフィードバック用）の配列を返す。空配列なら合格。
function _validateSvg(svgCode) {
    if (!svgCode) return [];
    const problems = [];
    const doc = new DOMParser().parseFromString(svgCode, "image/svg+xml");
    const err = doc.querySelector("parsererror");
    if (err) {
        const detail = (err.textContent || "").replace(/\s+/g, " ").trim().slice(0, 300);
        return [`The SVG is not well-formed XML: ${detail}`];
    }
    const root = doc.documentElement;
    if (!root || root.localName !== "svg") return ["The root element must be <svg>."];
    if (!root.getAttribute("viewBox")) problems.push("The <svg> element has no viewBox attribute.");
    if (root.namespaceURI !== "http://www.w3.org/2000/svg") problems.push('The <svg> element is missing xmlns="http://www.w3.org/2000/svg".');
    const forbidden = new Set();
    for (const el of [root, ...root.querySelectorAll("*")]) {
        const name = el.localName.toLowerCase();
        if (name === "script" || name === "foreignobject") forbidden.add(`<${el.localName}>`);
        for (const attr of el.attributes) {
            const an = attr.name.toLowerCase();
            if (an.startsWith("on")) forbidden.add(`${attr.name} attribute`);
            if ((an === "href" || an === "xlink:href") && /^\s*(https?:|javascript:|data:)/i.test(attr.value)) {
                forbidden.add(`external ${attr.name}`);
            }
        }
    }
    if (forbidden.size) problems.push(`Remove forbidden content: ${[...forbidden].join(", ")}.`);
    const drawables = root.querySelectorAll("path,circle,ellipse,rect,polygon,polyline,line,text,use");
    if (drawables.length === 0) problems.push("The SVG contains no visible shapes.");
    return problems;
}

// スキルの metadata.output に応じて応答を検証する。問題が無ければ空配列。
// 「成果物を出そうとして壊れている」場合だけを問題とする。成果物が全く無い応答
// （説明だけ頼まれた・確認の質問をしている等）はユーザーの意図を優先して再依頼しない。
function _checkSkillOutput(outputType, content) {
    const text = content || "";
    if (outputType === "svg") {
        const svgCode = _extractSvgCode(text);
        if (!svgCode) {
            return /<svg[\s>]/i.test(text)
                ? ["The <svg> element is not closed. Output one complete <svg>...</svg> element inside a ```svg code block."]
                : [];
        }
        return _validateSvg(svgCode);
    }
    if (outputType === "prompt") {
        const block = _extractPromptBlock(text);
        if (!block) {
            // ```prompt フェンスを付け忘れて "positive:" 行だけ書いた場合（小型モデルで多い）
            return /^[\s*_#>-]*positive(\s+prompt)?[\s*_]*:/im.test(text)
                ? ["The prompt is not inside a fenced block. Put the 'positive:' and 'negative:' lines inside a code block labeled prompt (```prompt ... ```)."]
                : [];
        }
        if (!block.positive) return ["The ```prompt block has an empty 'positive:' line."];
    }
    if (outputType === "labplan") {
        const block = _extractLabPlanBlock(text);
        if (!block) return [];
        if (block.error) return [block.error];
        return _validateStoryboard(block.data);
    }
    return [];
}

function _autoCheckFeedback(problems, outputType) {
    const what = outputType === "svg" ? "the complete corrected SVG in a ```svg block"
        : outputType === "labplan" ? "the complete corrected JSON in a ```labplan block"
        : "the complete corrected ```prompt block";
    return `[Workflow Studio auto-check] Your last answer has these problems:\n- ${problems.join("\n- ")}\nReply with ${what}. Do not apologize or explain at length.`;
}

// ============================================
// Workflow context (metadata.context: [workflow])
// ============================================

// ユーザーの発言が「今のプロンプト」に触れているか（そのときだけ現在のプロンプト文を文脈に入れる）
const CURRENT_PROMPT_RE = /(今の|現在の|いまの|既存の|このワークフローの|入って(い)?る)\s*(ポジティブ|ネガティブ)?\s*プロンプト|プロンプトを(改善|直|修正|書き直|手直|整え|翻訳|短く|長く)|(current|existing|loaded)\s+(positive\s+|negative\s+)?prompt|(improve|fix|rewrite|edit|refine)\s+(the|my|this)\s+(positive\s+|negative\s+)?prompt|当前.{0,4}提示词|现有.{0,4}提示词|改进.{0,4}提示词/i;

function _mentionsCurrentPrompt(text) {
    return CURRENT_PROMPT_RE.test(String(text || ""));
}

// モデルのバッジ（Models タブ）を引く関数を返す。取れなければファイル名だけで判定する
async function _modelBadges() {
    let all = {};
    try {
        const res = await fetch("/api/wfm/models/metadata");
        if (res.ok) all = await res.json();
    } catch { /* 無視 */ }
    return (name) => (all[name] || all[name.replace(/\\/g, "/")])?.badges;
}

// GenerateUIで読み込み中のワークフローを短い英語の要約にする（system promptへ注入）。
// 送信のたびに作り直す（ワークフローは会話中に差し替わり得るため）。
// includePrompts: 現在のプロンプト文も入れるか（スキルの context: [current-prompt]、または発言が今のプロンプトに触れたとき）
async function _buildWorkflowContext({ includePrompts = false } = {}) {
    // オフにした機能のモデルは、使うモデルと取り違えないよう外しておく
    const wf = comfyUI.currentWorkflow && (pruneUnusedSwitchBranches(comfyUI.currentWorkflow) || comfyUI.currentWorkflow);
    const an = comfyUI.currentAnalysis;
    if (!wf || !an) {
        return "## Current workflow context\nNo workflow is loaded in GenerateUI. If the target model matters, ask the user or assume a NATURAL-language model.";
    }
    const modelKeys = ["ckpt_name", "unet_name", "model_name", "clip_name", "clip_name1", "clip_name2", "clip_name3", "clip_name4", "vae_name", "lora_name"];
    const models = new Set();
    const loaderTypes = new Set();
    for (const node of Object.values(wf)) {
        if (!node?.class_type) continue;
        const inputs = node.inputs || {};
        let isLoader = false;
        for (const k of modelKeys) {
            if (typeof inputs[k] === "string" && inputs[k] && inputs[k] !== "None") {
                models.add(`${k}=${inputs[k]}`);
                isLoader = true;
            }
        }
        if (isLoader || /Loader|TextEncode|CLIP/i.test(node.class_type)) loaderTypes.add(node.class_type);
    }
    const lines = ["## Current workflow context (auto-generated by Workflow Studio)"];
    const styleLine = describePromptStyle(wf, await _modelBadges());
    if (styleLine) lines.push(styleLine);
    if (models.size) lines.push(`- Model files: ${[...models].slice(0, 12).join("; ")}`);
    if (loaderTypes.size) lines.push(`- Loader / text-encoder node types: ${[...loaderTypes].slice(0, 12).join(", ")}`);
    const prompts = (an.prompt_nodes || []).slice(0, 4);
    if (prompts.length) {
        lines.push(`- Prompt nodes: ${prompts.map((p) => `${p.type} (${p.role || "unknown"})`).join(", ")}`);
        // 今入っているプロンプト文は includePrompts のときだけ渡す。「参考情報なので写さない」と
        // 明記しても小型モデルは新しいプロンプト（特にネガティブ）へ混ぜ込んだため（2026-11-11 実測:
        // 注意書きの有無にかかわらず 6/6 回で "pink wear" が混入）、既定では文自体を渡さない。
        const pos = prompts.find((p) => p.role === "positive" && p.text);
        const neg = prompts.find((p) => p.role === "negative" && p.text);
        if (includePrompts && (pos || neg)) {
            lines.push("- Prompts currently typed into the workflow (the user is asking about these):");
            if (pos) lines.push(`  - current positive: "${String(pos.text).replace(/\s+/g, " ").slice(0, 400)}"`);
            if (neg) lines.push(`  - current negative: "${String(neg.text).replace(/\s+/g, " ").slice(0, 200)}"`);
        }
    }
    const s = an.sampler_nodes?.[0];
    if (s) {
        const parts = [];
        if (s.steps != null) parts.push(`steps ${s.steps}`);
        if (s.cfg != null) parts.push(`CFG ${s.cfg}`);
        if (s.sampler_name) parts.push(`sampler ${s.sampler_name}`);
        if (parts.length) lines.push(`- Sampler: ${parts.join(", ")}`);
    }
    const l = an.latent_nodes?.[0];
    if (l && l.width && l.height) lines.push(`- Resolution: ${l.width}x${l.height}`);
    if (an.load_image_nodes?.length) lines.push(`- Has ${an.load_image_nodes.length} LoadImage input(s) (image-to-image / edit workflow).`);
    return lines.join("\n");
}

// ============================================
// Chat session + image check / refine loop
// ============================================

// initChatTab と、吹き出し内のボタン（プロンプト生成・画像チェックの修正）で共有する会話状態
const _chat = {
    history: [],        // {role, content, images?} — callChat に送る会話履歴
    log: [],            // 画面の吹き出しの記録（保存した会話を開いたとき、ここから描き直す）
    session: newSession(), // 保存先（chat-store.js）。id が空なら未保存の新しい会話
    savedAt: "",        // 最後に保存したときの長さ。変わっていなければ保存しない
    saving: Promise.resolve(), // 保存・削除を1つずつ順に行うための列
    lastRequest: "",    // 直近にユーザーが入力した依頼文（チェックリスト作成に使う）
    messagesEl: null,
    statusEl: null,
    sendBtn: null,
    openedWorkflow: null, // open_workflow で読み込んだワークフロー（comfyUI.currentWorkflow と同じ物の間だけ有効）
    cancelConfirm: null,  // 確認カードの表示中だけ入る取り消し関数（会話の切り替え用）
    generating: false,    // チャットからの画像生成中（停止を押しても生成は続くことを伝える）
    abort: null,        // 応答待ち・ツール実行中の AbortController（停止ボタンと会話の切り替えが使う）
    busy: 0,            // 実行中の処理数（送信・修正ループ）。0 になるまで送信ボタンを無効にする
};

// 送信ボタンを無効にしたまま fn を実行する（ボタン起点の修正ループと通常送信の重なりを防ぐ）
async function _withChatBusy(fn) {
    _chat.busy++;
    if (_chat.sendBtn) _chat.sendBtn.disabled = true;
    try {
        return await fn();
    } finally {
        _chat.busy = Math.max(0, _chat.busy - 1);
        if (_chat.sendBtn) _chat.sendBtn.disabled = _chat.busy > 0;
        _persistChat();
    }
}

// ---- 会話の保存（ComfyUI 側）と切り替え ----

const CURRENT_CHAT_KEY = "wfm_ai_chat_current"; // このブラウザで最後に開いていた会話の id

const _chatLengths = () => `${_chat.history.length}/${_chat.log.length}`;

function _rememberChat(id) {
    try { localStorage.setItem(CURRENT_CHAT_KEY, id); } catch { /* 次回に自動で開かないだけ */ }
}

// 処理が終わるたびに呼ぶ。途中（返答待ち）の状態は保存しない
function _persistChat() {
    if (_chat.busy > 0 || !_chat.log.length || _chat.savedAt === _chatLengths()) return;
    const { session } = _chat;
    const stamp = _chatLengths();
    const firstText = _chat.log.find((e) => e.type === "msg" && e.role === "user")?.content || "";
    const packing = packChat(_chat); // この時点の内容を写しておく
    _chat.savedAt = stamp;
    _chat.saving = _chat.saving.then(async () => {
        try {
            await saveChat(session, firstText, await packing);
            if (session === _chat.session) _rememberChat(session.id);
        } catch (e) {
            if (session === _chat.session) _chat.savedAt = "";
            showToast(t("aiChatSaveFailed", e.message), "error");
        }
        await _refreshChatList();
    });
}

async function _refreshChatList() {
    const sel = document.getElementById("wfm-ai-chat-list");
    if (!sel) return;
    let chats = [];
    try { chats = await listChats(); } catch { /* 古いサーバーのまま（再起動前）など。新しい会話だけ出す */ }
    sel.innerHTML = "";
    sel.add(new Option(t("aiChatNew"), ""));
    for (const c of chats) {
        const when = new Date(c.updated_at).toLocaleString(getLang(), { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });
        sel.add(new Option(`${c.title || t("aiChatUntitled")} — ${when}`, c.id));
    }
    _syncChatList();
}

function _syncChatList() {
    const sel = document.getElementById("wfm-ai-chat-list");
    if (sel) sel.value = _chat.session.id;
    const del = document.getElementById("wfm-ai-chat-delete-btn");
    if (del) del.disabled = !_chat.session.id;
}

// 表示中の会話を離れてよいか。返答待ちは中止する。止められない処理（画像生成・チェック）の間は待ってもらう
function _leaveChat() {
    if (_chat.busy > 0 && !_chat.abort) {
        showToast(t("aiChatBusy"), "error");
        return false;
    }
    _chat.abort?.abort("clear");
    _chat.cancelConfirm?.();
    return true;
}

function _showChat({ session, history, log, lastRequest }) {
    _chat.session = session;
    _chat.openedWorkflow = null;
    _chat.lastRequest = lastRequest;
    _chat.history.splice(0, Infinity, ...history);
    _chat.log.length = 0;
    _chat.messagesEl.innerHTML = "";
    _setChatStatus("");
    for (const e of log) {
        if (e.type === "tool") _appendToolRow(e);
        else if (e.type === "check") _appendCheckCard(e.result, e);
        else appendChatBubble(_chat.messagesEl, e.role, e.content, { imageUrls: e.imageUrls, image: e.image });
    }
    _chat.savedAt = _chatLengths();
    _rememberChat(session.id);
    _syncChatList();
}

let _openRequest = 0; // 読み込み中に別の会話を選んだら、後から選んだほうだけを開く

function _startNewChat() {
    _openRequest++;
    if (_leaveChat()) _showChat({ session: newSession(), history: [], log: [], lastRequest: "" });
    else _syncChatList();
}

// onlyIfEmpty: 起動時の復元。読み込み中に新しい会話を始めていたら、そちらを優先する
async function _openChat(id, { onlyIfEmpty = false } = {}) {
    const request = ++_openRequest;
    try {
        await _chat.saving;
        const chat = await loadChat(id);
        if (request !== _openRequest) return;
        if (onlyIfEmpty ? !_chat.log.length && !_chat.busy : _leaveChat()) _showChat(chat);
    } catch (e) {
        if (e.status === 404) {
            if (onlyIfEmpty) _rememberChat("");
            await _refreshChatList();
        }
        if (!onlyIfEmpty) showToast(t("aiChatLoadFailed", e.message), "error");
    }
    _syncChatList();
}

async function _deleteCurrentChat() {
    const { session } = _chat;
    if (!session.id || !confirm(t("aiChatDeleteConfirm")) || !_leaveChat()) return;
    _showChat({ session: newSession(), history: [], log: [], lastRequest: "" });
    _chat.saving = _chat.saving.then(async () => {
        try {
            await deleteChat(session.id);
        } catch (e) {
            showToast(t("aiChatDeleteFailed", e.message), "error");
        }
        await _refreshChatList();
    });
}

function _initChatSessions() {
    document.getElementById("wfm-ai-chat-list")?.addEventListener("change", (e) => {
        if (e.target.value) _openChat(e.target.value);
        else _startNewChat();
    });
    document.getElementById("wfm-ai-chat-new-btn")?.addEventListener("click", () => {
        _startNewChat();
        document.getElementById("wfm-ai-chat-input")?.focus();
    });
    document.getElementById("wfm-ai-chat-delete-btn")?.addEventListener("click", _deleteCurrentChat);
    _refreshChatList();
    const last = localStorage.getItem(CURRENT_CHAT_KEY);
    if (last) _openChat(last, { onlyIfEmpty: true });
    // タブを開くまでは高さが無くスクロールできないので、最初に開いたときに最新の発言まで送る
    document.querySelector('.wfm-tab[data-tab="ai"]')?.addEventListener("click", () => {
        _chat.messagesEl.scrollTop = _chat.messagesEl.scrollHeight;
    }, { once: true });
}

function _setChatStatus(text, kind = "working") {
    if (!_chat.statusEl) return;
    _chat.statusEl.textContent = text || "";
    _chat.statusEl.className = text ? `wfm-ai-trans-status wfm-ai-status-${kind}` : "wfm-ai-trans-status";
}

function _isImageCheckEnabled() {
    return !!loadAiSettings().chatCheckEnabled;
}

// 選択中スキル・バックエンド設定を反映した callChat 呼び出しの準備
// studio: true なら WFS ツールの定義と使い方の規則を加える（通常送信だけ。修正ループはツールを渡さない）
async function _prepareChatCall({ studio = false, canGenerate = false } = {}) {
    const settings = loadAiSettings();
    const { backend = "ollama", backendUrl, model } = settings;
    const url = backendUrl || getAiBackendDefaultUrl(backend);
    if (!isValidBackendUrl(url)) throw new Error(t("aiToastInvalidUrl"));
    if (!model) throw new Error(t("aiToastNoModel"));

    const skill = await _getActiveSkill();
    const meta = skill?.meta || {};
    const chatSettings = { ...settings };
    if (typeof meta.temperature === "number") chatSettings.temperature = meta.temperature;
    if (typeof meta.think === "boolean") chatSettings.thinkingMode = meta.think;

    let systemPrompt = skill?.prompt || "";
    const contexts = Array.isArray(meta.context) ? meta.context : [];
    // workflow: 要約（モデル系統の判別用） / workflow-detail: 全ノードと検査結果（診断用） / logs: 実行エラーとログ
    if (contexts.includes("workflow-detail")) systemPrompt += `\n\n${await buildWorkflowDetailContext()}`;
    else if (contexts.includes("workflow") || contexts.includes("current-prompt")) {
        const includePrompts = contexts.includes("current-prompt") || _mentionsCurrentPrompt(_chat.lastRequest);
        systemPrompt += `\n\n${await _buildWorkflowContext({ includePrompts })}`;
    }
    if (contexts.includes("logs")) systemPrompt += `\n\n${await buildLogsContext()}`;
    // フォルダ形式スキル: 参照ファイルは一覧だけを伝え、中身は必要なときにツールで読ませる（progressive disclosure）
    const skillTools = skill?.folder && skill.resources.length ? _readSkillFileTool(skill.resources) : [];
    if (skillTools.length) {
        systemPrompt += `\n\n## Skill reference files\nThis skill comes with these files. When the instructions point to one, or you need its details, call the read_skill_file tool with its path instead of guessing its content:\n${skill.resources.map((r) => `- ${r}`).join("\n")}`;
    }
    let studioTools = [];
    if (studio) {
        try {
            studioTools = selectStudioTools([...await loadStudioTools(), OPEN_WORKFLOW_TOOL], meta.tools);
        } catch (e) {
            appendChatBubble(_chat.messagesEl, "notice", t("aiChatToolsLoadFailed", e.message));
        }
        if (studioTools.length) systemPrompt += `\n\n${buildToolRules(studioTools.map((d) => d.name), { canGenerate, language: detectLanguage(_chat.lastRequest, getLang()) })}`;
    }
    // 会話の途中でSVGのスキルから切り替えると、前のSVGの続きを書くモデルがある。
    // 注意書きでは直らず、コードだけ外しても Features / Parts の行をまねる（ornith-1.5:9b で8回中2回）。
    // 別の形式を出すスキルには、SVGの返答を丸ごと短い印に置き換えて送る（8回とも直った。保存する履歴は変えない）
    const dropSvg = typeof meta.output === "string" && meta.output.toLowerCase() !== "svg";
    const history = () => (dropSvg
        ? _chat.history.map((m) => (m.role === "assistant" && /<svg[\s>]|```svg/i.test(m.content || "")
            ? { ...m, content: "(SVG drawing)" }
            : m))
        : _chat.history);
    const buildMessages = () => systemPrompt.trim()
        ? [{ role: "system", content: systemPrompt.trim() }, ...history()]
        : _chat.history;

    // スキルを使わない単発呼び出し（チェックリスト作成用）
    const rawChat = async (messages, extra = {}) => {
        const reply = await callChat(url, backend, model, messages, undefined, { ...settings, ...extra });
        return reply.content || "";
    };
    return { url, backend, model, settings, chatSettings, meta, buildMessages, rawChat, skill, skillTools, studioTools };
}

function _readSkillFileTool(resources) {
    return [{
        type: "function",
        function: {
            name: "read_skill_file",
            description: "Read one reference file that belongs to the active skill. Use it when the skill instructions refer to a file or you need details from it.",
            parameters: {
                type: "object",
                properties: {
                    path: { type: "string", enum: resources.slice(0, 50), description: "Relative path of the file, exactly as listed." },
                },
                required: ["path"],
            },
        },
    }];
}

const MAX_SKILL_FILE_READS = 3;
const MAX_TOOL_RESULT_CHARS = 12000;

async function _readSkillFile(skill, args) {
    const path = String(args.path || "");
    try {
        const res = await fetch(`/api/wfm/skills/resource?skill=${encodeURIComponent(skill.folder)}&path=${encodeURIComponent(path)}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
        appendChatBubble(_chat.messagesEl, "notice", t("aiChatSkillFileRead", path));
        return { ok: true, text: String(data.content || "").slice(0, MAX_TOOL_RESULT_CHARS) };
    } catch (e) {
        return { ok: false, text: `Error: could not read "${path}": ${e.message}` };
    }
}

// ツールの表示名（訳が無ければ内部名のまま）
function _toolLabel(name) {
    const key = `aiToolName_${name}`;
    const label = t(key);
    return label === key ? name : label;
}

// 実行した WFS ツールを折りたたみの1行で会話に出す。結果は外部由来の文字列を含むので必ず textContent で入れる
function _appendToolRow({ name, args, ok, text, count, declined }) {
    _chat.log.push({ type: "tool", name, args, ok, text, count, declined });
    const box = document.createElement("details");
    box.className = `wfm-ai-chat-msg wfm-ai-chat-msg-tool${ok || declined ? "" : " is-error"}`;
    const summary = document.createElement("summary");
    const note = declined ? t("aiChatToolDeclined") : !ok ? t("aiChatToolFailed") : count != null ? t("aiChatToolCount", count) : t("aiChatToolDone");
    summary.textContent = `🔧 ${_toolLabel(name)} — ${note}`;
    summary.title = name;
    box.appendChild(summary);
    for (const [label, value] of [[t("aiChatToolArgs"), JSON.stringify(args ?? {}, null, 1)], [t("aiChatToolResult"), text]]) {
        const head = document.createElement("div");
        head.className = "wfm-ai-chat-tool-label";
        head.textContent = label;
        const pre = document.createElement("pre");
        pre.textContent = value;
        box.append(head, pre);
    }
    _chat.messagesEl.appendChild(box);
    _chat.messagesEl.scrollTop = _chat.messagesEl.scrollHeight;
}

// ツール付きの問い合わせ。引数の JSON が壊れて届いたときは1回だけやり直す
async function _askWithTools(call, tools) {
    const ask = () => callChat(call.url, call.backend, call.model, call.buildMessages(), tools, call.chatSettings);
    const toolError = (message) => Object.assign(new Error(message), { isToolError: true }); // 接続エラーと区別して表示する
    const broken = (e) => /invalid tool call arguments/i.test(e.message);
    try {
        return await ask();
    } catch (e) {
        if (tools && /does not support tools/i.test(e.message)) throw toolError(t("aiChatToolsUnsupported", call.model));
        if (!tools || !broken(e)) throw e;
    }
    try {
        return await ask();
    } catch (e) {
        if (!broken(e)) throw e;
        throw toolError(t(parseInt(call.settings.maxTokens, 10) > 0 ? "aiChatToolArgsBrokenMax" : "aiChatToolArgsBroken"));
    }
}

// open_workflow ツール: 保存済みワークフローを GenerateUI に読み込む。開いているものがあれば必ず確認する。
// state.openBlocked は、この送信で最後に頼まれたワークフローを開けていない間 true（別のもので生成させない）
async function _openWorkflowTool(args, signal, state) {
    const filename = String(args.filename || "").trim();
    state.openBlocked = true;
    state.declined = false;
    const current = comfyUI.currentWorkflow ? _currentWorkflowName() : "";
    if (current && current === filename) {
        state.openBlocked = false;
        _chat.openedWorkflow = comfyUI.currentWorkflow;
        return { ok: true, text: `"${filename}" is already open, including any unsaved edits. It was not reloaded.\n${_buildWorkflowContext()}` };
    }
    const res = await fetch(`/api/wfm/workflows/raw?filename=${encodeURIComponent(filename)}`, { signal });
    if (!res.ok) {
        return { ok: false, text: `Could not read "${filename}" (HTTP ${res.status}). Use list_workflows to get the exact filename.` };
    }
    const workflow = await res.json();
    const format = comfyWorkflow.detectFormat(workflow, filename);
    if (format !== "ui" && format !== "api") {
        return { ok: false, text: `"${filename}" cannot be opened in GenerateUI (format: ${format}).` };
    }
    if (comfyUI.currentWorkflow) {
        const accepted = await _confirmInChat(t("aiChatConfirmOpen", filename, current || "?"), t("aiChatConfirmOpenBtn"), signal);
        signal.throwIfAborted();
        state.declined = !accepted;
        if (!accepted) return { ok: false, declined: true, text: `The user declined to open "${filename}". Nothing was changed. Do not try again; ask what they want instead.` };
    }
    if (!await loadWorkflowIntoEditor(workflow, filename)) return { ok: false, text: `"${filename}" could not be opened.` };
    state.openBlocked = false;
    _chat.openedWorkflow = comfyUI.currentWorkflow;
    const missing = format === "ui" ? [...new Set(comfyWorkflow.getLastModelSubstitutions().map((s) => `${s.original} -> ${s.replaced}`))] : [];
    const warning = missing.length ? `\nWarning: model files not installed, replaced with unrelated ones (missing -> replacement): ${missing.join(", ")}. Tell the user.` : "";
    return { ok: true, text: `Opened "${filename}" in GenerateUI.${warning}\n${_buildWorkflowContext()}` };
}

// 生成したファイルの場所。output のものは get_image_metadata にそのまま渡せる絶対パスにする
async function _generatedFilePaths(images) {
    let dir = "";
    try {
        const res = await fetch("/api/wfm/settings/output-dir");
        if (res.ok) dir = ((await res.json()).current || "").replace(/\\/g, "/").replace(/\/$/, "");
    } catch { /* 分からなければファイル名だけ返す */ }
    return images.map((i) => [i.type === "output" ? dir : "", i.subfolder, i.filename].filter(Boolean).join("/"));
}

// generate_image ツール（WFSツールがオンのとき）: 生成して結果を LLM に返す。
// 画像チェックは会話履歴に書き込むので、往復が終わってから行う（state.pendingCheck）
async function _generateImageTool(args, signal, state) {
    if (state.openBlocked) return { ok: false, declined: state.declined, text: "Not generated: the requested workflow was not opened. Tell the user and ask how to go on." };
    if (!args.prompt) return { ok: false, text: "Not generated: prompt is required." };
    if (comfyUI.generating) return { ok: false, text: "Not generated: another generation is still running in GenerateUI." };
    const ctx = { prompt: args.prompt, negative: args.negative_prompt, params: args, confirmPaid: true, fitAspect: true };
    try {
        const { imageUrls, images, workflowName, aspectIgnored } = await _generateAndShow({ ...ctx, signal });
        state.generated = true;
        state.pendingCheck = { ...ctx, imageUrls };
        const result = { status: "generated and shown to the user", workflow: workflowName, files: await _generatedFilePaths(images) };
        if (aspectIgnored) result.note = "aspect_ratio could not be applied; the workflow's own size was used.";
        return { ok: true, text: JSON.stringify(result), count: images.length };
    } catch (e) {
        if (_isDeclined(e)) return { ok: false, declined: true, text: "The user declined to run this workflow because it may cost money. Nothing was generated. Do not try again." };
        throw e;
    }
}

// 画像を生成してチャットに表示する。ctx は _generateWithCheck と同じ
async function _generateAndShow(ctx) {
    _setChatStatus(t("aiStatusGeneratingImage"));
    _chat.generating = true;
    let result;
    try {
        result = await generateImageFromChat(ctx.prompt, ctx.negative, ctx.params || {}, ctx);
    } finally {
        _chat.generating = false;
        _setChatStatus("");
    }
    if (ctx.signal?.reason === "clear") ctx.signal.throwIfAborted(); // 切り替えた後の会話には出さない
    appendChatBubble(_chat.messagesEl, "assistant", "", { imageUrls: result.imageUrls });
    return result;
}

// 画像を生成してチャットに表示し、チェックが有効なら判定まで行う。
// ctx: { prompt, negative, params, round?, items?, confirmPaid?, fitAspect? }（items はラウンド間で使い回すチェックリスト）
async function _generateWithCheck(ctx) {
    const { imageUrls } = await _generateAndShow(ctx);
    if (_isImageCheckEnabled() && imageUrls?.length) {
        await _runImageCheck({ ...ctx, imageUrl: imageUrls[0] });
    }
    return imageUrls;
}

// 保存した会話から描き直すときは actions が無いので、「直して再生成」ボタンは出ない
function _appendCheckCard(result, { model, round = 0, actions = [] }) {
    _chat.log.push({ type: "check", result, model, round });
    const wrap = document.createElement("div");
    wrap.className = "wfm-ai-chat-msg wfm-ai-chat-msg-assistant wfm-ai-chat-msg-check";
    wrap.appendChild(renderCheckCard(result, { model, round, actions }));
    _chat.messagesEl.appendChild(wrap);
    _chat.messagesEl.scrollTop = _chat.messagesEl.scrollHeight;
}

// 生成画像を判定モデルでチェックし、結果カードを表示する。
// 未達項目があれば「直して再生成」ボタン（自動ラウンドが残っていれば自動実行）。
async function _runImageCheck(ctx) {
    const round = ctx.round || 0;
    const cfg = getJudgeConfig(loadAiSettings());
    try {
        _setChatStatus(t("aiStatusChecking"));
        let items = ctx.items;
        if (!items?.length) {
            const call = await _prepareChatCall();
            items = await buildChecklist(call.rawChat, _chat.lastRequest, ctx.prompt);
        }
        const base64 = await imageUrlToJpegBase64(ctx.imageUrl);
        const result = await judgeImage(base64, items, cfg);
        _setChatStatus("");
        const failed = failedItems(result);
        const next = { ...ctx, items };
        const autoLeft = round < cfg.autoRounds;
        const actions = failed.length && !autoLeft ? [{
            label: t("aiChatCheckRefineBtn"),
            primary: true,
            onClick: async (btn) => {
                btn.disabled = true;
                await _withChatBusy(() => _refineAndRegenerate(next, result, round + 1));
            },
        }] : [];
        _appendCheckCard(result, { model: cfg.model, round, actions });
        if (failed.length && autoLeft) {
            await _refineAndRegenerate(next, result, round + 1);
        } else if (failed.length && cfg.autoRounds > 0 && round >= cfg.autoRounds) {
            appendChatBubble(_chat.messagesEl, "notice", t("aiChatCheckAutoLimit", cfg.autoRounds));
        }
    } catch (e) {
        _setChatStatus("");
        appendChatBubble(_chat.messagesEl, "notice", t("aiChatCheckError", e.message));
    }
}

function _describeCheck(result) {
    // p は「条件を満たす確率」（expect: no の項目は反転済み）。取り違え確認の項目はその旨を書く
    const line = (it) => it.expect === "no"
        ? `- The answer to "${it.question}" must be NO (requirement met: ${Math.round(it.p * 100)}%)`
        : `- ${it.question} (requirement met: ${Math.round(it.p * 100)}%)`;
    const failed = result.items.filter((it) => it.status === "fail");
    const unsure = result.items.filter((it) => it.status === "uncertain");
    const passed = result.items.filter((it) => it.status === "pass");
    const parts = [];
    if (failed.length) parts.push(`NOT met:\n${failed.map(line).join("\n")}`);
    if (unsure.length) parts.push(`Unclear:\n${unsure.map(line).join("\n")}`);
    if (passed.length) parts.push(`Met (keep these):\n${passed.map(line).join("\n")}`);
    return parts.join("\n");
}

// 未達項目をチャットモデルに伝えてプロンプトを書き直させ、再生成→再チェックする
async function _refineAndRegenerate(ctx, result, round) {
    try {
        const call = await _prepareChatCall();
        const labels = failedItems(result).map((it) => it.label).join(" / ");
        appendChatBubble(_chat.messagesEl, "notice", t("aiChatCheckRefining", labels));
        const feedback = `[Workflow Studio image check] An image-judging model checked the image generated from the current prompt.\n${_describeCheck(result)}\n\nCurrent prompt:\npositive: ${ctx.prompt}\nnegative: ${ctx.negative || ""}\n\nRewrite the prompt so every item that is not met becomes clearly visible (state it explicitly and early, be specific about color, count and position) while keeping the met items. Output the complete new prompt in a \`\`\`prompt block with a positive: line and a negative: line.`;
        _chat.history.push({ role: "user", content: feedback });
        _setChatStatus(t("aiStatusAutoFixing"));
        const reply = await callChat(call.url, call.backend, call.model, call.buildMessages(), undefined, call.chatSettings);
        _setChatStatus("");
        _chat.history.push({ role: "assistant", content: reply.content || "" });
        appendChatBubble(_chat.messagesEl, "assistant", reply.content || "");
        const block = _extractPromptBlock(reply.content);
        if (!block?.positive) {
            appendChatBubble(_chat.messagesEl, "notice", t("aiChatCheckNoPrompt"));
            return;
        }
        await _generateWithCheck({
            ...ctx,
            prompt: block.positive,
            negative: block.negative ?? ctx.negative,
            round,
        });
    } catch (e) {
        _setChatStatus("");
        appendChatBubble(_chat.messagesEl, "notice", _isDeclined(e) ? e.message : t("aiChatCheckError", e.message));
    }
}

// SVG をレンダリングして判定モデルで「部位が見えるか・依頼の対象に見えるか」をチェックする
async function _runSvgCheck(svgCode, replyText, round = 0) {
    const cfg = getJudgeConfig(loadAiSettings());
    const items = svgChecklist(parseSvgParts(replyText), _chat.lastRequest, parseSvgFeatures(replyText));
    if (!items.length) return;
    try {
        _setChatStatus(t("aiStatusChecking"));
        const base64 = await svgToJpegBase64(svgCode);
        const result = await judgeImage(base64, items, cfg, { withQuality: false });
        _setChatStatus("");
        const failed = failedItems(result);
        const autoLeft = round < cfg.autoRounds;
        const actions = failed.length && !autoLeft ? [{
            label: t("aiChatCheckSvgRefineBtn"),
            primary: true,
            onClick: async (btn) => {
                btn.disabled = true;
                await _withChatBusy(() => _refineSvg(result, round + 1));
            },
        }] : [];
        _appendCheckCard(result, { model: cfg.model, round, actions });
        if (failed.length && autoLeft) await _refineSvg(result, round + 1);
        else if (failed.length && cfg.autoRounds > 0 && round >= cfg.autoRounds) {
            appendChatBubble(_chat.messagesEl, "notice", t("aiChatCheckAutoLimit", cfg.autoRounds));
        }
    } catch (e) {
        _setChatStatus("");
        appendChatBubble(_chat.messagesEl, "notice", t("aiChatCheckError", e.message));
    }
}

async function _refineSvg(result, round) {
    try {
        const call = await _prepareChatCall();
        const labels = failedItems(result).map((it) => it.label).join(" / ");
        appendChatBubble(_chat.messagesEl, "notice", t("aiChatCheckRefining", labels));
        const feedback = `[Workflow Studio visual check] Your SVG was rendered and checked by an image-judging model.\n${_describeCheck(result)}\n\nRedraw the SVG so the items that are not met are clearly recognizable (correct shape, size and position relative to the other parts) while keeping what was met. Start with the same short lines as before ("Parts:" and, if you wrote it, "Features:"), then output the complete SVG in a \`\`\`svg block.`;
        _chat.history.push({ role: "user", content: feedback });
        _setChatStatus(t("aiStatusAutoFixing"));
        const reply = await callChat(call.url, call.backend, call.model, call.buildMessages(), undefined, call.chatSettings);
        _setChatStatus("");
        _chat.history.push({ role: "assistant", content: reply.content || "" });
        appendChatBubble(_chat.messagesEl, "assistant", reply.content || "");
        const svgCode = _extractSvgCode(reply.content);
        if (svgCode && _validateSvg(svgCode).length === 0) await _runSvgCheck(svgCode, reply.content, round);
    } catch (e) {
        _setChatStatus("");
        appendChatBubble(_chat.messagesEl, "notice", t("aiChatCheckError", e.message));
    }
}

// ============================================
// AI skills (Chat system prompt library)
// ============================================

async function skillFetchFiles() {
    try {
        const res = await fetch("/api/wfm/skills");
        return res.ok ? await res.json() : [];
    } catch { return []; }
}

async function skillFetchContent(filename) {
    try {
        const res = await fetch(`/api/wfm/skills/content?filename=${encodeURIComponent(filename)}`);
        const data = await res.json();
        return data.content ?? null;
    } catch { return null; }
}

async function skillSaveFile(filename, content) {
    try {
        const res = await fetch("/api/wfm/skills/save", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ filename, content }),
        });
        const data = await res.json();
        return data.status === "ok" ? data.file : null;
    } catch { return null; }
}

async function skillDeleteFile(filename) {
    try {
        await fetch("/api/wfm/skills/delete", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ filename }),
        });
    } catch { /* ignore */ }
}

// system prompt として送る前に frontmatter (---...---) を取り除く
function _stripSkillFrontmatter(content) {
    const m = content.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/);
    return (m ? content.slice(m[0].length) : content).trim();
}

let skillFiles = [];
let skillEditingFilename = null; // null = new file
let _activeSkillCache = null; // { filename, content } キャッシュ（送信毎の再フェッチを避ける）

// 説明は、画面の言語の訳（metadata の description-ja / description-zh）があればそれを出す
function _skillDescription(f) {
    return String(f.metadata?.[`description-${getLang()}`] || f.description || "");
}

function skillRenderList() {
    const list = document.getElementById("wfm-ai-skill-list");
    if (!list) return;
    list.innerHTML = "";

    if (skillFiles.length === 0) {
        list.innerHTML = `<div class="wfm-pm-empty" style="font-size:12px;">${t("aiSkillNoFiles")}</div>`;
        return;
    }

    for (const f of skillFiles) {
        const item = document.createElement("div");
        item.className = "wfm-wc-file-item";
        item.innerHTML = `
            <div class="wfm-wc-file-item-info">
                <span class="wfm-wc-file-name" title="${escapeHtml(_skillDescription(f))}">${escapeHtml(f.name)}</span>
                <span class="wfm-wc-file-ext">${f.folder ? escapeHtml(t("aiSkillFolderBadge", f.resources?.length || 0)) : ".md"}</span>
                ${f.builtin ? `<span class="wfm-ai-skill-badge" title="${escapeHtml(t("aiSkillBuiltinTip"))}">${escapeHtml(t("aiSkillBuiltin"))}</span>` : ""}
            </div>
            <div class="wfm-wc-file-item-actions">
                ${f.update_available ? `<button class="wfm-pm-action-btn wfm-ai-skill-update-btn" title="${escapeHtml(t("aiSkillUpdateTip"))}">&#8635;</button>` : ""}
                <button class="wfm-pm-action-btn wfm-ai-skill-edit-btn" title="Edit">&#9998;</button>
            </div>
        `;
        item.querySelector(".wfm-ai-skill-edit-btn").addEventListener("click", async (e) => {
            e.stopPropagation();
            const content = await skillFetchContent(f.filename);
            skillOpenEditor(f.filename, content ?? "");
        });
        item.querySelector(".wfm-ai-skill-update-btn")?.addEventListener("click", async (e) => {
            e.stopPropagation();
            if (!confirm(t("aiSkillUpdateConfirm", f.name))) return;
            if (await skillRestoreBuiltin(f.filename)) {
                showToast(t("aiSkillUpdated", f.name), "success");
                _activeSkillCache = null;
                await skillRefreshFiles();
            } else {
                showToast(t("saveFailed"), "error");
            }
        });
        list.appendChild(item);
    }
}

function skillOpenEditor(filename, content) {
    skillEditingFilename = filename || null;

    const editor = document.getElementById("wfm-ai-skill-editor");
    const nameInput = document.getElementById("wfm-ai-skill-editor-filename");
    const contentTA = document.getElementById("wfm-ai-skill-editor-content");
    const deleteBtn = document.getElementById("wfm-ai-skill-editor-delete-btn");

    if (!editor) return;
    nameInput.value = filename || "";
    // フォルダ形式スキル（<folder>/SKILL.md）はファイル名を変えられない
    nameInput.readOnly = !!(filename && filename.includes("/"));
    contentTA.value = content || "";
    deleteBtn.style.display = filename ? "" : "none";
    editor.style.display = "";
    nameInput.focus();
}

function skillCloseEditor() {
    skillEditingFilename = null;
    const editor = document.getElementById("wfm-ai-skill-editor");
    if (editor) editor.style.display = "none";
}

function skillPopulateSelect() {
    const sel = document.getElementById("wfm-ai-chat-skill-select");
    if (!sel) return;
    const settings = loadAiSettings();
    const wanted = sel.value || settings.activeSkillFilename || "";

    sel.innerHTML = `<option value="">-- ${t("aiSkillNone")} --</option>` +
        skillFiles.map((f) => `<option value="${escapeHtml(f.filename)}" title="${escapeHtml(_skillDescription(f))}">${escapeHtml(f.name)}</option>`).join("");

    sel.value = skillFiles.some((f) => f.filename === wanted) ? wanted : "";
    _activeSkillCache = null;
}

async function skillRefreshFiles() {
    skillFiles = await skillFetchFiles();
    skillRenderList();
    skillPopulateSelect();
}

// 選択中スキルの本文と metadata を取得（system prompt注入用、選択が変わるまでキャッシュ）
// 戻り値: null（スキル未選択）または { prompt, meta }
async function _getActiveSkill() {
    const sel = document.getElementById("wfm-ai-chat-skill-select");
    const filename = sel?.value || "";
    if (!filename) return null;
    if (_activeSkillCache?.filename !== filename) {
        const raw = await skillFetchContent(filename);
        const content = _stripSkillFrontmatter(raw || "");
        _activeSkillCache = { filename, content };
    }
    const entry = skillFiles.find((f) => f.filename === filename) || {};
    return {
        prompt: _activeSkillCache.content,
        meta: entry.metadata || {},
        folder: entry.folder || null,
        resources: Array.isArray(entry.resources) ? entry.resources : [],
    };
}

async function skillRestoreBuiltin(filename) {
    try {
        const res = await fetch("/api/wfm/skills/restore-builtin", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ filename }),
        });
        const data = await res.json();
        return data.status === "ok";
    } catch { return false; }
}

function initSkillManager() {
    const selectEl = document.getElementById("wfm-ai-chat-skill-select");
    const manageBtn = document.getElementById("wfm-ai-chat-skill-manage-btn");
    const panel = document.getElementById("wfm-ai-skill-panel");
    const closeBtn = document.getElementById("wfm-ai-skill-close-btn");
    const newBtn = document.getElementById("wfm-ai-skill-new-btn");
    const saveBtn = document.getElementById("wfm-ai-skill-editor-save-btn");
    const deleteBtn = document.getElementById("wfm-ai-skill-editor-delete-btn");
    const cancelBtn = document.getElementById("wfm-ai-skill-editor-cancel-btn");

    if (!selectEl) return;

    skillRefreshFiles();

    selectEl.addEventListener("change", () => {
        saveAiSettings({ activeSkillFilename: selectEl.value });
        _activeSkillCache = null;
    });

    manageBtn?.addEventListener("click", () => {
        if (!panel) return;
        const show = panel.style.display === "none";
        panel.style.display = show ? "" : "none";
        if (show) skillRefreshFiles();
    });

    closeBtn?.addEventListener("click", () => {
        if (panel) panel.style.display = "none";
    });

    // スキルの取り込み（Agent Skills のフォルダを zip にしたもの、または .md 単体）
    document.getElementById("wfm-ai-skill-import-input")?.addEventListener("change", async (e) => {
        const input = e.target;
        const file = input.files?.[0];
        input.value = "";
        if (!file) return;
        try {
            const form = new FormData();
            form.append("file", file, file.name);
            const res = await fetch("/api/wfm/skills/import", { method: "POST", body: form });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
            const skipped = data.skipped?.length || 0;
            showToast(t("aiSkillImported", data.skill?.name || file.name, skipped), "success");
            await skillRefreshFiles();
        } catch (err) {
            showToast(t("aiSkillImportFailed", err.message), "error");
        }
    });

    newBtn?.addEventListener("click", () => {
        skillOpenEditor(null, "---\nname: \ndescription: \n---\n\n");
    });

    saveBtn?.addEventListener("click", async () => {
        const nameInput = document.getElementById("wfm-ai-skill-editor-filename");
        const contentTA = document.getElementById("wfm-ai-skill-editor-content");
        let filename = (nameInput?.value || "").trim();
        const content = contentTA?.value || "";

        if (!filename) { showToast(t("pleaseEnterFilename"), "error"); return; }
        const isFolderSkill = !!(skillEditingFilename && skillEditingFilename.includes("/") && filename === skillEditingFilename);
        if (!isFolderSkill) {
            if (!/\.md$/i.test(filename)) filename += ".md";
            if (!/^[\w\-. ]+\.md$/i.test(filename)) { showToast(t("invalidPathFormat"), "error"); return; }
        }

        const saved = await skillSaveFile(filename, content);
        if (saved) {
            showToast(t("savedAs", filename), "success");
            skillCloseEditor();
            await skillRefreshFiles();
            selectEl.value = filename;
            saveAiSettings({ activeSkillFilename: filename });
            _activeSkillCache = null;
        } else {
            showToast(t("saveFailed"), "error");
        }
    });

    deleteBtn?.addEventListener("click", async () => {
        if (!skillEditingFilename) return;
        const confirmMsg = skillEditingFilename.includes("/")
            ? t("aiSkillDeleteFolderConfirm", skillEditingFilename.split("/")[0])
            : `Delete "${skillEditingFilename}"?`;
        if (!confirm(confirmMsg)) return;
        await skillDeleteFile(skillEditingFilename);
        showToast(t("deletedName", skillEditingFilename), "success");
        if (selectEl.value === skillEditingFilename) {
            saveAiSettings({ activeSkillFilename: "" });
            _activeSkillCache = null;
        }
        skillCloseEditor();
        await skillRefreshFiles();
    });

    cancelBtn?.addEventListener("click", () => skillCloseEditor());
}

async function _copyText(text) {
    try {
        if (navigator.clipboard) {
            await navigator.clipboard.writeText(text);
        } else { // http で別の PC から開いているときは clipboard API が無い
            const ta = document.createElement("textarea");
            ta.value = text;
            ta.style.cssText = "position:fixed;opacity:0;";
            document.body.appendChild(ta);
            ta.select();
            const ok = document.execCommand("copy");
            ta.remove();
            if (!ok) throw new Error("copy command failed");
        }
        showToast(t("aiToastCopied"), "success");
    } catch (e) {
        showToast(t("errorWithMsg", e.message), "error");
    }
}

// 会話内の画像を画面いっぱいに表示する（Gallery のライトボックスと同じ見た目。クリックか Esc で閉じる）
function _openImage(src) {
    const overlay = document.createElement("div");
    overlay.className = "wfm-gallery-lightbox";
    const img = document.createElement("img");
    img.className = "wfm-gallery-lightbox-img";
    img.src = src;
    overlay.appendChild(img);
    const close = () => {
        overlay.remove();
        document.removeEventListener("keydown", onKey);
    };
    const onKey = (e) => { if (e.key === "Escape") close(); };
    overlay.addEventListener("click", close);
    document.addEventListener("keydown", onKey);
    document.body.appendChild(overlay);
}

// opts.imageUrls: 生成した画像の URL / opts.image: 添付画像 {base64, mimeType}
function appendChatBubble(messagesEl, role, content, opts = {}) {
    const div = document.createElement("div");
    div.className = `wfm-ai-chat-msg wfm-ai-chat-msg-${role}`;
    if (messagesEl === _chat.messagesEl) _chat.log.push({ type: "msg", role, content: content || "", imageUrls: opts.imageUrls, image: opts.image });
    if (content) {
        // アシスタント応答は Markdown として表示（全体をエスケープしてから整形するので安全）。
        // 抽出処理（SVG / prompt / skill ブロック）は元のテキスト content に対して行う。
        if (role === "assistant") {
            div.classList.add("wfm-ai-chat-md");
            div.innerHTML = renderMarkdown(content);
        } else {
            div.textContent = content;
        }
    }
    const addImage = (src, className) => {
        const img = document.createElement("img");
        img.className = className;
        img.title = t("aiChatImageZoom");
        img.addEventListener("click", () => _openImage(src));
        // 読み込めた時点で高さが増えるので、下端を見ていたなら追従する
        img.addEventListener("load", () => {
            const below = messagesEl.scrollHeight - messagesEl.scrollTop - messagesEl.clientHeight;
            if (below <= img.offsetHeight + 40) messagesEl.scrollTop = messagesEl.scrollHeight;
        });
        img.addEventListener("error", () => {
            const gone = document.createElement("div");
            gone.className = "wfm-ai-chat-img-gone";
            gone.textContent = t("aiChatImageGone");
            img.replaceWith(gone);
        });
        img.src = src;
        div.appendChild(img);
    };
    opts.imageUrls?.forEach((url) => addImage(url, "wfm-ai-chat-img"));
    if (opts.image) addImage(`data:${opts.image.mimeType};base64,${opts.image.base64}`, "wfm-ai-chat-attach-thumb");
    if (role === "assistant" && content) {
        const svgCode = _extractSvgCode(content);
        if (svgCode) _appendSvgPreview(div, svgCode);
        const skillBlock = _extractSkillBlock(content);
        if (skillBlock) _appendSkillSaveButton(div, skillBlock);
        const promptBlock = _extractPromptBlock(content);
        if (promptBlock?.positive) _appendPromptActions(div, promptBlock, messagesEl);
        const labBlock = _extractLabPlanBlock(content);
        if (labBlock?.data && _validateStoryboard(labBlock.data).length === 0) _appendLabPlanActions(div, labBlock.data);
        const copyBtn = document.createElement("button");
        copyBtn.type = "button";
        copyBtn.className = "wfm-ai-chat-copy-btn";
        copyBtn.textContent = t("aiCopyBtn");
        copyBtn.title = t("aiChatCopyReplyTip");
        copyBtn.addEventListener("click", () => _copyText(content));
        div.appendChild(copyBtn);
    }
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return div;
}

function initChatTab() {
    const messagesEl = document.getElementById("wfm-ai-chat-messages");
    const inputEl    = document.getElementById("wfm-ai-chat-input");
    const sendBtn    = document.getElementById("wfm-ai-chat-send-btn");
    const statusEl   = document.getElementById("wfm-ai-chat-status");
    const imgGenToggle = document.getElementById("wfm-ai-chat-imggen-toggle");

    if (!messagesEl || !inputEl || !sendBtn) return;

    if (imgGenToggle) {
        const savedToggle = loadAiSettings();
        imgGenToggle.checked = savedToggle.chatImageGenEnabled !== false;
        imgGenToggle.addEventListener("change", () => {
            saveAiSettings({ chatImageGenEnabled: imgGenToggle.checked });
        });
    }

    document.getElementById("wfm-ai-chat-attachment-clear")?.addEventListener("click", () => {
        _clearToolsImage();
    });

    const toolsToggle = document.getElementById("wfm-ai-chat-tools-toggle");
    if (toolsToggle) {
        toolsToggle.checked = loadAiSettings().chatStudioToolsEnabled === true;
        toolsToggle.addEventListener("change", () => saveAiSettings({ chatStudioToolsEnabled: toolsToggle.checked }));
    }
    const stopBtn = document.getElementById("wfm-ai-chat-stop-btn");
    stopBtn?.addEventListener("click", () => {
        _chat.abort?.abort();
        if (_chat.generating) _setChatStatus(t("aiChatStopAfterGen")); // 実行中の生成は中断しない
    });

    initSkillManager();

    // 会話履歴は吹き出し内ボタン（画像チェックの修正など）からも使うのでモジュール共有の _chat に置く
    const chatHistory = _chat.history;
    _chat.messagesEl = messagesEl;
    _chat.statusEl = statusEl;
    _chat.sendBtn = sendBtn;

    const checkToggle = document.getElementById("wfm-ai-chat-check-toggle");
    if (checkToggle) {
        checkToggle.checked = !!loadAiSettings().chatCheckEnabled;
        checkToggle.addEventListener("change", () => saveAiSettings({ chatCheckEnabled: checkToggle.checked }));
    }
    _initChatSessions();

    async function sendMessage() {
        const text = inputEl.value.trim();
        if (!text || _chat.busy > 0) return;

        const settings = loadAiSettings();
        const { backend = "ollama", backendUrl, model } = settings;
        const url = backendUrl || getAiBackendDefaultUrl(backend);

        if (!isValidBackendUrl(url)) {
            showToast(t("aiToastInvalidUrl"), "error");
            return;
        }
        if (!model) {
            _askForModel();
            return;
        }

        inputEl.value = "";
        inputEl.style.height = "";
        compactOldResults(chatHistory);
        const userEntry = { role: "user", content: text };
        // 同じ添付を続けて送っても保存は1枚で済むよう、同じ物を使い回す
        const image = _toolsImage && (_toolsImage.shared ||= { base64: _toolsImage.base64, mimeType: _toolsImage.mimeType });
        if (image) userEntry.images = [image];
        chatHistory.push(userEntry);
        _chat.lastRequest = text;
        appendChatBubble(messagesEl, "user", text, { image });

        _chat.busy++;
        sendBtn.disabled = true;
        statusEl.textContent = t("aiStatusChatting");
        statusEl.className = "wfm-ai-trans-status wfm-ai-status-working";

        // 失敗時にこの送信で追加した履歴・吹き出しをまとめて取り消すための位置
        const historyMark = chatHistory.length - 1;
        const domMark = messagesEl.children.length - 1;
        const logMark = _chat.log.length - 1;
        const abort = new AbortController();
        _chat.abort = abort;
        if (stopBtn) stopBtn.style.display = "";
        const endStoppable = () => {
            if (_chat.abort === abort) _chat.abort = null;
            if (stopBtn) stopBtn.style.display = "none";
        };
        let ranStudioTool = false;

        try {
            const imgGenOn = imgGenToggle?.checked !== false;
            const canGenerate = (m) => imgGenOn && (Array.isArray(m.tools) ? m.tools.includes("generate_image") : true);
            const activeMeta = (await _getActiveSkill())?.meta || {};
            const call = await _prepareChatCall({ studio: !!toolsToggle?.checked, canGenerate: canGenerate(activeMeta) });
            const { meta, chatSettings, buildMessages } = call;
            chatSettings.signal = abort.signal;
            // metadata.tools が配列なら、その中に generate_image がある場合だけツールを渡す
            // （トグルがオフなら常に渡さない）。未指定のスキルは従来どおりトグルに従う。
            const toolList = [...(canGenerate(meta) ? IMAGE_GEN_TOOLS : []), ...call.skillTools, ...call.studioTools.map(toFunctionTool)];
            const tools = toolList.length ? toolList : undefined;

            const handlers = {};
            if (call.skillTools.length) {
                handlers.read_skill_file = { maxCalls: MAX_SKILL_FILE_READS, run: (args) => _readSkillFile(call.skill, args) };
            }
            // WFSツールがオンなら generate_image の結果も LLM に返す。オフなら従来どおり、生成して終わり
            const agentMode = call.studioTools.length > 0;
            const state = { openBlocked: false, declined: false, generated: false, pendingCheck: null };
            for (const { name } of call.studioTools) {
                handlers[name] = { studio: true, run: (args, signal) => callStudioTool(name, args, signal) };
            }
            if (handlers.open_workflow) handlers.open_workflow = { studio: true, maxCalls: 3, run: (args, signal) => _openWorkflowTool(args, signal, state) };
            if (agentMode && canGenerate(meta)) handlers.generate_image = { studio: true, maxCalls: 1, run: (args, signal) => _generateImageTool(args, signal, state) };
            let reply = await runToolLoop({
                reply: await _askWithTools(call, tools),
                ask: async (useTools) => {
                    _setChatStatus(t("aiStatusChatting"));
                    try {
                        const next = await _askWithTools(call, useTools ? tools : undefined);
                        // ツールの後に空の返答で終わるモデルがあるので、1回だけツールなしで聞き直す
                        const empty = !next.content?.trim() && !next.toolCalls?.length;
                        return empty && !state.generated ? await _askWithTools(call, undefined) : next;
                    } catch (e) {
                        // 画像はもうできているので、続きの返答が失敗しても送信全体は取り消さない
                        if (!state.generated || abort.signal.aborted) throw e;
                        appendChatBubble(messagesEl, "notice", t("aiChatReplyAfterGenFailed", e.message));
                        return { content: "", toolCalls: null };
                    }
                },
                history: chatHistory,
                backend,
                handlers,
                terminal: agentMode ? [] : ["generate_image"],
                signal: abort.signal,
                onStart: (name) => _setChatStatus(t("aiChatToolRunning", _toolLabel(name))),
                onTool: (info) => {
                    if (info.name === "read_skill_file") return; // 読み込みの通知は _readSkillFile が出す
                    ranStudioTool = true;
                    _appendToolRow(info);
                },
            });

            // metadata.output があれば応答を検証し、問題があれば具体的なエラーを添えて1回だけ再依頼する
            const outputType = typeof meta.output === "string" ? meta.output.toLowerCase() : "";
            if (outputType && meta["auto-check"] !== false && !reply.toolCalls?.length) {
                const problems = _checkSkillOutput(outputType, reply.content);
                if (problems.length) {
                    chatHistory.push({ role: "assistant", content: reply.content });
                    appendChatBubble(messagesEl, "assistant", reply.content);
                    const feedback = _autoCheckFeedback(problems, outputType);
                    chatHistory.push({ role: "user", content: feedback });
                    appendChatBubble(messagesEl, "notice", t("aiChatAutoCheckRetry", problems.join(" / ")));
                    statusEl.textContent = t("aiStatusAutoFixing");
                    reply = await callChat(url, backend, model, buildMessages(), undefined, chatSettings);
                    const remaining = _checkSkillOutput(outputType, reply.content);
                    if (remaining.length) {
                        appendChatBubble(messagesEl, "notice", t("aiChatAutoCheckStillFailing", remaining.join(" / ")));
                    }
                }
            }
            endStoppable(); // ここから先（画像生成とチェック）は停止ボタンの対象外
            const toolCall = reply.toolCalls?.find(
                (tc) => (tc.function?.name || tc.name) === "generate_image"
            );

            if (toolCall) {
                chatHistory.push({ role: "assistant", content: reply.content || "" });
                if (reply.content) appendChatBubble(messagesEl, "assistant", reply.content);

                const args = _parseToolArgs(toolCall);
                try {
                    await _generateWithCheck({ prompt: args.prompt, negative: args.negative_prompt, params: args });
                } catch (genErr) {
                    appendChatBubble(messagesEl, "assistant", `${t("aiToastImageGenFailed")}${genErr.message}`);
                    showToast(t("aiToastImageGenFailed") + genErr.message, "error");
                }
            } else {
                const noReply = ranStudioTool && !reply.content?.trim();
                chatHistory.push({ role: "assistant", content: noReply ? "(See the tool results.)" : reply.content });
                if (!noReply) appendChatBubble(messagesEl, "assistant", reply.content);
                else if (!state.generated) appendChatBubble(messagesEl, "notice", t("aiChatNoReply"));
                if (state.pendingCheck && _isImageCheckEnabled()) {
                    await _runImageCheck({ ...state.pendingCheck, imageUrl: state.pendingCheck.imageUrls[0] });
                }
                // SVGスキル: 構造チェックに通ったSVGを画像にして、判定モデルで見た目をチェック
                if (outputType === "svg" && _isImageCheckEnabled()) {
                    const svgCode = _extractSvgCode(reply.content);
                    if (svgCode && _validateSvg(svgCode).length === 0) await _runSvgCheck(svgCode, reply.content);
                }
            }
            statusEl.textContent = "";
            statusEl.className = "wfm-ai-trans-status";
        } catch (err) {
            const stopped = abort.signal.aborted;
            if (stopped && abort.signal.reason === "clear") return; // 別の会話に切り替わっている
            chatHistory.length = Math.min(chatHistory.length, Math.max(0, historyMark));
            // WFS ツールを実行済みなら、何をしたか分かるように吹き出しは残す（LLM に送る履歴だけ戻す）
            if (!ranStudioTool) {
                while (messagesEl.children.length > Math.max(0, domMark)) messagesEl.removeChild(messagesEl.lastChild);
                _chat.log.length = Math.min(_chat.log.length, Math.max(0, logMark));
            }
            inputEl.value ||= text;
            if (stopped) {
                if (ranStudioTool) appendChatBubble(messagesEl, "notice", t("aiChatStopped"));
                _setChatStatus(t("aiChatStopped"));
                return;
            }
            statusEl.textContent = err.isToolError ? err.message : `${t("aiStatusConnectFail")}${err.message}`;
            statusEl.className = "wfm-ai-trans-status wfm-ai-status-error";
            showToast(t("aiToastChatFailed") + err.message, "error");
        } finally {
            endStoppable();
            _chat.busy = Math.max(0, _chat.busy - 1);
            sendBtn.disabled = _chat.busy > 0;
            _persistChat();
        }
    }

    sendBtn.addEventListener("click", sendMessage);

    inputEl.addEventListener("keydown", (e) => {
        // 日本語・中国語入力の変換を確定する Enter では送らない（229 は変換中を示す。Safari は isComposing が先に外れる）
        if (e.key === "Enter" && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
            e.preventDefault();
            sendMessage();
        }
    });
}

// ============================================
// TOOLS ↔ Chat shared image attachment
// ============================================

let _toolsImage = null; // { file: File, base64: string, mimeType: string }

function _syncAttachmentUI() {
    const vlmPreview = document.getElementById("wfm-ai-vlm-preview");
    const vlmLabel   = document.getElementById("wfm-ai-vlm-label");
    const vlmClear   = document.getElementById("wfm-ai-vlm-clear");
    const chatAttach = document.getElementById("wfm-ai-chat-attachment");
    const chatThumb  = document.getElementById("wfm-ai-chat-attachment-thumb");
    const chatLabel  = document.getElementById("wfm-ai-chat-attachment-label");

    if (_toolsImage) {
        const dataUrl = `data:${_toolsImage.mimeType};base64,${_toolsImage.base64}`;
        if (vlmPreview) { vlmPreview.src = dataUrl; vlmPreview.style.display = "block"; }
        if (vlmLabel) vlmLabel.style.display = "none";
        if (vlmClear) vlmClear.style.display = "flex";
        if (chatAttach) chatAttach.style.display = "flex";
        if (chatThumb) chatThumb.src = dataUrl;
        if (chatLabel) chatLabel.textContent = t("aiChatAttachmentLabel");
    } else {
        if (vlmPreview) { vlmPreview.src = ""; vlmPreview.style.display = "none"; }
        if (vlmLabel) vlmLabel.style.display = "";
        if (vlmClear) vlmClear.style.display = "none";
        if (chatAttach) chatAttach.style.display = "none";
        if (chatThumb) chatThumb.src = "";
    }
}

function _clearToolsImage() {
    _toolsImage = null;
    _syncAttachmentUI();
}

// ============================================
// VLM tab
// ============================================

function initVlmTab() {
    const dropEl    = document.getElementById("wfm-ai-vlm-drop");
    const clearEl   = document.getElementById("wfm-ai-vlm-clear");
    const fileInput = document.getElementById("wfm-ai-vlm-file");
    const taskSel   = document.getElementById("wfm-ai-vlm-task");
    const runBtn    = document.getElementById("wfm-ai-vlm-run");
    const statusEl  = document.getElementById("wfm-ai-vlm-status");
    const resultEl  = document.getElementById("wfm-ai-vlm-result");
    const copyBtn   = document.getElementById("wfm-ai-vlm-copy");
    const wcInputs  = document.getElementById("wfm-ai-wc-inputs");
    const wcNameEl  = document.getElementById("wfm-ai-wc-name");
    const wcCountEl = document.getElementById("wfm-ai-wc-count");

    if (!dropEl) return;

    // ---- OCR (task "ocr") ----
    const ocrOptions = document.getElementById("wfm-ai-ocr-options");
    const ocrModelSel = document.getElementById("wfm-ai-ocr-model");
    const ocrBoxesChk = document.getElementById("wfm-ai-ocr-boxes");
    const ocrBoxesWrap = document.getElementById("wfm-ai-ocr-boxes-wrap");
    const ocrHint = document.getElementById("wfm-ai-ocr-hint");
    const ocrOverlay = document.getElementById("wfm-ai-ocr-overlay");
    const previewImg = document.getElementById("wfm-ai-vlm-preview");
    let ocrModelsLoaded = false;
    let ocrBoxes = [];

    const clearOcrOverlay = () => {
        ocrBoxes = [];
        if (ocrOverlay) { ocrOverlay.innerHTML = ""; ocrOverlay.style.display = "none"; }
    };
    // 枠をクリックすると、結果欄の対応する行を選択する（結果は枠の順に1行ずつ）
    const pickOcrLine = (idx) => {
        ocrOverlay?.querySelectorAll(".wfm-ai-ocr-box").forEach((el, i) => el.classList.toggle("is-active", i === idx));
        const lines = resultEl.value.split("\n");
        if (idx >= lines.length) return;
        const start = lines.slice(0, idx).reduce((n, l) => n + l.length + 1, 0);
        resultEl.focus();
        resultEl.setSelectionRange(start, start + lines[idx].length);
    };
    const drawOcrOverlay = () => {
        if (ocrOverlay && ocrBoxes.length) renderOcrOverlay(ocrOverlay, previewImg, ocrBoxes, pickOcrLine);
    };
    // ペインの開閉・ウィンドウサイズ変更でプレビューの表示サイズが変わったら枠を描き直す
    if (window.ResizeObserver) new ResizeObserver(drawOcrOverlay).observe(dropEl);

    const updateOcrBoxesUI = () => {
        const model = ocrModelSel?.value || "";
        const ok = supportsBoxes(model);
        if (ocrBoxesChk) ocrBoxesChk.disabled = !ok;
        ocrBoxesWrap?.classList.toggle("is-disabled", !ok);
        if (ocrHint) ocrHint.textContent = !model ? t("aiOcrNoModel") : ok ? "" : t("aiOcrNoBoxes");
    };
    const loadOcrModels = async () => {
        if (!ocrModelSel) return;
        const saved = loadAiSettings();
        try {
            const names = await listOcrModels(_ollamaBaseUrl(saved));
            ocrModelSel.innerHTML = names.map((n) => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join("");
            if (names.includes(saved.ocrModel)) ocrModelSel.value = saved.ocrModel;
            ocrModelsLoaded = true;
        } catch (e) {
            ocrModelSel.innerHTML = "";
            if (ocrHint) ocrHint.textContent = t("aiOcrListFailed", e.message);
            return;
        }
        if (ocrBoxesChk) ocrBoxesChk.checked = !!saved.ocrShowBoxes;
        updateOcrBoxesUI();
    };
    ocrModelSel?.addEventListener("change", () => { saveAiSettings({ ocrModel: ocrModelSel.value }); updateOcrBoxesUI(); });
    ocrBoxesChk?.addEventListener("change", () => {
        saveAiSettings({ ocrShowBoxes: ocrBoxesChk.checked });
        if (!ocrBoxesChk.checked) clearOcrOverlay();
    });
    document.getElementById("wfm-ai-ocr-refresh")?.addEventListener("click", loadOcrModels);

    function updateTaskUI() {
        const isWildcard = taskSel?.value === "wildcard";
        const isOcr = taskSel?.value === "ocr";
        dropEl.style.display = isWildcard ? "none" : "";
        if (wcInputs) wcInputs.style.display = isWildcard ? "" : "none";
        if (ocrOptions) ocrOptions.style.display = isOcr ? "" : "none";
        dropEl.classList.toggle("is-ocr", isOcr);
        if (isOcr && !ocrModelsLoaded) loadOcrModels();
        if (!isOcr) clearOcrOverlay();
    }
    taskSel?.addEventListener("change", updateTaskUI);
    updateTaskUI();

    const loadImage = async (file) => {
        if (!file || !file.type.startsWith("image/")) return;
        const { base64, mimeType } = await fileToBase64(file);
        _toolsImage = { file, base64, mimeType };
        clearOcrOverlay();
        _syncAttachmentUI();
    };

    dropEl.addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", e => { if (e.target.files[0]) loadImage(e.target.files[0]); });
    dropEl.addEventListener("dragover", e => { e.preventDefault(); dropEl.classList.add("drag-over"); });
    dropEl.addEventListener("dragleave", () => dropEl.classList.remove("drag-over"));
    dropEl.addEventListener("drop", e => {
        e.preventDefault();
        dropEl.classList.remove("drag-over");
        if (e.dataTransfer.files[0]) loadImage(e.dataTransfer.files[0]);
    });
    clearEl?.addEventListener("click", (e) => {
        e.stopPropagation();
        clearOcrOverlay();
        _clearToolsImage();
        if (fileInput) fileInput.value = "";
    });

    runBtn.addEventListener("click", async () => {
        const task = taskSel?.value || "describe";
        const settings = loadAiSettings();

        // OCR は AI TOOL のチャット用モデルではなく、Ollama の OCR モデルを使う
        if (task === "ocr") {
            if (!_toolsImage) { showToast(t("aiToastNoImage"), "error"); return; }
            const model = ocrModelSel?.value || "";
            if (!model) { showToast(t("aiOcrNoModel"), "error"); return; }
            const withBoxes = !!ocrBoxesChk?.checked && supportsBoxes(model);
            runBtn.disabled = true;
            clearOcrOverlay();
            resultEl.value = "";
            statusEl.textContent = t("aiStatusOcrRunning", model);
            statusEl.className = "wfm-ai-trans-status wfm-ai-status-working";
            try {
                const r = await runOcr({ baseUrl: _ollamaBaseUrl(settings), model, base64: _toolsImage.base64, mimeType: _toolsImage.mimeType, withBoxes });
                resultEl.value = r.text;
                if (withBoxes && r.boxes.length) {
                    ocrBoxes = r.boxes;
                    drawOcrOverlay();
                }
                statusEl.textContent = r.text
                    ? t("aiOcrDone", (r.ms / 1000).toFixed(1), r.text.split("\n").filter(Boolean).length, r.retriedGray)
                    : t("aiOcrEmpty");
                statusEl.className = `wfm-ai-trans-status ${r.text ? "wfm-ai-status-ok" : "wfm-ai-status-error"}`;
            } catch (err) {
                statusEl.textContent = `${t("aiStatusConnectFail")}${err.message}`;
                statusEl.className = "wfm-ai-trans-status wfm-ai-status-error";
                showToast(t("aiToastVlmFailed") + err.message, "error");
            } finally {
                runBtn.disabled = false;
            }
            return;
        }
        const { backend = "ollama", backendUrl, model } = settings;
        const url = backendUrl || getAiBackendDefaultUrl(backend);

        if (!isValidBackendUrl(url)) { showToast(t("aiToastInvalidUrl"), "error"); return; }
        if (!model) { _askForModel(); return; }

        if (task === "wildcard") {
            const name  = wcNameEl?.value.trim() || "";
            const count = Math.max(1, parseInt(wcCountEl?.value) || 20);
            if (!name) { showToast(t("aiToastWcNoName"), "error"); return; }

            runBtn.disabled = true;
            statusEl.textContent = t("aiStatusRunning");
            statusEl.className = "wfm-ai-trans-status wfm-ai-status-working";
            resultEl.value = "";

            const prompt = `Generate ${count} wildcard entries for the category "${name}". Output only plain text in English, one entry per line, no numbers, no markdown, no asterisks, no bold, nothing else.`;

            try {
                const result = await callLLM(url, backend, model, prompt, settings);
                resultEl.value = result.trim()
                    .split("\n")
                    .map(l => l.replace(/\*\*/g, "").replace(/^\*\s*/, "").replace(/^\d+\.\s*/, "").trim())
                    .filter(l => l.length > 0)
                    .join("\n");
                statusEl.textContent = t("aiStatusDone");
                statusEl.className = "wfm-ai-trans-status wfm-ai-status-ok";
            } catch (err) {
                statusEl.textContent = `${t("aiStatusConnectFail")}${err.message}`;
                statusEl.className = "wfm-ai-trans-status wfm-ai-status-error";
                showToast(t("aiToastVlmFailed") + err.message, "error");
            } finally {
                runBtn.disabled = false;
            }
            return;
        }

        if (!_toolsImage) { showToast(t("aiToastNoImage"), "error"); return; }

        runBtn.disabled = true;
        statusEl.textContent = t("aiStatusRunning");
        statusEl.className = "wfm-ai-trans-status wfm-ai-status-working";
        resultEl.value = "";

        try {
            const result = await callVLM(url, backend, model, VLM_PROMPTS[task], _toolsImage.base64, _toolsImage.mimeType, settings);
            resultEl.value = result.trim();
            statusEl.textContent = t("aiStatusDone");
            statusEl.className = "wfm-ai-trans-status wfm-ai-status-ok";
        } catch (err) {
            statusEl.textContent = `${t("aiStatusConnectFail")}${err.message}`;
            statusEl.className = "wfm-ai-trans-status wfm-ai-status-error";
            showToast(t("aiToastVlmFailed") + err.message, "error");
        } finally {
            runBtn.disabled = false;
        }
    });

    copyBtn.addEventListener("click", () => {
        const text = resultEl.value;
        if (!text) { showToast(t("aiToastNoCopyText"), "error"); return; }
        navigator.clipboard.writeText(text).then(() => showToast(t("aiToastCopied"), "success"));
    });

    // 結果を Translation / Chat の入力欄へ送る（OCR の結果を翻訳する等）
    document.getElementById("wfm-ai-vlm-to-trans")?.addEventListener("click", () => {
        const text = resultEl.value.trim();
        if (!text) { showToast(t("aiToastNoCopyText"), "error"); return; }
        const input = document.getElementById("wfm-ai-trans-input");
        if (!input) return;
        _setPaneCollapsed("translate", false);
        input.value = text;
        input.focus();
        showToast(t("aiToastSentToTranslation"), "success");
    });
    document.getElementById("wfm-ai-vlm-to-chat")?.addEventListener("click", () => {
        const text = resultEl.value.trim();
        if (!text) { showToast(t("aiToastNoCopyText"), "error"); return; }
        const input = document.getElementById("wfm-ai-chat-input");
        if (!input) return;
        input.value = input.value.trim() ? `${input.value.trim()}\n\n${text}` : text;
        input.focus();
        showToast(t("aiToastSentToChat"), "success");
    });
}

// OCR・画像チェックが使う Ollama の URL（AI TOOL のバックエンドが Ollama ならその URL、違えば既定）
function _ollamaBaseUrl(settings = loadAiSettings()) {
    return (settings.backend === "ollama" && settings.backendUrl ? settings.backendUrl : "http://localhost:11434").replace(/\/+$/, "");
}

// ============================================
// Collapsible panes (Translation / Settings)
// ============================================

const PANE_COLLAPSE_KEY = "wfm_ai_pane_collapsed";
// 開いているとき / 閉じているときの矢印（左端の Translation は左へ、右端の Settings は右へたたむ）
const PANE_ARROWS = { left: ["\u25C0", "\u25B6"], right: ["\u25B6", "\u25C0"] };

function _setPaneCollapsed(name, collapsed, persist = true) {
    const pane = document.querySelector(`[data-collapse-pane="${name}"]`);
    const btn = document.querySelector(`[data-collapse-btn="${name}"]`);
    if (!pane) return;
    pane.classList.toggle("is-collapsed", collapsed);
    if (btn) {
        const arrows = PANE_ARROWS[btn.dataset.dir] || PANE_ARROWS.left;
        btn.textContent = arrows[collapsed ? 1 : 0];
        btn.title = collapsed ? t("aiPaneExpand") : t("aiPaneCollapse");
    }
    if (persist) {
        const state = readJsonStorage(PANE_COLLAPSE_KEY);
        state[name] = collapsed;
        try { localStorage.setItem(PANE_COLLAPSE_KEY, JSON.stringify(state)); } catch { /* ignore */ }
    }
}

function initPaneCollapse() {
    const state = readJsonStorage(PANE_COLLAPSE_KEY);
    document.querySelectorAll("[data-collapse-pane]").forEach((pane) => {
        const name = pane.dataset.collapsePane;
        _setPaneCollapsed(name, !!state[name], false);
        pane.querySelector(`[data-collapse-btn="${name}"]`)?.addEventListener("click", (e) => {
            e.stopPropagation();
            _setPaneCollapsed(name, !pane.classList.contains("is-collapsed"));
        });
        // たたんだ細い帯のどこをクリックしても開く
        pane.addEventListener("click", () => {
            if (pane.classList.contains("is-collapsed")) _setPaneCollapsed(name, false);
        });
    });
}

// ============================================
// Export
// ============================================

export function initAiTab() {
    initPaneCollapse();
    initTranslateTab();
    initChatTab();
    initVlmTab();
    initSettingsTab();
}

// gallery-tab.js の外部（Comic Creator）向けブリッジ（半自動マンガ作成の画像プロンプト
// 下書き機能）が、設定タブと同じAI接続設定・LLM呼び出しロジックを再利用するためのexport。
export { callLLM, loadAiSettings, isValidBackendUrl };
