/**
 * controlnet-units.js — GenerateUI > ControlNet subtab: what is applied when generating.
 *
 * A unit = control image + ControlNet model + strength. The control image is made in the ControlNet
 * tab (controlnet-tab.js) and sent here, or a finished one is dropped. Enabled units are added to a
 * copy of the loaded workflow (controlnet-inject.js), which itself is not changed by them.
 *
 * ControlNets that are already in the loaded workflow are listed in front of the units. They have the
 * same shape plus `node`, and edits are written to the workflow like those of the Model subtab.
 */

import { showToast } from "./app.js";
import { comfyUI } from "./comfyui-client.js";
import { comfyEditor } from "./comfyui-editor.js";
import { comfyWorkflow } from "./comfyui-workflow.js";
import { escapeHtml, inputImageUrl } from "./util.js";
import { t } from "./i18n.js";
import { canInpaint, classifyControlModel, injectControlNet, methodFitsWorkflow, METHODS_WITHOUT_RANGE, misplacedPatches, needsMask } from "./controlnet-inject.js";
import { editControlNet, findControlNets, setControlImage, withoutControlNets } from "./controlnet-workflow.js";

const UNIT_COUNT = 3;
const MASK_MAX = 2048;       // longest side of the mask canvas
const NO_IMAGE = { name: "", url: "" };

const METHOD_GROUPS = [["standard", "ControlNet"], ["inpaint", "Inpaint"], ["inpaintMask", "Inpaint"], ["anima", "Anima (LLLite)"], ["animaInpaint", "Anima (LLLite)"], ["mossMap", "MOSS-Image"], ["mossEdit", "MOSS-Image"],
    ["zimage", "Z-Image / Qwen-Image 2.1"], ["qwenPatch", "Qwen-Image"], ["qwenInpaint", "Qwen-Image"]];
const UNION_TYPES = ["auto", "openpose", "depth", "hed/pidi/scribble/ted", "canny/lineart/anime_lineart/mlsd", "normal", "segment", "tile", "repaint"];

const _newUnit = () => ({
    enabled: false,
    // { name in the input folder, url }. Inpaint models repaint the picture itself, so the picture
    // a control map was made from is kept next to it. Both are the same for a dropped image.
    control: NO_IMAGE, source: NO_IMAGE,
    label: "",                    // preprocessor the control image was made with
    maskCanvas: null, mask: "",   // painted white on transparent; uploaded name, "" = not uploaded yet
    method: "", model: "", strength: 1, start: 0, end: 1, unionType: "auto", mapSlot: "depth", inpaint: false,
});
const _units = Array.from({ length: UNIT_COUNT }, _newUnit);
let _wfUnits = [];           // ControlNets of the loaded workflow
let _wf = null;              // workflow _wfUnits was read from
const _off = new Set();      // node ids of its ControlNets that are turned off
let _active = "u0";          // "u<index>" = unit, "w<node id>" = ControlNet of the workflow
let _root = null;
let _opened = false;
let _cncc = null;            // [{ name, type }] presets of ComfyUI-CNCC once loaded
let _models = null;          // [{ method, name }] once loaded

const _entries = () => [
    ..._wfUnits.map((unit, i) => ({ key: `w${unit.node.id}`, label: `${t("cnInWorkflow")} ${i + 1}`, unit })),
    ..._units.map((unit, i) => ({ key: `u${i}`, label: `${t("cnUnit")} ${i + 1}`, unit })),
];
const _unit = () => (_entries().find((e) => e.key === _active) || _entries()[0]).unit;
const _masked = (unit) => !unit.node && needsMask(unit);     // the mask of a workflow's ControlNet is up to the workflow
/** The node works on the picture itself: inpaint models, and CNCC, which always runs its own preset. */
const _takesSource = (unit) => !!unit.node && (needsMask(unit) || unit.preset != null);
const _image = (unit) => (_masked(unit) ? unit.source : unit.control);
const $ = (name) => _root.querySelector(`[data-cn="${name}"]`);

// ============================================
// Shared with controlnet-tab.js
// ============================================

