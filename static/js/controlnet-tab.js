/**
 * controlnet-tab.js — ControlNet tab: makes control images (UI based on ComfyUI-CNCC).
 *
 * Drop an image, run a preprocessor (or try the presets) and send the result to a unit of
 * GenerateUI > ControlNet (controlnet-units.js). The result can also be saved, downloaded or opened
 * in Image Edit. No workflow is needed here.
 */

import { showToast } from "./app.js";
import { comfyUI } from "./comfyui-client.js";
import { downloadBlob, escapeHtml } from "./util.js";
import { t } from "./i18n.js";
import { buildPreviewGraph } from "./controlnet-inject.js";
import { bindDrop, option, readNumber, sendTargets, sendToUnit, showError, uploadControlImage, viewUrl } from "./controlnet-units.js";

const API = "/api/wfm/controlnet/presets";

// comfyui_controlnet_aux node → label. Nodes it has that are not listed here go to "Others".
const CATALOG = [
    ["Line", {
        CannyEdgePreprocessor: "Canny", LineArtPreprocessor: "LineArt (Realistic)", AnimeLineArtPreprocessor: "LineArt (Anime)",
        Manga2Anime_LineArt_Preprocessor: "LineArt (Manga)", LineartStandardPreprocessor: "LineArt (Standard)", AnyLineArtPreprocessor_aux: "AnyLine",
        HEDPreprocessor: "HED (Soft Edge)", PiDiNetPreprocessor: "PiDiNet (Soft Edge)", TEEDPreprocessor: "TEED", ScribblePreprocessor: "Scribble",
        FakeScribblePreprocessor: "Scribble (HED)", Scribble_XDoG_Preprocessor: "Scribble (XDoG)", Scribble_PiDiNet_Preprocessor: "Scribble (PiDiNet)",
        "M-LSDPreprocessor": "M-LSD", PyraCannyPreprocessor: "PyraCanny", BinaryPreprocessor: "Binary",
    }],
    ["Depth / Normal", {
        DepthAnythingV2Preprocessor: "Depth Anything V2", DepthAnythingPreprocessor: "Depth Anything", Zoe_DepthAnythingPreprocessor: "Zoe Depth Anything",
        "MiDaS-DepthMapPreprocessor": "MiDaS Depth", "Zoe-DepthMapPreprocessor": "Zoe Depth", "LeReS-DepthMapPreprocessor": "LeReS Depth",
        "Metric3D-DepthMapPreprocessor": "Metric3D Depth", "MeshGraphormer-DepthMapPreprocessor": "MeshGraphormer (Hand)",
        "BAE-NormalMapPreprocessor": "BAE Normal", "DSINE-NormalMapPreprocessor": "DSINE Normal", "MiDaS-NormalMapPreprocessor": "MiDaS Normal",
        "Metric3D-NormalMapPreprocessor": "Metric3D Normal",
    }],
    ["Pose / Face", {
        DWPreprocessor: "DWPose", OpenposePreprocessor: "OpenPose", DensePosePreprocessor: "DensePose",
        AnimalPosePreprocessor: "Animal Pose", "MediaPipe-FaceMeshPreprocessor": "MediaPipe Face Mesh",
    }],
    ["Segmentation", {
        "OneFormer-COCO-SemSegPreprocessor": "OneFormer COCO", "OneFormer-ADE20K-SemSegPreprocessor": "OneFormer ADE20K",
        "UniFormer-SemSegPreprocessor": "UniFormer", AnimeFace_SemSegPreprocessor: "Anime Face", SAMPreprocessor: "SAM",
    }],
    ["Tile / Color", {
        TilePreprocessor: "Tile", TTPlanet_TileGF_Preprocessor: "Tile (TTPlanet Guided)", TTPlanet_TileSimple_Preprocessor: "Tile (TTPlanet Simple)",
        ColorPreprocessor: "Color Palette", ShufflePreprocessor: "Shuffle", ImageLuminanceDetector: "Luminance", ImageIntensityDetector: "Intensity",
    }],
];
const HIDDEN = new Set(["none", "SemSegPreprocessor"]);   // SemSeg is an alias of UniFormer
const LABELS = new Map([["Canny", "Canny (ComfyUI)"], ...CATALOG.flatMap(([, items]) => Object.entries(items))]);
const labelOf = (type) => (type ? LABELS.get(type) || type : t("cnNoPreprocessor"));

