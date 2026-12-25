/**
 * prompt-style.js — which way of writing prompts fits the loaded model (used by the chat skills).
 *
 * The skills used to let the chat model guess this from file names; small models got it wrong for
 * names such as "oneObsessionAnima" or "waiNSFW". Pure functions, no DOM.
 */

// "animaBaseV10", "copycatAnima_2026", "animaika_v21" — but not Animagine / animal / animation / animaPencilXL
const ANIMA_RE = /anima(?!gine|l|te|ti|tor|tu|pencil)/i;
const NATURAL_RE = /flux|z[-_ ]?image|(?:^|[^a-z])zit|qwen|hidream|ernie|longcat|moss|ming[-_ ]?image|boogu|sd[-_ ]?3|stable[-_ ]?diffusion[-_ ]?3|lumina|neta|chroma(?!xl)|krea|fibo|ph?-?h3|minimax|hunyuan|cosmos|sensenova|pixart|sana|omnigen|ovis|ideogram|lens[-_]/i;
const TAG_RE = /illu|animapencil|noob|pony|animagine|anime|hentai|(?:^|[^a-z])wai|danbooru|rouwei/i;
const IL_RE = /IL(?![a-z])|(?:^|[_\- ])il(?=[vV\d_.]|$)/;   // "flacsAnimeMixIL_v90", "novaXL_ilV125"
const TAG_BADGES = /^(illustrious|noobai|pony|animagine)/i;
const MIXED_BADGES = /^(sdxl|sd ?1|sd ?2)/i;

const WHY = {
    HYBRID: "Anima model",
    NATURAL: "the model reads full sentences",
    TAG: "anime SDXL / SD1.5 model trained on Danbooru tags",
    MIXED: "SDXL / SD1.5 model",
};

function styleOf({ name, kind, badges = [] }) {
    const file = String(name).replace(/\\/g, "/");
    const base = file.split("/").pop().replace(/\.[^.]+$/, "");
    if (badges.some((b) => /^anima$/i.test(b)) || ANIMA_RE.test(base)) return { style: "HYBRID", sure: true };
    if (badges.some((b) => TAG_BADGES.test(b))) return { style: "TAG", sure: true };
    if (kind === "unet") return { style: "NATURAL", sure: true };   // SDXL / SD1.5 come as checkpoints
    if (NATURAL_RE.test(base) && !/sdxl/i.test(base)) return { style: "NATURAL", sure: true };
    if (TAG_RE.test(file) || IL_RE.test(base)) return { style: "TAG", sure: true };
    return { style: "MIXED", sure: /sdxl|sd ?1\.?5/i.test(file) || badges.some((b) => MIXED_BADGES.test(b)) };
}

/**
 * wf: API-format workflow, getBadges(name): badges of a model file (Models tab).
 * Returns { style, model, sure, why } or null when the workflow loads no image model.
 */
export function detectPromptStyle(wf, getBadges = () => []) {
    const nodes = Object.values(wf || {}).filter((n) => n?.class_type);
    const found = [];
    for (const node of nodes) {
        for (const [key, kind] of [["unet_name", "unet"], ["ckpt_name", "ckpt"]]) {
            const name = node.inputs?.[key];
            if (typeof name === "string" && name && name !== "None") found.push({ name, kind, badges: getBadges(name) || [] });
        }
    }
    if (!found.length) return null;
    const model = found[0];
    return { ...styleOf(model), model: model.name, get why() { return WHY[this.style]; } };
}

export function describePromptStyle(wf, getBadges) {
    const r = detectPromptStyle(wf, getBadges);
    if (!r) return "";
    return r.sure
        ? `- Prompt style for this workflow: ${r.style} (${r.why})`
        : `- Prompt style for this workflow: ${r.style} (the model family could not be read from the file name; use TAG if the user says it is an anime model)`;
}
