// API形式のワークフローから、オフにした機能(ComfySwitchNodeの使われない側)のノードを外す。
// ComfyUIは使わない側のモデルの有無も検査するため、残すと「アップスケールはオフなのに
// アップスケーラーが無くて実行できない」ことになる。元のapiは変えず、外すものが無ければnullを返す。
export function pruneUnusedSwitchBranches(workflow) {
    const api = structuredClone(workflow);
    let changed = false;
    const isLink = (v) => Array.isArray(v) && v.length === 2 && api[v[0]];
    const constantOf = (v) => {
        const value = isLink(v) && api[v[0]].class_type === "PrimitiveBoolean" ? api[v[0]].inputs.value : v;
        return typeof value === "boolean" ? value : null;
    };
    const orphans = [];
    for (const node of Object.values(api)) {
        if (node?.class_type !== "ComfySwitchNode") continue;
        const on = constantOf(node.inputs.switch);
        if (on === null) continue;
        const unused = on ? "on_false" : "on_true";
        if (!isLink(node.inputs[unused])) continue;
        orphans.push(node.inputs[unused][0]);
        delete node.inputs[unused];
        changed = true;
    }
    // 出力先を失ったノードだけを、上流へたどって消す(元から出力先の無い保存ノードなどは残る)
    while (orphans.length) {
        const id = String(orphans.pop());
        if (!api[id]) continue;
        const used = Object.values(api).some((n) => Object.values(n?.inputs || {}).some((v) => isLink(v) && String(v[0]) === id));
        if (used) continue;
        const sources = Object.values(api[id].inputs || {}).filter(isLink).map((v) => v[0]);
        delete api[id];
        orphans.push(...sources);
    }
    return changed ? api : null;
}
