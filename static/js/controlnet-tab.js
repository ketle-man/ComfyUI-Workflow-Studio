/**
 * controlnet-tab.js — GenerateUI > ControlNet subtab (UI based on ComfyUI-CNCC).
 *
 * Drop an image, run a preprocessor and see the result: this part needs no workflow. An enabled
 * unit is added to the loaded workflow when it is generated (controlnet-inject.js); the loaded
 * workflow itself is never changed.
 */

import { showToast } from "./app.js";
import { comfyUI } from "./comfyui-client.js";
import { escapeHtml } from "./util.js";
import { t } from "./i18n.js";
import { buildPreviewGraph, canInpaint, classifyControlModel, injectControlNet, methodFitsWorkflow, METHODS_WITHOUT_RANGE, misplacedPatches, needsMask } from "./controlnet-inject.js";

const API = "/api/wfm/controlnet/presets";
const UNIT_COUNT = 3;
const MASK_MAX = 2048;       // longest side of the mask canvas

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

const METHOD_GROUPS = [["standard", "ControlNet"], ["inpaint", "Inpaint"], ["inpaintMask", "Inpaint"], ["anima", "Anima (LLLite)"], ["animaInpaint", "Anima (LLLite)"], ["mossMap", "MOSS-Image"], ["mossEdit", "MOSS-Image"],
    ["zimage", "Z-Image / Qwen-Image 2.1"], ["qwenPatch", "Qwen-Image"], ["qwenInpaint", "Qwen-Image"]];
const UNION_TYPES = ["auto", "openpose", "depth", "hed/pidi/scribble/ted", "canny/lineart/anime_lineart/mlsd", "normal", "segment", "tile", "repaint"];

const _newUnit = () => ({
    enabled: false, image: "", imageUrl: "", preprocessor: null, params: {}, invert: false,
    maskCanvas: null, mask: "",   // painted white on transparent; uploaded name, "" = not uploaded yet
    result: null,            // { url, key } of the last preprocessor run
    method: "", model: "", strength: 1, start: 0, end: 1, unionType: "auto", mapSlot: "depth", inpaint: false,
});
const _units = Array.from({ length: UNIT_COUNT }, _newUnit);
let _active = 0;
let _root = null;
let _opened = false;
let _busy = false;
let _presets = [];
let _models = null;          // [{ method, name }] once loaded
let _available = null;       // Set of installed preprocessor node names
const _schemas = new Map();  // node name → [{ key, type, choices, default, min, max, step }]

const _unit = () => _units[_active];
const $ = (name) => _root.querySelector(`[data-cn="${name}"]`);
const _viewUrl = (img) => `${comfyUI.baseUrl}/api/view?${new URLSearchParams({ filename: img.filename, subfolder: img.subfolder || "", type: img.type })}`;
const _settingsKey = (u) => JSON.stringify([u.image, u.preprocessor, u.params, u.invert]);
const _error = (err) => showToast(t("errorWithMsg", err.message), "error");

// ============================================
// Used by generate-tab.js
// ============================================

/** Adds the enabled units to a copy of the workflow (returned as is when none is enabled). */
export async function applyControlNetUnits(workflow) {
    const units = _units.filter((u) => u.enabled);
    if (!units.length) return workflow;
    _units.forEach((u, i) => {
        if (u.enabled && !u.image) throw new Error(t("cnUnitNoImage", i + 1));
        if (u.enabled && !u.model) throw new Error(t("cnUnitNoModel", i + 1));
        if (u.enabled && needsMask(u) && !_hasMask(u)) throw new Error(t("cnUnitNoMask", i + 1));
    });
    for (const u of units) if (needsMask(u) && !u.mask) await _uploadMask(u);
    try {
        return injectControlNet(workflow, units);
    } catch (err) {
        const key = { noSampler: "cnErrNoSampler", noVae: "cnErrNoVae", noTextEncode: "cnErrNoTextEncode" }[err.code];
        throw key ? new Error(t(key)) : err;
    }
}

/** Called when the subtab is shown: the lists are loaded only once it is used. */
export async function openControlNetTab() {
    if (!_root) return;
    if (_opened) { _renderFit(); return; }
    _opened = true;
    await Promise.all([_loadPreprocessors(), _loadModels(), _loadPresets(), _checkCncc()]);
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
        _error(err);
    }
    _renderPreprocessors();
}

