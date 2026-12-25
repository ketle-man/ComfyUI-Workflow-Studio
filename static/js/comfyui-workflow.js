/**
 * ComfyUI Workflow - Format detection, conversion, and analysis
 */

// Video all-in-one nodes (MiniMaxH3ImageToVideo, MiniMaxH3ReferenceToVideo, ...): hold their own
// "prompt" and build the conditioning + latent themselves. Matched by class-name pattern so other
// models sharing this shape work without a code change.
const VIDEO_ALL_IN_ONE_RE = /ImageToVideo|TextToVideo|ReferenceToVideo/;

// Cache for /object_info (loaded once, shared)
let _objectInfoCache = null;

// convertUiToApi() の COMBO フォールバック（未一致時に選択肢の先頭へ無警告で差し替え）が
// ckpt_name に対して発生した場合の記録。呼び出し元が読み込み直後に確認して警告表示できるよう、
// 直近の convertUiToApi() 呼び出し分だけを保持する。
let _lastCheckpointSubstitutions = [];
// 同じフォールバックを全COMBO入力（LoRA・VAE・画像など）について記録したもの。
// Workflowタブの「GenerateUI互換チェック」が、無警告で差し替わる値を一覧するのに使う。
let _lastComboSubstitutions = [];
// ControlNetApply(Advanced), MiniMaxH3FunControlNetApply, ZImageFunControlnet, AnimaLLLiteApply...
const _CONTROLNET_NODE_RE = /controlnet|lllite/i;
const _MODEL_FILE_RE = /\.(safetensors|sft|gguf|ckpt|pth?|bin|onnx)$/i;

// convertUiToApi() で除外された Bypass(mode:4) / Mute(mode:2) ノードの記録。
// API形式には mode 情報が残らないため、呼び出し元がRaw JSON表示時に
// 「このワークフローにはバイパス/ミュート中のノードがあった」と伝えられるよう、
// 直近の convertUiToApi() 呼び出し分だけを保持する。
let _lastBypassedNodes = [];
let _lastMutedNodes = [];

// Same rule as litegraph: "*" connects to anything, "IMAGE,MASK" to either type.
function _typesConnect(a, b) {
    const split = (type) => String(type ?? "*").toLowerCase().split(",").map((s) => s.trim());
    const [as, bs] = [split(a), split(b)];
    return as.some((x) => bs.some((y) => x === y || !x || !y || x === "*" || y === "*"));
}

/** Input slot whose source replaces a bypassed node's output (the frontend's bypassInputIndex). */
function _bypassInputIndex(inputs, outputType, slot, targetType) {
    if (inputs.length === 0) return -1;
    if (targetType === "*" || targetType === "") return inputs.length > slot ? slot : 0;
    const accepts = (inp) => _typesConnect(inp.type, outputType) && _typesConnect(inp.type, targetType);
    if (inputs[slot] && accepts(inputs[slot])) return slot;
    const exact = inputs.findIndex((inp) => inp.type === targetType);
    return exact !== -1 ? exact : inputs.findIndex(accepts);
}

// UI-only wire helpers: no backend node class, so they never go into the API payload
const _WIRE_NODE_TYPES = new Set(["Reroute", "SetNode", "GetNode"]);
const _RGTHREE_POWER_LORA = "Power Lora Loader (rgthree)";
const _isLoraManagerNode = (node) => /\(LoraManager\)$/.test(node.type || "");

/**
 * The SetNode a GetNode (KJNodes) reads from: same name, in the same graph or, inside a subgraph
 * (flattened ids look like "12:5"), the nearest enclosing one.
 */
function _findSetNodeId(nodeById, getNodeId, name) {
    let scope = getNodeId;
    while (true) {
        const cut = scope.lastIndexOf(":");
        const prefix = cut === -1 ? "" : scope.slice(0, cut + 1);
        const found = Object.keys(nodeById).find((id) => nodeById[id].type === "SetNode"
            && nodeById[id].widgets_values?.[0] === name
            && id.startsWith(prefix) && !id.slice(prefix.length).includes(":"));
        if (found || cut === -1) return found;
        scope = scope.slice(0, cut);
    }
}

/**
 * Trace a link's source through any Bypass-mode (mode 4) nodes AND Reroute nodes, matching each
 * one's output slot to an input slot of the same type and following the connection upstream
 * (recursively, for chains of either/both). Mirrors ComfyUI's own Bypass behavior, where a
 * bypassed node is removed but its wires are reconnected end-to-end — Reroute needs the identical
 * treatment because it's a UI-only passthrough node with no backend node class at all: leaving it
 * in the API payload makes ComfyUI reject the whole prompt with "missing_node_type" (Reroute
 * always has to be resolved through, regardless of its mode). SetNode/GetNode pairs are followed
 * by name for the same reason.
 * Returns null when no pass-through source exists (the matching input is unconnected),
 * in which case the caller should treat the input as unlinked.
 */
function _resolveBypassSource(nodeById, linkMap, nodeId, slot, visited, targetType) {
    const idStr = String(nodeId);
    const node = nodeById[idStr];
    if (node?.mode === 2) return null; // muted: the frontend treats the input as unlinked
    if (!node || (node.mode !== 4 && !_WIRE_NODE_TYPES.has(node.type))) return [idStr, slot];
    if (visited.has(idStr)) return null; // circular bypass/reroute chain guard

    visited.add(idStr);
    if (node.type === "GetNode") {
        const setId = _findSetNodeId(nodeById, idStr, node.widgets_values?.[0]);
        return setId ? _resolveBypassSource(nodeById, linkMap, setId, 0, visited, targetType) : null;
    }
    const outputs = node.outputs || [];
    const inputs = node.inputs || [];

    let inIdx;
    if (_WIRE_NODE_TYPES.has(node.type)) {
        // Reroute (and SetNode) is always exactly one input -> one output. Its stored input type is commonly
        // the generic "*" even when the output shows the propagated concrete type (e.g. MODEL),
        // so the type-match search used for Bypass below would fail to find it — just take the
        // sole input.
        inIdx = 0;
    } else {
        inIdx = _bypassInputIndex(inputs, outputs[slot]?.type, slot, targetType ?? outputs[slot]?.type);
    }
    if (inIdx === -1 || inIdx === undefined) return null;

    const upstream = linkMap[idStr]?.[inIdx];
    if (!upstream) return null;
    return _resolveBypassSource(nodeById, linkMap, upstream[0], upstream[1], visited, _WIRE_NODE_TYPES.has(node.type) ? targetType : inputs[inIdx]?.type);
}

async function _loadObjectInfo() {
    if (_objectInfoCache) return _objectInfoCache;
    try {
        const res = await fetch("/api/object_info");
        if (res.ok) {
            _objectInfoCache = await res.json();
        }
    } catch {}
    return _objectInfoCache || {};
}

// Per-node-type object_info (GET /object_info/<type>, ~20 ms each). The full /object_info is
// tens of MB and can take 10-40 s on installs with many custom nodes, so conversions and the
// compatibility check only fetch the types the workflow actually uses. type -> info, or null when
// ComfyUI doesn't know the type. Only successful responses are cached.
const _objectInfoByType = new Map();

async function _loadObjectInfoFor(types) {
    if (_objectInfoCache) return _objectInfoCache;
    const wanted = [...new Set(types)].filter((ty) => typeof ty === "string" && ty && !_objectInfoByType.has(ty));
    let failed = false;
    for (let i = 0; i < wanted.length; i += 16) {
        await Promise.all(wanted.slice(i, i + 16).map(async (ty) => {
            try {
                const res = await fetch(`/api/object_info/${encodeURIComponent(ty)}`);
                if (!res.ok) { if (res.status === 404) _objectInfoByType.set(ty, null); else failed = true; return; }
                const data = await res.json();
                _objectInfoByType.set(ty, data?.[ty] || null);
            } catch { failed = true; }
        }));
    }
    // Any transport failure: fall back to the full snapshot rather than report types as unknown
    if (failed) return _loadObjectInfo();
    const out = {};
    for (const ty of types) { const info = _objectInfoByType.get(ty); if (info) out[ty] = info; }
    return out;
}

// Node types a UI-format workflow uses, including nodes inside subgraph definitions
function _collectNodeTypes(workflow) {
    const sgIds = new Set((workflow?.definitions?.subgraphs || []).map((sg) => sg.id));
    const types = new Set();
    const add = (nodes) => { for (const n of nodes || []) if (n?.type && !sgIds.has(n.type)) types.add(n.type); };
    add(workflow?.nodes);
    for (const sg of workflow?.definitions?.subgraphs || []) add(sg.nodes);
    return [...types];
}

/**
 * Widget values: UI-format nodes store them as a bare array (widgets_values) in the order the
 * frontend created the widgets. Everything below turns that array into a name -> value Map once
 * (_readWidgetValues) so the rest of the conversion never has to reason about indices.
 */
// Widget types whose first MultiType segment decides (e.g. "FLOAT,INT": FLOAT widget that also
// accepts an INT link).
const _SCALAR_WIDGET_TYPES = new Set([
    "INT", "FLOAT", "STRING", "BOOLEAN", "COMBO", "COMFY_DYNAMICCOMBO_V3", "COMFY_DYNAMICGROUP_V3", "BOUNDING_BOXES",
]);
// Canvas/DOM widgets. Exact match only: a union such as CreateBoundingBoxes.bboxes
// ("BOUNDING_BOX,ARRAY,STRING") is a link-only socket.
const _CUSTOM_WIDGET_TYPES = new Set([
    "BOUNDING_BOX", "COLOR", "COLORS", "CURVE", "RANGE", "LOAD_3D", "AUDIO_RECORD", "COMPOSITOR", "PAINTER",
    "VIDEO_EDIT", "VIDEO_CONCAT", "MARKDOWN", "TEXTAREA",
]);

// Required inputs backed by display-only frontend widgets (serialize=false, so no widgets_values
// slot) -> the value the frontend sends for them in the API prompt.
const _DISPLAY_WIDGET_DEFAULTS = {
    IMAGECOMPARE: () => ({ __value__: ["", ""] }),
};

const _CONTROL_AFTER_GENERATE = new Set(["fixed", "increment", "decrement", "randomize"]);
// Load3D's three buttons are serialized between model_file and image.
const _LOAD_3D_BUTTONS = new Set(["upload3dmodel", "uploadExtraResources", "clear"]);

/** Widget type of an object_info input spec, or null for link-only inputs (MODEL, LATENT, forceInput...). */
function _resolveWidgetType(spec) {
    if (Array.isArray(spec) && spec[1]?.forceInput) return null;
    const type = Array.isArray(spec) ? spec[0] : spec;
    if (Array.isArray(type)) return "COMBO";
    if (typeof type !== "string") return null;
    const explicit = spec?.[1]?.widgetType;
    if (typeof explicit === "string" && _SCALAR_WIDGET_TYPES.has(explicit.toUpperCase())) return explicit.toUpperCase();
    if (_CUSTOM_WIDGET_TYPES.has(type.toUpperCase())) return type.toUpperCase();
    const first = type.split(",")[0].trim().toUpperCase();
    return _SCALAR_WIDGET_TYPES.has(first) ? first : null;
}

const _inputSpecs = (inputs) => [...Object.entries(inputs?.required || {}), ...Object.entries(inputs?.optional || {})];
const _comboChoices = (spec) => (Array.isArray(spec?.[0]) ? spec[0] : spec?.[1]?.options);

