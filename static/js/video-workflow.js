/**
 * Video workflow helpers — model-family detection and node manipulation for
 * MiniMax H3 / LTX-2.5 (Text・Image・First&Last-Frame to Video) / Wan2.2 (Text
 * to Video) / FastH3 OmniRef (MiniMax H3 Reference to Video) workflows. Pure functions operating on UI-format workflow JSON,
 * with no DOM/state dependency, so both the Plan tab's per-block batch loop
 * and (previously) the single-shot form can share the exact same logic.
 */

import { readSubgraphInstanceValues, subgraphWidgetPortNames } from "./comfyui-workflow.js";

// ============================================
// 動画モデルノードの動的特定（ノードIDをハードコードしない）
// サブグラフの内部ノード型（Wan2.2のみサブグラフ名）で対象ワークフローの種類を判定し、
// 以降はサブグラフが公開する入力のlabel（無ければname）で意味的にスロットを特定する。
// これによりLTX-2.5の3バリアント間で公開入力のname（text/value/value_1...）が揺れて
// いても、label（prompt/duration/width...）は共通しているため同じロジックで処理できる。
// ============================================

// inputs[]にwidget定義を持たない形式で保存されたノード（FastH3 OmniRefテンプレートの
// ResolutionSelector/LoadImageなど）向けの、widgets_valuesの既定の並び順。
const _DEFAULT_WIDGET_ORDER = {
    ResolutionSelector: ["aspect_ratio", "megapixels", "multiple"],
    LoadImage: ["image", "upload"],
    LoadVideo: ["file"],
    PrimitiveStringMultiline: ["value"],
    PrimitiveString: ["value"],
    PrimitiveFloat: ["value"],
    PrimitiveInt: ["value"],
    PrimitiveBoolean: ["value"],
    LoraLoaderModelOnly: ["lora_name", "strength_model"],
    MiniMaxH3ContextWindows: ["context_length", "context_overlap"],
};

// 上と同じ並び順ルールで、名前から直接インデックスを引く版（ResolutionSelectorや
// LoadImageなど、モデルファミリー間で入力名が揺れないノードに使う）。
export function widgetIndex(node, name) {
    const widgetInputs = (node?.inputs || []).filter((inp) => inp.widget);
    if (!widgetInputs.length && node && Array.isArray(node.widgets_values)) {
        return (_DEFAULT_WIDGET_ORDER[node.type] || []).indexOf(name);
    }
    return widgetInputs.findIndex((inp) => inp.name === name);
}

// サブグラフの公開入力(port)を意味的な役割名で探す。labelがあればlabel、無ければnameが役割を
// 表す（例: MiniMax H3の"width"はlabel無しでname自体が"width"、LTX-2.5の"value_2"はlabelが
// "width"）。新しい形式のファイルはインスタンスのinputs[]から未接続の欄(prompt等)を省くため、
// 一覧は必ずサブグラフ定義側から取る。labelがインスタンス側にしか無いファイルも拾う。
function _findPort(sgDef, instanceNode, ...labels) {
    const ports = sgDef.inputs || [];
    for (const label of labels) {
        const port = ports.find((p) => (p.label || p.name) === label);
        if (port) return port;
        const inp = (instanceNode.inputs || []).find((i) => (i.label || i.name) === label);
        const byName = inp && ports.find((p) => p.name === inp.name);
        if (byName) return byName;
    }
    return null;
}

// サブグラフ内部のノードが持つ値。インスタンス側に値が保存されていない欄は、これが使われる。
function _innerPortValue(sgDef, portName) {
    const port = (sgDef.inputs || []).find((p) => p.name === portName);
    for (const id of port?.linkIds || []) {
        const link = (sgDef.links || []).find((l) => l.id === id);
        const node = link && (sgDef.nodes || []).find((n) => n.id === link.target_id);
        const name = node?.inputs?.[link.target_slot]?.widget && node.inputs[link.target_slot].name;
        if (!name) continue;
        const value = node.widgets_values_named?.[name] ?? node.widgets_values?.[widgetIndex(node, name)];
        if (value !== undefined) return value;
    }
    return undefined;
}