async function _loadModels() {
    const [nets, patches, loras] = await Promise.all([comfyUI.fetchControlNets(), comfyUI.fetchModelPatches(), comfyUI.fetchLoras()]);
    const misplaced = misplacedPatches(nets, patches);
    $("misplaced").textContent = misplaced.length ? t("cnMisplaced", misplaced.join(", ")) : "";
    $("misplaced").style.display = misplaced.length ? "" : "none";
    _models = [["controlnet", nets], ["patch", patches], ["lora", loras]].flatMap(([source, names]) =>
        names.map((name) => ({ name, method: classifyControlModel(source, name) })).filter((m) => m.method));
    _renderApply();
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
        _error(err);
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
// Source image
// ============================================

async function _setImage(file) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
        showToast(t("cnNotImage"), "error");
        return;
    }
    const unit = _unit();
    try {
        // Not overwriting: another workflow may use a different image of the same name
        const up = await comfyUI.uploadImage(file, file.name, false, "wfs_controlnet");
        unit.image = up.subfolder ? `${up.subfolder}/${up.name}` : up.name;
        unit.imageUrl = _viewUrl({ filename: up.name, subfolder: up.subfolder, type: "input" });
        unit.maskCanvas = null;
        _renderCenter();
    } catch (err) {
        _error(err);
    }
}

// ============================================
// Mask (inpaint models): white = area to repaint, the same as the masks of the Image Edit tab
// ============================================

function _hasMask(unit) {
    const c = unit.maskCanvas;
    if (!c) return false;
    const data = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    for (let i = 3; i < data.length; i += 4) if (data[i]) return true;
    return false;
}

async function _uploadMask(unit) {
    const c = document.createElement("canvas");
    c.width = unit.maskCanvas.width;
    c.height = unit.maskCanvas.height;
    const ctx = c.getContext("2d");
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(unit.maskCanvas, 0, 0);
    const blob = await new Promise((resolve) => c.toBlob(resolve, "image/png"));
    // Not overwriting: a queued run may still need the previous mask
    const up = await comfyUI.uploadImage(blob, "mask.png", false, "wfs_controlnet");
    unit.mask = up.subfolder ? `${up.subfolder}/${up.name}` : up.name;
}

/** Shows the mask of the active unit over the source image (created once the image has a size). */
function _renderMask() {
    const unit = _unit();
    const img = $("source");
    const on = needsMask(unit) && !!unit.imageUrl;
    $("mask-tools").style.display = on ? "" : "none";
    $("mask-box").querySelector("canvas")?.remove();
    if (!on || !img.complete || !img.naturalWidth || img.getAttribute("src") !== unit.imageUrl) return;
    if (!unit.maskCanvas) {
        const scale = Math.min(1, MASK_MAX / Math.max(img.naturalWidth, img.naturalHeight));
        unit.maskCanvas = document.createElement("canvas");
        unit.maskCanvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        unit.maskCanvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        unit.maskCanvas.className = "wfm-cn-mask";
        unit.mask = "";
        _bindBrush(unit);
    }
    $("mask-box").appendChild(unit.maskCanvas);
}

function _bindBrush(unit) {
    const c = unit.maskCanvas;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    let last = null;
    const draw = (e) => {
        const r = c.getBoundingClientRect();
        // object-fit: contain leaves bars on two sides of the canvas box
        const scale = Math.min(r.width / c.width, r.height / c.height);
        const x = (e.clientX - r.left - (r.width - c.width * scale) / 2) / scale;
        const y = (e.clientY - r.top - (r.height - c.height * scale) / 2) / scale;
        ctx.globalCompositeOperation = $("mask-erase").checked || e.buttons === 2 ? "destination-out" : "source-over";
        ctx.strokeStyle = "#fff";
        ctx.lineCap = ctx.lineJoin = "round";
        ctx.lineWidth = Number($("mask-size").value) / scale;
        ctx.beginPath();
        ctx.moveTo(...(last || [x, y]));
        ctx.lineTo(x, y);
        ctx.stroke();
        last = [x, y];
        unit.mask = "";
    };
    c.addEventListener("pointerdown", (e) => {
        if (e.button !== 0 && e.button !== 2) return;
        c.setPointerCapture(e.pointerId);
        last = null;
        draw(e);
    });
    c.addEventListener("pointermove", (e) => { if (last && e.buttons) draw(e); });
    for (const type of ["pointerup", "pointercancel"]) c.addEventListener(type, () => { last = null; });
    c.addEventListener("contextmenu", (e) => e.preventDefault());
    c.addEventListener("click", (e) => e.preventDefault());     // the label would open the file dialog
}