/** How badly a value fits a widget type (0 = fits). Only used to choose between candidate layouts. */
function _misfit(value, type, spec) {
    if (value === null || value === undefined) return 0;
    switch (type) {
        case "INT":
        case "FLOAT":
            return typeof value === "number" || (typeof value === "string" && value.trim() !== "" && !isNaN(value)) ? 0 : 3;
        case "BOOLEAN": return typeof value === "boolean" ? 0 : 3;
        case "STRING": return typeof value === "string" ? 0 : 2;
        case "COMFY_DYNAMICCOMBO_V3":
            return (spec[1]?.options || []).some((o) => o.key === value) ? 0 : 3;
        case "COMFY_DYNAMICGROUP_V3": return Number.isInteger(value) ? 0 : 3;
        case "COMBO": {
            const choices = _comboChoices(spec);
            if (!Array.isArray(choices) || !choices.length || choices.includes(value)) return 0;
            // An unknown string is usually just a model this install doesn't have
            return typeof value === "string" && choices.some((c) => typeof c === "string") ? 0.5 : 3;
        }
        default: return 0;
    }
}

/**
 * Assign widgets_values entries to widget names by walking the node's schema in order.
 * - A seed-style widget is followed by a frontend-only "randomize"/"fixed"/... entry.
 * - A DynamicCombo stores its option key, then the selected option's own widgets (which can be
 *   DynamicCombos again), named "<combo>.<sub>".
 * - A DynamicGroup stores its row count, then every row's fields, named "<group>.<row>.<field>".
 * skipNames: widgets assumed to have no entry (see _readWidgetValues). uiWidgetNames: inputs the
 * node itself marks as widgets, for custom-node widget types we don't know.
 */
function _layoutWidgetValues(info, values, skipNames, uiWidgetNames) {
    const map = new Map();
    let i = 0;
    let score = 0;
    const walk = (specs, prefix) => {
        for (const [key, spec] of specs) {
            const name = prefix + key;
            const type = _resolveWidgetType(spec) || (uiWidgetNames.has(name) ? "OTHER" : null);
            if (!type || skipNames.has(name)) continue;
            if (type === "LOAD_3D") while (_LOAD_3D_BUTTONS.has(values[i])) i++;
            // Extra entry after a widget the schema doesn't flag (custom nodes add their own)
            if (type !== "STRING" && type !== "OTHER" && _CONTROL_AFTER_GENERATE.has(values[i])
                && !(type === "COMBO" && _comboChoices(spec)?.includes?.(values[i]))) i++;
            if (i >= values.length) { score += 2; continue; }
            const value = values[i++];
            map.set(name, value);
            score += _misfit(value, type, spec);
            if ((spec?.[1]?.control_after_generate || key === "seed" || key === "noise_seed")
                && _CONTROL_AFTER_GENERATE.has(values[i])) i++;
            if (type === "COMFY_DYNAMICCOMBO_V3") {
                const options = spec[1]?.options || [];
                walk(_inputSpecs((options.find((o) => o.key === value) || options[0])?.inputs), `${name}.`);
            } else if (type === "COMFY_DYNAMICGROUP_V3") {
                const rows = Number.isInteger(value) ? Math.min(value, spec[1]?.max ?? value) : 0;
                for (let r = 0; r < rows; r++) walk(_inputSpecs(spec[1]?.template), `${name}.${r}.`);
            }
        }
    };
    walk(_inputSpecs(info.input), "");
    return { map, score: score + Math.max(0, values.length - i) };
}

/**
 * object_info spec for a (possibly dotted) API input name, or null when the schema has no such
 * input. With `values`, only the currently selected option of a DynamicCombo is searched.
 */
function _specForName(inputs, name, values = null, prefix = "") {
    for (const [key, spec] of _inputSpecs(inputs)) {
        if (name === key) return spec;
        if (!name.startsWith(`${key}.`)) continue;
        const rest = name.slice(key.length + 1);
        const type = _resolveWidgetType(spec);
        if (type === "COMFY_DYNAMICCOMBO_V3") {
            let options = spec[1]?.options || [];
            const selected = options.filter((o) => values && o.key === values.get(prefix + key));
            if (selected.length) options = selected;
            for (const o of options) {
                const found = _specForName(o.inputs, rest, values, `${prefix}${key}.`);
                if (found) return found;
            }
        } else if (type === "COMFY_DYNAMICGROUP_V3") {
            const m = rest.match(/^(\d+)\.(.+)$/);
            if (m) return _specForName(spec[1]?.template, m[2], values, `${prefix}${key}.${m[1]}.`);
        }
    }
    return null;
}

/**
 * Read a node's widget values as a name -> value Map (API input names; frontend-only entries are
 * dropped). linkedNameSets: sets of linked widget names. The frontend normally keeps an entry for
 * a widget converted to a wired input, but some files omit it, so each set is also tried as
 * "these have no entry" and the reading whose values best fit the schema wins.
 */
function _readWidgetValues(objectInfo, node, linkedNameSets = []) {
    const raw = node.widgets_values;
    const info = objectInfo[node.type];
    const map = new Map();
    if (!raw || typeof raw !== "object") return map;

    // Lora Loader (LoraManager): names are stored in the node's own properties.
    // widgets_values: [autocomplete_meta_obj, text_str, loras_array]
    const lmWidgetIds = node.properties?.__lm_widget_ids;
    if (Array.isArray(lmWidgetIds) && Array.isArray(raw)) {
        lmWidgetIds.forEach((name, idx) => { if (idx < raw.length) map.set(name, raw[idx]); });
        return map;
    }
    if (!info) {
        // Node type not installed here: static mapping, for display purposes
        (_getWidgetMapping(node.type) || []).forEach((name, idx) => { if (name && idx < raw.length) map.set(name, raw[idx]); });
        return map;
    }

    const named = node.widgets_values_named;
    const namedKeys = named && typeof named === "object" ? Object.keys(named) : [];
    const uiWidgetNames = new Set((node.inputs || []).filter((inp) => inp.widget).map((inp) => inp.name));
    if (node.type === "CustomCombo") {
        // Widgets defined by the frontend only; the backend accepts any input and outputs `index`
        if (namedKeys.length) namedKeys.forEach((name) => map.set(name, named[name]));
        else if (Array.isArray(raw)) raw.forEach((v, i) => map.set(["choice", "index"][i] || `option${i - 1}`, v));
        return map;
    }
    const known = (name) => !!_specForName(info.input, name);
    const fromNames = (names, valueAt) => {
        names.forEach((name, idx) => { if (known(name)) map.set(name, valueAt(name, idx)); });
        return map;
    };
    if (!Array.isArray(raw)) return fromNames(Object.keys(raw), (name) => raw[name]);
    if (raw.length === 0) return map;

    let result;
    if (namedKeys.length === raw.length) {
        // Newer frontends save both and restore from the named copy (Comfy.Workflow.NamedValuesRestore)
        result = fromNames(namedKeys, (name) => named[name]);
        // An input renamed since (SaveVideo codec -> format.codec) is only found by position
        const { map: byOrder, score } = _layoutWidgetValues(info, raw, new Set(), uiWidgetNames);
        if (score === 0 && [...byOrder.keys()].some((name) => !result.has(name))) result = byOrder;
    } else {
        const candidates = [new Set(), ...linkedNameSets.filter((s) => s.size)]
            .map((skip) => _layoutWidgetValues(info, raw, skip, uiWidgetNames));
        // Saved by another version of the node: its own widget inputs still name the entries
        if (uiWidgetNames.size === raw.length) {
            const names = [...uiWidgetNames];
            const specs = names.map((name) => _specForName(info.input, name));
            candidates.push({
                map: new Map(names.map((name, idx) => [name, raw[idx]])),
                score: specs.reduce((sum, spec, idx) => sum + (spec ? _misfit(raw[idx], _resolveWidgetType(spec), spec) : 2), 0),
            });
        }
        const best = candidates.reduce((a, b) => (b.score < a.score ? b : a));
        // Repeated widget names make the named copy shorter; still better than a reading that doesn't fit
        result = best.score >= 3 && namedKeys.length ? fromNames(namedKeys, (name) => named[name]) : best.map;
    }
    // LoraManager nodes saved without __lm_widget_ids: the list widgets are missing from the
    // schema, but the backend reads the LoRAs / trigger words from them, not from the text.
    if (_isLoraManagerNode(node)) {
        const at = raw.findIndex((v) => Array.isArray(v));
        if (at !== -1 && node.type.startsWith("TriggerWord Toggle")) {
            result.set("toggle_trigger_words", raw[at]);
            if (typeof raw[at + 1] === "string") result.set("orinalMessage", raw[at + 1]);
        } else if (at !== -1 && /^Lora (Loader|Stacker)/.test(node.type)) {
            result.set("loras", raw[at]);
        }
    }
    // rgthree Power Lora Loader: one {on, lora, strength} entry per row, sent as lora_1, lora_2...
    if (node.type === _RGTHREE_POWER_LORA) {
        raw.filter((v) => v?.lora !== undefined).forEach((row, i) => result.set(`lora_${i + 1}`, row));
    }
    // Impact Pack wildcard nodes: widget order differs between versions, but the first entry is
    // always wildcard_text.
    if (node.type === "ImpactWildcardEncode" || node.type === "ImpactWildcardProcessor") result.set("wildcard_text", raw[0]);
    return result;
}

/** Names of the subgraph's input ports that carry a widget value, in widgets_values order. */
export function subgraphWidgetPortNames(sgDef) {
    const nodeById = new Map((sgDef.nodes || []).map((n) => [n.id, n]));
    const linkById = new Map((sgDef.links || []).map((l) => [l.id, l]));
    return (sgDef.inputs || [])
        .filter((port) => (port.linkIds || []).some((id) => {
            const l = linkById.get(id);
            return l && nodeById.get(l.target_id)?.inputs?.[l.target_slot]?.widget;
        }))
        .map((port) => port.name);
}

/** Value map of a subgraph instance node, keyed by the subgraph's input port names. */
export function readSubgraphInstanceValues(node, sgDef) {
    const values = Array.isArray(node.widgets_values) ? node.widgets_values : [];
    const named = node.widgets_values_named || {};
    // Newer frontends may omit widget ports (seed/steps/cfg/...) from inputs[] while widgets_values
    // still holds every port, so an index among inputs[] would drift: use the definition's ports
    // when those line up with the array. The name-keyed copy, when saved, wins.
    const inputNames = (node.inputs || []).filter((inp) => inp.widget).map((inp) => inp.name);
    const portNames = subgraphWidgetPortNames(sgDef);
    const names = [inputNames, portNames].find((list) => list.length === values.length) || inputNames;
    const map = new Map();
    names.forEach((name, idx) => { if (idx < values.length) map.set(name, values[idx]); });
    for (const [name, value] of Object.entries(named)) map.set(name, value);
    return map;
}

/**
 * Add the schema default of widgets that got no value (a widget added to the node after
 * the workflow was saved, or a DynamicCombo option selected from outside), as the frontend does.
 */
function _fillWidgetDefaults(specs, inputs, prefix = "") {
    for (const [key, spec] of specs) {
        const name = prefix + key;
        const type = _resolveWidgetType(spec);
        if (!type) continue;
        if (!(name in inputs) && type !== "COMFY_DYNAMICGROUP_V3" && spec[1]?.default !== undefined && !Array.isArray(spec[1].default)) {
            inputs[name] = spec[1].default;
        }
        if (type === "COMFY_DYNAMICCOMBO_V3") {
            if (!(name in inputs) && spec[1]?.options?.length) inputs[name] = spec[1].options[0].key;
            const selected = (spec[1]?.options || []).find((o) => o.key === inputs[name]);
            _fillWidgetDefaults(_inputSpecs(selected?.inputs), inputs, `${name}.`);
        }
    }
}

/**
 * Flatten a subgraph-containing UI workflow into a plain UI workflow.
 *
 * Subgraph nodes have a UUID type matching definitions.subgraphs[].id.
 * Internal links use object format {id, origin_id, origin_slot, target_id, target_slot, type}.
 * Parent links use array format [id, srcNode, srcSlot, dstNode, dstSlot, type].
 * Virtual boundary nodes: -10 (input), -20 (output).
 *
 * Expands one nesting level per pass until no subgraph instance is left. Node ids follow
 * ComfyUI's "parentId:internalId" format, chained for nested subgraphs.
 */