// 各*Idxが指す値の読み書き。サブグラフのインスタンス(portNamesあり)ではidxはportNamesの番号で、
// convertUiToApi()と同じ規則で読み、名前付きの値(widgets_values_named)へ書く。変換時は名前付きの
// 値が優先されるため、widgets_valuesの並びが違うファイルでも別の欄に入らない。
function _readValue(nodes, node, idx) {
    if (idx === -1) return undefined;
    if (!nodes.portNames || node !== nodes.instanceNode) return node.widgets_values[idx];
    const name = nodes.portNames[idx];
    const values = readSubgraphInstanceValues(node, nodes.sgDef);
    return values.has(name) ? values.get(name) : _innerPortValue(nodes.sgDef, name);
}

function _writeValue(nodes, node, idx, value) {
    if (!nodes.portNames || node !== nodes.instanceNode) {
        node.widgets_values[idx] = value;
        return;
    }
    const name = nodes.portNames[idx];
    (node.widgets_values_named ||= {})[name] = value;
    if (node.widgets_values?.length === nodes.portNames.length) node.widgets_values[idx] = value;
}

// Planの任意設定(Turbo/Context Windows/2段階アップスケール/Sparse Attention/Prompt Enhance)の
// 書き込み先。{ node, idx } はwidgetの値、{ node, bypass: true } はノードのバイパスで切り替える。
// ワークフローに無い設定はキー自体を持たず、UI側で無効化される。
function _readOption(nodes, { node, idx, bypass }) {
    return bypass ? node.mode !== 4 : _readValue(nodes, node, idx);
}

function _writeOption(nodes, { node, idx, bypass }, value) {
    if (bypass) node.mode = value ? 0 : 4;
    else _writeValue(nodes, node, idx, value);
}

// BlockSparseAttentionは切り替え用の入力を持たないため、ノードのバイパスを使う。
function _sparseAttentionOption(graphNodes) {
    const node = (graphNodes || []).find((n) => n.type === "BlockSparseAttention" && n.mode !== 2);
    return node ? { node, bypass: true } : null;
}

// 見つかった設定だけを残す
const _compactOptions = (options) => Object.fromEntries(Object.entries(options).filter(([, target]) => target));

// サブグラフを使わないReference to Video系の公式テンプレートは、PrimitiveBoolean→
// ComfySwitchNodeで機能を切り替える。同じ題名の未接続ノードを含むものがあるため、題名では
// なく「on_true側に何がつながっているか」で役割を決める。
function _locateSwitchOptions(workflow, sourceOf) {
    const target = (node, name) => {
        const idx = widgetIndex(node, name);
        const linked = (node?.inputs || []).some((i) => i.name === name && i.link != null);
        return idx !== -1 && !linked && Array.isArray(node.widgets_values) ? { node, idx } : null;
    };
    const active = (node) => node && node.mode !== 4 && node.mode !== 2;
    const switches = workflow.nodes
        .filter((n) => n.type === "ComfySwitchNode" && active(n))
        .map((n) => ({ flag: sourceOf(n, "switch"), on: sourceOf(n, "on_true") }))
        .filter(({ flag, on }) => active(flag) && flag.type === "PrimitiveBoolean" && active(on));

    // Turbo: 同じスイッチがLoRAとステップ数の両方を切り替える
    const steps = switches.find((s) => s.on.type === "PrimitiveInt"
        && switches.some((l) => l.flag === s.flag && l.on.type === "LoraLoaderModelOnly"));
    const lora = steps && switches.find((s) => s.flag === steps.flag && s.on.type === "LoraLoaderModelOnly");
    const windows = switches.find((s) => s.on.type === "MiniMaxH3ContextWindows");
    const upscaleOf = (s) => {
        const latent = sourceOf(s.on, "latent_image");
        return latent?.type === "MiniMaxH3LatentUpscaleWithModel" ? latent : null;
    };
    const upscale = switches.find(upscaleOf);
    // 倍率は幅の計算式(ComfyMathExpression)に入るPrimitiveFloat。高さも同じノードを使うときだけ扱う。
    const factorOf = (input) => {
        const src = sourceOf(sourceOf(upscaleOf(upscale), input), "values.b");
        return src?.type === "PrimitiveFloat" ? src : null;
    };
    const factor = upscale && factorOf("width");

    return {
        turboMode: steps && target(steps.flag, "value"),
        turboStrength: steps && target(lora.on, "strength_model"),
        turboSteps: steps && target(steps.on, "value"),
        contextWindows: windows && target(windows.flag, "value"),
        contextLength: windows && target(windows.on, "context_length"),
        contextOverlap: windows && target(windows.on, "context_overlap"),
        latentUpscale: upscale && target(upscale.flag, "value"),
        upscaleFactor: factor && factor === factorOf("height") ? target(factor, "value") : null,
    };
}