/** Loads a black and white picture as the mask (stretched to the source image). */
async function _loadMaskFile(file) {
    const c = _unit().maskCanvas;
    if (!file || !c) return;
    try {
        const bmp = await createImageBitmap(file);
        const ctx = c.getContext("2d");
        ctx.globalCompositeOperation = "copy";
        ctx.drawImage(bmp, 0, 0, c.width, c.height);
        const pic = ctx.getImageData(0, 0, c.width, c.height);
        for (let i = 0; i < pic.data.length; i += 4) {
            pic.data[i + 3] = pic.data[i] * pic.data[i + 3] / 255;
            pic.data[i] = pic.data[i + 1] = pic.data[i + 2] = 255;
        }
        ctx.putImageData(pic, 0, 0);
        _unit().mask = "";
    } catch (err) {
        _error(err);
    }
}

/** A dropped file, or an image dragged from this page (generated result, preview...). */
async function _droppedFile(dataTransfer) {
    if (dataTransfer.files[0]) return dataTransfer.files[0];
    const url = dataTransfer.getData("text/uri-list").split("\n")[0].trim();
    if (!url || new URL(url).origin !== location.origin) return null;
    const blob = await (await fetch(url)).blob();
    return new File([blob], `dropped.${blob.type.split("/")[1] || "png"}`, { type: blob.type });
}

// ============================================
// Preprocessor run
// ============================================

async function _runPreprocessor(unit) {
    const { images } = await comfyUI.generate(buildPreviewGraph(unit), { seedMode: "workflow", quietVram: true });
    if (!images[0]) throw new Error(t("cnNoResult"));
    return _viewUrl(images[0]);
}

/** Runs fn with the buttons locked. ComfyUI's client handles one run at a time. */
async function _whileBusy(fn) {
    if (!_unit().image) { showToast(t("cnDropFirst"), "warning"); return; }
    if (_busy || comfyUI.generating) { showToast(t("cnBusy"), "warning"); return; }
    _busy = true;
    const genBtn = document.getElementById("wfm-gen-generate-btn");
    if (genBtn) genBtn.disabled = true;
    _renderCenter();
    try {
        await fn();
    } catch (err) {
        _error(err);
    } finally {
        _busy = false;
        if (genBtn) genBtn.disabled = !comfyUI.connected;
        _renderCenter();
    }
}

const _run = () => _whileBusy(async () => {
    const unit = _unit();
    const key = _settingsKey(unit);
    unit.result = { url: await _runPreprocessor(unit), key };
});

