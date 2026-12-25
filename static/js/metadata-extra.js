/**
 * メタデータ抽出の共通の補完処理。
 *
 * ノード名を1つずつ登録する抽出（metadata-tab.js / web/comfyui/node_sets_menu.js の Iタブ）では、
 * 新しいテンプレートのノードが出るたびに抜けが生まれる。ここでは、API形式のワークフローの
 * 入力の名前と値から判断して、登録の無いノードのモデル・プロンプト・設定を補う。
 * 両方の画面から読み込むため、ほかのファイルを import しない。
 */

const MODEL_FILE = /\.(safetensors|sft|gguf|ckpt|pth?|bin|onnx)$/i;
const isModelFile = (v) => typeof v === "string" && !v.includes("\n") && MODEL_FILE.test(v);

// 文章を作る・判定するだけのノード。画像や動画のモデルやプロンプトとは分けて扱う
const LLM = /^(Claude|TextGenerate|GeminiNode|OpenAIChat|ByteDanceSeedNode|TypeSafe)|LLM|Decision|Chat|MagicPrompt|SpeechToText|GenerateABC|Ollama|VLM|QwenVL/;
// 文字列を渡すだけ・読み込むだけ・保存するだけのノード。文章はリンク先のノードから辿って読む
const UTILITY = /^(Primitive|String|Preview|Regex|Save|Show|Note|Load|Json|Format|Build|Comfy|WFS_|ImageMetadata)|LayoutPrompt$|Loader|Feeder|Loop|Preview|ShowAnything|ShowText/i;
// 切り抜き・検出のノード。自分のモデルや検出用の単語（"hair" など）を持つが、画像を作るモデルやプロンプトではない
const MASKING = /SAM\d|SAMModel|Ground|Segment|Detect|YOLO|RMBG|RemBG|BiRefNet|RemoveBackground/i;
const ENCODER = /TextEncode|Conditioning/;
const SPEECH = /Speech|Voice|TTS|Dialog|SoundEffect|Audio|HeyGen/;