function _detectVideoSubgraph(workflow) {
    if (!Array.isArray(workflow?.nodes) || !Array.isArray(workflow?.links)) return null;
    const subgraphs = workflow.definitions?.subgraphs || [];

    const minimax = subgraphs.find((sg) => (sg.nodes || []).some((n) => n.type === "MiniMaxH3ImageToVideo"));
    if (minimax) return { family: "minimax", sgDef: minimax };

    // LTX-2.5のText/Image/First&Last-Frame to Videoはいずれも内部にLTXV*系ノードを持つ
    // サブグラフとして配布される。バリアントごとにサブグラフの公開入力nameが異なるため、
    // 内部ノード型のプレフィックスで検出する。
    const ltx = subgraphs.find((sg) => (sg.nodes || []).some((n) => typeof n.type === "string" && n.type.startsWith("LTXV")));
    if (ltx) return { family: "ltx25", sgDef: ltx };

    // Wan2.2はUNETLoader/KSamplerAdvanced/EmptyHunyuanLatentVideoなど汎用ノードのみで
    // 構成されており、MiniMax H3/LTX-2.5のような固有ノード型による検出ができない。
    // そのためサブグラフ自体の名前（公式テンプレート由来の "...(Wan2.2)" 表記）で検出する。
    const wan22 = subgraphs.find((sg) => /wan\s*2\.2/i.test(sg.name || ""));
    if (wan22) return { family: "wan22", sgDef: wan22 };

    return null;
}

// MiniMax H3の長さ(フレーム数)は24fpsで17k+5のグリッドに乗る — FastH3テンプレートの
// ComfyMathExpressionと同じ式で秒数から変換する。
function _durationToFrames(seconds) {
    const f = Math.max(5, Math.round((Number(seconds) || 0) * 24));
    return f + (5 - (f % 17) + 17) % 17;
}