const _previewAll = () => _whileBusy(async () => {
    const { image } = _unit();
    let failed = 0;
    for (const [i, p] of _presets.entries()) {
        $("status").textContent = t("cnPreviewAllProgress", i + 1, _presets.length);
        try {
            p.previewUrl = await _runPreprocessor({ image, preprocessor: p.preprocessor, params: p.params, invert: p.invert });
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

async function _selectPreprocessor(type, params, invert) {
    const unit = _unit();
    try {
        const fields = type ? await _fetchSchema(type) : [];
        unit.preprocessor = type;
        unit.params = _fillParams(fields, params);
        if (invert !== undefined) unit.invert = !!invert;
        _render();
    } catch (err) {
        _error(err);
    }
}

async function _imageToThumbnail(url) {
    const bmp = await createImageBitmap(await (await fetch(url)).blob());
    const scale = Math.min(1, 160 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bmp.width * scale));
    canvas.height = Math.max(1, Math.round(bmp.height * scale));
    canvas.getContext("2d").drawImage(bmp, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/png");
}

async function _savePreset() {
    const unit = _unit();
    const name = $("preset-name").value.trim();
    if (!name) { showToast(t("cnPresetNameRequired"), "warning"); return; }
    if (!unit.preprocessor) { showToast(t("cnSelectPreprocessorFirst"), "warning"); return; }
    if (_presets.some((p) => p.name === name) && !confirm(t("cnPresetOverwrite", name))) return;
    try {
        // The picture is used only when it shows the settings being saved
        const showsThis = unit.result?.key === _settingsKey(unit) && $("preset-thumb").checked;
        const thumbnail = showsThis ? await _imageToThumbnail(unit.result.url) : null;
        await _presetApi("/save", { name, preprocessor: unit.preprocessor, params: unit.params, invert: unit.invert, thumbnail });
        $("preset-name").value = "";
        showToast(t("presetSavedName", name), "success");
        await _loadPresets();
    } catch (err) {
        _error(err);
    }
}

async function _deletePreset(preset) {
    if (!confirm(t("cnPresetDeleteConfirm", preset.name))) return;
    try {
        await _presetApi("/delete", { id: preset.id });
        showToast(t("presetDeleted", preset.name), "success");
        await _loadPresets();
    } catch (err) {
        _error(err);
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
        _error(err);
    } finally {
        btn.disabled = false;
    }
}

// ============================================
// Rendering
// ============================================

const _option = (value, label, selected) => `<option value="${escapeHtml(String(value))}" ${selected ? "selected" : ""}>${escapeHtml(String(label))}</option>`;

function _renderPreprocessors() {
    const current = _unit().preprocessor;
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
        const src = p.previewUrl || (p.has_thumbnail ? `${API}/thumbnail?id=${p.id}&v=${encodeURIComponent(p.updated_at || "")}` : "");
        const tile = document.createElement("div");
        tile.className = "wfm-cn-preset";
        tile.innerHTML = `
            <button type="button" class="wfm-cn-preset-main" title="${escapeHtml(labelOf(p.preprocessor))}">
                ${src ? `<img src="${escapeHtml(src)}" alt="">` : `<span class="wfm-cn-preset-noimg">${escapeHtml(labelOf(p.preprocessor))}</span>`}
                <span class="wfm-cn-preset-name">${escapeHtml(p.name)}</span>
            </button>
            <button type="button" class="wfm-cn-preset-del" title="${escapeHtml(t("delete"))}" aria-label="${escapeHtml(t("delete"))}">×</button>`;
        tile.querySelector(".wfm-cn-preset-main").addEventListener("click", () => _selectPreprocessor(p.preprocessor, p.params, p.invert));
        tile.querySelector(".wfm-cn-preset-del").addEventListener("click", () => _deletePreset(p));
        grid.appendChild(tile);
    }
}

function _renderCenter() {
    const unit = _unit();
    _root.querySelectorAll(".wfm-cn-unit-btn").forEach((btn, i) => {
        btn.classList.toggle("active", i === _active);
        btn.classList.toggle("wfm-cn-on", _units[i].enabled);
    });
    const show = (name, url) => {
        const img = $(name);
        img.style.display = url ? "" : "none";
        if (!url) img.removeAttribute("src");
        else if (img.getAttribute("src") !== url) img.src = url;
        $(`${name}-empty`).style.display = url ? "none" : "";
    };
    show("source", unit.imageUrl);
    show("result", unit.result?.url);
    // The picture stays, but it is marked once the settings no longer match it
    const stale = !!unit.result && unit.result.key !== _settingsKey(unit);
    $("result").classList.toggle("wfm-cn-stale", stale);
    _renderMask();
    $("clear").disabled = !unit.image;
    $("run").disabled = $("preview-all").disabled = _busy;
    $("status").textContent = _busy ? t("cnRunning") : stale ? t("cnStale") : "";
}

function _renderParams() {
    const unit = _unit();
    $("selected").textContent = labelOf(unit.preprocessor);
    const box = $("params");
    box.innerHTML = "";
    for (const f of _schemas.get(unit.preprocessor) || []) {
        const row = document.createElement("label");
        row.className = "wfm-cn-row";
        const value = unit.params[f.key];
        const attrs = ["min", "max", "step"].filter((k) => f[k] != null).map((k) => `${k}="${escapeHtml(String(f[k]))}"`).join(" ");
        row.innerHTML = `<span>${escapeHtml(f.key)}</span>` + (
            f.type === "COMBO" ? `<select class="wfm-select">${f.choices.map((c, i) => _option(i, c, c === value)).join("")}</select>`
                : f.type === "BOOLEAN" ? `<input type="checkbox" ${value ? "checked" : ""}>`
                    : f.type === "STRING" ? `<input type="text" class="wfm-input" value="${escapeHtml(value)}">`
                        : `<input type="number" class="wfm-input" value="${escapeHtml(String(value))}" ${attrs}>`);
        const input = row.querySelector("select, input");
        input.addEventListener("change", () => {
            if (f.type === "COMBO") unit.params[f.key] = f.choices[input.value];
            else if (f.type === "BOOLEAN") unit.params[f.key] = input.checked;
            else if (f.type === "STRING") unit.params[f.key] = input.value;
            else unit.params[f.key] = _number(input, f);
            _renderCenter();
        });
        box.appendChild(row);
    }
    $("invert").checked = unit.invert;
}

/** Value of a number field, kept inside its range (an empty field goes back to the default). */
function _number(input, { min = -Infinity, max = Infinity, default: fallback = 0, type } = {}) {
    let v = input.value.trim() === "" ? NaN : Number(input.value);
    if (!Number.isFinite(v)) v = fallback;
    v = Math.min(max, Math.max(min, type === "INT" ? Math.round(v) : v));
    input.value = v;
    return v;
}

function _renderApply() {
    const unit = _unit();
    $("enabled").checked = unit.enabled;
    const groups = new Map();
    for (const m of _models || []) {
        const label = METHOD_GROUPS.find(([method]) => method === m.method)[1];
        if (!groups.has(label)) groups.set(label, []);
        groups.get(label).push(m);
    }
    $("model").innerHTML = _option("", _models ? t("cnSelectModel") : t("loading"), !unit.model)
        + [...groups].map(([label, models]) => `<optgroup label="${escapeHtml(label)}">${models
            .map((m) => _option(JSON.stringify([m.method, m.name]), m.name, m.method === unit.method && m.name === unit.model)).join("")}</optgroup>`).join("");
    $("strength").value = unit.strength;
    $("start").value = unit.start;
    $("end").value = unit.end;
    $("start").disabled = $("end").disabled = METHODS_WITHOUT_RANGE.has(unit.method);
    $("union-row").style.display = unit.method === "standard" && /union|promax/i.test(unit.model) ? "" : "none";
    $("union").value = unit.unionType;
    $("inpaint-row").style.display = canInpaint(unit) ? "" : "none";
    $("inpaint").checked = unit.inpaint;
    $("map-row").style.display = unit.method === "mossMap" ? "" : "none";
    $("map").value = unit.mapSlot;
    _renderFit();
}

/** Hint under the model: nothing loaded / made for another model family. Also marks the subtab. */
function _renderFit() {
    const unit = _unit();
    const wf = comfyUI.currentWorkflow;
    const hint = !unit.enabled ? "" : !wf ? t("cnHintNoWorkflow")
        : needsMask(unit) && methodFitsWorkflow(unit.method, unit.model, wf) ? t("cnHintMask") : unit.model && !methodFitsWorkflow(unit.method, unit.model, wf) ? t("cnHintMismatch") : "";
    $("hint").textContent = hint;
    $("hint").style.display = hint ? "" : "none";
    const count = _units.filter((u) => u.enabled).length;
    const btn = document.querySelector('.wfm-gen-subtab-btn[data-subtab="controlnet"]');
    if (btn) {
        btn.textContent = count ? `ControlNet ●${count}` : "ControlNet";
        btn.title = count ? t("cnEnabledCount", count) : "";
    }
}

function _render() {
    _renderPreprocessors();
    _renderCenter();
    _renderParams();
    _renderApply();
}

function _template() {
    const e = (key) => escapeHtml(t(key));
    return `
    <div class="wfm-cn-layout">
        <div class="wfm-cn-left">
            <div class="wfm-cn-switch">
                <button type="button" class="wfm-btn wfm-btn-sm wfm-btn-primary" data-cn-pane="preprocessors">${e("cnPreprocessors")}</button>
                <button type="button" class="wfm-btn wfm-btn-sm" data-cn-pane="presets">${e("cnPresets")}</button>
            </div>
            <div class="wfm-cn-pane" data-cn="pane-preprocessors">
                <p class="wfm-cn-note" data-cn="aux-missing" style="display:none;">${e("cnAuxMissing")}</p>
                <div data-cn="preprocessors"></div>
            </div>
            <div class="wfm-cn-pane" data-cn="pane-presets" style="display:none;">
                <button type="button" class="wfm-btn wfm-btn-sm" data-cn="preview-all" title="${e("cnPreviewAllHint")}">${e("cnPreviewAll")}</button>
                <button type="button" class="wfm-btn wfm-btn-sm" data-cn="cncc-import" style="display:none;">${e("cnCnccImport")}</button>
                <div class="wfm-cn-presets" data-cn="presets"></div>
            </div>
        </div>
        <div class="wfm-cn-center">
            <div class="wfm-cn-units">
                ${_units.map((_, i) => `<button type="button" class="wfm-btn wfm-btn-sm wfm-cn-unit-btn" data-unit="${i}">${e("cnUnit")} ${i + 1}</button>`).join("")}
                <span class="wfm-cn-status" data-cn="status" role="status"></span>
                <button type="button" class="wfm-btn wfm-btn-sm" data-cn="clear">${e("cnClearImage")}</button>
                <button type="button" class="wfm-btn wfm-btn-sm wfm-btn-primary" data-cn="run">▶ ${e("cnRun")}</button>
            </div>
            <div class="wfm-cn-images">
                <label class="wfm-cn-image wfm-cn-drop" data-cn="drop" tabindex="0">
                    <span class="wfm-cn-image-title">${e("cnSource")}</span>
                    <span class="wfm-cn-empty" data-cn="source-empty">${e("cnDropImage")}</span>
                    <img data-cn="source" alt="" style="display:none;">
                    <span class="wfm-cn-mask-box" data-cn="mask-box"></span>
                    <input type="file" accept="image/*" data-cn="file" style="display:none;">
                </label>
                <div class="wfm-cn-image">
                    <span class="wfm-cn-image-title">${e("cnResult")}</span>
                    <span class="wfm-cn-empty" data-cn="result-empty">${e("cnResultEmpty")}</span>
                    <img data-cn="result" alt="" style="display:none;">
                </div>
            </div>
            <div class="wfm-cn-units" data-cn="mask-tools" style="display:none;">
                <strong style="font-size:12px;">${e("cnMask")}</strong>
                <label class="wfm-cn-check">${e("cnBrushSize")} <input type="range" data-cn="mask-size" min="4" max="150" value="40"></label>
                <label class="wfm-cn-check" title="${e("cnEraserHint")}"><input type="checkbox" data-cn="mask-erase"> ${e("cnEraser")}</label>
                <button type="button" class="wfm-btn wfm-btn-sm" data-cn="mask-clear">${e("cnMaskClear")}</button>
                <label class="wfm-btn wfm-btn-sm" title="${e("cnMaskLoadHint")}">${e("cnMaskLoad")}<input type="file" accept="image/*" data-cn="mask-file" style="display:none;"></label>
            </div>
        </div>
        <div class="wfm-cn-right">
            <div class="wfm-feeder-pane-header">${e("cnApplySection")}</div>
            <label class="wfm-cn-check"><input type="checkbox" data-cn="enabled"> ${e("cnEnable")}</label>
            <div class="wfm-cn-model">
                <select class="wfm-select" data-cn="model" aria-label="${e("cnModel")}"></select>
                <button type="button" class="wfm-btn wfm-btn-sm" data-cn="reload" title="${e("refresh")}" aria-label="${e("refresh")}">↻</button>
            </div>
            <p class="wfm-cn-note" data-cn="misplaced" style="display:none;"></p>
            <p class="wfm-cn-note" data-cn="hint" style="display:none;"></p>
            <label class="wfm-cn-row" data-cn="union-row"><span>${e("cnUnionType")}</span><select class="wfm-select" data-cn="union">${UNION_TYPES.map((v) => _option(v, v)).join("")}</select></label>
            <label class="wfm-cn-check" data-cn="inpaint-row"><input type="checkbox" data-cn="inpaint"> ${e("cnInpaint")}</label>
            <label class="wfm-cn-row" data-cn="map-row"><span>${e("cnMapType")}</span><select class="wfm-select" data-cn="map">${_option("depth", t("cnMapDepth"))}${_option("color", t("cnMapColor"))}</select></label>
            <label class="wfm-cn-row"><span>${e("cnStrength")}</span><input type="number" class="wfm-input" data-cn="strength" min="0" max="2" step="0.05"></label>
            <label class="wfm-cn-row"><span>${e("cnStart")}</span><input type="number" class="wfm-input" data-cn="start" min="0" max="1" step="0.05"></label>
            <label class="wfm-cn-row"><span>${e("cnEnd")}</span><input type="number" class="wfm-input" data-cn="end" min="0" max="1" step="0.05"></label>

            <div class="wfm-feeder-pane-header" style="margin-top:14px;">${e("cnPreprocessor")}: <span data-cn="selected" style="text-transform:none;"></span></div>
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
    _root = document.getElementById("wfm-gen-subtab-controlnet");
    if (!_root) return;
    _root.innerHTML = _template();

    _root.querySelectorAll("[data-cn-pane]").forEach((btn) => btn.addEventListener("click", () => {
        _root.querySelectorAll("[data-cn-pane]").forEach((b) => {
            b.classList.toggle("wfm-btn-primary", b === btn);
            $(`pane-${b.dataset.cnPane}`).style.display = b === btn ? "" : "none";
        });
    }));
    $("preprocessors").addEventListener("click", (e) => {
        const item = e.target.closest(".wfm-cn-item");
        if (item) _selectPreprocessor(item.dataset.type || null);
    });
    _root.querySelectorAll(".wfm-cn-unit-btn").forEach((btn) => btn.addEventListener("click", () => {
        _active = Number(btn.dataset.unit);
        _render();
    }));

    const drop = $("drop");
    const file = $("file");
    file.addEventListener("change", () => { _setImage(file.files[0]); file.value = ""; });
    drop.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); file.click(); }
    });
    drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("drag-over"); });
    drop.addEventListener("dragleave", () => drop.classList.remove("drag-over"));
    drop.addEventListener("drop", (e) => {
        e.preventDefault();
        e.stopPropagation();
        drop.classList.remove("drag-over");
        _droppedFile(e.dataTransfer).then(_setImage).catch(_error);
    });

    $("clear").addEventListener("click", () => {
        Object.assign(_unit(), { image: "", imageUrl: "", maskCanvas: null, result: null });
        _renderCenter();
    });
    $("source").addEventListener("load", _renderMask);
    $("mask-clear").addEventListener("click", () => {
        const c = _unit().maskCanvas;
        c?.getContext("2d").clearRect(0, 0, c.width, c.height);
        _unit().mask = "";
    });
    $("mask-file").addEventListener("change", (e) => { _loadMaskFile(e.target.files[0]); e.target.value = ""; });
    $("run").addEventListener("click", _run);
    $("preview-all").addEventListener("click", _previewAll);
    $("cncc-import").addEventListener("click", _importCncc);
    $("preset-save").addEventListener("click", _savePreset);
    $("reload").addEventListener("click", () => _loadModels().then(() => showToast(t("modelListsRefreshed"), "success")));
    $("invert").addEventListener("change", (e) => { _unit().invert = e.target.checked; _renderCenter(); });

    $("enabled").addEventListener("change", (e) => { _unit().enabled = e.target.checked; _renderCenter(); _renderFit(); });
    $("model").addEventListener("change", (e) => {
        const [method, model] = e.target.value ? JSON.parse(e.target.value) : ["", ""];
        Object.assign(_unit(), { method, model, enabled: !!model });
        _renderCenter();
        _renderApply();
    });
    $("union").addEventListener("change", (e) => { _unit().unionType = e.target.value; _renderCenter(); _renderFit(); });
    $("inpaint").addEventListener("change", (e) => { _unit().inpaint = e.target.checked; _renderCenter(); _renderFit(); });
    $("map").addEventListener("change", (e) => { _unit().mapSlot = e.target.value; });
    for (const [key, max, fallback] of [["strength", 2, 1], ["start", 1, 0], ["end", 1, 1]]) {
        $(key).addEventListener("change", (e) => { _unit()[key] = _number(e.target, { min: 0, max, default: fallback }); });
    }
    _render();
}