export const viewUrl = (img) => `${comfyUI.baseUrl}/api/view?${new URLSearchParams({ filename: img.filename, subfolder: img.subfolder || "", type: img.type })}`;
export const showError = (err) => showToast(t("errorWithMsg", err.message), "error");
export const option = (value, label, selected) => `<option value="${escapeHtml(String(value))}" ${selected ? "selected" : ""}>${escapeHtml(String(label))}</option>`;

/** Uploads an image to the input folder. Returns { name, url }. */
export async function uploadControlImage(file, name = file.name) {
    // Not overwriting: another workflow or a queued run may use a different image of the same name
    const up = await comfyUI.uploadImage(file, name, false, "wfs_controlnet");
    return {
        name: up.subfolder ? `${up.subfolder}/${up.name}` : up.name,
        url: viewUrl({ filename: up.name, subfolder: up.subfolder, type: "input" }),
    };
}

/** A dropped file, or an image dragged from this page (generated result, preview...). */
export async function droppedFile(dataTransfer) {
    if (dataTransfer.files[0]) return dataTransfer.files[0];
    const url = dataTransfer.getData("text/uri-list").split("\n")[0].trim();
    if (!url || new URL(url).origin !== location.origin) return null;
    const blob = await (await fetch(url)).blob();
    return new File([blob], `dropped.${blob.type.split("/")[1] || "png"}`, { type: blob.type });
}

/** Click, keyboard and drop on an image box: onFile gets the chosen image file. */
export function bindDrop(drop, fileInput, onFile) {
    const take = (file) => {
        if (!file) return;
        if (!file.type.startsWith("image/")) { showToast(t("cnNotImage"), "error"); return; }
        return onFile(file);
    };
    fileInput.addEventListener("change", () => {
        const file = fileInput.files[0];
        fileInput.value = "";
        Promise.resolve(take(file)).catch(showError);
    });
    drop.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fileInput.click(); }
    });
    drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("drag-over"); });
    drop.addEventListener("dragleave", () => drop.classList.remove("drag-over"));
    drop.addEventListener("drop", (e) => {
        e.preventDefault();
        e.stopPropagation();
        drop.classList.remove("drag-over");
        droppedFile(e.dataTransfer).then(take).catch(showError);
    });
}

/** Value of a number field, kept inside its range (an empty field goes back to the default). */
export function readNumber(input, { min = -Infinity, max = Infinity, default: fallback = 0, type } = {}) {
    let v = input.value.trim() === "" ? NaN : Number(input.value);
    if (!Number.isFinite(v)) v = fallback;
    v = Math.min(max, Math.max(min, type === "INT" ? Math.round(v) : v));
    input.value = v;
    return v;
}

/** Where the ControlNet tab can send an image: the workflow's ControlNets and the units. */
export function sendTargets() {
    _readWorkflow();
    return _entries().map(({ key, label, unit }) => ({ key, label, used: !!unit.control.name, takesSource: _takesSource(unit) }));
}

/**
 * Puts an image in a unit and shows it in GenerateUI. The model and its settings stay.
 * preset: { name, type } of the preset it was made with. A CNCC node switches to its own preset of that name.
 */
export async function sendToUnit(key, { control, source, label, preset }) {
    if (preset) await _loadCncc();
    const { unit } = _entries().find((e) => e.key === key);
    if (unit.node) {
        const raw = _takesSource(unit);
        const same = unit.preset != null && preset && _cncc.find((p) => p.name === preset.name && p.type === preset.type);
        _editWorkflow((wf) => {
            setControlImage(wf, unit.node, raw ? source.name : control.name, !raw);
            if (same) editControlNet(wf, unit.node, { preset: same.name });
        }, true);
        if (unit.preset != null) showToast(t("cnCnccPreprocess", same?.name || unit.preset), "info", 6000);
    } else {
        _setImages(unit, control, source, label);
        if (unit.model) unit.enabled = true;
    }
    _active = key;
    document.querySelector('.wfm-tab[data-tab="generate"]')?.click();
    document.querySelector('.wfm-gen-subtab-btn[data-subtab="controlnet"]')?.click();
    _render();
}