const _work = {
    image: "", imageUrl: "", preprocessor: null, params: {}, invert: false,
    preset: null,            // { name, type, key } of the preset the settings came from
    result: null,            // { url, key } of the last preprocessor run
};
let _root = null;
let _opened = false;
let _busy = false;
let _presets = [];
let _available = null;       // Set of installed preprocessor node names
const _schemas = new Map();  // node name → [{ key, type, choices, default, min, max, step }]

const $ = (name) => _root.querySelector(`[data-cn="${name}"]`);
const _settingsKey = () => JSON.stringify([_work.image, _work.preprocessor, _work.params, _work.invert]);

const _presetKey = () => JSON.stringify([_work.preprocessor, _work.params, _work.invert]);

/** The lists are loaded only once the tab is used. */
async function _open() {
    _renderSend();
    if (_opened) return;
    _opened = true;
    await Promise.all([_loadPreprocessors(), _loadPresets(), _checkCncc()]);
}

// ============================================
// Loading
// ============================================

async function _loadPreprocessors() {
    const found = new Set();
    try {
        const aux = await comfyUI._fetchModelList(["ControlNetPreprocessorSelector"], "preprocessor");
        aux.filter((n) => !HIDDEN.has(n)).forEach((n) => found.add(n));
        $("aux-missing").style.display = aux.length ? "none" : "";
        if ((await comfyUI.fetchObjectInfo("Canny"))?.Canny) found.add("Canny");
        _available = found;
    } catch (err) {
        _opened = false;     // try again the next time the subtab is opened
        showError(err);
    }
    _renderPreprocessors();
}

