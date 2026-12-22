/**
 * Phrasebook for English left in the page: tooltips, placeholders, status text and
 * empty-state messages written directly in index.html or in render code.
 * Button and subtab names (Generate, Apply, Input, Model, ...) stay in English on purpose:
 * the manual refers to them by those names.
 *
 * Only exact matches are replaced, and only when the UI language is not English.
 * Changing the language reloads the page, so nothing has to be put back.
 */
import { getLang } from "./i18n.js";

// "English": [ja, zh]
const ATTR = {
    "Search...": ["検索...", "搜索..."],
    "Clear search": ["検索をクリア", "清除搜索"],
    "Select a card first": ["先にカードを選んでください", "请先选择卡片"],
    "Thumbnail": ["サムネイル", "缩略图"],
    "Table": ["表", "表格"],
    "Card": ["カード", "卡片"],
    "Badge settings": ["バッジの設定", "徽章设置"],
    "View settings": ["表示の設定", "显示设置"],
    "Clear all batch workflows": ["バッチのワークフローをすべて解除", "清除所有批量工作流"],
    "Clear all filters": ["絞り込みをすべて解除", "清除所有筛选"],
    "Favorites": ["お気に入り", "收藏"],
    "Batch": ["バッチ", "批量"],
    "Settings": ["設定", "设置"],
    "Search nodes...": ["ノードを検索...", "搜索节点..."],
    "Search models...": ["モデルを検索...", "搜索模型..."],
    "Fetch CivitAI info for all models": ["すべてのモデルの CivitAI 情報を取得", "获取所有模型的 CivitAI 信息"],
    "Multi-select models": ["モデルを複数選択", "多选模型"],
    "Clear all batch entries": ["バッチの選択をすべて解除", "清除所有批量项"],
    "Clear all stack entries (Lora)": ["スタックの選択をすべて解除（LoRA）", "清除所有堆叠项（LoRA）"],
    "Save current workflow to Workflow tab": ["今のワークフローをワークフロータブに保存", "将当前工作流保存到工作流标签页"],
    "Collapse / expand Raw JSON": ["Raw JSON をたたむ／開く", "折叠 / 展开 Raw JSON"],
    "Bypass LoRA node (force strength to 0)": ["LoRA ノードを無効にする（強さを 0 にする）", "绕过 LoRA 节点（强度设为 0）"],
    "Refresh Stack group": ["Stack グループを更新", "刷新 Stack 分组"],
    "Filter...": ["絞り込み...", "筛选..."],
    "Load this plan's recorded workflow into GenerateUI": ["このプランに記録されたワークフローを生成UIに読み込む", "将此计划记录的工作流载入生成UI"],
    "Load this plan's recorded workflow": ["このプランに記録されたワークフローを読み込む", "载入此计划记录的工作流"],
    "Show Checkpoint": ["Checkpoint を表示", "显示 Checkpoint"],
    "Show LoRA": ["LoRA を表示", "显示 LoRA"],
    "Show VAE": ["VAE を表示", "显示 VAE"],
    "Move selected keyframe up": ["選んだキーフレームを上へ", "将所选关键帧上移"],
    "Move selected keyframe down": ["選んだキーフレームを下へ", "将所选关键帧下移"],
    "Add keyframe": ["キーフレームを追加", "添加关键帧"],
    "Remove last keyframe": ["最後のキーフレームを削除", "删除最后一个关键帧"],
    "Apply Prompt Group": ["プロンプトグループを適用", "应用提示词分组"],
    "e.g. subdir": ["例: subdir", "例如: subdir"],
    "Preset name": ["プリセット名", "预设名称"],
    "Reload": ["再読み込み", "重新加载"],
    "Previous match": ["前の一致", "上一个匹配"],
    "Next match": ["次の一致", "下一个匹配"],
    "Paste workflow JSON here...": ["ここにワークフローの JSON を貼り付け...", "在此粘贴工作流 JSON..."],
    "Ask AI... (Enter to send, Shift+Enter for newline)": ["AI に質問...（Enter で送信、Shift+Enter で改行）", "向 AI 提问...（Enter 发送，Shift+Enter 换行）"],
    "Enter preset name...": ["プリセット名を入力...", "输入预设名称..."],
    "e.g. Portrait, Landscape...": ["例: Portrait, Landscape...", "例如: Portrait, Landscape..."],
    "Positive prompt...": ["ポジティブプロンプト...", "正向提示词..."],
    "Negative prompt...": ["ネガティブプロンプト...", "反向提示词..."],
    "Copy Positive Prompt": ["ポジティブプロンプトをコピー", "复制正向提示词"],
    "Copy Negative Prompt": ["ネガティブプロンプトをコピー", "复制反向提示词"],
    "Delete selected group": ["選んだグループを削除", "删除所选分组"],
    "Search presets...": ["プリセットを検索...", "搜索预设..."],
    "Clear all batch presets": ["バッチのプリセットをすべて解除", "清除所有批量预设"],
    "Random pick set  e.g. {cat|dog}": ["ランダムに1つ選ぶ  例: {cat|dog}", "随机选一个  例如: {cat|dog}"],
    "Separator": ["区切り", "分隔符"],
    "Wildcard file reference  e.g. __animals__": ["ワイルドカードファイルの参照  例: __animals__", "通配符文件引用  例如: __animals__"],
    "Colon": ["コロン", "冒号"],
    "Semicolon": ["セミコロン", "分号"],
    "Multi-pick  e.g. {2$$cat|dog|bird}": ["複数を選ぶ  例: {2$$cat|dog|bird}", "多选  例如: {2$$cat|dog|bird}"],
    "Bracket set  e.g. [cat|dog]": ["角かっこのセット  例: [cat|dog]", "方括号组  例如: [cat|dog]"],
    "LoRA with LBW  e.g. <lora:name:1:LBW=...;...>": ["LBW 付きの LoRA  例: <lora:name:1:LBW=...;...>", "带 LBW 的 LoRA  例如: <lora:name:1:LBW=...;...>"],
    "Multi-pick set  e.g. {2$$cat|dog|bird}": ["複数を選ぶセット  例: {2$$cat|dog|bird}", "多选组  例如: {2$$cat|dog|bird}"],
    "Insert wildcard file reference": ["ワイルドカードファイルの参照を挿入", "插入通配符文件引用"],
    "Compose wildcard prompt here...\ne.g. a photo of {cat|dog}, __colors__ background": ["ここでワイルドカードのプロンプトを組み立てます...\n例: a photo of {cat|dog}, __colors__ background", "在此编写通配符提示词...\n例如: a photo of {cat|dog}, __colors__ background"],
    "Send to Preset Positive Prompt": ["プリセットのポジティブプロンプトへ送る", "发送到预设的正向提示词"],
    "Send to Preset Negative Prompt": ["プリセットのネガティブプロンプトへ送る", "发送到预设的反向提示词"],
    "Reload file list": ["ファイル一覧を再読み込み", "重新加载文件列表"],
    "name or folder/name": ["名前 または フォルダ/名前", "名称 或 文件夹/名称"],
    "one item per line (txt)\nor YAML format (yaml)": ["1行に1項目（txt）\nまたは YAML 形式（yaml）", "每行一项（txt）\n或 YAML 格式（yaml）"],
    "Reload style list": ["スタイル一覧を再読み込み", "重新加载风格列表"],
    "Search styles...": ["スタイルを検索...", "搜索风格..."],
    "Style name": ["スタイル名", "风格名称"],
    "e.g. cinematic still, {prompt}, dramatic lighting": ["例: cinematic still, {prompt}, dramatic lighting", "例如: cinematic still, {prompt}, dramatic lighting"],
    "e.g. blurry, low quality": ["例: blurry, low quality", "例如: blurry, low quality"],
    "Add a new style to this same file": ["同じファイルに新しいスタイルを追加", "向同一文件添加新风格"],
    "Select a style whose file is not custom.json to add a new style to that same file": ["custom.json 以外のファイルのスタイルを選ぶと、同じファイルに新しいスタイルを追加できます", "选择 custom.json 以外文件中的风格，即可向该文件添加新风格"],
    "Sort favorites to top": ["お気に入りを上に並べる", "收藏排在前面"],
    "Sort batch-selected to top": ["バッチで選んだものを上に並べる", "批量选中的排在前面"],
    "Copy selected preset's positive prompt": ["選んだプリセットのポジティブプロンプトをコピー", "复制所选预设的正向提示词"],
    "Copy selected preset's negative prompt": ["選んだプリセットのネガティブプロンプトをコピー", "复制所选预设的反向提示词"],
    "Clear row selection": ["行の選択を解除", "清除行选择"],
    "Search groups...": ["グループを検索...", "搜索分组..."],
    "Search wildcard files...": ["ワイルドカードファイルを検索...", "搜索通配符文件..."],
    "Search images...": ["画像を検索...", "搜索图片..."],
    "Semantic Search: when ON, the search box finds images by meaning (press Enter to search) and a second row with Similar / settings appears.": ["意味で検索: オンにすると、検索欄で内容の意味から画像を探します（Enter で検索）。2段目に Similar と設定が出ます。", "语义搜索：开启后，搜索框按含义查找图片（按 Enter 搜索），并显示含 Similar / 设置的第二行。"],
    "Clear Feeder Group (__Feeder__)": ["Feeder グループ（__Feeder__）を空にする", "清空 Feeder 分组（__Feeder__）"],
    "Send selected image to Image Edit tab": ["選んだ画像を Image Edit タブへ送る", "将所选图片发送到 Image Edit 标签页"],
    "Send selected image to GenerateUI Image input": ["選んだ画像を生成UIの入力画像へ送る", "将所选图片发送到生成UI的图片输入"],
    "Upload and write selected image's filename into the selected node's image widget (e.g. LoadImage)": ["選んだ画像をアップロードし、ComfyUI で選んでいるノードの画像欄（LoadImage など）にファイル名を書き込む", "上传所选图片，并将文件名写入 ComfyUI 中所选节点的图片控件（如 LoadImage）"],
    "Upload and write selected video's filename into the selected node's file widget (native Load Video node)": ["選んだ動画をアップロードし、ComfyUI で選んでいるノードのファイル欄（標準の Load Video ノード）にファイル名を書き込む", "上传所选视频，并将文件名写入 ComfyUI 中所选节点的文件控件（原生 Load Video 节点）"],
    "Send selected image to ComfyUI Comic Creator's Layout tab (selected panel / overlay)": ["選んだ画像を ComfyUI Comic Creator のレイアウトタブ（選んでいるコマ／オーバーレイ）へ送る", "将所选图片发送到 ComfyUI Comic Creator 的布局标签页（所选分格 / 覆盖层）"],
    "Send selected image to ComfyUI Comic Creator's Image tab": ["選んだ画像を ComfyUI Comic Creator の Image タブへ送る", "将所选图片发送到 ComfyUI Comic Creator 的 Image 标签页"],
    "Show images similar to the selected one (toggle)": ["選んだ画像に似た画像を表示（切り替え）", "显示与所选图片相似的图片（切换）"],
    "Update: show images similar to the currently selected image": ["更新: 今選んでいる画像に似た画像を表示", "更新：显示与当前所选图片相似的图片"],
    "Semantic Search settings (index / model / search)": ["意味で検索の設定（索引・モデル・検索）", "语义搜索设置（索引 / 模型 / 搜索）"],
    "Create subfolder in selected folder": ["選んだフォルダの中にフォルダを作る", "在所选文件夹中新建子文件夹"],
    "Delete selected folder": ["選んだフォルダを削除", "删除所选文件夹"],
    "Open in Metadata tab (or Alt+click image)": ["Metadata タブで開く（画像を Alt+クリックでも可）", "在 Metadata 标签页中打开（也可 Alt+单击图片）"],
    "Load workflow into GenerateUI": ["ワークフローを生成UIに読み込む", "将工作流载入生成UI"],
    "Open in Tagger": ["Tagger で開く", "在 Tagger 中打开"],
    "Download": ["ダウンロード", "下载"],
    "Add tag...": ["タグを追加...", "添加标签..."],
    "Write a memo...": ["メモを書く...", "写备注..."],
    "Copy to clipboard and send to canvas": ["クリップボードにコピーしてキャンバスへ送る", "复制到剪贴板并发送到画布"],
    "Select a prompt above to view full text...": ["上のプロンプトを選ぶと全文が表示されます...", "选择上方的提示词以查看全文..."],
    "Select a prompt above to view full text.": ["上のプロンプトを選ぶと全文が表示されます。", "选择上方的提示词以查看全文。"],
    "Search prompts...": ["プロンプトを検索...", "搜索提示词..."],
    "No prompt data for this image.": ["この画像にはプロンプトの情報がありません。", "此图片没有提示词数据。"],
    "Select (V)": ["選択 (V)", "选择 (V)"],
    "Draw (B)": ["描画 (B)", "绘制 (B)"],
    "Text (T)": ["テキスト (T)", "文字 (T)"],
    "Shape (S)": ["図形 (S)", "形状 (S)"],
    "Fill (G)": ["塗りつぶし (G)", "填充 (G)"],
    "Mask": ["マスク", "蒙版"],
    "Blur": ["ぼかし", "模糊"],
    "Filter": ["フィルター", "滤镜"],
    "BG Remove": ["背景の除去", "移除背景"],
    "Inpaint": ["インペイント", "局部重绘"],
    "Open a layered PSD file": ["レイヤー付きの PSD ファイルを開く", "打开分层 PSD 文件"],
    "Close the current document": ["今のドキュメントを閉じる", "关闭当前文档"],
    "Undo (Ctrl+Z)": ["元に戻す (Ctrl+Z)", "撤销 (Ctrl+Z)"],
    "Redo (Ctrl+Y)": ["やり直す (Ctrl+Y)", "重做 (Ctrl+Y)"],
    "Save to Gallery root folder": ["ギャラリーの一番上のフォルダに保存", "保存到图库根文件夹"],
    "Save all layers as a layered PSD file": ["すべてのレイヤーを、レイヤー付きの PSD ファイルとして保存", "将所有图层保存为分层 PSD 文件"],
    "Upload and write this image's filename into the selected node's image widget (e.g. LoadImage)": ["この画像をアップロードし、ComfyUI で選んでいるノードの画像欄（LoadImage など）にファイル名を書き込む", "上传此图片，并将文件名写入 ComfyUI 中所选节点的图片控件（如 LoadImage）"],
    "Add layer": ["レイヤーを追加", "添加图层"],
    "Duplicate layer": ["レイヤーを複製", "复制图层"],
    "Delete layer": ["レイヤーを削除", "删除图层"],
    "Move up": ["上へ", "上移"],
    "Move down": ["下へ", "下移"],
    "Move left": ["左へ", "左移"],
    "Move right": ["右へ", "右移"],
    "Add mask layer": ["マスクレイヤーを追加", "添加蒙版图层"],
    "Refresh": ["更新", "刷新"],
    "Search filename...": ["ファイル名で検索...", "按文件名搜索..."],
    "Thumbnail view": ["サムネイル表示", "缩略图视图"],
    "Table view": ["表の表示", "表格视图"],
    "Remove BGM": ["BGM を外す", "移除 BGM"],
    "Tags will appear here...": ["ここにタグが表示されます...", "标签将显示在这里..."],
    "Search tags or filename...": ["タグまたはファイル名で検索...", "按标签或文件名搜索..."],
    "Collapse": ["たたむ", "折叠"],
    "Swap languages": ["言語を入れ替える", "交换语言"],
    "Close": ["閉じる", "关闭"],
    "Check generated images and SVGs with a vision decision model": ["生成した画像と SVG を、画像を見る意思決定モデルで確かめる", "用视觉决策模型检查生成的图片和 SVG"],
    "Let the model search workflows, models, prompts and the Gallery, and open workflows (it asks first)": ["ワークフロー・モデル・プロンプト・ギャラリーの検索と、ワークフローを開くことをモデルに任せる（開く前に確認します）", "让模型搜索工作流、模型、提示词和图库，并打开工作流（打开前会先确认）"],
    "e.g. sports, emotions, colors": ["例: sports, emotions, colors", "例如: sports, emotions, colors"],
    "Result...": ["結果...", "结果..."],
    "0 = unlimited": ["0 = 無制限", "0 = 无限制"],
    "e.g. French": ["例: French", "例如: French"],
    "e.g. German": ["例: German", "例如: German"],
};