// ============================================
// Used by generate-tab.js
// ============================================

/** Reads the presets of ComfyUI-CNCC again: they are edited outside Workflow Studio. */
async function _loadCncc() {
    try {
        const res = await fetch("/cncc/presets");
        _cncc = res.ok ? (await res.json()).map((p) => ({ name: p.name, type: p.cn_type })) : [];
    } catch {
        _cncc = [];
    }
}

/** Called when a workflow was loaded: shows its ControlNets. */
export function controlNetWorkflowLoaded() {
    if (!_root) return;
    _readWorkflow();
    if (_wfUnits.length) _active = _entries()[0].key;
    else if (_active.startsWith("w")) _active = "u0";
    _render();
    if (_wfUnits.some((u) => u.preset != null)) _loadCncc().then(_renderApply);
}

/** Adds the enabled units to a copy of the workflow and takes out its ControlNets that are turned off. */
export async function applyControlNetUnits(workflow) {
    _readWorkflow();
    if (_off.size) workflow = withoutControlNets(workflow, _off);
    const units = _units.filter((u) => u.enabled);
    if (!units.length) return workflow;
    _units.forEach((u, i) => {
        if (u.enabled && !u.control.name) throw new Error(t("cnUnitNoImage", i + 1));
        if (u.enabled && !u.model) throw new Error(t("cnUnitNoModel", i + 1));
        if (u.enabled && needsMask(u) && !_hasMask(u)) throw new Error(t("cnUnitNoMask", i + 1));
    });
    for (const u of units) if (needsMask(u) && !u.mask) await _uploadMask(u);
    try {
        return injectControlNet(workflow, units.map((u) => ({ ...u, image: _image(u).name })));
    } catch (err) {
        const key = { noSampler: "cnErrNoSampler", noVae: "cnErrNoVae", noTextEncode: "cnErrNoTextEncode" }[err.code];
        throw key ? new Error(t(key)) : err;
    }
}

/** Called when the subtab is shown: the model list is loaded only once it is used. */
export async function openControlNetSubtab() {
    if (!_root) return;
    _readWorkflow();
    _render();
    if (_wfUnits.some((u) => u.preset != null)) _loadCncc().then(_renderApply);
    if (_opened) return;
    _opened = true;
    await _loadModels();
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

// ============================================
// ControlNets of the loaded workflow
// ============================================

/** Reads them again: other subtabs and the Raw JSON edit the same nodes. */
function _readWorkflow() {
    if (_wf !== comfyUI.currentWorkflow) _off.clear();
    _wf = comfyUI.currentWorkflow;
    _wfUnits = findControlNets(_wf).map((node) => {
        const image = node.image ? { name: node.image, url: `${comfyUI.baseUrl}${inputImageUrl(node.image)}` } : NO_IMAGE;
        return {
            ..._newUnit(), ...node, node, enabled: !_off.has(node.id), control: image, source: image,
            label: [node.image, ...node.via.toReversed(), node.preset && `CNCC: ${node.preset}`].filter(Boolean).join(" → "),
        };
    });
}

/** Writes to the workflow the way the Model subtab does (held back while a batch is running). */
function _editWorkflow(write, imageChanged = false) {
    comfyEditor.applyEdit(() => {
        write(comfyUI.currentWorkflow);
        comfyUI.currentAnalysis = comfyWorkflow.analyzeWorkflow(comfyUI.currentWorkflow);
        comfyEditor.renderModelTab(comfyUI.currentAnalysis, "wfm-gen-model-fields");
        if (imageChanged) comfyEditor.renderImageTab(comfyUI.currentAnalysis, "wfm-gen-image-fields");
        _readWorkflow();
        _render();
    });
}

const _editImage = (unit, name, finished) => _editWorkflow((wf) => setControlImage(wf, unit.node, name, finished), true);

/** Changes settings of the active unit. */
function _change(changes) {
    const unit = _unit();
    Object.assign(unit, changes);
    if (unit.node) _editWorkflow((wf) => editControlNet(wf, unit.node, changes));
}

function _setImages(unit, control, source, label = "") {
    // The mask belongs to the source picture
    if (unit.source.name !== source.name) Object.assign(unit, { maskCanvas: null, mask: "" });
    Object.assign(unit, { control, source, label });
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
    const on = _masked(unit) && !!unit.source.url;
    $("mask-tools").style.display = on ? "" : "none";
    $("mask-box").querySelector("canvas")?.remove();
    if (!on || !img.complete || !img.naturalWidth || img.getAttribute("src") !== unit.source.url) return;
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
        showError(err);
    }
}