// FastH3 OmniRef(MiniMaxH3ReferenceToVideo)はサブグラフを使わないフラット構成で、
// prompt/width/height/lengthは別ノード(PrimitiveStringMultiline / ResolutionSelector /
// PrimitiveFloat→ComfyMathExpression)から配線される。そのためサブグラフの公開入力ではなく、
// 各入力の配線元ノードを書き込み先として特定する(未配線ならモデルノード自身のwidget)。
function _locateFastH3Nodes(workflow) {
    const instanceNode = workflow.nodes.find((n) => n.type === "MiniMaxH3ReferenceToVideo" && n.mode !== 4 && n.mode !== 2);
    if (!instanceNode || !Array.isArray(instanceNode.widgets_values)) return null;

    const nodeById = (id) => workflow.nodes.find((n) => n.id === id) || null;
    const sourceOf = (node, inputName) => {
        const inp = (node?.inputs || []).find((i) => i.name === inputName);
        if (!inp || inp.link == null) return null;
        const link = workflow.links.find((l) => l[0] === inp.link);
        return link ? nodeById(link[1]) : null;
    };

    // prompt — 配線元がPrimitiveString(Multiline)ならその値を、未配線なら自ノードのwidgetを書く。
    let promptNode = instanceNode, promptIdx = widgetIndex(instanceNode, "prompt");
    const promptSrc = sourceOf(instanceNode, "prompt");
    if (promptSrc) {
        if (promptSrc.type !== "PrimitiveStringMultiline" && promptSrc.type !== "PrimitiveString") return null;
        promptNode = promptSrc;
        promptIdx = widgetIndex(promptSrc, "value");
    }

    // length — 秒数のPrimitiveFloat(→ComfyMathExpressionでフレーム数へ変換)が配線元なら
    // そこへ秒数を書く。未配線なら自ノードのlength widgetへフレーム数に変換して書く。
    let durationNode = instanceNode, durationIdx = widgetIndex(instanceNode, "length"), durationAsFrames = true;
    let lengthSrc = sourceOf(instanceNode, "length");
    if (lengthSrc?.type === "ComfyMathExpression") lengthSrc = sourceOf(lengthSrc, "values.a");
    if (lengthSrc) {
        if (lengthSrc.type !== "PrimitiveFloat" && lengthSrc.type !== "PrimitiveInt") return null;
        durationNode = lengthSrc;
        durationIdx = widgetIndex(lengthSrc, "value");
        durationAsFrames = false;
    }
    if (promptIdx === -1 || durationIdx === -1) return null;

    const widthSrc = sourceOf(instanceNode, "width");
    const resolutionNode = widthSrc?.type === "ResolutionSelector" ? widthSrc : null;
    const widthIdx = widthSrc ? -1 : widgetIndex(instanceNode, "width");
    const heightIdx = sourceOf(instanceNode, "height") ? -1 : widgetIndex(instanceNode, "height");

    // 参照画像はPlanの"First Image"/"Last Image"欄を流用し、1枚目(ref_image_0)/2枚目
    // (ref_image_1)として扱う(UI上は"Reference Image"/"Reference Image 2"表記)。最終フレームの
    // 概念は無いため、前ブロックの最終フレーム連結(chain_previous)は生成された最終フレームを
    // 次ブロックの1枚目の参照画像として渡す形になる(video-plan-tab.js _resolveFirstImage参照)。
    const refSlot = (name) => instanceNode.inputs.findIndex((i) => i.name === name);
    const refLoadImage = (name) => {
        const src = sourceOf(instanceNode, name);
        return src?.type === "LoadImage" ? src : null;
    };
    const firstFrameSlot = refSlot("ref_images.ref_image_0");
    const loadImageNode = refLoadImage("ref_images.ref_image_0");
    const lastFrameSlot = refSlot("ref_images.ref_image_1");
    const lastLoadImageNode = refLoadImage("ref_images.ref_image_1");

    // noise_seedはcomfyUI.generate()が全ノード一括で上書きする(applyBlockToWorkflow参照)ため、
    // ここではUI上の有効表示のためにRandomNoiseの有無だけを見る。
    const hasRandomNoise = workflow.nodes.some((n) => n.type === "RandomNoise" && n.mode !== 4 && n.mode !== 2);

    return {
        family: "fasth3", sgDef: null, instanceNode, promptNode, durationNode, durationAsFrames,
        loadImageNode, lastLoadImageNode, resolutionNode,
        firstFrameSlot, lastFrameSlot, promptIdx, durationIdx,
        widthIdx, heightIdx, noiseSeedIdx: hasRandomNoise ? 0 : -1,
        options: _compactOptions({
            ..._locateSwitchOptions(workflow, sourceOf),
            sparseAttention: _sparseAttentionOption(workflow.nodes),
        }),
        // 参照画像は任意(0枚でも可)。PlanでNone/Clearにした欄は、テンプレートのLoadImageが
        // 接続されていても外す — 外さないとUI上は未指定なのにテンプレートの画像が使われてしまう。
        disconnectUnsetFrames: true,
    };
}

export function locateVideoModelNodes(workflow) {
    const nodes = _locateModelNodes(workflow);
    if (!nodes) return null;
    // 制御用・参照用・編集元の動画。サブグラフの外にある最初のLoadVideoを対象にする。
    const loadVideoNode = workflow.nodes.find((n) => n.type === "LoadVideo" && n.mode !== 4 && n.mode !== 2
        && widgetIndex(n, "file") !== -1) || null;
    return { ...nodes, loadVideoNode };
}