// Status and empty-state text. Applied only to the elements in TEXT_SELECTOR.
const TEXT = {
    "No workflow loaded": ["ワークフローが読み込まれていません", "未加载工作流"],
    "Connected": ["接続済み", "已连接"],
    "Disconnected": ["未接続", "未连接"],
    "Ready": ["準備完了", "就绪"],
    "Error": ["エラー", "错误"],
    "Done": ["完了", "完成"],
    "Stopped": ["停止しました", "已停止"],
    "Loading...": ["読み込み中...", "加载中..."],
    "Loading workflows...": ["ワークフローを読み込み中...", "正在加载工作流..."],
    "No thumbnail": ["サムネイルなし", "无缩略图"],
    "No selection": ["未選択", "未选择"],
    "None selected": ["何も選ばれていません", "未选择任何项"],
    "Select a folder to browse images.": ["フォルダを選ぶと画像が表示されます。", "选择文件夹以浏览图片。"],
    "No images found.": ["画像がありません。", "未找到图片。"],
    "No output folder configured": ["出力フォルダが設定されていません", "未设置输出文件夹"],
    "No workflows found": ["ワークフローがありません", "未找到工作流"],
    "Failed to load workflows. Check console for details.": ["ワークフローを読み込めませんでした。詳しくはコンソールを見てください。", "加载工作流失败。详情请查看控制台。"],
    "No groups defined.": ["グループがありません。", "尚未定义分组。"],
    "No node sets yet.": ["ノードセットはまだありません。", "还没有节点集。"],
    "No results yet": ["まだ結果がありません", "还没有结果"],
    "No videos yet": ["動画はまだありません", "还没有视频"],
    "Select a video": ["動画を選んでください", "请选择视频"],
    "Click Refresh to load models...": ["Refresh を押すとモデルを読み込みます...", "点击 Refresh 加载模型..."],
    "Click to load nodes...": ["クリックするとノードを読み込みます...", "点击加载节点..."],
    "Load a workflow to edit prompts": ["ワークフローを読み込むと、プロンプトを編集できます", "载入工作流后即可编辑提示词"],
    "Load a workflow to set input images": ["ワークフローを読み込むと、入力画像を設定できます", "载入工作流后即可设置输入图片"],
    "Load a workflow to edit models": ["ワークフローを読み込むと、モデルを編集できます", "载入工作流后即可编辑模型"],
    "Load a workflow to edit settings": ["ワークフローを読み込むと、設定を編集できます", "载入工作流后即可编辑设置"],
    "Load a workflow to edit LoRA": ["ワークフローを読み込むと、LoRA を編集できます", "载入工作流后即可编辑 LoRA"],
    "No LoadImage / Mask Editor One nodes found in workflow": ["ワークフローに LoadImage / Mask Editor One ノードがありません", "工作流中没有 LoadImage / Mask Editor One 节点"],
    "No text encoder node found": ["テキストエンコーダのノードがありません", "未找到文本编码器节点"],
    "Width/Height is linked to another node (e.g. auto-follows the input image) — leave blank to keep it linked.": ["幅・高さは別のノードとつながっています（入力画像に自動で合わせる場合など）。つながったままにするときは空欄のままにしてください。", "宽 / 高与其他节点相连（例如自动跟随输入图片）——留空即保持相连。"],
    "T2I workflow (no source image)": ["T2I のワークフロー（元画像なし）", "T2I 工作流（无源图片）"],
    "Asset / Source Preview": ["素材・元画像のプレビュー", "素材 / 源预览"],
    "Generated Video Preview": ["生成した動画のプレビュー", "生成视频预览"],
    "Upload an image or drop it here": ["画像を開くか、ここにドロップしてください", "上传图片或拖放到这里"],
    "Drop image or click to select": ["画像をドロップするか、クリックして選択", "拖放图片或点击选择"],
};