// ============================================
// Rendering
// ============================================

function _renderCenter() {
    const unit = _unit();
    $("units").innerHTML = _entries().map(({ key, label, unit: u }) => `<button type="button"
        class="wfm-btn wfm-btn-sm wfm-cn-unit-btn ${u === unit ? "active" : ""} ${u.enabled ? "wfm-cn-on" : ""}" data-unit="${escapeHtml(key)}"
        title="${u.node ? escapeHtml(`ID:${u.node.id} ${u.node.classType}`) : ""}">${escapeHtml(label)}</button>`).join("");
    const { url } = _image(unit);
    const img = $("source");
    img.style.display = url ? "" : "none";
    if (!url) img.removeAttribute("src");
    else if (img.getAttribute("src") !== url) img.src = url;
    $("source-empty").style.display = url ? "none" : "";
    $("source-empty").textContent = unit.node?.via.length ? t("cnImageFromNode", unit.node.via[0]) : unit.preset != null ? t("cnDropImage") : t("cnDropControl");
    $("image-title").textContent = needsMask(unit) || unit.node?.via.length || unit.preset != null ? t("cnSource") + (unit.node ? `: ${unit.label}` : "") : t("cnControlImage") + (unit.label ? `: ${unit.label}` : "");
    _renderMask();
    $("clear").disabled = !!unit.node || !unit.control.name;
}

function _renderApply() {
    const unit = _unit();
    $("enabled").checked = unit.enabled;
    const groups = new Map();
    const models = (_models || []).filter((m) => !unit.node || unit.node.methods.includes(m.method));
    // A workflow can name a file that is not installed
    const missing = _models && unit.node && unit.model && !models.some((m) => m.name === unit.model);
    for (const m of models) {
        const label = METHOD_GROUPS.find(([method]) => method === m.method)[1];
        if (!groups.has(label)) groups.set(label, []);
        groups.get(label).push(m);
    }
    $("model").innerHTML = option("", _models ? t("cnSelectModel") : t("loading"), !unit.model)
        + (missing ? option(JSON.stringify([unit.method, unit.model]), `⚠ ${unit.model} (${t("modelNotFound")})`, true) : "")
        + [...groups].map(([label, models]) => `<optgroup label="${escapeHtml(label)}">${models
            .map((m) => option(JSON.stringify([m.method, m.name]), m.name, m.method === unit.method && m.name === unit.model)).join("")}</optgroup>`).join("");
    $("model").disabled = !!unit.node && !unit.node.loaderId;
    for (const key of ["strength", "start", "end"]) {
        $(key).value = unit[key] ?? "";
        $(key).disabled = unit[key] === null || (key !== "strength" && METHODS_WITHOUT_RANGE.has(unit.method));
    }
    $("strength").max = unit.node ? 10 : 2;
    $("union-row").style.display = unit.node ? (unit.node.unionId ? "" : "none") : unit.method === "standard" && /union|promax/i.test(unit.model) ? "" : "none";
    $("union").value = unit.unionType;
    $("preset-row").style.display = unit.preset != null ? "" : "none";
    if (unit.preset != null) {
        const names = (_cncc || []).map((p) => p.name);
        if (!names.includes(unit.preset)) names.unshift(unit.preset);
        $("preset").innerHTML = names.map((n) => option(n, n, n === unit.preset)).join("");
    }
    $("inpaint-row").style.display = !unit.node && canInpaint(unit) ? "" : "none";
    $("inpaint").checked = unit.inpaint;
    $("map-row").style.display = unit.method === "mossMap" ? "" : "none";
    $("map").value = unit.mapSlot;
    _renderFit();
}