// Upper bound on nodes + links produced by subgraph expansion. Real workflows stay far below it;
// a crafted file (a definition containing itself, or doubling at every level) would otherwise
// freeze the page.
const _MAX_EXPANDED_ITEMS = 100000;
const _TOO_MANY_NODES = "Subgraphs in this workflow expand to too many nodes";

function _flattenSubgraphs(workflow, objectInfo) {
    const defs = workflow.definitions?.subgraphs;
    if (!defs || defs.length === 0) return workflow;
    const sgDefs = {};
    for (const sg of defs) sgDefs[sg.id] = sg;
    if (!workflow.nodes.some((n) => sgDefs[n.type])) return workflow;

    const wf = JSON.parse(JSON.stringify(workflow));
    // Subgraphs can't contain themselves; the bounds only guard against a corrupt or crafted file
    const budget = { left: _MAX_EXPANDED_ITEMS };
    for (let depth = 0; depth < 50 && wf.nodes.some((n) => sgDefs[n.type]); depth++) {
        _expandSubgraphInstances(wf, sgDefs, objectInfo, budget);
    }
    delete wf.definitions;
    return wf;
}

/**
 * Expand every subgraph instance in wf.nodes by one level (mutates wf).
 *
 * Widget values: the instance node's own values are what the user sees and edits; the ones inside
 * the definition are only defaults, which ComfyUI does not keep in sync. Un-linked instance values
 * are therefore copied onto the internal nodes, whose values are held as `_wfmValues` Maps.
 */
function _expandSubgraphInstances(wf, sgDefs, objectInfo, budget) {
    let maxLinkId = 0;
    for (const l of wf.links) if (l[0] > maxLinkId) maxLinkId = l[0];

    const addedNodes = [];
    const addedLinks = [];
    const nodesToRemove = new Set();

    for (const node of wf.nodes) {
        const sgDef = sgDefs[node.type];
        if (!sgDef) continue;

        budget.left -= 1 + (sgDef.nodes || []).length + (sgDef.links || []).length;
        if (budget.left < 0) throw new Error(_TOO_MANY_NODES);

        nodesToRemove.add(node.id);
        const remapId = (id) => `${node.id}:${id}`;
        const iLinkById = new Map((sgDef.links || []).map((l) => [l.id, l]));

        // === Map subgraph input ports → internal targets, output ports → internal source ===
        // A single input port can fan out to MULTIPLE internal targets (e.g. a "width" pin
        // feeding both EmptyFlux2LatentImage.width as a widget AND a PreviewAny.source wildcard
        // link purely for canvas display).
        const inputPortTargets = (sgDef.inputs || []).map((port) => (port.linkIds || [])
            .map((id) => iLinkById.get(id))
            .filter((l) => l && l.origin_id === -10)
            .map((l) => ({ origId: l.target_id, nodeId: remapId(l.target_id), slot: l.target_slot })));
        const outputPortSources = {};
        (sgDef.outputs || []).forEach((port, portIdx) => {
            for (const id of port.linkIds || []) {
                const l = iLinkById.get(id);
                if (l && l.target_id === -20) outputPortSources[portIdx] = { nodeId: remapId(l.origin_id), slot: l.origin_slot };
            }
        });

        // === Redirect parent links ===
        const redirectedTargets = new Set(); // "nodeId:slot" fed by a real outer link
        const linkedPorts = new Set();
        // Extra links for the 2nd+ fan-out targets of a port that has a real outer link
        // (collected here and appended after the loop so wf.links isn't mutated mid-iteration).
        const fanOutLinks = [];
        for (const link of wf.links) {
            if (link[3] === node.id) {
                const dstSlot = link[4];
                const inputName = node.inputs?.[dstSlot]?.name;
                let portIdx = inputName
                    ? (sgDef.inputs || []).findIndex(p => p.name === inputName)
                    : -1;
                if (portIdx === -1) portIdx = dstSlot;
                linkedPorts.add(portIdx);
                (inputPortTargets[portIdx] || []).forEach((target, i) => {
                    redirectedTargets.add(`${target.nodeId}:${target.slot}`);
                    if (i === 0) {
                        link[3] = target.nodeId;
                        link[4] = target.slot;
                    } else {
                        if (--budget.left < 0) throw new Error(_TOO_MANY_NODES);
                        fanOutLinks.push([0, link[1], link[2], target.nodeId, target.slot, link[5]]);
                    }
                });
            }
        }
        for (const l of fanOutLinks) {
            l[0] = ++maxLinkId;
            wf.links.push(l);
        }
        for (const link of wf.links) {
            if (link[1] !== node.id) continue;
            const source = outputPortSources[link[2]];
            if (source) {
                link[1] = source.nodeId;
                link[2] = source.slot;
            }
        }

        // === Add internal nodes (remapped IDs) ===
        const remappedByOrigId = {};
        for (const iNode of sgDef.nodes) {
            const remapped = JSON.parse(JSON.stringify(iNode));
            remapped.id = remapId(iNode.id);

            // Propagate the outer subgraph-node's Mute/Bypass mode onto every internal node.
            // Without this, muting or bypassing a whole subgraph instance (e.g. disabling one of
            // several parallel Flux.2 sampling pipelines via Ctrl-B) leaves its internal nodes at
            // their template-authored mode (normally 0/enabled), so convertUiToApi's mode check
            // below never excludes them.
            if (node.mode === 2 || node.mode === 4) {
                remapped.mode = node.mode;
            }

            if (sgDefs[iNode.type]) {
                remapped._wfmValues = readSubgraphInstanceValues(remapped, sgDefs[iNode.type]);
            } else {
                // Widget inputs with any link, and the subset fed by another node (not just by the
                // subgraph boundary, which usually ends in a plain widget value)
                const linked = new Set();
                const wired = new Set();
                (remapped.inputs || []).forEach((inp, slot) => {
                    if (!inp.widget || inp.link == null) return;
                    linked.add(inp.name);
                    const l = iLinkById.get(inp.link);
                    if (redirectedTargets.has(`${remapped.id}:${slot}`) || (l && l.origin_id !== -10)) wired.add(inp.name);
                });
                remapped._wfmValues = _readWidgetValues(objectInfo, remapped, [wired, linked]);
            }

            addedNodes.push(remapped);
            remappedByOrigId[iNode.id] = remapped;
        }

        // === Copy the instance's un-linked values onto the internal nodes ===
        const instanceValues = node._wfmValues || readSubgraphInstanceValues(node, sgDef);
        inputPortTargets.forEach((targets, portIdx) => {
            if (targets.length === 0 || linkedPorts.has(portIdx)) return;
            const portName = sgDef.inputs[portIdx].name;
            const resolved = targets
                .map((t) => ({ node: remappedByOrigId[t.origId], input: remappedByOrigId[t.origId]?.inputs?.[t.slot] }))
                .filter((t) => t.input);

            let value = instanceValues.has(portName) ? instanceValues.get(portName) : node._wfmLiteralInputs?.[portName];
            for (const t of resolved) {
                if (!t.input.widget) continue;
                if (value !== undefined) t.node._wfmValues.set(t.input.name, value);
                // No override: a sibling widget's own default is what the port carries
                else value = t.node._wfmValues.get(t.input.name);
            }
            if (value === undefined) return;
            // Non-widget targets (typically a wildcard "*" socket, e.g. "Preview as Text" rendering
            // width/height into a prompt template) have no upstream node left to link to once
            // flattened, so convertUiToApi() sends the plain value.
            for (const t of resolved) {
                if (!t.input.widget) (t.node._wfmLiteralInputs ||= {})[t.input.name] = value;
            }
        });

        // === Add internal links (object format → array format) ===
        for (const iLink of (sgDef.links || [])) {
            if (iLink.origin_id === -10 || iLink.target_id === -20) continue;
            // Stale entry: the slot has since been connected to something else
            const targetInput = remappedByOrigId[iLink.target_id]?.inputs?.[iLink.target_slot];
            if (targetInput?.link != null && targetInput.link !== iLink.id) continue;

            maxLinkId++;
            addedLinks.push([
                maxLinkId,
                remapId(iLink.origin_id),
                iLink.origin_slot,
                remapId(iLink.target_id),
                iLink.target_slot,
                iLink.type,
            ]);
        }
    }

    wf.nodes = [...wf.nodes.filter(n => !nodesToRemove.has(n.id)), ...addedNodes];
    wf.links = [
        ...wf.links.filter(l => !nodesToRemove.has(l[1]) && !nodesToRemove.has(l[3])),
        ...addedLinks,
    ];
}

/**
 * Validate a COMBO value against the available choices.
 * Dynamic COMBO options (e.g. Impact Pack's "Select to add Wildcard") may differ between the saved
 * workflow and the current ComfyUI instance, causing "Prompt outputs failed validation": fall back
 * to the first choice (recorded for the compatibility check) unless opts.readOnly.
 */
function _matchComboChoice(node, name, val, spec, opts) {
    const choices = _comboChoices(spec);
    if (!Array.isArray(choices) || choices.length === 0 || choices.includes(val)) return val;
    // Saved as text while the choice is a number, or the reverse ("1536" / 1536)
    const sameText = choices.find((c) => String(c) === String(val));
    if (sameText !== undefined) return sameText;
    // Template saved the bare file name while this install lists it under a sub-folder (or the
    // reverse, or with the other path separator): prefer the choice whose file name matches over
    // an unrelated choices[0].
    if (typeof val === "string") {
        const base = (x) => String(x).split(/[\\/]/).pop();
        const sameFile = choices.filter((c) => typeof c === "string" && base(c) === base(val));
        if (sameFile.length === 1) return sameFile[0];
    }
    // V3 combos (options in the spec's second element) are left for the backend to validate
    if (opts.readOnly || !Array.isArray(spec[0])) return val;
    const record = { nodeId: String(node.id), title: node.title || node.type, original: val, replaced: choices[0] };
    if (name === "ckpt_name") _lastCheckpointSubstitutions.push(record);
    _lastComboSubstitutions.push({ ...record, type: node.type, input: name });
    return choices[0];
}

