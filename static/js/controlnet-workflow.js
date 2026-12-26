/**
 * controlnet-workflow.js — reads and edits the ControlNets that are part of an API-format workflow.
 *
 * Pure functions, no DOM. Used by the ControlNet subtab to show the workflow's own ControlNet nodes
 * next to its units (which are added at generation time only, see controlnet-inject.js).
 */

import { classifyControlModel } from "./controlnet-inject.js";

const isLink = (v) => Array.isArray(v) && v.length === 2 && typeof v[1] === "number";
// ComfyUI-CNCC: loader, preprocessor preset (cn_name) and apply in one node. The image is linked or
// dropped on the node (uploaded_image).
const CNCC = "CNCCControlNetApplyNode";
const IMAGE_KEYS = ["image", "inpaint_image", "images", "pixels", "input_image"];

/** Methods whose model files the apply node can take. */
function _methodsOf(classType) {
    if (/lllite/i.test(classType)) return ["anima", "animaInpaint"];
    if (/^ZImage/i.test(classType)) return ["zimage"];
    if (/^QwenImageDiffsynth/i.test(classType)) return ["qwenPatch", "qwenInpaint"];
    return ["standard", "inpaint", "inpaintMask"];
}

/** Follows the control_net / model_patch link to the loader, noting a union type node on the way. */
function _findLoader(wf, link) {
    let unionId = null;
    const seen = new Set();
    while (isLink(link) && !seen.has(String(link[0]))) {
        const id = String(link[0]);
        const inputs = wf[id]?.inputs || {};
        seen.add(id);
        if (wf[id]?.class_type === "SetUnionControlNetType") unionId = id;
        const key = ["control_net_name", "name"].find((k) => typeof inputs[k] === "string");
        if (key) return { loaderId: id, loaderKey: key, unionId };
        link = inputs.control_net;
    }
    return { loaderId: null, loaderKey: null, unionId };
}

/** Follows the image link back to a LoadImage. via = classes of the nodes passed, nearest first. */
function _findImage(wf, link) {
    const via = [];
    const seen = new Set();
    while (isLink(link) && wf[link[0]] && !seen.has(String(link[0]))) {
        const id = String(link[0]);
        const node = wf[id];
        seen.add(id);
        if (node.class_type === "LoadImage" && typeof node.inputs?.image === "string") return { imageId: id, via };
        via.push(node.class_type);
        link = IMAGE_KEYS.map((k) => node.inputs?.[k]).find(isLink);
    }
    return { imageId: null, via };
}

/**
 * ControlNets of the workflow in node order:
 * { id, classType, methods, method, model, strength, start, end, unionType, image, imageId, via, ... }.
 * preset is the preprocessor preset of a CNCC node, null for other nodes.
 * strength / start / end are null when the node has no such field or it is linked to another node.
 */
export function findControlNets(wf) {
    const used = new Set(Object.values(wf || {}).flatMap((n) => Object.values(n?.inputs || {}).filter(isLink).map((l) => String(l[0]))));
    return Object.entries(wf || {}).flatMap(([id, node]) => {
        const inputs = node?.inputs || {};
        const netKey = ["control_net", "model_patch"].find((k) => isLink(inputs[k]));
        const imageKey = IMAGE_KEYS.find((k) => isLink(inputs[k]));
        const applies = /controlnet|lllite/i.test(node?.class_type) && !/minimax/i.test(node.class_type);
        const cncc = node?.class_type === CNCC;
        if (!applies || !(cncc || (netKey && imageKey)) || !("strength" in inputs) || !used.has(id)) return [];
        const loader = cncc ? { loaderId: id, loaderKey: "control_net_name", unionId: null } : _findLoader(wf, inputs[netKey]);
        const image = imageKey ? _findImage(wf, inputs[imageKey]) : { imageId: null, via: [] };
        const methods = _methodsOf(node.class_type);
        const model = loader.loaderId ? wf[loader.loaderId].inputs[loader.loaderKey] : "";
        const method = classifyControlModel(netKey === "model_patch" ? "patch" : "controlnet", model);
        const number = (key) => (typeof inputs[key] === "number" ? inputs[key] : null);
        return [{
            id, classType: node.class_type, imageKey, ...loader, ...image, methods, model,
            method: methods.includes(method) ? method : methods[0],
            strength: number("strength"), start: number("start_percent"), end: number("end_percent"),
            unionType: loader.unionId ? wf[loader.unionId].inputs.type : null,
            image: image.imageId ? wf[image.imageId].inputs.image : (!imageKey && inputs.uploaded_image) || "",
            preset: cncc ? inputs.cn_name || "" : null,
        }];
    });
}

/** Writes { model, strength, start, end, unionType, preset } into the nodes of one ControlNet. */
export function editControlNet(wf, cn, changes) {
    const inputs = wf[cn.id]?.inputs;
    if (!inputs) return;
    for (const [key, name] of [["strength", "strength"], ["start", "start_percent"], ["end", "end_percent"]]) {
        if (key in changes) inputs[name] = changes[key];
    }
    if (changes.preset) inputs.cn_name = changes.preset;
    if (changes.model && wf[cn.loaderId]) wf[cn.loaderId].inputs[cn.loaderKey] = changes.model;
    if (changes.unionType && wf[cn.unionId]) wf[cn.unionId].inputs.type = changes.unionType;
}

/**
 * Gives a ControlNet another image. finished: it is a ready control image, so it goes past the
 * workflow's preprocessor and leaves a LoadImage that other nodes use as well alone.
 */
export function setControlImage(wf, cn, name, finished) {
    if (!cn.imageKey) {     // CNCC without a linked image
        wf[cn.id].inputs.uploaded_image = name;
        return;
    }
    const { imageId, via } = _findImage(wf, wf[cn.id]?.inputs?.[cn.imageKey]);
    const users = Object.values(wf).flatMap((n) => Object.values(n?.inputs || {})).filter((v) => isLink(v) && String(v[0]) === imageId).length;
    if (imageId && (!finished || (!via.length && users === 1))) {
        wf[imageId].inputs.image = name;
        return;
    }
    const id = String(Math.max(0, ...Object.keys(wf).map((k) => parseInt(k, 10) || 0)) + 1);
    wf[id] = { class_type: "LoadImage", inputs: { image: name }, _meta: { title: "ControlNet Image" } };
    wf[cn.id].inputs[cn.imageKey] = [id, 0];
}

/** Copy of the workflow without the given apply nodes: what went into them goes straight on. */
export function withoutControlNets(workflow, ids) {
    const wf = structuredClone(workflow);
    for (const id of ids) {
        const from = wf[id]?.inputs;
        if (!from) continue;
        const slots = Object.values(wf).flatMap((n) => Object.values(n?.inputs || {})).filter((v) => isLink(v) && String(v[0]) === id).map((v) => v[1]);
        if (wf[id].class_type === CNCC && slots.some((slot) => slot > 1)) {
            from.strength = 0;      // its control image is used elsewhere; at 0 the ControlNet is not applied
            continue;
        }
        const passed = [from.positive ?? from.conditioning ?? from.model, from.negative, from.model_opt];
        delete wf[id];
        for (const node of Object.values(wf)) {
            for (const [key, v] of Object.entries(node?.inputs || {})) {
                if (!isLink(v) || String(v[0]) !== id) continue;
                if (passed[v[1]]) node.inputs[key] = passed[v[1]];
                else delete node.inputs[key];
            }
        }
    }
    return wf;
}