const TEXT_SELECTOR = [
    ".wfm-placeholder", ".wfm-gen-progress-text", "#wfm-gen-status", ".wfm-side-thumb-placeholder",
    ".wfm-feeder-tree-msg", "#wfm-gen-wf-name", "#wfm-video-wf-name", "#wfm-ckpt-batch-current-name",
    ".ie-placeholder > span", ".wfm-i2i-drop-label > span",
].join(",");
const ATTRS = ["title", "placeholder", "aria-label"];

function _pick(entry, lang) {
    return lang === "zh" ? entry[1] : entry[0];
}

function _translateAttrs(el, lang) {
    for (const a of ATTRS) {
        const v = el.getAttribute(a);
        if (v && Object.prototype.hasOwnProperty.call(ATTR, v)) el.setAttribute(a, _pick(ATTR[v], lang));
    }
}

function _translateText(el, lang) {
    if (el.childElementCount) return;
    const v = el.textContent.trim();
    if (v && Object.prototype.hasOwnProperty.call(TEXT, v)) el.textContent = _pick(TEXT[v], lang);
}

function _translateTree(root, lang) {
    if (root.nodeType !== 1) return;
    _translateAttrs(root, lang);
    if (root.matches(TEXT_SELECTOR)) _translateText(root, lang);
    for (const el of root.querySelectorAll("[title],[placeholder],[aria-label]")) _translateAttrs(el, lang);
    for (const el of root.querySelectorAll(TEXT_SELECTOR)) _translateText(el, lang);
}

/**
 * Translate the page now and keep translating what the tabs render later.
 * Does nothing in English.
 */
export function initPhraseTranslation() {
    const lang = getLang();
    if (!lang || lang === "en") return;
    _translateTree(document.body, lang);
    const observer = new MutationObserver((records) => {
        for (const r of records) {
            if (r.type === "attributes") {
                _translateAttrs(r.target, lang);
            } else if (r.type === "childList") {
                // Skip code views such as the Raw JSON highlight (hundreds of thousands of spans)
                if (r.target.nodeType === 1 && r.target.closest("pre, code, textarea")) continue;
                // textContent = "Ready" replaces the child text node of a status element
                if (r.target.nodeType === 1 && r.target.matches(TEXT_SELECTOR)) _translateText(r.target, lang);
                for (const n of r.addedNodes) _translateTree(n, lang);
            }
        }
    });
    observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ATTRS });
}