/** Hint under the model: nothing loaded / made for another model family. Also marks the subtab. */
function _renderFit() {
    const unit = _unit();
    const wf = comfyUI.currentWorkflow;
    const fits = !wf || !unit.model || methodFitsWorkflow(unit.method, unit.model, wf);
    const hint = !unit.enabled && !unit.control.name ? "" : !wf ? t("cnHintNoWorkflow")
        : !fits ? t("cnHintMismatch") : unit.node ? t("cnHintInWorkflow") + (unit.preset != null ? ` ${t("cnCnccPreprocess", unit.preset)}` : "") : needsMask(unit) ? t("cnHintMask") : "";
    $("hint").textContent = hint;
    $("hint").classList.toggle("wfm-cn-info", !!unit.node && fits);
    $("hint").style.display = hint ? "" : "none";
    const count = _entries().filter((e) => e.unit.enabled).length;
    const btn = document.querySelector('.wfm-gen-subtab-btn[data-subtab="controlnet"]');
    if (btn) {
        btn.textContent = count ? `ControlNet ●${count}` : "ControlNet";
        btn.title = count ? t("cnEnabledCount", count) : "";
    }
}

function _render() {
    _renderCenter();
    _renderApply();
}

function _template() {
    const e = (key) => escapeHtml(t(key));
    return `
    <div class="wfm-cn-layout">
        <div class="wfm-cn-right wfm-cn-apply">
            <div class="wfm-feeder-pane-header">${e("cnApplySection")}</div>
            <label class="wfm-cn-check"><input type="checkbox" data-cn="enabled"> ${e("cnEnable")}</label>
            <div class="wfm-cn-model">
                <select class="wfm-select" data-cn="model" aria-label="${e("cnModel")}"></select>
                <button type="button" class="wfm-btn wfm-btn-sm" data-cn="reload" title="${e("refresh")}" aria-label="${e("refresh")}">↻</button>
            </div>
            <p class="wfm-cn-note" data-cn="misplaced" style="display:none;"></p>
            <p class="wfm-cn-note" data-cn="hint" style="display:none;"></p>
            <label class="wfm-cn-row" data-cn="union-row"><span>${e("cnUnionType")}</span><select class="wfm-select" data-cn="union">${UNION_TYPES.map((v) => option(v, v)).join("")}</select></label>
            <label class="wfm-cn-row" data-cn="preset-row"><span>${e("cnCnccPreset")}</span><select class="wfm-select" data-cn="preset"></select></label>
            <label class="wfm-cn-check" data-cn="inpaint-row"><input type="checkbox" data-cn="inpaint"> ${e("cnInpaint")}</label>
            <label class="wfm-cn-row" data-cn="map-row"><span>${e("cnMapType")}</span><select class="wfm-select" data-cn="map">${option("depth", t("cnMapDepth"))}${option("color", t("cnMapColor"))}</select></label>
            <label class="wfm-cn-row"><span>${e("cnStrength")}</span><input type="number" class="wfm-input" data-cn="strength" min="0" max="2" step="0.05"></label>
            <label class="wfm-cn-row"><span>${e("cnStart")}</span><input type="number" class="wfm-input" data-cn="start" min="0" max="1" step="0.05"></label>
            <label class="wfm-cn-row"><span>${e("cnEnd")}</span><input type="number" class="wfm-input" data-cn="end" min="0" max="1" step="0.05"></label>
        </div>
        <div class="wfm-cn-center">
            <div class="wfm-cn-units">
                <span class="wfm-cn-actions" data-cn="units"></span>
                <span class="wfm-cn-status"></span>
                <button type="button" class="wfm-btn wfm-btn-sm" data-cn="clear">${e("cnClearImage")}</button>
                <button type="button" class="wfm-btn wfm-btn-sm" data-cn="make" title="${e("cnMakeImageHint")}">${e("cnMakeImage")}</button>
            </div>
            <div class="wfm-cn-images">
                <label class="wfm-cn-image wfm-cn-drop" data-cn="drop" tabindex="0">
                    <span class="wfm-cn-image-title" data-cn="image-title"></span>
                    <span class="wfm-cn-empty" data-cn="source-empty"></span>
                    <img data-cn="source" alt="" style="display:none;">
                    <span class="wfm-cn-mask-box" data-cn="mask-box"></span>
                    <input type="file" accept="image/*" data-cn="file" style="display:none;">
                </label>
            </div>
            <div class="wfm-cn-units" data-cn="mask-tools" style="display:none;">
                <strong style="font-size:12px;">${e("cnMask")}</strong>
                <label class="wfm-cn-check">${e("cnBrushSize")} <input type="range" data-cn="mask-size" min="4" max="150" value="40"></label>
                <label class="wfm-cn-check" title="${e("cnEraserHint")}"><input type="checkbox" data-cn="mask-erase"> ${e("cnEraser")}</label>
                <button type="button" class="wfm-btn wfm-btn-sm" data-cn="mask-clear">${e("cnMaskClear")}</button>
                <label class="wfm-btn wfm-btn-sm" title="${e("cnMaskLoadHint")}">${e("cnMaskLoad")}<input type="file" accept="image/*" data-cn="mask-file" style="display:none;"></label>
            </div>
        </div>
    </div>`;
}