function _locateModelNodes(workflow) {
    if (!Array.isArray(workflow?.nodes) || !Array.isArray(workflow?.links)) return null;
    if (workflow.nodes.some((n) => n.type === "MiniMaxH3ReferenceToVideo")) return _locateFastH3Nodes(workflow);

    const detected = _detectVideoSubgraph(workflow);
    if (!detected) return null;
    const { family, sgDef } = detected;

    const instanceNode = workflow.nodes.find((n) => n.type === sgDef.id);
    if (!instanceNode) return null;

    const portNames = subgraphWidgetPortNames(sgDef);
    const port = (...labels) => _findPort(sgDef, instanceNode, ...labels);
    const idxOf = (p) => (p ? portNames.indexOf(p.name) : -1);
    const slotOf = (p) => (p ? (instanceNode.inputs || []).findIndex((i) => i.name === p.name) : -1);

    // Wan2.2の公開入力はプロンプトが label 無しの name="text" のまま(MiniMax H3の"prompt"や
    // LTX-2.5の label="prompt" と異なる)ため、"prompt" が見つからない場合は "text" にフォール
    // バックする。
    const promptIdx = idxOf(port("prompt", "text"));
    const durationIdx = idxOf(port("duration"));
    const widthPort = port("width");
    if (promptIdx === -1 || durationIdx === -1 || !widthPort) return null;

    const widthSlot = slotOf(widthPort);
    const heightPort = port("height");

    // ワークフローにより有無・意味が異なる任意項目。見つからなければ全て-1を返し、
    // 呼び出し側(UI)はその項目を無効化・非ハイライトにする。
    // noise_seedはLTX-2.5のText to Videoだけlabel="seed"を持つため、nameで探す。
    const noiseSeedIdx = portNames.indexOf("noise_seed");
    const isLinked = (p) => instanceNode.inputs?.[slotOf(p)]?.link != null;
    const option = (...labels) => {
        const p = port(...labels);
        const idx = idxOf(p);
        return idx !== -1 && !isLinked(p) ? { node: instanceNode, idx } : null;
    };
    // MiniMax H3は"turbo_mode"、Wan2.2は"enable_turbo_mode" — 同じ意味のトグルをUI上は
    // 1つのフィールドとして兼用するため、どちらか見つかった方を使う。
    const options = _compactOptions({
        turboMode: option("turbo_mode", "enable_turbo_mode"),
        turboStrength: option("turbo_model_strength"),
        turboSteps: option("turbo_steps"),
        promptEnhance: option("prompt_enhance"),
        contextWindows: option("enable_context_windows"),
        contextLength: option("context_length"),
        contextOverlap: option("context_overlap"),
        latentUpscale: option("enable_latent_upscale"),
        upscaleFactor: option("upscale_factor"),
        sparseAttention: _sparseAttentionOption(sgDef.nodes),
    });

    const findLinkedNode = (targetSlot) => {
        if (targetSlot === -1) return null;
        const link = workflow.links.find((l) => l[3] === instanceNode.id && l[4] === targetSlot);
        if (!link) return null;
        return workflow.nodes.find((n) => n.id === link[1]) || null;
    };

    // 一部のLTX-2.5バリアント(First & Last Frame to Video等)はResolutionSelectorを介さず、
    // width/heightをサブグラフの直接ウィジェット値として持つ。その場合はresolutionNode: null
    // を返し、以降の処理ではaspect_ratio等の操作をスキップする(テンプレートのwidth/height値が
    // そのまま使われる)。
    const rawResolutionNode = findLinkedNode(widthSlot);
    const resolutionNode = (rawResolutionNode && rawResolutionNode.type === "ResolutionSelector") ? rawResolutionNode : null;

    // first_frame/last_frameはoptional入力のため、対応するLoadImageノードが接続されて
    // いないワークフロー(テキストのみで動作するT2V構成など)もサポート対象とする。
    // 未接続の場合はnullのまま返し、必要ならapplyBlockToWorkflow側で動的にノードを注入する。
    const firstFrameSlot = slotOf(port("first_frame", "start_image")); // Wan2.2 I2V: start_image
    const lastFrameSlot = slotOf(port("last_frame"));

    const rawLoadImageNode = findLinkedNode(firstFrameSlot);
    const loadImageNode = (rawLoadImageNode && rawLoadImageNode.type === "LoadImage") ? rawLoadImageNode : null;
    const rawLastLoadImageNode = findLinkedNode(lastFrameSlot);
    const lastLoadImageNode = (rawLastLoadImageNode && rawLastLoadImageNode.type === "LoadImage") ? rawLastLoadImageNode : null;

    // width/heightが他ノード(ResolutionSelectorや画像サイズの取得など)に接続されていると、値を
    // 書いても実行時に接続元の出力が使われる。未接続のワークフローでのみ直接編集できる。
    const widthIdx = isLinked(widthPort) ? -1 : idxOf(widthPort);
    const heightIdx = isLinked(heightPort) ? -1 : idxOf(heightPort);

    return {
        family, sgDef, portNames, instanceNode, promptNode: instanceNode, durationNode: instanceNode, durationAsFrames: false,
        loadImageNode, lastLoadImageNode, resolutionNode,
        firstFrameSlot, lastFrameSlot, promptIdx, durationIdx,
        widthIdx, heightIdx, noiseSeedIdx, options,
    };
}

