/**
 * controlnet-inject.js — adds ControlNet nodes to a copy of an API-format workflow.
 *
 * Pure functions, no DOM. The nodes go right in front of the sampler (or guider), so any
 * workflow with a sampler works without being prepared for ControlNet. Each family needs
 * different nodes; the method is chosen from the control model file (classifyControlModel).
 */

/** Methods whose apply node has no start/end range. */
export const METHODS_WITHOUT_RANGE = new Set(["mossEdit"]);

// Not a sampler of the whole image: ControlNet's map would not match the cropped area
const SKIP_CLASS_RE = /detailer|upscale|segs/i;
const isLink = (v) => Array.isArray(v) && v.length === 2 && typeof v[1] === "number";

/**
 * source: "controlnet" (ControlNetLoader) | "patch" (ModelPatchLoader) | "lora".
 * Returns the method, or null for files this tab cannot use (video, inpaint, unrelated LoRA...).
 */
export function classifyControlModel(source, name) {
    const file = String(name).split(/[\\/]/).pop();
    if (source === "controlnet") {
        // ControlNetLoader cannot read these, and inpaint models need a mask
        if (/lllite|minimax|inpaint|ip-?adapter|z-?image|qwen-?image-?2\.1/i.test(file)) return null;
        return "standard";
    }
    if (source === "patch") {
        if (/lllite/i.test(file)) return /inpaint|regional/i.test(file) ? null : "anima";
        if (/minimax|inpaint/i.test(file)) return null;
        if (/(z[-_]?image|qwen[-_]?image[-_]?2\.1).*control/i.test(file)) return "zimage";
        if (/qwen.*(controlnet|diffsynth)/i.test(file)) return "qwenPatch";
        return null;
    }
    if (source === "lora" && /moss/i.test(file)) {
        if (/colou?r[-_ ]?depth/i.test(file)) return "mossMap";
        if (/(canny|depth|line[-_ ]?art|pose|scribble)/i.test(file)) return "mossEdit";
    }
    return null;
}

/** Model family of a workflow as far as it can be read from its loaders (null = unknown). */
export function detectFamily(workflow) {
    let family = null;
    for (const node of Object.values(workflow || {})) {
        const inputs = node?.inputs || {};
        if (inputs.type === "moss_image") return "moss";
        const name = [inputs.unet_name, inputs.ckpt_name].find((v) => typeof v === "string");
        if (!name) continue;
        const file = name.split(/[\\/]/).pop();
        if (/moss/i.test(file)) return "moss";
        if (/z[-_ ]?image/i.test(file)) return "zimage";
        if (/qwen[-_ ]?image[-_ ]?2\.1/i.test(file)) return "qwen21";
        if (/qwen[-_ ]?image/i.test(file)) return "qwen";
        // Same rule as prompt-style.js: not Animagine / animation / animaPencilXL
        if (/anima(?!gine|l|te|ti|tor|tu|pencil)/i.test(file)) return "anima";
        // The other families come as separate diffusion models, not as checkpoints
        if (typeof inputs.ckpt_name === "string") family = "sd";
    }
    return family;
}

/** False when the control model is clearly made for another model family than the workflow's. */
export function methodFitsWorkflow(method, modelName, workflow) {
    const family = detectFamily(workflow);
    if (method === "anima") return family === "anima" || family === null;
    if (method === "mossMap" || method === "mossEdit") return family === "moss" || family === null;
    if (method === "zimage") return family === null || family === (/qwen/i.test(modelName) ? "qwen21" : "zimage");
    if (method === "qwenPatch") return family === "qwen" || family === null;
    return !["anima", "moss", "zimage", "qwen21"].includes(family);
}

class InjectError extends Error {
    constructor(code) { super(code); this.code = code; }
}

function _samplers(wf) {
    const found = [];
    for (const [id, node] of Object.entries(wf)) {
        const i = node?.inputs;
        if (!i || SKIP_CLASS_RE.test(node.class_type) || !isLink(i.model)) continue;
        if (isLink(i.positive) && isLink(i.negative)) found.push({ id, positive: "positive", negative: "negative" });
        else if (node.class_type === "BasicGuider" && isLink(i.conditioning)) found.push({ id, positive: "conditioning", negative: null });
    }
    if (!found.length) throw new InjectError("noSampler");
    return found;
}

function _findVae(wf) {
    const nodes = Object.entries(wf);
    const user = nodes.find(([, n]) => /^VAEDecode/.test(n?.class_type) && isLink(n.inputs?.vae))
        || nodes.find(([, n]) => isLink(n?.inputs?.vae));
    if (user) return user[1].inputs.vae;
    const loader = nodes.find(([, n]) => n?.class_type === "VAELoader");
    if (loader) return [loader[0], 0];
    const ckpt = nodes.find(([, n]) => /^CheckpointLoader/.test(n?.class_type));
    return ckpt ? [ckpt[0], 2] : null;
}

function _requireVae(wf) {
    const vae = _findVae(wf);
    if (!vae) throw new InjectError("noVae");
    return vae;
}

/** Text encode nodes that feed the given conditioning link, looking through the nodes in between. */
function _textEncoders(wf, link, seen = new Set()) {
    const id = String(link[0]);
    if (seen.has(id) || !wf[id]) return [];
    seen.add(id);
    if (["CLIPTextEncode", "TextEncodeMOSSImageEdit"].includes(wf[id].class_type)) return [id];
    return Object.entries(wf[id].inputs || {})
        .filter(([key, v]) => isLink(v) && !["model", "clip", "vae", "image"].includes(key))
        .flatMap(([, v]) => _textEncoders(wf, v, seen));
}