async function _presetApi(path, body) {
    const res = await fetch(API + path, body && { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
}

async function _loadPresets() {
    try {
        _presets = await _presetApi("");
    } catch (err) {
        showError(err);
    }
    _renderPresets();
}

async function _fetchSchema(type) {
    if (_schemas.has(type)) return _schemas.get(type);
    const info = (await comfyUI.fetchObjectInfo(type))?.[type];
    if (!info) throw new Error(t("cnPreprocessorMissing", labelOf(type)));
    const fields = Object.entries({ ...info.input?.required, ...info.input?.optional }).flatMap(([key, [kind, opts = {}]]) => {
        const choices = Array.isArray(kind) ? kind : kind === "COMBO" ? opts.options || opts.values : null;
        if (choices) return [{ key, type: "COMBO", choices, default: opts.default ?? choices[0] }];
        if (!["INT", "FLOAT", "BOOLEAN", "STRING"].includes(kind)) return [];
        const empty = { BOOLEAN: false, STRING: "" }[kind] ?? 0;
        return [{ key, type: kind, default: opts.default ?? empty, min: opts.min, max: opts.max, step: opts.step }];
    });
    _schemas.set(type, fields);
    return fields;
}

// ============================================
// Preprocessor run
// ============================================

async function _runPreprocessor(settings) {
    const { images } = await comfyUI.generate(buildPreviewGraph(settings), { seedMode: "workflow", quietVram: true });
    if (!images[0]) throw new Error(t("cnNoResult"));
    return viewUrl(images[0]);
}

/** Runs fn with the buttons locked. ComfyUI's client handles one run at a time. */
async function _whileBusy(fn) {
    if (!_work.image) { showToast(t("cnDropFirst"), "warning"); return; }
    if (_busy || comfyUI.generating) { showToast(t("cnBusy"), "warning"); return; }
    _busy = true;
    const genBtn = document.getElementById("wfm-gen-generate-btn");
    if (genBtn) genBtn.disabled = true;
    _renderCenter();
    try {
        await fn();
    } catch (err) {
        showError(err);
    } finally {
        _busy = false;
        if (genBtn) genBtn.disabled = !comfyUI.connected;
        _renderCenter();
    }
}

const _run = () => _whileBusy(_makeResult);

async function _makeResult() {
    const key = _settingsKey();
    _work.result = { url: await _runPreprocessor(_work), key };
}

/** Sends the image to a unit of GenerateUI. The preprocessor is run first when its result is missing or old. */
const _send = (target) => _whileBusy(async () => {
    const source = { name: _work.image, url: _work.imageUrl };
    // Settings changed after the preset was selected: it is not that preset any more
    const preset = _work.preset?.key === _presetKey() ? _work.preset : null;
    const { takesSource } = sendTargets().find((e) => e.key === target);
    if (takesSource || (!_work.preprocessor && !_work.invert)) {
        await sendToUnit(target, { control: source, source, preset });
        return;
    }
    const label = _work.preprocessor ? labelOf(_work.preprocessor) : t("cnInvert");
    // The result is in ComfyUI's temp folder, which is emptied on restart: keep a copy in input
    const control = await uploadControlImage(await _resultBlob(), `${_resultName()}.png`);
    await sendToUnit(target, { control, source, label });
});

/** The result for the current settings. The preprocessor is run when it is missing, old or already deleted. */
async function _resultBlob() {
    if (_work.result?.key !== _settingsKey()) await _makeResult();
    let res = await fetch(_work.result.url);
    if (!res.ok) {
        await _makeResult();
        res = await fetch(_work.result.url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
    }
    return res.blob();
}

/** File name of the result without extension: source image + preprocessor. */
function _resultName() {
    const base = _work.image.split("/").pop().replace(/\.[^.]+$/, "");
    const label = _work.preprocessor ? labelOf(_work.preprocessor).replace(/[^\w-]+/g, "_").replace(/^_+|_+$/g, "") : "";
    return [base, label, _work.invert && "invert"].filter(Boolean).join("_");
}

const _exports = {
    async save() {
        const { name } = await uploadControlImage(await _resultBlob(), `${_resultName()}.png`);
        showToast(t("cnResultSaved", `input/${name}`), "success");
    },
    async download() {
        downloadBlob(await _resultBlob(), `${_resultName()}.png`);
        showToast(t("downloadStarted"), "success");
    },
    async edit() {
        await _resultBlob();     // makes sure the picture exists
        document.querySelector('.wfm-tab[data-tab="image-edit"]')?.click();
        await window._wfmImageEditTab.loadFromUrl(_work.result.url, _resultName());
    },
};

const _previewAll = () => _whileBusy(async () => {
    const { image } = _work;
    let failed = 0;
    for (const [i, p] of _presets.entries()) {
        $("status").textContent = t("cnPreviewAllProgress", i + 1, _presets.length);
        try {
            const url = await _runPreprocessor({ image, preprocessor: p.preprocessor, params: p.params, invert: p.invert });
            p.preview = { url, image };
            _renderPresets();
        } catch (err) {
            if (/interrupted|WebSocket/i.test(err.message)) throw err;
            failed++;
            console.error(`[WFS] ControlNet preset "${p.name}":`, err);
        }
    }
    showToast(t("cnPreviewAllDone", _presets.length - failed, failed), failed ? "warning" : "success");
});

// ============================================
// Presets
// ============================================

/** Copy of the values the preprocessor accepts now, defaults for the rest. */
const _fillParams = (fields, params = {}) => Object.fromEntries(fields.map((f) => {
    const ok = f.key in params && (f.type !== "COMBO" || f.choices.includes(params[f.key]));
    return [f.key, ok ? params[f.key] : f.default];
}));

/** Selects a preprocessor (preset: the preset it comes from) and shows the images. */
async function _selectPreprocessor(type, preset) {
    const { params, invert, preview } = preset || {};
    try {
        const fields = type ? await _fetchSchema(type) : [];
        _work.preprocessor = type;
        _work.params = _fillParams(fields, params);
        if (invert !== undefined) _work.invert = !!invert;
        _work.preset = preset ? { name: preset.name, type, key: _presetKey() } : null;
        // Already run by "Preview all presets"
        if (preview?.image === _work.image) _work.result = { url: preview.url, key: _settingsKey() };
        _render();
        _show("image");
    } catch (err) {
        showError(err);
    }
}

async function _imageToThumbnail(url) {
    const bmp = await createImageBitmap(await (await fetch(url)).blob());
    const scale = Math.min(1, 320 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bmp.width * scale));
    canvas.height = Math.max(1, Math.round(bmp.height * scale));
    canvas.getContext("2d").drawImage(bmp, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/png");
}

async function _savePreset() {
    const name = $("preset-name").value.trim();
    if (!name) { showToast(t("cnPresetNameRequired"), "warning"); return; }
    if (!_work.preprocessor) { showToast(t("cnSelectPreprocessorFirst"), "warning"); return; }
    if (_presets.some((p) => p.name === name) && !confirm(t("cnPresetOverwrite", name))) return;
    try {
        // The picture is used only when it shows the settings being saved
        const showsThis = _work.result?.key === _settingsKey() && $("preset-thumb").checked;
        const thumbnail = showsThis ? await _imageToThumbnail(_work.result.url) : null;
        await _presetApi("/save", { name, preprocessor: _work.preprocessor, params: _work.params, invert: _work.invert, thumbnail });
        $("preset-name").value = "";
        showToast(t("presetSavedName", name), "success");
        await _loadPresets();
    } catch (err) {
        showError(err);
    }
}

async function _deletePreset(preset) {
    if (!confirm(t("cnPresetDeleteConfirm", preset.name))) return;
    try {
        await _presetApi("/delete", { id: preset.id });
        showToast(t("presetDeleted", preset.name), "success");
        await _loadPresets();
    } catch (err) {
        showError(err);
    }
}

/** The import button is shown only when ComfyUI-CNCC is installed and has presets. */
async function _checkCncc() {
    try {
        const res = await fetch("/cncc/presets");
        $("cncc-import").style.display = res.ok && (await res.json()).length ? "" : "none";
    } catch { /* not installed */ }
}

async function _importCncc() {
    const btn = $("cncc-import");
    btn.disabled = true;
    try {
        const known = new Set(_presets.map((p) => p.name));
        const entries = (await (await fetch("/cncc/presets")).json()).filter((p) => !known.has(p.name));
        for (const entry of entries) {
            const id = encodeURIComponent(entry.id);
            const detail = await (await fetch(`/cncc/presets/${id}`)).json();
            const thumbnail = await _imageToThumbnail(`/cncc/thumbnail/${id}`).catch(() => null);
            await _presetApi("/save", { name: detail.name, preprocessor: detail.cn_type, params: detail.params, thumbnail });
        }
        showToast(t("cnCnccImported", entries.length), "success");
        await _loadPresets();
    } catch (err) {
        showError(err);
    } finally {
        btn.disabled = false;
    }
}

// ============================================
// Rendering
// ============================================

function _renderPreprocessors() {
    const current = _work.preprocessor;
    const item = (type) => `<button type="button" class="wfm-cn-item ${type === current ? "active" : ""}" data-type="${escapeHtml(type || "")}">${escapeHtml(labelOf(type))}</button>`;
    let html = item(null);
    if (_available) {
        const listed = new Set(CATALOG.flatMap(([, items]) => Object.keys(items)));
        const groups = CATALOG.map(([name, items]) => [name, Object.keys(items).filter((n) => _available.has(n))]);
        if (_available.has("Canny")) groups[0][1].unshift("Canny");
        groups.push(["Others", [..._available].filter((n) => !listed.has(n) && n !== "Canny")]);
        html += groups.filter(([, items]) => items.length)
            .map(([name, items]) => `<div class="wfm-cn-category">${escapeHtml(name)}</div>${items.map(item).join("")}`).join("");
    } else {
        html += `<p class="wfm-placeholder">${escapeHtml(t("loading"))}</p>`;
    }
    $("preprocessors").innerHTML = html;
}

function _renderPresets() {
    const grid = $("presets");
    grid.innerHTML = _presets.length ? "" : `<p class="wfm-placeholder">${escapeHtml(t("cnNoPresets"))}</p>`;
    for (const p of _presets) {
        const src = p.preview?.url || (p.has_thumbnail ? `${API}/thumbnail?id=${p.id}&v=${encodeURIComponent(p.updated_at || "")}` : "");
        const tile = document.createElement("div");
        tile.className = "wfm-cn-preset";
        tile.innerHTML = `
            <button type="button" class="wfm-cn-preset-main" title="${escapeHtml(labelOf(p.preprocessor))}">
                ${src ? `<img src="${escapeHtml(src)}" alt="">` : `<span class="wfm-cn-preset-noimg">${escapeHtml(labelOf(p.preprocessor))}</span>`}
                <span class="wfm-cn-preset-name">${escapeHtml(p.name)}</span>
            </button>
            <button type="button" class="wfm-cn-preset-del" title="${escapeHtml(t("delete"))}" aria-label="${escapeHtml(t("delete"))}">×</button>`;
        tile.querySelector(".wfm-cn-preset-main").addEventListener("click", () => _selectPreprocessor(p.preprocessor, p));
        tile.querySelector(".wfm-cn-preset-del").addEventListener("click", () => _deletePreset(p));
        grid.appendChild(tile);
    }
}

function _renderCenter() {
    const show = (name, url) => {
        const img = $(name);
        img.style.display = url ? "" : "none";
        if (!url) img.removeAttribute("src");
        else if (img.getAttribute("src") !== url) img.src = url;
        $(`${name}-empty`).style.display = url ? "none" : "";
    };
    show("source", _work.imageUrl);
    show("result", _work.result?.url);
    // The picture stays, but it is marked once the settings no longer match it
    const stale = !!_work.result && _work.result.key !== _settingsKey();
    $("result").classList.toggle("wfm-cn-stale", stale);
    $("clear").disabled = !_work.image;
    $("run").disabled = $("preview-all").disabled = _busy;
    _root.querySelectorAll("[data-export]").forEach((b) => { b.disabled = _busy || !_work.image; });
    $("status").textContent = _busy ? t("cnRunning") : stale ? t("cnStale") : "";
    _renderSend();
}

function _renderSend() {
    $("send").innerHTML = sendTargets().map(({ key, label, used }) => `<button type="button" class="wfm-btn wfm-btn-sm"
        data-send="${escapeHtml(key)}" title="${escapeHtml(t("cnSendHint"))}" ${_busy || !_work.image ? "disabled" : ""}>${
        escapeHtml(label + (used ? ` (${t("cnUnitUsed")})` : ""))}</button>`).join("");
}

function _renderParams() {
    $("selected").textContent = labelOf(_work.preprocessor);
    const box = $("params");
    box.innerHTML = "";
    for (const f of _schemas.get(_work.preprocessor) || []) {
        const row = document.createElement("label");
        row.className = "wfm-cn-row";
        const value = _work.params[f.key];
        const attrs = ["min", "max", "step"].filter((k) => f[k] != null).map((k) => `${k}="${escapeHtml(String(f[k]))}"`).join(" ");
        row.innerHTML = `<span>${escapeHtml(f.key)}</span>` + (
            f.type === "COMBO" ? `<select class="wfm-select">${f.choices.map((c, i) => option(i, c, c === value)).join("")}</select>`
                : f.type === "BOOLEAN" ? `<input type="checkbox" ${value ? "checked" : ""}>`
                    : f.type === "STRING" ? `<input type="text" class="wfm-input" value="${escapeHtml(value)}">`
                        : `<input type="number" class="wfm-input" value="${escapeHtml(String(value))}" ${attrs}>`);
        const input = row.querySelector("select, input");
        input.addEventListener("change", () => {
            if (f.type === "COMBO") _work.params[f.key] = f.choices[input.value];
            else if (f.type === "BOOLEAN") _work.params[f.key] = input.checked;
            else if (f.type === "STRING") _work.params[f.key] = input.value;
            else _work.params[f.key] = readNumber(input, f);
            _renderCenter();
        });
        box.appendChild(row);
    }
    $("invert").checked = _work.invert;
}

function _render() {
    _renderPreprocessors();
    _renderCenter();
    _renderParams();
}

/** Main area: "image" (source and result) or "presets". */
function _show(view) {
    _root.querySelectorAll("[data-cn-show]").forEach((b) => b.classList.toggle("wfm-btn-primary", b.dataset.cnShow === view));
    _root.querySelectorAll("[data-cn-view]").forEach((el) => el.classList.toggle("wfm-cn-hidden", el.dataset.cnView !== view));
}

function _template() {
    const e = (key) => escapeHtml(t(key));
    return `
    <div class="wfm-cn-layout">
        <div class="wfm-cn-left">
            <div class="wfm-feeder-pane-header wfm-cn-left-title">${e("cnPreprocessors")}</div>
            <div class="wfm-cn-pane">
                <p class="wfm-cn-note" data-cn="aux-missing" style="display:none;">${e("cnAuxMissing")}</p>
                <div data-cn="preprocessors"></div>
            </div>
        </div>
        <div class="wfm-cn-center">
            <div class="wfm-cn-units">
                <button type="button" class="wfm-btn wfm-btn-sm" data-cn-show="image">${e("cnImages")}</button>
                <button type="button" class="wfm-btn wfm-btn-sm" data-cn-show="presets">${e("cnPresets")}</button>
                <span class="wfm-cn-status" data-cn="status" role="status"></span>
                <span class="wfm-cn-actions" data-cn-view="image">
                    <button type="button" class="wfm-btn wfm-btn-sm" data-cn="clear">${e("cnClearImage")}</button>
                    <button type="button" class="wfm-btn wfm-btn-sm wfm-btn-primary" data-cn="run">▶ ${e("cnRun")}</button>
                </span>
                <span class="wfm-cn-actions" data-cn-view="presets">
                    <button type="button" class="wfm-btn wfm-btn-sm" data-cn="cncc-import" style="display:none;">${e("cnCnccImport")}</button>
                    <button type="button" class="wfm-btn wfm-btn-sm" data-cn="preview-all" title="${e("cnPreviewAllHint")}">${e("cnPreviewAll")}</button>
                </span>
            </div>
            <div class="wfm-cn-presets" data-cn="presets" data-cn-view="presets"></div>
            <div class="wfm-cn-images" data-cn-view="image">
                <label class="wfm-cn-image wfm-cn-drop" data-cn="drop" tabindex="0">
                    <span class="wfm-cn-image-title">${e("cnSource")}</span>
                    <span class="wfm-cn-empty" data-cn="source-empty">${e("cnDropImage")}</span>
                    <img data-cn="source" alt="" style="display:none;">
                    <input type="file" accept="image/*" data-cn="file" style="display:none;">
                </label>
                <div class="wfm-cn-image">
                    <span class="wfm-cn-image-title">${e("cnResult")}</span>
                    <span class="wfm-cn-empty" data-cn="result-empty">${e("cnResultEmpty")}</span>
                    <img data-cn="result" alt="" style="display:none;">
                </div>
            </div>
            <div class="wfm-cn-units wfm-cn-send" data-cn-view="image">
                <strong>${e("cnSendTo")}</strong>
                <span class="wfm-cn-actions" data-cn="send"></span>
                <strong class="wfm-cn-export">${e("cnResult")}:</strong>
                <span class="wfm-cn-actions">
                    <button type="button" class="wfm-btn wfm-btn-sm" data-export="save" title="${e("cnSaveResultHint")}">${e("save")}</button>
                    <button type="button" class="wfm-btn wfm-btn-sm" data-export="download" title="${e("cnDownloadHint")}">${e("cnDownload")}</button>
                    <button type="button" class="wfm-btn wfm-btn-sm" data-export="edit" title="${e("cnEditHint")}">Image Edit</button>
                </span>
            </div>
        </div>
        <div class="wfm-cn-right">
            <div class="wfm-feeder-pane-header">${e("cnPreprocessor")}: <span data-cn="selected" style="text-transform:none;"></span></div>
            <div data-cn="params"></div>
            <label class="wfm-cn-check" title="${e("cnInvertHint")}"><input type="checkbox" data-cn="invert"> ${e("cnInvert")}</label>
            <div class="wfm-cn-model" style="margin-top:8px;">
                <input type="text" class="wfm-input" data-cn="preset-name" maxlength="100" placeholder="${e("cnPresetName")}" aria-label="${e("cnPresetName")}">
                <button type="button" class="wfm-btn wfm-btn-sm" data-cn="preset-save">${e("save")}</button>
            </div>
            <label class="wfm-cn-check"><input type="checkbox" data-cn="preset-thumb" checked> ${e("cnSaveThumb")}</label>
        </div>
    </div>`;
}

export function initControlNetTab() {
    _root = document.getElementById("wfm-tab-controlnet");
    if (!_root) return;
    _root.innerHTML = _template();
    document.querySelector('.wfm-tab[data-tab="controlnet"]')?.addEventListener("click", _open);

    _root.querySelectorAll("[data-cn-show]").forEach((btn) => btn.addEventListener("click", () => _show(btn.dataset.cnShow)));
    _show("image");
    $("preprocessors").addEventListener("click", (e) => {
        const item = e.target.closest(".wfm-cn-item");
        if (item) _selectPreprocessor(item.dataset.type || null);
    });
    bindDrop($("drop"), $("file"), async (file) => {
        const img = await uploadControlImage(file);
        Object.assign(_work, { image: img.name, imageUrl: img.url });
        _renderCenter();
    });
    $("clear").addEventListener("click", () => {
        Object.assign(_work, { image: "", imageUrl: "", result: null });
        _renderCenter();
    });
    $("send").addEventListener("click", (e) => {
        const btn = e.target.closest("[data-send]");
        if (btn) _send(btn.dataset.send);
    });
    _root.querySelectorAll("[data-export]").forEach((btn) => btn.addEventListener("click", () => _whileBusy(_exports[btn.dataset.export])));
    $("run").addEventListener("click", _run);
    $("preview-all").addEventListener("click", _previewAll);
    $("cncc-import").addEventListener("click", _importCncc);
    $("preset-save").addEventListener("click", _savePreset);
    $("invert").addEventListener("change", (e) => { _work.invert = e.target.checked; _renderCenter(); });
    _render();
}