// Reads the current values a freshly-loaded template workflow carries, so a UI
// (the Plan tab's first block, previously the single-shot form) can seed its
// fields from whatever the workflow file already had.
export function readTemplateDefaults(nodes) {
    const {
        family, instanceNode, promptNode, durationNode, durationAsFrames, resolutionNode, loadImageNode, lastLoadImageNode,
        promptIdx, durationIdx,
        widthIdx, heightIdx, noiseSeedIdx, options,
    } = nodes;
    const rawDuration = _readValue(nodes, durationNode, durationIdx);
    const arIdx = widgetIndex(resolutionNode, "aspect_ratio");
    const mpIdx = widgetIndex(resolutionNode, "megapixels");
    const multIdx = widgetIndex(resolutionNode, "multiple");
    const fnIdx = widgetIndex(loadImageNode, "image");
    const lastFnIdx = widgetIndex(lastLoadImageNode, "image");
    return {
        prompt: _readValue(nodes, promptNode, promptIdx) ?? "",
        // durationAsFrames(FastH3でlengthが未配線)の場合はフレーム数を24fpsで秒数へ戻す。
        duration: rawDuration == null ? 2 : (durationAsFrames ? Math.round((rawDuration / 24) * 10) / 10 : rawDuration),
        hasResolution: !!resolutionNode,
        aspectRatio: (resolutionNode && arIdx !== -1) ? resolutionNode.widgets_values[arIdx] : null,
        megapixels: (resolutionNode && mpIdx !== -1) ? resolutionNode.widgets_values[mpIdx] : null,
        multiple: (resolutionNode && multIdx !== -1) ? resolutionNode.widgets_values[multIdx] : null,
        firstImageFilename: (loadImageNode && fnIdx !== -1) ? loadImageNode.widgets_values[fnIdx] : null,
        lastImageFilename: (lastLoadImageNode && lastFnIdx !== -1) ? lastLoadImageNode.widgets_values[lastFnIdx] : null,
        hasInputVideo: !!nodes.loadVideoNode,
        inputVideoFilename: nodes.loadVideoNode?.widgets_values?.[widgetIndex(nodes.loadVideoNode, "file")] ?? null,
        // width/heightは resolutionNode がある場合は widthIdx/heightIdx が -1 になる
        // (locateVideoModelNodes参照) ため、常にnullが返り直接入力欄は無効化される。
        hasDirectResolution: widthIdx !== -1 && heightIdx !== -1,
        width: widthIdx !== -1 ? _readValue(nodes, instanceNode, widthIdx) : null,
        height: heightIdx !== -1 ? _readValue(nodes, instanceNode, heightIdx) : null,
        hasNoiseSeed: noiseSeedIdx !== -1,
        noiseSeed: (noiseSeedIdx !== -1 && family !== "fasth3") ? _readValue(nodes, instanceNode, noiseSeedIdx) : null,
        options: Object.fromEntries(Object.entries(options).map(([key, target]) => [key, _readOption(nodes, target)])),
    };
}

// instanceNodeのtargetSlot入力の接続を外す(リンク削除+両端の参照を解除)。配線元が
// LoadImageで他に出力先が無くなった場合は、生成記録に未使用の画像が残らないようノードごと除く。
function _disconnectInput(clone, instanceNode, targetSlot) {
    const inp = instanceNode.inputs?.[targetSlot];
    if (!inp || inp.link == null) return;
    const linkId = inp.link;
    const link = clone.links.find((l) => l[0] === linkId);
    const src = link ? clone.nodes.find((n) => n.id === link[1]) : null;
    const out = src?.outputs?.[link?.[2]];
    if (Array.isArray(out?.links)) out.links = out.links.filter((id) => id !== linkId);
    clone.links = clone.links.filter((l) => l[0] !== linkId);
    inp.link = null;
    if (src?.type === "LoadImage" && !(src.outputs || []).some((o) => o.links?.length)) {
        clone.nodes = clone.nodes.filter((n) => n !== src);
    }
}