export function initControlNetSubtab() {
    _root = document.getElementById("wfm-gen-subtab-controlnet");
    if (!_root) return;
    _root.innerHTML = _template();

    $("units").addEventListener("click", (e) => {
        const btn = e.target.closest("[data-unit]");
        if (!btn) return;
        _active = btn.dataset.unit;
        _render();
    });
    $("make").addEventListener("click", () => document.querySelector('.wfm-tab[data-tab="controlnet"]')?.click());
    bindDrop($("drop"), $("file"), async (file) => {
        const unit = _unit();
        const img = await uploadControlImage(file);
        // The workflow runs its own preprocessor on it, if it has one
        if (unit.node) { _editImage(unit, img.name, false); return; }
        _setImages(unit, img, img);
        _render();
    });
    $("clear").addEventListener("click", () => {
        _setImages(_unit(), NO_IMAGE, NO_IMAGE);
        _render();
    });
    $("source").addEventListener("load", _renderMask);
    $("mask-clear").addEventListener("click", () => {
        const c = _unit().maskCanvas;
        c?.getContext("2d").clearRect(0, 0, c.width, c.height);
        _unit().mask = "";
    });
    $("mask-file").addEventListener("change", (e) => { _loadMaskFile(e.target.files[0]); e.target.value = ""; });
    $("reload").addEventListener("click", () => Promise.all([_loadModels(), _loadCncc()]).then(() => { _renderApply(); showToast(t("modelListsRefreshed"), "success"); }));
    $("enabled").addEventListener("change", (e) => {
        const unit = _unit();
        unit.enabled = e.target.checked;
        if (unit.node) _off[unit.enabled ? "delete" : "add"](unit.node.id);
        _renderCenter();
        _renderFit();
    });
    $("model").addEventListener("change", (e) => {
        const [method, model] = e.target.value ? JSON.parse(e.target.value) : ["", ""];
        if (!_unit().node) _unit().enabled = !!model;
        if (model || !_unit().node) _change({ method, model });
        _renderCenter();
        _renderApply();
    });
    $("union").addEventListener("change", (e) => { _change({ unionType: e.target.value }); _renderCenter(); _renderFit(); });
    $("preset").addEventListener("change", (e) => _change({ preset: e.target.value }));
    $("inpaint").addEventListener("change", (e) => { _unit().inpaint = e.target.checked; _renderCenter(); _renderFit(); });
    $("map").addEventListener("change", (e) => { _unit().mapSlot = e.target.value; });
    for (const [key, fallback] of [["strength", 1], ["start", 0], ["end", 1]]) {
        $(key).addEventListener("change", (e) => _change({ [key]: readNumber(e.target, { min: 0, max: Number(e.target.max), default: fallback }) }));
    }
    _render();
}
