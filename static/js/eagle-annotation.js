/**
 * Eagle の注釈（メモ欄）に入れる生成情報の文章を作る。
 * 注釈を渡さないと Eagle が自分で PNG を解析するが、プロンプトが別ノードから配線されている
 * ワークフロー（Qwen Image 2.1 など）ではポジティブが抜ける。Gallery / Metadata と同じ抽出結果を使う。
 */

import { extractAllMetadata } from "./metadata-tab.js";

const baseName = (p) => String(p).split(/[\\/]/).pop();

/**
 * @param {object|null} meta extractAllMetadata() の結果
 * @param {{width:number, height:number}|null} dims 画像の大きさ
 * @returns {string} 注釈。プロンプトが無ければ空文字（Eagle 自身の解析に任せる）
 */
export function buildEagleAnnotation(meta, dims = null) {
    if (!meta) return "";
    // POS/NEG の区別が付かなかった文章（texts）は、本文として出す
    const positive = [...(meta.positives || []), ...(meta.texts || [])].join("\n\n").trim();
    const negative = (meta.negatives || []).join("\n\n").trim();
    if (!positive) return "";

    const s = meta.samplerSettings || {};
    const params = [
        ["Steps", s.steps],
        ["Sampler", s.sampler_name],
        ["Schedule type", s.scheduler],
        ["CFG scale", s.cfg],
        ["Seed", s.seed ?? s.noise_seed],
        ["Size", dims?.width && dims?.height ? `${dims.width}x${dims.height}` : ""],
        ["Model", [...(meta.checkpoints || []), ...(meta.diffusionModels || [])].map(baseName).join(" / ")],
    ].filter(([, v]) => v !== undefined && v !== null && v !== "").map(([k, v]) => `${k}: ${v}`).join(", ");

    return [positive, negative && `Negative prompt: ${negative}`, params].filter(Boolean).join("\n\n");
}

/** 生成画像を読み込んで注釈を作る。PNG / WebP 以外は空文字を返す */
export async function eagleAnnotationFromImage(url, filename) {
    if (!/\.(png|webp)$/i.test(filename || "")) return "";
    const res = await fetch(url);
    if (!res.ok) return "";
    const blob = await res.blob();
    const meta = await extractAllMetadata(new File([blob], filename, { type: blob.type }));
    if (!meta) return "";
    let dims = null;
    try {
        const bmp = await createImageBitmap(blob);
        dims = { width: bmp.width, height: bmp.height };
        bmp.close();
    } catch { /* 大きさが分からなければ Size を省く */ }
    return buildEagleAnnotation(meta, dims);
}