// first_frame/last_frameが未接続のワークフローに対して、画像が指定された時だけ
// LoadImageノードを新規注入する共通ヘルパー。ノードID/リンクIDはclone内の実際の
// 最大値+1で採番するため、重複ID/リンクID不整合は起きない
// (CLAUDE.md記載の既知の落とし穴への対策)。
export function injectFrameNode(clone, instanceNode, targetSlot, filename) {
    const maxNodeId = Math.max(clone.last_node_id || 0, ...clone.nodes.map((n) => n.id));
    const maxLinkId = Math.max(clone.last_link_id || 0, ...clone.links.map((l) => l[0]));
    const newNodeId = maxNodeId + 1;
    const newLinkId = maxLinkId + 1;

    clone.nodes.push({
        id: newNodeId,
        type: "LoadImage",
        pos: [(instanceNode.pos?.[0] || 0) - 260, (instanceNode.pos?.[1] || 0) + 40],
        size: [280, 314],
        flags: {},
        order: clone.nodes.length,
        mode: 0,
        inputs: [
            { localized_name: "image", name: "image", type: "COMBO", widget: { name: "image" }, link: null },
            { localized_name: "choose file to upload", name: "upload", type: "IMAGEUPLOAD", widget: { name: "upload" }, link: null },
        ],
        outputs: [
            { localized_name: "IMAGE", name: "IMAGE", type: "IMAGE", links: [newLinkId] },
            { localized_name: "MASK", name: "MASK", type: "MASK", links: null },
        ],
        properties: { "Node name for S&R": "LoadImage" },
        widgets_values: [filename, "image"],
    });

    clone.links.push([newLinkId, newNodeId, 0, instanceNode.id, targetSlot, "IMAGE"]);
    const targetInput = instanceNode.inputs[targetSlot];
    if (targetInput) targetInput.link = newLinkId;

    clone.last_node_id = newNodeId;
    clone.last_link_id = newLinkId;
}

// Writes one block's (or the old single-shot form's) values onto a workflow
// clone already located via locateVideoModelNodes(clone) — `nodes`' node
// references point into `clone` itself. First/last frame images are only
// touched when a filename is actually given: an existing LoadImage node gets
// its widget overwritten, a missing one gets injected on demand, and leaving
// both unset keeps the slot disconnected (bypassed) exactly like the
// template's own clean state. Reference-to-Video templates (disconnectUnsetFrames)
// additionally drop a template-wired LoadImage when its field is left unset.
export function applyBlockToWorkflow(clone, nodes, params) {
    const {
        instanceNode, promptNode, durationNode, durationAsFrames, resolutionNode, loadImageNode, lastLoadImageNode,
        promptIdx, durationIdx, firstFrameSlot, lastFrameSlot,
        widthIdx, heightIdx, options,
    } = nodes;

    _writeValue(nodes, promptNode, promptIdx, params.prompt || "");
    _writeValue(nodes, durationNode, durationIdx, durationAsFrames ? _durationToFrames(params.duration) : params.duration);

    const arIdx = widgetIndex(resolutionNode, "aspect_ratio");
    const mpIdx = widgetIndex(resolutionNode, "megapixels");
    const multIdx = widgetIndex(resolutionNode, "multiple");
    if (arIdx !== -1) resolutionNode.widgets_values[arIdx] = params.aspectRatio;
    if (mpIdx !== -1) resolutionNode.widgets_values[mpIdx] = params.megapixels;
    if (multIdx !== -1) resolutionNode.widgets_values[multIdx] = params.multiple;

    // widthIdx/heightIdxはresolutionNodeがあるワークフローでは-1固定(locateVideoModelNodes
    // 参照)なので、そちらはaspect_ratio/megapixels/multiple経由の計算値のまま変更しない。
    if (widthIdx !== -1 && params.width != null) _writeValue(nodes, instanceNode, widthIdx, params.width);
    if (heightIdx !== -1 && params.height != null) _writeValue(nodes, instanceNode, heightIdx, params.height);
    // noise_seedはここでは書かない — comfyUI.generate()がAPI変換後のワークフロー全体から
    // "noise_seed"/"seed"キーを持つ全ノードを一括で上書きする(applySeedToWorkflow)ため、
    // ここで書いてもその後必ず上書きされる。Plan全体のシード管理は引き続きそちら任せでよい。
    for (const [key, target] of Object.entries(options)) {
        if (params.options?.[key] != null) _writeOption(nodes, target, params.options[key]);
    }

    if (params.firstImageFilename) {
        if (loadImageNode) {
            const fnIdx = widgetIndex(loadImageNode, "image");
            if (fnIdx !== -1) loadImageNode.widgets_values[fnIdx] = params.firstImageFilename;
        } else if (firstFrameSlot !== -1) {
            injectFrameNode(clone, instanceNode, firstFrameSlot, params.firstImageFilename);
        }
    } else if (nodes.disconnectUnsetFrames && firstFrameSlot !== -1) {
        _disconnectInput(clone, instanceNode, firstFrameSlot);
    }
    if (params.lastImageFilename) {
        if (lastLoadImageNode) {
            const fnIdx = widgetIndex(lastLoadImageNode, "image");
            if (fnIdx !== -1) lastLoadImageNode.widgets_values[fnIdx] = params.lastImageFilename;
        } else if (lastFrameSlot !== -1) {
            injectFrameNode(clone, instanceNode, lastFrameSlot, params.lastImageFilename);
        }
    } else if (nodes.disconnectUnsetFrames && lastFrameSlot !== -1) {
        _disconnectInput(clone, instanceNode, lastFrameSlot);
    }

    if (params.inputVideoFilename && nodes.loadVideoNode) {
        nodes.loadVideoNode.widgets_values[widgetIndex(nodes.loadVideoNode, "file")] = params.inputVideoFilename;
    }

    // Workflows saved by newer frontends also carry a name-keyed copy of a subgraph
    // instance's widget values (widgets_values_named), and convertUiToApi() prefers that
    // copy. Without mirroring the writes above into it, the template's own prompt /
    // duration / turbo values were sent instead of the Plan's (e.g. minimax_turbo.json).
    new Set([instanceNode, promptNode, durationNode, resolutionNode, loadImageNode, lastLoadImageNode, nodes.loadVideoNode,
        ...Object.values(options).filter((o) => !o.bypass).map((o) => o.node)]).forEach((node) => {
        // A subgraph instance was already written by name (_writeValue)
        if (!nodes.portNames || node !== instanceNode) _syncNamedWidgetValues(node);
    });
}