function _adder(wf) {
    let next = Math.max(0, ...Object.keys(wf).map((id) => parseInt(id, 10) || 0));
    return (class_type, inputs, title) => {
        const id = String(++next);
        wf[id] = { class_type, inputs, _meta: { title: title || class_type } };
        return id;
    };
}

/** LoadImage → preprocessor (optional) → invert (optional). Returns the control image link. */
function _addControlImage(add, unit) {
    let link = [add("LoadImage", { image: unit.image }, "ControlNet Image"), 0];
    if (unit.preprocessor) link = [add(unit.preprocessor, { image: link, ...unit.params }), 0];
    if (unit.invert) link = [add("ImageInvert", { image: link }), 0];
    return link;
}

/** Puts one new node per distinct input in front of the samplers. */
function _patchModel(wf, makeNode) {
    const done = new Map();
    for (const s of _samplers(wf)) {
        const inputs = wf[s.id].inputs;
        const key = JSON.stringify(inputs.model);
        if (!done.has(key)) done.set(key, makeNode(inputs.model));
        inputs.model = [done.get(key), 0];
    }
}

function _patchConditioning(wf, makeNode) {
    const done = new Map();
    for (const s of _samplers(wf)) {
        const inputs = wf[s.id].inputs;
        const positive = inputs[s.positive];
        const negative = s.negative ? inputs[s.negative] : positive;
        const key = JSON.stringify([positive, negative]);
        if (!done.has(key)) done.set(key, makeNode(positive, negative));
        inputs[s.positive] = [done.get(key), 0];
        if (s.negative) inputs[s.negative] = [done.get(key), 1];
    }
}

function _applyUnit(wf, unit, state) {
    const add = _adder(wf);
    const range = { strength: unit.strength, start_percent: unit.start, end_percent: unit.end };
    _samplers(wf);   // report a workflow without a sampler before adding anything
    const image = _addControlImage(add, unit);

    if (unit.method === "standard") {
        let net = [add("ControlNetLoader", { control_net_name: unit.model }), 0];
        if (unit.unionType && unit.unionType !== "auto") {
            net = [add("SetUnionControlNetType", { control_net: net, type: unit.unionType }), 0];
        }
        // Flux / SD3 / Qwen ControlNets need the VAE, the others ignore it
        const vae = _findVae(wf);
        _patchConditioning(wf, (positive, negative) => add("ControlNetApplyAdvanced",
            { positive, negative, control_net: net, image, ...range, ...(vae ? { vae } : {}) }));
    } else if (unit.method === "anima") {
        const patch = [add("ModelPatchLoader", { name: unit.model }), 0];
        _patchModel(wf, (model) => add("AnimaLLLiteApply", { model, model_patch: patch, image, ...range }));
    } else if (unit.method === "zimage" || unit.method === "qwenPatch") {
        const vae = _requireVae(wf);
        const patch = [add("ModelPatchLoader", { name: unit.model }), 0];
        const cls = unit.method === "zimage" ? "ZImageFunControlnet" : "QwenImageDiffsynthControlnet";
        _patchModel(wf, (model) => add(cls, { model, model_patch: patch, vae, image, ...range }));
    } else if (unit.method === "mossMap") {
        const vae = _requireVae(wf);
        const slot = unit.mapSlot === "color" ? "color_map" : "depth_map";
        // One node takes both maps: a second one would replace the first one's map
        const shared = state.mossMap.get(unit.model);
        if (shared && !shared.some((id) => wf[id].inputs[slot])) {
            for (const id of shared) wf[id].inputs[slot] = image;
            return;
        }
        _patchModel(wf, (model) => add("LoraLoaderModelOnly", { model, lora_name: unit.model, strength_model: 1 }));
        const ids = [];
        _patchConditioning(wf, (positive, negative) => {
            ids.push(add("MOSSImageControl", { positive, negative, vae, [slot]: image, ...range }));
            return ids.at(-1);
        });
        state.mossMap.set(unit.model, ids);
    } else if (unit.method === "mossEdit") {
        const vae = _requireVae(wf);
        const encoders = new Set(_samplers(wf).flatMap((s) => [s.positive, s.negative].filter(Boolean)
            .flatMap((key) => _textEncoders(wf, wf[s.id].inputs[key]))));
        if (!encoders.size) throw new InjectError("noTextEncode");
        // The node uses the reference at the size it comes in
        const scaled = [add("ImageScaleToTotalPixels", { image, upscale_method: "lanczos", megapixels: 1, resolution_steps: 16 }), 0];
        for (const id of encoders) {
            const node = wf[id];
            if (node.class_type === "CLIPTextEncode") {
                node.class_type = "TextEncodeMOSSImageEdit";
                node.inputs = { clip: node.inputs.clip, prompt: node.inputs.text, vae, edit_format: "ai-toolkit", image_strength: 1 };
            }
            let n = 0;
            while (node.inputs[`images.image_${n}`]) n++;
            node.inputs[`images.image_${n}`] = scaled;
        }
        _patchModel(wf, (model) => add("LoraLoaderModelOnly", { model, lora_name: unit.model, strength_model: unit.strength }));
    } else {
        throw new InjectError("unknownMethod");
    }
}

/**
 * units: [{ image, preprocessor, params, invert, method, model, strength, start, end, unionType, mapSlot }]
 * Returns a new workflow. Throws an Error with .code: noSampler / noVae / noTextEncode / unknownMethod.
 */
export function injectControlNet(workflow, units) {
    const wf = structuredClone(workflow);
    const state = { mossMap: new Map() };
    for (const unit of units) _applyUnit(wf, unit, state);
    return wf;
}

/** Graph that only runs the preprocessor and shows the result (no workflow needed). */
export function buildPreviewGraph(unit) {
    const wf = {};
    const add = _adder(wf);
    add("PreviewImage", { images: _addControlImage(add, unit) });
    return wf;
}