export const comfyWorkflow = {
    detectFormat(workflow, filename) {
        if (!workflow || typeof workflow !== "object") return "unknown";
        if (Array.isArray(workflow.nodes) && workflow.links !== undefined) {
            // App format: simplified web-app-style UI (linearMode) or .app.json filename.
            // A workflow that merely *contains* subgraphs (definitions.subgraphs) is still
            // a normal node graph — convertUiToApi() flattens subgraphs before conversion,
            // so it's treated as "ui" rather than blocked as unsupported "app" format.
            if (workflow.extra?.linearMode === true) return "app";
            if (filename && /\.app\.json$/i.test(filename)) return "app";
            return "ui";
        }
        // API format: top-level keys are node IDs with class_type
        const keys = Object.keys(workflow);
        if (keys.length > 0 && keys.every((k) => workflow[k]?.class_type)) return "api";
        return "unknown";
    },

    /**
     * Convert UI-format workflow to API-format using /object_info for accurate widget mapping.
     */
    getLastCheckpointSubstitutions() {
        return _lastCheckpointSubstitutions;
    },

    getLastComboSubstitutions() {
        return _lastComboSubstitutions;
    },

    // Replaced model files only (checkpoint / UNET / LoRA / VAE / text encoder / ControlNet...),
    // one entry per file: the result differs a lot from what the workflow's author intended.
    // Pass the API workflow to ignore nodes that were pruned from it after the conversion.
    getLastModelSubstitutions(api = null) {
        const byName = new Map(_lastComboSubstitutions
            .filter((s) => !api || s.nodeId in api)
            .filter((s) => s.input === "ckpt_name" || _MODEL_FILE_RE.test(String(s.original)))
            .map((s) => [`${s.input}\n${s.original}`, s]));
        return [...byName.values()];
    },

    // Cached /object_info (same snapshot convertUiToApi() uses)
    async getObjectInfo() {
        return _loadObjectInfo();
    },

    // object_info limited to the given node types (fast; see _loadObjectInfoFor)
    async getObjectInfoForTypes(types) {
        return _loadObjectInfoFor(types);
    },

    getLastBypassedNodes() {
        return _lastBypassedNodes;
    },

    getLastMutedNodes() {
        return _lastMutedNodes;
    },

    // Forces the next convertUiToApi() call to refetch /object_info instead of
    // reusing the cached snapshot. Needed whenever a file gets uploaded mid-session
    // after the cache was already populated (e.g. Video Plan's block-chaining
    // uploads an extracted frame between batch iterations) — a stale cache's
    // LoadImage "image" COMBO choices wouldn't include the just-uploaded filename
    // yet, so the COMBO-mismatch fallback a few lines below (silently substituting
    // choices[0] when a value isn't in the known list — see the file-level comment
    // at the top) would replace it with an unrelated pre-existing file instead.
    invalidateObjectInfoCache() {
        _objectInfoCache = null;
        _objectInfoByType.clear();
    },

    // opts.readOnly: 表示用の読み取り変換。COMBO値の差し替えを行わず、Workflowタブの互換性
    // チェックが参照する _last* 記録も変更しない（Metadataタブなど表示目的の呼び出し用）。
    async convertUiToApi(workflow, opts = {}) {
        if (!opts.readOnly) return comfyWorkflow._convertUiToApiImpl(workflow, opts);
        const saved = [_lastCheckpointSubstitutions, _lastComboSubstitutions, _lastBypassedNodes, _lastMutedNodes];
        try {
            return await comfyWorkflow._convertUiToApiImpl(workflow, opts);
        } finally {
            [_lastCheckpointSubstitutions, _lastComboSubstitutions, _lastBypassedNodes, _lastMutedNodes] = saved;
        }
    },

    async _convertUiToApiImpl(workflow, opts = {}) {
        _lastCheckpointSubstitutions = [];
        _lastComboSubstitutions = [];
        _lastBypassedNodes = [];
        _lastMutedNodes = [];
        if (!workflow.nodes || !workflow.links) return {};

        const objectInfo = await _loadObjectInfoFor(_collectNodeTypes(workflow));

        // Flatten subgraphs before conversion (needs objectInfo to correctly map outer
        // subgraph-node widget values onto internal nodes' widgets_values indices)
        const flatWorkflow = _flattenSubgraphs(workflow, objectInfo);

        // Build link map: dstNode -> { dstSlot -> [srcNodeId, srcSlot] }
        const linkMap = {};
        for (const link of flatWorkflow.links) {
            const [id, srcNode, srcSlot, dstNode, dstSlot] = link;
            if (!linkMap[dstNode]) linkMap[dstNode] = {};
            linkMap[dstNode][dstSlot] = [String(srcNode), srcSlot];
        }
        const nodeById = {};
        for (const n of flatWorkflow.nodes) nodeById[String(n.id)] = n;

        const api = {};
        for (const node of flatWorkflow.nodes) {
            // Mute (mode 2): excluded, no pass-through — matches ComfyUI itself, where
            // muting a node with required downstream dependents is expected to error.
            // Bypass (mode 4): excluded here too, but its wires are rerouted below via
            // _resolveBypassSource() so downstream nodes reconnect to its upstream source.
            if (node.mode === 2) {
                _lastMutedNodes.push({ nodeId: String(node.id), title: node.title || node.type });
                continue;
            }
            if (node.mode === 4) {
                _lastBypassedNodes.push({ nodeId: String(node.id), title: node.title || node.type });
                continue;
            }
            // Reroute: UI-only passthrough node, no backend node class — including it in the API
            // payload triggers a "missing_node_type" 400 from ComfyUI. Its wires are already
            // resolved through via _resolveBypassSource() below, same as a Bypassed node's.
            // PrimitiveNode: likewise UI-only; its value is written into the inputs it feeds.
            if (_WIRE_NODE_TYPES.has(node.type) || node.type === "PrimitiveNode") continue;
            // Skip note/display-only nodes that are unknown to ComfyUI backend
            if (!objectInfo[node.type] && _isDisplayOnlyNode(node)) continue;
            const nodeId = String(node.id);
            const inputs = {};

            // 1. Process linked inputs (node.inputs = link slots)
            const nodeLinks = linkMap[node.id] || {};
            const inputDefs = node.inputs || [];
            inputDefs.forEach((inp, idx) => {
                if (nodeLinks[idx]) {
                    const resolved = _resolveBypassSource(nodeById, linkMap, nodeLinks[idx][0], nodeLinks[idx][1], new Set(), inp.type);
                    if (!resolved) return; // Bypass chain with no upstream source — leave unlinked
                    const source = nodeById[resolved[0]];
                    if (source?.type === "PrimitiveNode") {
                        // UI-only node: the frontend copies its value into the target widget
                        let value = source.widgets_values?.[0];
                        const spec = _specForName(objectInfo[node.type]?.input, inp.name);
                        if (spec && _resolveWidgetType(spec) === "COMBO") value = _matchComboChoice(node, inp.name, value, spec, opts);
                        if (value !== undefined) inputs[inp.name] = value;
                        return;
                    }
                    inputs[inp.name] = resolved;
                }
            });

            // 2. Widget values, by name
            const info = objectInfo[node.type];
            const values = node._wfmValues || _readWidgetValues(objectInfo, node, [
                new Set(inputDefs.filter((inp, idx) => inp.widget && nodeLinks[idx]).map((inp) => inp.name)),
            ]);
            for (const [name, stored] of values) {
                if (name in inputs) continue; // linked
                let val = stored;
                const spec = info ? _specForName(info.input, name, values) : null;
                // Not an input of this node version, or left over from another option of a
                // DynamicCombo whose selection was overridden (the LoRA list nodes have unlisted inputs)
                if (info && !spec && !_isLoraManagerNode(node)
                    && node.type !== "CustomCombo" && node.type !== _RGTHREE_POWER_LORA) continue;
                if (_DISPLAY_WIDGET_DEFAULTS[spec?.[0]]) continue; // set below
                const type = spec ? _resolveWidgetType(spec) : null;
                // Row count: the backend derives the rows from the "<group>.<row>.<field>" keys
                if (type === "COMFY_DYNAMICGROUP_V3") continue;
                if (type === "COMBO") val = _matchComboChoice(node, name, val, spec, opts);
                // List values are reserved for node links in the API format; the backend unwraps
                // {"__value__": [...]} for array-valued widgets.
                if (type === "CURVE" && val != null) val = { __type__: "CURVE", __value__: val };
                else if (Array.isArray(val)) val = { __value__: val };
                inputs[name] = val;
            }
            _fillWidgetDefaults(_inputSpecs(info?.input), inputs);

            // Literal values for non-widget (e.g. wildcard "*") inputs that a subgraph boundary
            // widget fanned out to — see the injection step in _flattenSubgraphs for why these
            // can't be represented as widgets_values entries or resolved as a link.
            if (node._wfmLiteralInputs) {
                for (const [k, v] of Object.entries(node._wfmLiteralInputs)) {
                    if (!(k in inputs)) inputs[k] = v;
                }
            }

            // Display-only frontend widgets (ImageCompare's socketless compare_view) are never
            // stored in widgets_values, yet the backend requires them. The frontend sends the
            // widget's initial value, so do the same.
            for (const [k, spec] of Object.entries(objectInfo[node.type]?.input?.required || {})) {
                if (!(k in inputs) && _DISPLAY_WIDGET_DEFAULTS[spec?.[0]]) {
                    inputs[k] = _DISPLAY_WIDGET_DEFAULTS[spec[0]]();
                }
            }

            api[nodeId] = {
                class_type: node.type,
                inputs,
                _meta: { title: node.title || node.type },
            };
        }
        _unifyPromptEnhancerText(api);
        return api;
    },

    convertApiToUi(api) {
        const nodes = [];
        const links = [];
        let linkId = 1;
        const sortedIds = Object.keys(api).sort((a, b) => Number(a) - Number(b));

        sortedIds.forEach((id, idx) => {
            const node = api[id];
            const row = Math.floor(idx / 5);
            const col = idx % 5;

            const uiNode = {
                id: Number(id),
                type: node.class_type,
                title: node._meta?.title || node.class_type,
                pos: [col * 300 + 50, row * 250 + 50],
                size: [250, 200],
                inputs: [],
                outputs: [],
                widgets_values: [],
                mode: 0,
            };

            // Separate linked inputs from widget values
            for (const [key, val] of Object.entries(node.inputs || {})) {
                if (Array.isArray(val) && val.length === 2) {
                    // This is a link reference
                    const srcNodeId = Number(val[0]);
                    const srcSlot = val[1];
                    uiNode.inputs.push({ name: key, type: "*", link: linkId });
                    links.push([linkId, srcNodeId, srcSlot, Number(id), uiNode.inputs.length - 1, "*"]);
                    linkId++;
                } else {
                    uiNode.widgets_values.push(val);
                }
            }

            nodes.push(uiNode);
        });

        return { nodes, links, groups: [], config: {}, extra: {}, version: 0.4 };
    },

    getAllNodes(workflow) {
        const nodes = [];
        if (workflow.nodes) {
            // UI format
            for (const n of workflow.nodes) {
                nodes.push({ id: String(n.id), type: n.type, title: n.title || n.type });
            }
        } else {
            // API format
            for (const [id, n] of Object.entries(workflow)) {
                if (n?.class_type) {
                    nodes.push({ id, type: n.class_type, title: n._meta?.title || n.class_type });
                }
            }
        }
        return nodes.sort((a, b) => Number(a.id) - Number(b.id));
    },

    analyzeWorkflow(workflow) {
        const result = {
            checkpoint_nodes: [],
            prompt_nodes: [],
            sampler_nodes: [],
            latent_nodes: [],
            resolution_selector_nodes: [],
            lora_nodes: [],
            vae_nodes: [],
            save_nodes: [],
            load_image_nodes: [],
            load_video_nodes: [],
            inpaint_encode_nodes: [],
            mask_editor_one_nodes: [],
            text_encoder_nodes: [],
            diffusion_model_nodes: [],
            controlnet_nodes: [],
            controlnet_apply_nodes: [],
            hypernetwork_nodes: [],
            all_nodes: [],
        };

        if (!workflow) return result;

        // === Pass 1: Collect sampler refs + all_nodes ===
        const samplerPositiveRef = {};
        const samplerNegativeRef = {};

        for (const [id, node] of Object.entries(workflow)) {
            if (!node?.class_type) continue;
            const ct = node.class_type;
            const inputs = node.inputs || {};
            const title = node._meta?.title || ct;

            result.all_nodes.push({ id, type: ct, title });

            if (ct === "KSampler" || ct === "KSamplerAdvanced") {
                if (Array.isArray(inputs.positive)) samplerPositiveRef[inputs.positive[0]] = true;
                if (Array.isArray(inputs.negative)) samplerNegativeRef[inputs.negative[0]] = true;

                // KSamplerAdvanced uses noise_seed instead of seed
                const seedKey = "seed" in inputs ? "seed" : "noise_seed";
                const seedVal = inputs.seed ?? inputs.noise_seed;
                // seed/steps/cfg/denoise are sometimes wired to Primitive nodes (e.g. a shared
                // "steps" value switched between two LoRA presets) instead of holding a direct
                // number — leave those undefined so the settings-tab UI shows "linked" instead of
                // a link-reference array, and Apply doesn't clobber the link with a literal value.
                result.sampler_nodes.push({
                    id, type: ct, title,
                    seed: typeof seedVal === "number" ? seedVal : undefined,
                    seedKey, seedNodeId: id,
                    steps: typeof inputs.steps === "number" ? inputs.steps : undefined, stepsNodeId: id,
                    cfg: typeof inputs.cfg === "number" ? inputs.cfg : undefined, cfgNodeId: id,
                    sampler_name: inputs.sampler_name, samplerNodeId: id,
                    scheduler: inputs.scheduler, schedulerNodeId: id,
                    denoise: typeof inputs.denoise === "number" ? inputs.denoise : undefined, denoiseNodeId: id,
                });
            }

            // CFGGuider / BasicGuider / DualCFGGuider — used by "Advanced Sampling" workflows
            // (Flux.1/Flux.2, SD3.5, Chroma, HiDream E1, etc.) in place of KSampler's
            // positive/negative inputs. These feed SamplerCustomAdvanced rather than driving a
            // sampler themselves, so role propagation must start here too, or CLIPTextEncode
            // nodes downstream stay "unknown" role.
            if (ct === "CFGGuider") {
                if (Array.isArray(inputs.positive)) samplerPositiveRef[inputs.positive[0]] = true;
                if (Array.isArray(inputs.negative)) samplerNegativeRef[inputs.negative[0]] = true;
            }
            if (ct === "BasicGuider") {
                if (Array.isArray(inputs.conditioning)) samplerPositiveRef[inputs.conditioning[0]] = true;
            }
            // DualCFGGuider (HiDream E1 instruct-pix2pix style edit): cond1/cond2 both derive from
            // the positive text (often via InstructPixToPixConditioning), negative is separate —
            // cond2 is left unmarked since it doesn't cleanly map to either role.
            if (ct === "DualCFGGuider") {
                if (Array.isArray(inputs.cond1)) samplerPositiveRef[inputs.cond1[0]] = true;
                if (Array.isArray(inputs.negative)) samplerNegativeRef[inputs.negative[0]] = true;
            }
            // SamplerCustom (older/simpler counterpart to SamplerCustomAdvanced): holds
            // positive/negative directly instead of going through a separate Guider node.
            if (ct === "SamplerCustom") {
                if (Array.isArray(inputs.positive)) samplerPositiveRef[inputs.positive[0]] = true;
                if (Array.isArray(inputs.negative)) samplerNegativeRef[inputs.negative[0]] = true;
            }
            // LTXVDualCFGGuider (LTX-2.5's video+audio guider) — positive/negative both
            // commonly point at the *same* LTXVConditioning node (different output slots),
            // so this only seeds the role on that node; LTXVConditioning below splits it
            // back out per-slot onto its own positive/negative inputs.
            if (ct === "LTXVDualCFGGuider") {
                if (Array.isArray(inputs.positive)) samplerPositiveRef[inputs.positive[0]] = true;
                if (Array.isArray(inputs.negative)) samplerNegativeRef[inputs.negative[0]] = true;
            }
            // Video all-in-one nodes whose "prompt" is wired from a separate text node (FastH3
            // OmniRef's MiniMaxH3ReferenceToVideo <- PrimitiveStringMultiline) — always positive
            // (no negative counterpart), so seed the role on the source directly.
            if (VIDEO_ALL_IN_ONE_RE.test(ct) && Array.isArray(inputs.prompt)) {
                samplerPositiveRef[inputs.prompt[0]] = true;
            }
        }

        // === Pass 1b: Expand refs through CONDITIONING graph (BFS, 5 iterations) ===
        // Nodes that pass CONDITIONING through without changing positive/negative role
        const COND_PASSTHROUGH = new Set([
            "ConditioningCombine", "ConditioningConcat", "ConditioningAverage",
            "ConditioningSetTimestepRange",
            // ConditioningZeroOut is intentionally excluded: it discards upstream text entirely
            // (used as a no-text negative in ZIT/Lumina2 workflows). Propagating the negative
            // role upstream would incorrectly mark the shared positive CLIPTextEncode as "unknown".
            "ControlNetApply", "ControlNetApplyAdvanced",
            "IPAdapterApply", "IPAdapterApplyFaceID",
            "StyleModelApply",
            "FluxGuidance", "FluxKontextMultiReferenceLatentMethod",
        ]);

        for (let iter = 0; iter < 5; iter++) {
            for (const [id, node] of Object.entries(workflow)) {
                if (!node?.class_type) continue;
                const ct = node.class_type;
                const inputs = node.inputs || {};
                const isPos = !!samplerPositiveRef[id];
                const isNeg = !!samplerNegativeRef[id];
                if (!isPos && !isNeg) continue;

                if (COND_PASSTHROUGH.has(ct)) {
                    for (const v of Object.values(inputs)) {
                        if (Array.isArray(v)) {
                            if (isPos) samplerPositiveRef[v[0]] = true;
                            if (isNeg) samplerNegativeRef[v[0]] = true;
                        }
                    }
                }

                // Propagate role through text encoder linked inputs (CLIPTextEncode → upstream text source)
                if (ct === "CLIPTextEncode") {
                    const tv = inputs.text;
                    if (Array.isArray(tv)) {
                        if (isPos) samplerPositiveRef[tv[0]] = true;
                        if (isNeg) samplerNegativeRef[tv[0]] = true;
                    }
                }
                if (ct === "CLIPTextEncodeSDXL" || ct === "CLIPTextEncodeSDXLRefiner") {
                    for (const key of ["text_g", "text_l"]) {
                        const tv = inputs[key];
                        if (Array.isArray(tv)) {
                            if (isPos) samplerPositiveRef[tv[0]] = true;
                            if (isNeg) samplerNegativeRef[tv[0]] = true;
                        }
                    }
                }
                if (ct === "ImpactWildcardEncode" || ct === "ImpactWildcardProcessor") {
                    const tv = inputs.wildcard_text;
                    if (Array.isArray(tv)) {
                        if (isPos) samplerPositiveRef[tv[0]] = true;
                        if (isNeg) samplerNegativeRef[tv[0]] = true;
                    }
                }
                // CLIPTextEncodeEditPlus — propagate role to its STRING inputs (text1, text2)
                if (ct === "CLIPTextEncodeEditPlus") {
                    for (const key of ["text1", "text2"]) {
                        const tv = inputs[key];
                        if (Array.isArray(tv)) {
                            if (isPos) samplerPositiveRef[tv[0]] = true;
                            if (isNeg) samplerNegativeRef[tv[0]] = true;
                        }
                    }
                }
                // InstructPixToPixConditioning (HiDream E1 edit) — unlike COND_PASSTHROUGH nodes,
                // this has *separate* positive/negative inputs feeding separate outputs, so each
                // role must route only to its own input (not both) or the negative CLIPTextEncode
                // would incorrectly get marked positive too via the positive-output branch.
                if (ct === "InstructPixToPixConditioning") {
                    if (isPos && Array.isArray(inputs.positive)) samplerPositiveRef[inputs.positive[0]] = true;
                    if (isNeg && Array.isArray(inputs.negative)) samplerNegativeRef[inputs.negative[0]] = true;
                }
                // ReferenceMultiLatent (Flux.3 Klein edit) — encodes reference images into the
                // conditioning and outputs positive/negative/empty_latent: separate positive/negative
                // inputs feeding separate outputs, so each role routes only to its own input.
                if (ct === "ReferenceMultiLatent") {
                    if (isPos && Array.isArray(inputs.positive)) samplerPositiveRef[inputs.positive[0]] = true;
                    if (isNeg && Array.isArray(inputs.negative)) samplerNegativeRef[inputs.negative[0]] = true;
                }
                // LTXVConditioning (LTX-2.5) — same shape as InstructPixToPixConditioning:
                // separate positive/negative inputs feeding separate outputs consumed by
                // LTXVDualCFGGuider, so each role must route only to its own input.
                if (ct === "LTXVConditioning") {
                    if (isPos && Array.isArray(inputs.positive)) samplerPositiveRef[inputs.positive[0]] = true;
                    if (isNeg && Array.isArray(inputs.negative)) samplerNegativeRef[inputs.negative[0]] = true;
                }
                // ComfySwitchNode ("If/Else Switch", on_false/on_true/switch) — used by Ernie
                // Image's prompt-enhancement toggle to pick between the raw PrimitiveStringMultiline
                // text and an LLM-generated (TextGenerate) rewrite. The rewrite can't be known
                // statically, so propagate the role through both branches — only the branch that
                // resolves to a literal string source (e.g. PrimitiveStringMultiline) will end up
                // producing a prompt_nodes entry in Pass 2.
                if (ct === "ComfySwitchNode") {
                    for (const key of ["on_false", "on_true"]) {
                        const tv = inputs[key];
                        if (Array.isArray(tv)) {
                            if (isPos) samplerPositiveRef[tv[0]] = true;
                            if (isNeg) samplerNegativeRef[tv[0]] = true;
                        }
                    }
                }
                // TextEncodeQwenImageEditPlus/TextEncodeQwenImageEdit — propagate role through its
                // linked "prompt" input when prompt-enhancement wiring feeds it via a switch chain
                // instead of a literal string (e.g. Krea-2's image-reference workflow).
                if (ct === "TextEncodeQwenImageEditPlus" || ct === "TextEncodeQwenImageEdit" || ct === "TextEncodeMingImageEdit") {
                    const tv = inputs.prompt;
                    if (Array.isArray(tv)) {
                        if (isPos) samplerPositiveRef[tv[0]] = true;
                        if (isNeg) samplerNegativeRef[tv[0]] = true;
                    }
                }
                // TextEncodeQwenImage21 — fixed roles (the node feeds both guider inputs): a linked
                // "prompt" (prompt-enhancer switch chain, Qwen Image 2.1 Turbo) is the positive text,
                // a linked "negative_prompt" the negative.
                // TextEncodeFibo2 (Fibo 2.0 Edit) has the same shape, its prompt arriving via a
                // PreviewAny -> prompt-enhancer switch chain. PH3ImageConditioning (p-h3-image) and
                // MiniMaxH3ImageConditioning (MiniMax-H3-Image) too, without a negative prompt.
                if (ct === "TextEncodeQwenImage21" || ct === "TextEncodeFibo2" || ct === "PH3ImageConditioning"
                    || ct === "MiniMaxH3ImageConditioning") {
                    if (Array.isArray(inputs.prompt)) samplerPositiveRef[inputs.prompt[0]] = true;
                    if (Array.isArray(inputs.negative_prompt)) samplerNegativeRef[inputs.negative_prompt[0]] = true;
                }
                // PreviewAny — generic value tap/relay used mid-chain in prompt-enhancement wiring
                // (e.g. Krea-2's "Refine Prompt?" switch output tap); pass role through its
                // "source" input unchanged.
                if (ct === "PreviewAny") {
                    const sv = inputs.source;
                    if (Array.isArray(sv)) {
                        if (isPos) samplerPositiveRef[sv[0]] = true;
                        if (isNeg) samplerNegativeRef[sv[0]] = true;
                    }
                }
                // PrimitiveStringMultiline/PrimitiveString whose value is linked (MOSS-Image's
                // layout-prompt workflows feed it from a PreviewAny relay) — pass the role upstream.
                if (ct === "PrimitiveStringMultiline" || ct === "PrimitiveString") {
                    const tv = inputs.value;
                    if (Array.isArray(tv)) {
                        if (isPos) samplerPositiveRef[tv[0]] = true;
                        if (isNeg) samplerNegativeRef[tv[0]] = true;
                    }
                }
                // StringConcatenate — appends e.g. a LoRA trigger word onto the prompt text
                // (Krea-2); propagate role through both operands so the upstream literal is found.
                if (ct === "StringConcatenate") {
                    for (const key of ["string_a", "string_b"]) {
                        const tv = inputs[key];
                        if (Array.isArray(tv)) {
                            if (isPos) samplerPositiveRef[tv[0]] = true;
                            if (isNeg) samplerNegativeRef[tv[0]] = true;
                        }
                    }
                }
            }
        }

        // ReferenceMultiLatent outputs its own empty latent sized from the reference image, so a
        // template's leftover EmptyFlux2LatentImage that nothing consumes does nothing — don't offer
        // its width/height in Settings.
        const hasRefMultiLatent = Object.values(workflow).some((n) => n?.class_type === "ReferenceMultiLatent");
        const referencedIds = new Set();
        if (hasRefMultiLatent) {
            for (const n of Object.values(workflow)) {
                for (const v of Object.values(n?.inputs || {})) {
                    if (Array.isArray(v) && v.length === 2) referencedIds.add(String(v[0]));
                }
            }
        }

        // === Pass 2: Main analysis ===
        for (const [id, node] of Object.entries(workflow)) {
            if (!node?.class_type) continue;
            const ct = node.class_type;
            const inputs = node.inputs || {};
            const title = node._meta?.title || ct;

            const isPos = !!samplerPositiveRef[id];
            const isNeg = !!samplerNegativeRef[id];

            const getRole = () => {
                if (isPos && !isNeg) return "positive";
                if (isNeg && !isPos) return "negative";
                if (/pos|正/i.test(title)) return "positive";
                if (/neg|負/i.test(title)) return "negative";
                return "unknown";
            };

            // --- Advanced Sampler: SamplerCustomAdvanced ---
            // "Advanced Sampling" pattern used by Flux.1/Flux.2, SD3.5, Chroma, HiDream E1, etc.:
            // instead of one KSampler node holding seed/steps/cfg/sampler/scheduler, those values
            // are spread across RandomNoise (noise_seed) → a Guider node (cfg) → KSamplerSelect
            // (sampler_name) → a *Scheduler node (steps/denoise), all feeding SamplerCustomAdvanced.
            // Collect them into one composite entry so Settings-tab editing still works; each
            // value's *NodeId tracks which real node to write back to (null = no such control
            // exists on this workflow, e.g. Flux2Scheduler has no named "scheduler" combo).
            if (ct === "SamplerCustomAdvanced") {
                const noiseId = Array.isArray(inputs.noise) ? String(inputs.noise[0]) : null;
                const guiderId = Array.isArray(inputs.guider) ? String(inputs.guider[0]) : null;
                const samplerSelId = Array.isArray(inputs.sampler) ? String(inputs.sampler[0]) : null;
                const schedulerId = Array.isArray(inputs.sigmas) ? String(inputs.sigmas[0]) : null;

                const noiseInputs = (noiseId && workflow[noiseId]?.inputs) || {};
                const guiderNode = guiderId ? workflow[guiderId] : null;
                const guiderInputs = guiderNode?.inputs || {};
                // DualCFGGuider (HiDream E1 instruct-pix2pix edit) has no plain "cfg" input — its
                // two CFG knobs are cfg_conds/cfg_cond2_negative. Use cfg_conds as the
                // representative value so Settings still shows/edits *something* meaningful.
                const guiderCfgKey = guiderNode?.class_type === "DualCFGGuider" ? "cfg_conds" : "cfg";
                const samplerSelInputs = (samplerSelId && workflow[samplerSelId]?.inputs) || {};
                const schedulerInputs = (schedulerId && workflow[schedulerId]?.inputs) || {};

                result.sampler_nodes.push({
                    id, type: ct, title, advanced: true,
                    seed: typeof noiseInputs.noise_seed === "number" ? noiseInputs.noise_seed : undefined,
                    seedKey: "noise_seed", seedNodeId: noiseId,
                    steps: typeof schedulerInputs.steps === "number" ? schedulerInputs.steps : undefined,
                    stepsNodeId: schedulerId,
                    cfg: typeof guiderInputs[guiderCfgKey] === "number" ? guiderInputs[guiderCfgKey] : undefined,
                    cfgNodeId: guiderCfgKey in guiderInputs ? guiderId : null,
                    cfgKey: guiderCfgKey,
                    // samplerNodeId is null when the SAMPLER source has no sampler_name combo at all
                    // (e.g. Ming Image's SamplerLCM, a dedicated sampler node with its own
                    // s_noise knobs instead of KSamplerSelect) — the Settings UI disables the field.
                    sampler_name: samplerSelInputs.sampler_name,
                    samplerNodeId: "sampler_name" in samplerSelInputs ? samplerSelId : null,
                    scheduler: undefined, schedulerNodeId: "scheduler" in schedulerInputs ? schedulerId : null,
                    denoise: typeof schedulerInputs.denoise === "number" ? schedulerInputs.denoise : undefined,
                    denoiseNodeId: "denoise" in schedulerInputs ? schedulerId : null,
                });
            }

            // --- Advanced Sampler: SamplerCustom ---
            // Older/simpler counterpart to SamplerCustomAdvanced: no RandomNoise/Guider
            // indirection — noise_seed and cfg are its own widgets, and positive/negative feed it
            // directly. sampler_name/steps/scheduler/denoise still come from separate
            // KSamplerSelect/*Scheduler nodes via its sampler/sigmas inputs.
            if (ct === "SamplerCustom") {
                const samplerSelId = Array.isArray(inputs.sampler) ? String(inputs.sampler[0]) : null;
                const schedulerId = Array.isArray(inputs.sigmas) ? String(inputs.sigmas[0]) : null;
                const samplerSelInputs = (samplerSelId && workflow[samplerSelId]?.inputs) || {};
                const schedulerInputs = (schedulerId && workflow[schedulerId]?.inputs) || {};

                result.sampler_nodes.push({
                    id, type: ct, title, advanced: true,
                    seed: typeof inputs.noise_seed === "number" ? inputs.noise_seed : undefined,
                    seedKey: "noise_seed", seedNodeId: id,
                    steps: typeof schedulerInputs.steps === "number" ? schedulerInputs.steps : undefined,
                    stepsNodeId: schedulerId,
                    cfg: typeof inputs.cfg === "number" ? inputs.cfg : undefined,
                    cfgNodeId: id,
                    sampler_name: samplerSelInputs.sampler_name, samplerNodeId: samplerSelId,
                    scheduler: schedulerInputs.scheduler, schedulerNodeId: "scheduler" in schedulerInputs ? schedulerId : null,
                    denoise: typeof schedulerInputs.denoise === "number" ? schedulerInputs.denoise : undefined,
                    denoiseNodeId: "denoise" in schedulerInputs ? schedulerId : null,
                });
            }

            // --- Checkpoint nodes ---
            // Matches: CheckpointLoaderSimple, CheckpointLoader, "Checkpoint Loader" (WAS), etc.
            if (ct.includes("CheckpointLoader") || ct === "Checkpoint Loader") {
                result.checkpoint_nodes.push({
                    id, type: ct, title,
                    ckpt_name: inputs.ckpt_name,
                });
            }

            // ImageMetadataPromptLoader — checkpoint + positive/negative prompts in one node
            if (ct === "ImageMetadataPromptLoader") {
                result.checkpoint_nodes.push({ id, type: ct, title, ckpt_name: inputs.ckpt_name });
                if (typeof inputs.positive_text === "string") {
                    result.prompt_nodes.push({
                        id, type: ct, title: `${title} [positive]`, role: "positive",
                        text: inputs.positive_text, textKey: "positive_text",
                    });
                }
                if (typeof inputs.negative_text === "string") {
                    result.prompt_nodes.push({
                        id, type: ct, title: `${title} [negative]`, role: "negative",
                        text: inputs.negative_text, textKey: "negative_text",
                    });
                }
            }

            // --- Prompt nodes ---

            if (ct === "CLIPTextEncode") {
                // Only add when text is a direct string (if linked, upstream node will be detected)
                const textVal = inputs.text;
                if (typeof textVal === "string") {
                    result.prompt_nodes.push({
                        id, type: ct, title, role: getRole(),
                        text: textVal, textKey: "text",
                    });
                }
            }

            // SDXL dual-text encoder
            if (ct === "CLIPTextEncodeSDXL" || ct === "CLIPTextEncodeSDXLRefiner") {
                const textG = inputs.text_g;
                const textL = inputs.text_l;
                // Add only if at least one text field is a direct string
                if (typeof textG === "string" || typeof textL === "string") {
                    result.prompt_nodes.push({
                        id, type: ct, title, role: getRole(),
                        text: typeof textG === "string" ? textG : (typeof textL === "string" ? textL : ""),
                        textKey: typeof textG === "string" ? "text_g" : "text_l",
                    });
                }
            }

            // CLIPTextEncodeEditPlus — text_edit is the locally editable override; text1 is always a link.
            // Skip when text_edit is empty: it means upstream nodes (ImpactWildcardEncode etc.) supply
            // the actual prompt text and the edit field is just an optional local override.
            if (ct === "CLIPTextEncodeEditPlus") {
                const textVal = inputs.text_edit;
                if (typeof textVal === "string" && textVal !== "") {
                    result.prompt_nodes.push({
                        id, type: ct, title, role: getRole(),
                        text: textVal, textKey: "text_edit",
                    });
                }
            }

            // Qwen-based image+text encoder (Plus variant takes up to 3 reference images;
            // the base variant takes one — both share the same "prompt" widget). Only add when
            // "prompt" is a direct string; if linked (e.g. Krea-2's prompt-enhancement wiring),
            // the upstream literal node is resolved instead via the role propagation above.
            // TextEncodeMingImageEdit (Ming Image) has the same single "prompt" widget plus up to
            // 8 optional images.image_N reference inputs (none wired = pure T2I); its role comes
            // from the sampler/guider wiring — Ming's layer-decomposition workflows use a second,
            // empty-prompt instance of it as the KSampler negative.
            if (ct === "TextEncodeQwenImageEditPlus" || ct === "TextEncodeQwenImageEdit" || ct === "TextEncodeMingImageEdit") {
                const textVal = inputs.prompt;
                if (typeof textVal === "string") {
                    result.prompt_nodes.push({
                        id, type: ct, title, role: getRole(),
                        text: textVal, textKey: "prompt",
                    });
                }
            }

            // TextEncodeBooguEdit (Boogu image-edit model) — prompt + negative_prompt in one node
            if (ct === "TextEncodeBooguEdit") {
                if (typeof inputs.prompt === "string") {
                    result.prompt_nodes.push({
                        id, type: ct, title: `${title} [positive]`, role: "positive",
                        text: inputs.prompt, textKey: "prompt",
                    });
                }
                if (typeof inputs.negative_prompt === "string") {
                    result.prompt_nodes.push({
                        id, type: ct, title: `${title} [negative]`, role: "negative",
                        text: inputs.negative_prompt, textKey: "negative_prompt",
                    });
                }
            }

            // TextEncodeQwenImage21 (Qwen Image 2.1 unified T2I/Edit encoder) — prompt +
            // negative_prompt in one node (fixed roles, same shape as TextEncodeBooguEdit).
            // Also carries a "resolution" pixel-budget int (not width/height) and up to 10
            // optional images.image_N reference inputs (image_1 is the edit target when wired;
            // with no images connected the node behaves as pure T2I). The reference images
            // themselves need no special handling here — they arrive as ordinary LoadImage
            // nodes already picked up generically by the load_image_nodes pass below.
            // TextEncodeFibo2 (Fibo 2.0) — same prompt/negative_prompt/images.image_N shape; its
            // negative_prompt is a structured VGL JSON caption (edited as plain text here).
            // PH3ImageConditioning (p-h3-image) and MiniMaxH3ImageConditioning (MiniMax-H3-Image) have
            // prompt and images.image_N, no negative_prompt.
            if (ct === "TextEncodeQwenImage21" || ct === "TextEncodeFibo2" || ct === "PH3ImageConditioning"
                    || ct === "MiniMaxH3ImageConditioning") {
                if (typeof inputs.prompt === "string") {
                    result.prompt_nodes.push({
                        id, type: ct, title: `${title} [positive]`, role: "positive",
                        text: inputs.prompt, textKey: "prompt",
                    });
                }
                if (typeof inputs.negative_prompt === "string") {
                    result.prompt_nodes.push({
                        id, type: ct, title: `${title} [negative]`, role: "negative",
                        text: inputs.negative_prompt, textKey: "negative_prompt",
                    });
                }
            }

            // Mage-Flow text encoder — prompt + negative_prompt in one node (fixed roles,
            // unlike KSampler-derived getRole() since both wires originate from this node)
            if (ct === "TextEncodeMageFlowEdit") {
                if (typeof inputs.prompt === "string") {
                    result.prompt_nodes.push({
                        id, type: ct, title: `${title} [positive]`, role: "positive",
                        text: inputs.prompt, textKey: "prompt",
                    });
                }
                if (typeof inputs.negative_prompt === "string") {
                    result.prompt_nodes.push({
                        id, type: ct, title: `${title} [negative]`, role: "negative",
                        text: inputs.negative_prompt, textKey: "negative_prompt",
                    });
                }
            }

            // SDXLPromptStyler / SDXLPromptStylerAdvanced — contains both pos & neg in one node
            if (ct === "SDXLPromptStyler" || ct === "SDXLPromptStylerAdvanced") {
                if (inputs.text_positive !== undefined) {
                    result.prompt_nodes.push({
                        id, type: ct, title: `${title} [positive]`, role: "positive",
                        text: inputs.text_positive || "", textKey: "text_positive",
                    });
                }
                if (inputs.text_negative !== undefined) {
                    result.prompt_nodes.push({
                        id, type: ct, title: `${title} [negative]`, role: "negative",
                        text: inputs.text_negative || "", textKey: "text_negative",
                    });
                }
            }

            // ImpactWildcardEncode / ImpactWildcardProcessor — treat wildcard_text as prompt
            if (ct === "ImpactWildcardEncode" || ct === "ImpactWildcardProcessor") {
                const textVal = inputs.wildcard_text;
                if (typeof textVal === "string") {
                    result.prompt_nodes.push({
                        id, type: ct, title, role: getRole(),
                        text: textVal, textKey: "wildcard_text",
                    });
                }
            }

            // WFS_PromptText — 2出力ノード。output[0]=positive / output[1]=negative
            if (ct === "WFS_PromptText") {
                if (typeof inputs.positive === "string") {
                    result.prompt_nodes.push({
                        id, type: ct, title: `${title} [positive]`, role: "positive",
                        text: inputs.positive, textKey: "positive",
                    });
                }
                if (typeof inputs.negative === "string") {
                    result.prompt_nodes.push({
                        id, type: ct, title: `${title} [negative]`, role: "negative",
                        text: inputs.negative, textKey: "negative",
                    });
                }
            }

            // ComfySwitchNode holding the raw prompt as an inline literal (on_false) — the
            // prompt-enhancer toggle of Qwen Image 2.1 Turbo, where the subgraph's prompt widget
            // lands directly on the switch instead of a PrimitiveStringMultiline.
            if (ct === "ComfySwitchNode" && typeof inputs.on_false === "string" && (isPos || isNeg)) {
                result.prompt_nodes.push({
                    id, type: ct, title, role: getRole(),
                    text: inputs.on_false, textKey: "on_false",
                });
            }

            // PrimitiveStringMultiline / PrimitiveString — when feeding a prompt node
            // MOSSImageLayoutPrompt (MOSS-Image bounding-box layout) — builds the final prompt from its own
            // "prompt" widget (whole-image description) plus the CreateBoundingBoxes elements.
            if (ct === "MOSSImageLayoutPrompt" && typeof inputs.prompt === "string" && (isPos || isNeg)) {
                result.prompt_nodes.push({
                    id, type: ct, title, role: getRole(),
                    text: inputs.prompt, textKey: "prompt",
                });
            }

            // PrimitiveStringMultiline / PrimitiveString — when feeding a prompt node (a linked
            // value has no literal to edit; its role is propagated upstream in Pass 1b instead)
            if ((ct === "PrimitiveStringMultiline" || ct === "PrimitiveString") && (isPos || isNeg)
                && !Array.isArray(inputs.value)) {
                result.prompt_nodes.push({
                    id, type: ct, title, role: getRole(),
                    text: inputs.value || "",
                    textKey: "value",
                });
            }

            // Video all-in-one nodes (e.g. MiniMaxH3ImageToVideo) — hold their own "prompt"
            // widget directly instead of going through a separate CLIPTextEncode, and have
            // no negative counterpart. Matched generically by class name (VIDEO_ALL_IN_ONE_RE)
            // rather than a fixed list so future models sharing this pattern
            // (WAN, HunyuanVideo, etc.) work without a code change — same detection metadata-tab.js
            // and node_sets_menu.js already use for prompt extraction (see extractPromptsAPI).
            if (VIDEO_ALL_IN_ONE_RE.test(ct) && typeof inputs.prompt === "string") {
                result.prompt_nodes.push({
                    id, type: ct, title, role: "positive",
                    text: inputs.prompt, textKey: "prompt",
                });
            }

            // Gemini image nodes (Nano Banana etc., partner API nodes) — like the video all-in-one nodes above
            // they hold their own "prompt" widget (no negative counterpart; the node's reference images
            // arrive through LoadImage nodes, which GenerateUI's Image tab already handles generically).
            if (/^Gemini(Image|NanoBanana)/.test(ct) && typeof inputs.prompt === "string") {
                result.prompt_nodes.push({
                    id, type: ct, title, role: "positive",
                    text: inputs.prompt, textKey: "prompt",
                });
            }

            // --- Latent nodes ---
            // EmptyFlux2LatentImage (Flux.2 templates) often has width/height wired to a
            // GetImageSize node (auto-follows the reference image) rather than a direct number —
            // leave those as undefined, same treatment as TextEncodeMageFlowEdit below, so the
            // settings-tab UI shows "linked" instead of a stale default and Apply doesn't clobber it.
            // EmptyQwenImageLayeredLatentImage (Qwen-Image-Layered / Ming Image layer decomposition)
            // has the same width/height/batch_size shape plus a "layers" count, left as-is.
            if (ct === "EmptyLatentImage" || ct === "EmptySD3LatentImage" || ct === "EmptyFlux2LatentImage"
                || ct === "EmptyQwenImageLayeredLatentImage") {
                if (!hasRefMultiLatent || referencedIds.has(String(id))) {
                    result.latent_nodes.push({
                        id, type: ct, title,
                        width: typeof inputs.width === "number" ? inputs.width : undefined,
                        height: typeof inputs.height === "number" ? inputs.height : undefined,
                        batch_size: inputs.batch_size,
                    });
                }
            }

            // Video latent nodes (Wan2.2's EmptyHunyuanLatentVideo, LTX-2.5's
            // EmptyLTXVLatentVideo) — same width/height/batch_size shape as EmptyLatentImage
            // plus a frame-count "length" input, usually linked to a duration*fps expression
            // (see video-tab.js's own Wan2.2/LTX-2.5 handling) rather than a literal number —
            // left undefined in that case so the settings-tab UI shows "linked".
            if (ct === "EmptyHunyuanLatentVideo" || ct === "EmptyLTXVLatentVideo") {
                result.latent_nodes.push({
                    id, type: ct, title, isVideoLatent: true,
                    width: typeof inputs.width === "number" ? inputs.width : undefined,
                    height: typeof inputs.height === "number" ? inputs.height : undefined,
                    batch_size: inputs.batch_size,
                    length: typeof inputs.length === "number" ? inputs.length : undefined,
                });
            }

            // ResolutionSelector (ComfyUI core, comfy_extras.nodes_resolution): typically
            // feeds an EmptyLatentImage's width/height rather than being a latent node
            // itself. aspect_ratio is a fixed-choice COMBO (e.g. "3:2 (Photo)") — its exact
            // option strings aren't known here, only the node's current value, so callers
            // that want to set a new one (AI TOOL Chat's generate_image) must resolve
            // against /object_info at call time (see comfyui-editor.js resolveAspectRatioOption).
            if (ct === "ResolutionSelector") {
                result.resolution_selector_nodes.push({
                    id, type: ct, title,
                    aspect_ratio: inputs.aspect_ratio,
                    megapixels: inputs.megapixels,
                });
            }

            // TextEncodeMageFlowEdit also carries width/height/batch_size directly
            // (it builds the latent internally instead of a separate EmptyLatentImage node).
            // width/height are commonly wired to a ResolutionSelector-style helper node
            // (array link ref) rather than a direct number — leave those as undefined so
            // the settings-tab UI falls back to its default instead of rendering a link ref.
            // TextEncodeFibo2 likewise (0 = Fibo 2.0's trained size for the first image's aspect),
            // PH3ImageConditioning (0 = image_1's size, or 2912 without images) and
            // MiniMaxH3ImageConditioning (0 = image_1's size, or 2048 without images).
            if (ct === "TextEncodeMageFlowEdit" || ct === "TextEncodeFibo2" || ct === "PH3ImageConditioning"
                    || ct === "MiniMaxH3ImageConditioning") {
                result.latent_nodes.push({
                    id, type: ct, title,
                    width: typeof inputs.width === "number" ? inputs.width : undefined,
                    height: typeof inputs.height === "number" ? inputs.height : undefined,
                    batch_size: inputs.batch_size,
                });
            }

            // --- LoRA nodes ---
            if (ct === "LoraLoader" || ct === "LoraLoaderModelOnly") {
                result.lora_nodes.push({
                    id, type: ct, title,
                    lora_name: inputs.lora_name,
                    strength_model: inputs.strength_model,
                    strength_clip: inputs.strength_clip,
                });
            }

            // Power Lora Loader (rgthree) — dynamic lora_N inputs in API format
            if (ct === "Power Lora Loader (rgthree)") {
                for (const [k, v] of Object.entries(inputs)) {
                    if (/^lora_\d+$/.test(k) && typeof v === "string") {
                        result.lora_nodes.push({
                            id, type: ct, title,
                            lora_name: v,
                            strength_model: inputs[k.replace("lora_", "strength_")] ?? 1,
                            strength_clip: inputs[k.replace("lora_", "strength_clip_")] ?? 1,
                        });
                    }
                }
            }

            // Native Load LoRA (Model / Text Encoder) — DynamicGroup rows arrive as flat keys
            // "loras.<row>.lora_name|strength|enabled". One entry per node (first enabled row
            // is the representative); editing goes through comfyEditor.applyLoraStack.
            if (ct === "LoadLoraModel" || ct === "LoadLoraTextEncoder") {
                const isModel = ct === "LoadLoraModel";
                const rows = new Map();
                for (const [k, v] of Object.entries(inputs)) {
                    const m = /^loras\.(\d+)\.(lora_name|strength|enabled)$/.exec(k);
                    if (!m) continue;
                    if (!rows.has(+m[1])) rows.set(+m[1], {});
                    rows.get(+m[1])[m[2]] = v;
                }
                const first = [...rows.entries()].sort((a, b) => a[0] - b[0]).map(([, r]) => r)
                    .find((r) => r.enabled !== false && typeof r.lora_name === "string");
                const s = typeof first?.strength === "number" ? first.strength : 1;
                result.lora_nodes.push({
                    id, type: ct, title, is_lora_stack: true,
                    lora_name: first?.lora_name,
                    strength_model: isModel ? s : 1,
                    strength_clip: isModel ? 1 : s,
                });
            }

            // Lora Loader (LoraManager) — loras stored in inputs.loras.__value__
            if (ct === "Lora Loader (LoraManager)") {
                result.lora_nodes.push({ id, type: ct, title, is_lora_manager: true });
            }

            // ImageMetadataLoRALoader — up to 3 LoRA slots; skip "None" entries
            if (ct === "ImageMetadataLoRALoader") {
                for (let i = 1; i <= 3; i++) {
                    const loraName = inputs[`lora_${i}`];
                    if (typeof loraName === "string" && loraName !== "None") {
                        result.lora_nodes.push({
                            id, type: ct, title,
                            lora_name: loraName,
                            strength_model: inputs[`strength_model_${i}`] ?? 1.0,
                            strength_clip: inputs[`strength_clip_${i}`] ?? 1.0,
                        });
                    }
                }
            }

            // --- VAE nodes ---
            if (ct === "VAELoader") {
                result.vae_nodes.push({ id, type: ct, title, vae_name: inputs.vae_name });
            }

            // --- Save/preview nodes ---
            if (ct === "SaveImage" || ct === "PreviewImage") {
                result.save_nodes.push({ id, type: ct, title });
            }

            // --- Load image nodes ---
            if (ct === "LoadImage" || ct === "LoadImageMask"
                || (ct.toLowerCase().includes("load") && ct.toLowerCase().includes("image") && inputs.image !== undefined)) {
                result.load_image_nodes.push({
                    id, type: ct, title, image: inputs.image,
                });
            }

            // --- Load video nodes (control / reference / source video) ---
            const videoKey = { LoadVideo: "file", VHS_LoadVideo: "video" }[ct];
            if (videoKey) {
                result.load_video_nodes.push({ id, type: ct, title, inputKey: videoKey, video: inputs[videoKey] });
            }

            // --- VAE Encode (for Inpainting) nodes ---
            if (ct === "VAEEncodeForInpaint") {
                result.inpaint_encode_nodes.push({
                    id, type: ct, title,
                    grow_mask_by: inputs.grow_mask_by,
                });
            }

            // --- Mask Editor One nodes (comfyui-mask-editor-one) ---
            // 画像とマスクをノード自身が内包する（LoadImageを介さない）インペイント画像ソース。
            // image出力はサーバー側キャッシュ(bg_image_b64、node_idキー)から、mask出力は
            // layer_data(JSON文字列)ウィジェットの各レイヤーのアルファチャンネルから合成される。
            if (ct === "MaskEditorOne") {
                result.mask_editor_one_nodes.push({ id, type: ct, title });
            }

            // --- Text encoder (CLIP) nodes ---
            if (ct === "DualCLIPLoader" || ct === "CLIPLoader" || ct === "ClipLoaderGGUF" || ct === "DualClipLoaderGGUF") {
                result.text_encoder_nodes.push({
                    id, type: ct, title,
                    clip_name1: inputs.clip_name1 || inputs.clip_name,
                    clip_name2: inputs.clip_name2,
                    clip_type: inputs.type,
                    device: inputs.device,
                });
            }

            // --- Diffusion model nodes ---
            if (ct === "UNETLoader" || ct === "UnetLoaderGGUF") {
                result.diffusion_model_nodes.push({
                    id, type: ct, title, unet_name: inputs.unet_name, inputKey: "unet_name",
                });
            }
            if (ct === "LoaderGGUF" || ct === "LoaderGGUFAdvanced") {
                result.diffusion_model_nodes.push({
                    id, type: ct, title, unet_name: inputs.gguf_name, inputKey: "gguf_name",
                });
            }

            // --- ControlNet loader nodes ---
            if (ct.includes("ControlNetLoader")) {
                result.controlnet_nodes.push({
                    id, type: ct, title,
                    control_net_name: inputs.control_net_name,
                });
            }

            // ModelPatchLoader also loads other add-ons, so it counts only when a ControlNet node uses it
            if (ct === "ModelPatchLoader" && Object.values(workflow).some((n) => _CONTROLNET_NODE_RE.test(n.class_type)
                && Object.values(n.inputs || {}).some((v) => Array.isArray(v) && String(v[0]) === String(id)))) {
                result.controlnet_nodes.push({ id, type: ct, title, control_net_name: inputs.name, inputKey: "name" });
            }

            // --- ControlNet strength / range ---
            if (_CONTROLNET_NODE_RE.test(ct)) {
                const params = ["strength", "start_percent", "end_percent"].filter((k) => typeof inputs[k] === "number");
                if (params.length > 0) result.controlnet_apply_nodes.push({ id, type: ct, title, params });
            }

            // --- Hypernetwork loader nodes ---
            if (ct === "HypernetworkLoader") {
                result.hypernetwork_nodes.push({
                    id, type: ct, title,
                    hypernetwork_name: inputs.hypernetwork_name,
                    strength: inputs.strength ?? 1.0,
                });
            }
        }

        // --- Post-pass: flag LoadImage nodes whose MASK output (slot 1) is wired to something
        // downstream (directly, or via a pass-through node like MaskEditorNode). These are the
        // "inpaint-capable" slots — image + mask both come from the same node's two outputs, so
        // painting a mask for them only requires re-uploading that one node's image with the mask
        // baked into the alpha channel (matches ComfyUI's native LoadImage alpha→MASK extraction). ---
        const loadImageIds = new Set(result.load_image_nodes.filter(n => n.type === "LoadImage").map(n => n.id));
        if (loadImageIds.size > 0) {
            for (const node of Object.values(workflow)) {
                if (!node?.inputs) continue;
                for (const v of Object.values(node.inputs)) {
                    if (Array.isArray(v) && v.length === 2 && Number(v[1]) === 1 && loadImageIds.has(String(v[0]))) {
                        const target = result.load_image_nodes.find(n => n.id === String(v[0]));
                        if (target) target.mask_used = true;
                    }
                }
            }
        }

        result.all_nodes.sort((a, b) => Number(a.id) - Number(b.id));
        return result;
    },

    // True if this analysis found a video all-in-one node (see analyzeWorkflow's
    // ImageToVideo/TextToVideo prompt_nodes branch). Callers use this to pick a longer
    // generation timeout (video generation runs far longer than a still image) — see
    // generate-tab.js _coreGenerate and lab-tab.js _runLabBatch.
    isVideoWorkflow(analysis) {
        if ((analysis?.prompt_nodes || []).some((n) => VIDEO_ALL_IN_ONE_RE.test(n.type))) return true;
        // LTX-2.5/Wan2.2: no all-in-one *ToVideo node — detected instead via their
        // EmptyHunyuanLatentVideo/EmptyLTXVLatentVideo latent node (see analyzeWorkflow)
        // or a SaveVideo/CreateVideo node anywhere in the flattened graph.
        if ((analysis?.latent_nodes || []).some((n) => n.isVideoLatent)) return true;
        return (analysis?.all_nodes || []).some((n) => n.type === "SaveVideo" || n.type === "CreateVideo");
    },

    applyParams(workflow, params) {
        for (const [key, value] of Object.entries(params)) {
            // Parse key format: nodeId.paramName
            const dotIdx = key.indexOf(".");
            if (dotIdx === -1) continue;
            const nodeId = key.slice(0, dotIdx);
            const paramName = key.slice(dotIdx + 1);
            if (workflow[nodeId]?.inputs) {
                workflow[nodeId].inputs[paramName] = value;
            }
        }
    },

    applyRandomSeeds(workflow) {
        for (const node of Object.values(workflow)) {
            if (!node?.inputs) continue;
            if ("seed" in node.inputs) {
                node.inputs.seed = Math.floor(Math.random() * Number.MAX_SAFE_INTEGER);
            }
            if ("noise_seed" in node.inputs) {
                node.inputs.noise_seed = Math.floor(Math.random() * Number.MAX_SAFE_INTEGER);
            }
        }
    },
};