// API形式のワークフローから、オフにした機能(ComfySwitchNodeの使われない側)のノードを外す。
// ComfyUIは使わない側のモデルの有無も検査するため、残すと「アップスケールはオフなのに
// アップスケーラーが無くて実行できない」ことになる。apiを直接書き換える。
export function pruneUnusedSwitchBranches(api) {
    const isLink = (v) => Array.isArray(v) && v.length === 2 && api[v[0]];
    const constantOf = (v) => {
        const value = isLink(v) && api[v[0]].class_type === "PrimitiveBoolean" ? api[v[0]].inputs.value : v;
        return typeof value === "boolean" ? value : null;
    };
    const orphans = [];
    for (const node of Object.values(api)) {
        if (node.class_type !== "ComfySwitchNode") continue;
        const on = constantOf(node.inputs.switch);
        if (on === null) continue;
        const unused = on ? "on_false" : "on_true";
        if (isLink(node.inputs[unused])) orphans.push(node.inputs[unused][0]);
        delete node.inputs[unused];
    }
    // 出力先を失ったノードだけを、上流へたどって消す(元から出力先の無い保存ノードなどは残る)
    while (orphans.length) {
        const id = String(orphans.pop());
        if (!api[id]) continue;
        const used = Object.values(api).some((n) => Object.values(n.inputs || {}).some((v) => isLink(v) && String(v[0]) === id));
        if (used) continue;
        const sources = Object.values(api[id].inputs || {}).filter(isLink).map((v) => v[0]);
        delete api[id];
        orphans.push(...sources);
    }
    return api;
}

function _syncNamedWidgetValues(node) {
    const named = node?.widgets_values_named;
    const values = node?.widgets_values;
    if (!named || typeof named !== "object" || !Array.isArray(values)) return;
    const keys = Object.keys(named);
    if (keys.length === values.length) {
        // The frontend writes both from the same widget list, so the orders line up.
        keys.forEach((k, i) => { named[k] = values[i]; });
        return;
    }
    // Lengths differ: fall back to the outer widget inputs' order, the same mapping
    // convertUiToApi() uses when there is no named copy.
    (node.inputs || []).filter((inp) => inp.widget).forEach((inp, i) => {
        if (i < values.length && Object.prototype.hasOwnProperty.call(named, inp.name)) named[inp.name] = values[i];
    });
}