const PROMPT_KEY = /^(prompt|positive_prompt|text_prompt|prompt_text|motion_prompt|style_prompt|voice_prompt|storyboard_\d+_prompt|instruction|script|tags|caption|lyrics)$/;
const LINK_KEYS = ["text_positive", "value", "text", "prompt", "string", "source", "high_level_description", "on_false", "on_true", "caption"];
const LIVE_CHAT_KEYS = ["prompt_text", "negative_text", "response_text", "chat_p_text", "chat_n_text", "thinking_text"];
// "model" 入力の値のうち、モデル名ではないもの
const NOT_A_MODEL = /^((auto|automatic|none|disabled|default|standard)$|\()/i;

const OTHER_KINDS = [
    [/CLIPVision/i, "CLIP Vision"], [/ControlNet/i, "ControlNet"], [/ModelPatch/i, "Model Patch"],
    [/LatentUpscale/i, "Latent Upscaler"], [/Upscale/i, "Upscaler"], [/StyleModel/i, "Style Model"],
    [/AudioEncoder/i, "Audio Encoder"], [/^Conditioning/i, "Conditioning"], [/BackgroundRemoval/i, "Background Removal"],
    [/FrameInterpolation/i, "Frame Interpolation"], [/OpticalFlow/i, "Optical Flow"], [/Preprocessor/i, "Preprocessor"], [/MoGe|DA3|Depth/i, "Depth / Geometry"],
    [/RMBG|RemBG|BiRefNet|RemoveBackground/i, "Background Removal"], [MASKING, "Segmentation / Detection"],
];
function otherKind(ct) {
    return OTHER_KINDS.find(([re]) => re.test(ct))?.[1] || ct.replace(/^Load|_?(Model)?Loader.*$|Model$/g, "") || ct;
}

// Seedance 等の動的な入力は "model.prompt" のように、ドットでつないだ名前になる
const lastKey = (k) => k.slice(k.lastIndexOf(".") + 1);
const nodesOf = (wf) => Object.values(wf).filter((n) => n && typeof n === "object" && typeof n.class_type === "string" && n.inputs);

/** 入力値（文字列、または [ノードid, 出力番号]）を文章にする。LLMの出力は静的に分からないので空を返す */
function readText(wf, v, depth = 0) {
    if (typeof v === "string") return isModelFile(v) ? "" : v.trim();
    if (!Array.isArray(v) || depth > 8) return "";
    const src = wf[String(v[0])];
    if (!src?.inputs) return "";
    if (src.class_type === "LiveChatStream") return readText(wf, src.inputs[LIVE_CHAT_KEYS[v[1] ?? 0]], depth + 1);
    if (LLM.test(src.class_type) || /Lora/.test(src.class_type)) return "";
    if (src.class_type === "StringConcatenate") {
        return [src.inputs.string_a, src.inputs.string_b].map((x) => readText(wf, x, depth + 1)).filter(Boolean)
            .join(typeof src.inputs.delimiter === "string" ? src.inputs.delimiter : "");
    }
    for (const k of LINK_KEYS) {
        const text = readText(wf, src.inputs[k], depth + 1);
        if (text) return text;
    }
    return "";
}

/** 登録の無いノードのモデルを base の各一覧に足し、分類できないものを otherModels に入れる */
function enrichModels(base, wf) {
    const other = [];
    const shown = new Set([...base.checkpoints, ...base.vaes, ...base.diffusionModels, ...base.textEncoders, ...base.loras.map((l) => l.name)]);
    const put = (list, name, item = name) => { if (!shown.has(name)) { shown.add(name); list.push(item); } };

    for (const { class_type: ct, inputs } of nodesOf(wf)) {
        for (const [k, v] of Object.entries(inputs)) {
            if (typeof v !== "string" || !v.trim()) continue;
            const key = lastKey(k);
            if (isModelFile(v)) {
                if (/ShowAnything|ShowText|Preview|^Save/i.test(ct)) continue; // 文字の表示や保存名
                if (/lora/i.test(key)) {
                    const num = (x) => (Number.isFinite(parseFloat(x)) ? parseFloat(x) : 1);
                    // LoRAの一覧は、オフの行を出さない（"loras.0.lora_name" と "loras.0.enabled"）
                    const row = k.slice(0, k.length - key.length);
                    if (inputs[`${row}enabled`] === false) continue;
                    const strength = num(inputs[`${row}strength_model`] ?? inputs[`${row}strength`]);
                    put(base.loras, v, { name: v, strength_model: strength, strength_clip: num(inputs[`${row}strength_clip`] ?? strength) });
                } else if (/^(clip_name\d*|text_encoder\w*)$/.test(key) && !/Vision/i.test(ct)) put(base.textEncoders, v);
                else if (/^(unet_name|diffusion_model\w*)$/.test(key) || /DiTLoader|LoaderGGUF|(UNET|Unet)Loader/.test(ct)) put(base.diffusionModels, v);
                else if (/VAE/.test(ct) || key === "vae_name") put(base.vaes, v);
                else if (key === "ckpt_name" && !/Preprocessor/i.test(ct)) put(base.checkpoints, v);
                else put(other, v, { name: v, kind: otherKind(ct) });
            } else if ((/^(model|model_name|model_version|upscaler_model)$/.test(k) || key === "model") && !NOT_A_MODEL.test(v) && v.length < 100) {
                // パートナーAPIのノードは、ファイルではなくモデルの名前を持つ。"v3.1" だけの値には製品名を補う
                const name = /^v?\d/i.test(v) ? `${ct.match(/^[A-Z][a-z]+/)?.[0] || ct} ${v}` : v;
                if (LLM.test(ct)) put(other, name, { name, kind: "LLM" });
                else if (MASKING.test(ct)) put(other, name, { name, kind: otherKind(ct) });
                else put(base.diffusionModels, name);
            }
        }
    }
    // モデル名の入力を持たないAPIノード（Flux31ImageNode など）は、ほかに何も出せないときだけノード名を出す
    if (!shown.size) {
        for (const n of generators(wf)) if (!ENCODER.test(n.class_type) && (/Api|Node$/.test(n.class_type) || Object.keys(n.inputs).some((k) => PROMPT_KEY.test(lastKey(k))))) put(base.diffusionModels, n.class_type);
    }
    base.otherModels = other;
}

// 画像・動画・音声などを直接作るノード（プロンプトかシードを自分で持つ）
function generators(wf) {
    return nodesOf(wf).filter(({ class_type: ct, inputs }) => !UTILITY.test(ct) && !LLM.test(ct) && !MASKING.test(ct)
        && Object.keys(inputs).some((k) => PROMPT_KEY.test(lastKey(k)) || lastKey(k) === "seed" || (SPEECH.test(ct) && /^text\d*$/.test(lastKey(k)))));
}

// ConditioningのノードをさかのぼってPOS/NEGの文章を探す（ReferenceLatent, FluxGuidance, ControlNetApply など）
function traceRole(wf, ref, role, depth = 0) {
    if (!Array.isArray(ref) || depth > 10) return "";
    const src = wf[String(ref[0])];
    if (!src?.inputs || /ZeroOut/.test(src.class_type)) return "";
    if (/TextEncode/.test(src.class_type)) {
        if (role === "negative" && "negative_prompt" in src.inputs) return readText(wf, src.inputs.negative_prompt);
        return readText(wf, src.inputs.text ?? src.inputs.text_g ?? src.inputs.prompt ?? src.inputs.user_prompt ?? src.inputs.t5xxl);
    }
    for (const k of [role, "conditioning", "conditioning_1", "conditioning_to"]) {
        const text = traceRole(wf, src.inputs[k], role, depth + 1);
        if (text) return text;
    }
    return "";
}

/**
 * プロンプトの抽出結果に、登録の無いノードの文章を足す。
 * @param {{positives:string[], negatives:string[], texts?:string[]}} found 従来の抽出結果
 * @param {object} wf API形式のワークフロー
 */
export function enrichPrompts(found, wf) {
    if (!wf || typeof wf !== "object" || Array.isArray(wf.nodes)) return found;
    const positives = [...found.positives], negatives = [...found.negatives], texts = [...(found.texts || [])];
    const seen = new Set([...positives, ...negatives, ...texts].map((s) => s.trim()));
    const add = (list, text) => { if (text && !seen.has(text)) { seen.add(text); list.push(text); } };

    // ポジティブが見つからなかったときは、サンプラーから途中のノードを越えて探す。見つかれば、
    // 区別なしで出していた文章をPOS/NEGに振り分ける
    if (!positives.length) {
        const pos = new Set(), neg = new Set();
        for (const { class_type: ct, inputs } of nodesOf(wf)) {
            if (!/Sampler|Guider/.test(ct)) continue;
            for (const k of ["positive", "cond1", ...(ct === "BasicGuider" ? ["conditioning"] : [])]) pos.add(traceRole(wf, inputs[k], "positive"));
            neg.add(traceRole(wf, inputs.negative, "negative"));
        }
        pos.delete("");
        if (pos.size) {
            for (const s of [...pos, ...neg]) {
                const i = texts.findIndex((x) => x.trim() === s);
                if (i >= 0) { texts.splice(i, 1); seen.delete(s); }
            }
            pos.forEach((s) => add(positives, s));
            neg.forEach((s) => add(negatives, s));
        }
    }

    const gen = [], neg = [];
    for (const { class_type: ct, inputs } of generators(wf)) {
        for (const [k, v] of Object.entries(inputs)) {
            const key = lastKey(k);
            if (key === "negative_prompt") { if (!ENCODER.test(ct)) neg.push(readText(wf, v)); continue; }
            const wanted = ENCODER.test(ct) ? /^(tags|caption|lyrics)$/.test(key)
                : PROMPT_KEY.test(key) || (SPEECH.test(ct) && /^text\d*$/.test(key));
            if (wanted) gen.push(readText(wf, v));
        }
    }
    const hasRoles = positives.length || negatives.length || neg.some(Boolean);
    for (const s of gen) {
        // 従来の抽出が区別なしで拾っていた文章も、ネガティブと並ぶときはポジティブとして出す
        const i = hasRoles ? texts.findIndex((x) => x.trim() === s) : -1;
        if (i >= 0) { texts.splice(i, 1); seen.delete(s); }
        add(hasRoles ? positives : texts, s);
    }
    neg.forEach((s) => add(negatives, s));

    // ここまでで何も無ければ、LLMへの指示文、それも無ければ文字列ノードの文章を出す
    if (!seen.size) {
        for (const { class_type: ct, inputs } of nodesOf(wf)) if (LLM.test(ct)) {
            for (const [k, v] of Object.entries(inputs)) if (/^(prompt|text|caption|lyrics)$/.test(lastKey(k))) add(texts, readText(wf, v));
        }
    }
    if (!seen.size) for (const n of nodesOf(wf)) if (n.class_type === "PrimitiveStringMultiline") add(texts, readText(wf, n.inputs.value));

    return { positives, negatives, texts };
}

/** サンプラーの無いワークフロー（パートナーAPI）の seed / steps / cfg を、生成ノードから読む */
export function enrichSettings(settings, wf) {
    if (settings || !wf || Array.isArray(wf.nodes)) return settings;
    const out = {};
    const names = { seed: "seed", noise_seed: "seed", steps: "steps", cfg: "cfg", cfg_scale: "cfg", guidance: "cfg", guidance_scale: "cfg" };
    for (const { inputs } of generators(wf)) {
        for (const [k, v] of Object.entries(inputs)) {
            const name = names[lastKey(k)];
            if (name && typeof v === "number" && !(name in out)) out[name] = v;
        }
    }
    return Object.keys(out).length ? out : null;
}

/** 抽出結果の全体（モデル・プロンプト・設定）を補う。wf はAPI形式 */
export function enrichMetadata(base, wf) {
    base.otherModels = [];
    if (!wf || typeof wf !== "object" || Array.isArray(wf.nodes)) return base;
    enrichModels(base, wf);
    base.samplerSettings = enrichSettings(base.samplerSettings ?? null, wf);
    return Object.assign(base, enrichPrompts(base, wf));
}