/** Check if a node is display-only (no connected inputs or outputs) */
/**
 * Prompt-enhancer toggle (Qwen Image 2.1 Turbo): the template's subgraph "prompt" port fans out to
 * both a ComfySwitchNode.on_false (raw text) and TextGenerate.prompt (text fed to the enhancer,
 * wired to on_true). After flattening these are two independent literals, so editing one in the UI
 * would leave the other stale. Route both through one shared PrimitiveStringMultiline instead.
 */
function _unifyPromptEnhancerText(api) {
    for (const [swId, sw] of Object.entries(api)) {
        if (sw.class_type !== "ComfySwitchNode" || typeof sw.inputs?.on_false !== "string") continue;
        const tgRef = sw.inputs.on_true;
        if (!Array.isArray(tgRef)) continue;
        const tg = api[String(tgRef[0])];
        if ((tg?.class_type !== "TextGenerate" && tg?.class_type !== "TextGenerateV2")
            || tg.inputs.prompt !== sw.inputs.on_false) continue;
        const primId = `${swId}:wfs_prompt`;
        api[primId] = {
            class_type: "PrimitiveStringMultiline",
            inputs: { value: sw.inputs.on_false },
            _meta: { title: "Prompt" },
        };
        sw.inputs.on_false = [primId, 0];
        tg.inputs.prompt = [primId, 0];
    }
}

function _isDisplayOnlyNode(node) {
    const hasConnectedOutput = node.outputs?.some(o => o.links && o.links.length > 0);
    const hasConnectedInput = node.inputs?.some(i => i.link != null);
    return !hasConnectedOutput && !hasConnectedInput;
}

function _getWidgetMapping(nodeType) {
    const mappings = {
        CheckpointLoaderSimple: ["ckpt_name"],
        KSampler: ["seed", "steps", "cfg", "sampler_name", "scheduler", "denoise"],
        CLIPTextEncode: ["text"],
        CLIPTextEncodeEditPlus: ["text_edit", "mode"],
        ImageMetadataCheckpointLoader: ["ckpt_name", "vae_name", "_metadata_json"],
        ImageMetadataPromptLoader: ["ckpt_name", "vae_name", "positive_text", "negative_text", "_metadata_json"],
        ImageMetadataLoRALoader: ["lora_1", "strength_model_1", "strength_clip_1", "lora_2", "strength_model_2", "strength_clip_2", "lora_3", "strength_model_3", "strength_clip_3"],
        EmptyLatentImage: ["width", "height", "batch_size"],
        LoraLoader: ["lora_name", "strength_model", "strength_clip"],
        VAELoader: ["vae_name"],
        SaveImage: ["filename_prefix"],
        LoadImage: ["image", "upload"],
        UNETLoader: ["unet_name", "weight_dtype"],
        LoaderGGUF: ["gguf_name"],
        LoaderGGUFAdvanced: ["gguf_name", "dequant_dtype", "patch_dtype", "patch_on_device"],
        ResolutionSelector: ["aspect_ratio", "megapixels"],
        EmptySD3LatentImage: ["width", "height", "batch_size"],
        CLIPLoader: ["clip_name", "type", "device"],
        ClipLoaderGGUF: ["clip_name", "type"],
        DualClipLoaderGGUF: ["clip_name1", "clip_name2", "type"],
        FluxGuidance: ["guidance"],
        CFGNorm: ["strength"],
        // Impact Pack wildcard nodes — only map wildcard_text (index 0); remaining widgets
        // vary between versions and include frontend-only extras, so we leave them unmapped.
        ImpactWildcardProcessor: ["wildcard_text"],
        ImpactWildcardEncode: ["wildcard_text"],
        WFS_PromptText: ["positive", "negative"],
        TextEncodeQwenImage21: ["prompt", "negative_prompt", "resolution"],
        TextEncodeFibo2: ["prompt", "negative_prompt", "width", "height", "batch_size"],
        PH3ImageConditioning: ["prompt", "width", "height"],
        MiniMaxH3ImageConditioning: ["prompt", "width", "height"],
        TextEncodeMingImageEdit: ["prompt"],
        EmptyQwenImageLayeredLatentImage: ["width", "height", "layers", "batch_size"],
    };
    return mappings[nodeType] || null;
}
