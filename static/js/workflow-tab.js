/**
 * Workflow Tab - Workflow list, import, filter, metadata editing
 * View modes: thumbnail, card, table
 * Side panel: Raw JSON, Group management
 */

import { showToast, openModal, closeModal } from "./app.js";
import { comfyWorkflow } from "./comfyui-workflow.js";
import { loadWorkflowIntoEditor } from "./generate-tab.js";
import { loadWorkflowIntoVideoEditor } from "./video-tab.js";
import { t, getSummaryPrompt } from "./i18n.js";
import { highlightJSON } from "./json-highlight.js";
import { openBadgeEditModal } from "./models-tab.js";
import { escapeHtml, getSettings, readJsonStorage, setupSearchClearBtn } from "./util.js";
import { checkWorkflowCompat, getCachedCompat, compatBadgeHtml } from "./workflow-compat-check.js";

// ============================================
// Constants
// ============================================
const WF_RESERVED_GROUPS = ["Batch"];

// ============================================
// State
// ============================================

const state = {
    workflows: [],
    activeBadge: "ALL",
    searchText: "",
    viewMode: localStorage.getItem("wfm_default_view") === "table" ? "table" : "thumb",
    selectedWf: null,
    groupFilter: "", // empty = all groups
    currentPage: 0,
    showBatchOnly: false,
    sortBy: localStorage.getItem("wfm_workflow_sort") || "date_desc",
};


function getBadgePalette() {
    return readJsonStorage("wfm_models_badge_palette");
}

function saveBadgePalette(palette) {
    localStorage.setItem("wfm_models_badge_palette", JSON.stringify(palette));
}


// ============================================
// Open in ComfyUI / Send to Canvas
// ============================================

function sendToCanvas(workflowData, filename) {
    try {
        // window.opener経由でComfyUIキャンバスに直接ロード（推奨）
        if (window.opener && typeof window.opener.wfmReceiveWorkflow === "function") {
            window.opener.wfmReceiveWorkflow(workflowData);
            showToast(t("workflowSentToCanvasDirect"), "success");
            return;
        }
        // フォールバック: Workflow Studio LibraryのWorkflows(W)タブを当該ワークフローで
        // 絞り込み表示する。以前はUI形式限定で「タイトルをドラッグ」させていたが、
        // サムネイルが見えず分かりにくい上、API形式のワークフローはそもそも非対応だった。
        // 絞り込み表示なら実物のワークフローカード（サムネイル付き）が出るので、
        // フォーマットを問わずユーザー自身がそこからドラッグできる。
        localStorage.setItem("wfm_library_filter_request", filename || "");
        showToast(t("workflowFilteredInLibrary"), "success");
    } catch (err) {
        showToast(t("errorWithMsg", err.message), "error");
    }
}

function openInComfyUI(workflowData) {
    // Open ComfyUI frontend in a new tab and load the workflow.
    // Same-origin, so we can access the child window's app object.
    const comfyWindow = window.open("/", "_blank");
    if (!comfyWindow) {
        showToast(t("popupBlocked"), "error");
        return;
    }

    // Wait for ComfyUI to fully load, then call app.loadGraphData()
    let attempts = 0;
    const maxAttempts = 60; // 30 seconds max
    const timer = setInterval(() => {
        attempts++;
        try {
            if (comfyWindow.app && typeof comfyWindow.app.loadGraphData === "function") {
                clearInterval(timer);
                comfyWindow.app.loadGraphData(workflowData);
                showToast(t("openedInComfyUI"), "success");
            } else if (attempts >= maxAttempts) {
                clearInterval(timer);
                showToast(t("comfyUILoadTimeout"), "error");
            }
        } catch (err) {
            // Cross-origin or window closed
            if (attempts >= maxAttempts) {
                clearInterval(timer);
            }
        }
    }, 500);
}

// ============================================
// Group Manager (localStorage)
// ============================================

const groups = {
    _data: null,

    load() {
        try {
            this._data = readJsonStorage("wfm_groups");
        } catch {
            this._data = {};
        }
        let needsSave = false;
        for (const g of WF_RESERVED_GROUPS) {
            if (!this._data[g]) { this._data[g] = []; needsSave = true; }
        }
        if (needsSave) this.save();
        return this._data;
    },
    save() {
        localStorage.setItem("wfm_groups", JSON.stringify(this._data));
    },
    get data() {
        return this._data || this.load();
    },

    groupNames() {
        return Object.keys(this.data).sort((a, b) => a.localeCompare(b));
    },

    groupsOf(filename) {
        return Object.keys(this.data).filter((g) => this.data[g].includes(filename));
    },

    createGroup(name) {
        if (!name || this.data[name]) return false;
        this.data[name] = [];
        this.save();
        return true;
    },

    deleteGroup(name) {
        if (WF_RESERVED_GROUPS.includes(name)) return false;
        delete this.data[name];
        this.save();
        return true;
    },

    renameGroup(oldName, newName) {
        if (WF_RESERVED_GROUPS.includes(oldName)) return false;
        if (!newName || this.data[newName] || !this.data[oldName]) return false;
        this.data[newName] = this.data[oldName];
        delete this.data[oldName];
        this.save();
        return true;
    },

    assign(filename, groupName) {
        if (groupName && this.data[groupName]) {
            if (!this.data[groupName].includes(filename)) {
                this.data[groupName].push(filename);
            }
        }
        this.save();
    },

    remove(filename, groupName) {
        if (groupName && this.data[groupName]) {
            this.data[groupName] = this.data[groupName].filter((n) => n !== filename);
        }
        this.save();
    },

    renameWorkflow(oldFilename, newFilename) {
        Object.keys(this.data).forEach((g) => {
            const idx = this.data[g].indexOf(oldFilename);
            if (idx !== -1) this.data[g][idx] = newFilename;
        });
        this.save();
    },
};

// ============================================
// Batch helpers
// ============================================

function isInBatch(filename) {
    return (groups.data["Batch"] || []).includes(filename);
}

function toggleBatch(filename) {
    const batch = groups.data["Batch"] || [];
    const idx = batch.indexOf(filename);
    if (idx >= 0) { batch.splice(idx, 1); } else { batch.push(filename); }
    groups.data["Batch"] = batch;
    groups.save();
    renderGrid();
}

function clearBatch() {
    groups.data["Batch"] = [];
    groups.save();
    state.showBatchOnly = false;
    renderModelFilters();
    renderGrid();
    showToast(t("wfBatchClear"), "success");
}

// ============================================
// API
// ============================================

async function fetchWorkflows() {
    const res = await fetch("/api/wfm/workflows");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
}

async function importFiles(files) {
    const fd = new FormData();
    files.forEach((f) => fd.append("files", f));
    const res = await fetch("/api/wfm/workflows/import", {
        method: "POST",
        body: fd,
    });
    return await res.json();
}

async function saveMetadata(filename, updates) {
    const res = await fetch("/api/wfm/workflows/metadata", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename, ...updates }),
    });
    return await res.json();
}

async function deleteWorkflow(filename) {
    const res = await fetch("/api/wfm/workflows/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename }),
    });
    return await res.json();
}

async function renameWorkflow(filename, newStem) {
    const res = await fetch("/api/wfm/workflows/rename", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename, newStem }),
    });
    return await res.json();
}

async function reanalyzeAll() {
    const res = await fetch("/api/wfm/workflows/reanalyze-all", {
        method: "POST",
    });
    return await res.json();
}

async function getRawWorkflow(filename) {
    const res = await fetch(
        `/api/wfm/workflows/raw?filename=${encodeURIComponent(filename)}`
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
}

// ============================================
// AI Summary — structured extraction (not raw JSON dump)
// ============================================

// analyzeWorkflow() の結果をコンパクトなテキストに整形する。
// 生JSONをそのままLLMに渡すと、MarkdownNoteの長文やUI座標情報などのノイズで
// 文字数制限に達し、肝心のノード構成情報(サブグラフ内含む)が切り捨てられやすい。
function _buildStructuredSummaryText(analysis) {
    const lines = [];

    if (analysis.checkpoint_nodes.length) {
        lines.push(`Checkpoint: ${analysis.checkpoint_nodes.map((n) => n.ckpt_name).filter(Boolean).join(", ")}`);
    }
    if (analysis.diffusion_model_nodes.length) {
        lines.push(`Diffusion Model (UNET): ${analysis.diffusion_model_nodes.map((n) => n.unet_name).filter(Boolean).join(", ")}`);
    }
    if (analysis.text_encoder_nodes.length) {
        lines.push(`Text Encoder (CLIP): ${analysis.text_encoder_nodes.map((n) => [n.clip_name1, n.clip_name2].filter(Boolean).join("+")).join(", ")}`);
    }
    if (analysis.vae_nodes.length) {
        lines.push(`VAE: ${analysis.vae_nodes.map((n) => n.vae_name).filter(Boolean).join(", ")}`);
    }
    if (analysis.lora_nodes.length) {
        lines.push(`LoRA: ${analysis.lora_nodes.map((n) => {
            if (n.is_lora_manager) return "(LoraManager)";
            const strengths = n.strength_clip !== undefined
                ? `model:${n.strength_model}, clip:${n.strength_clip}`
                : `model:${n.strength_model}`;
            return `${n.lora_name} (${strengths})`;
        }).join(", ")}`);
    }
    if (analysis.controlnet_nodes.length) {
        lines.push(`ControlNet: ${analysis.controlnet_nodes.map((n) => n.control_net_name).filter(Boolean).join(", ")}`);
    }
    if (analysis.hypernetwork_nodes.length) {
        lines.push(`Hypernetwork: ${analysis.hypernetwork_nodes.map((n) => n.hypernetwork_name).filter(Boolean).join(", ")}`);
    }

    const positives = analysis.prompt_nodes.filter((n) => n.role === "positive").map((n) => n.text).filter(Boolean);
    const negatives = analysis.prompt_nodes.filter((n) => n.role === "negative").map((n) => n.text).filter(Boolean);
    if (positives.length) lines.push(`Positive Prompt: ${positives.join(" / ")}`);
    if (negatives.length) lines.push(`Negative Prompt: ${negatives.join(" / ")}`);

    if (analysis.sampler_nodes.length) {
        const s = analysis.sampler_nodes[0];
        lines.push(`Sampler: steps=${s.steps}, cfg=${s.cfg}, sampler=${s.sampler_name}, scheduler=${s.scheduler}, denoise=${s.denoise}`);
    }
    if (analysis.latent_nodes.length) {
        const l = analysis.latent_nodes[0];
        lines.push(`Latent size: ${l.width ?? "?"}x${l.height ?? "?"}, batch=${l.batch_size ?? "?"}`);
    }

    if (analysis.all_nodes.length) {
        const nodeTypes = [...new Set(analysis.all_nodes.map((n) => n.type))];
        lines.push(`Node types used (${analysis.all_nodes.length} nodes total): ${nodeTypes.join(", ")}`);
    }

    return lines.join("\n");
}

// ワークフロー(UI/API/サブグラフ入りいずれの形式でも)から要約用テキストを組み立てる。
// 変換・解析に失敗した場合は、従来通り生JSON先頭部分にフォールバックする。
async function _buildSummarySourceText(wfJson, filename) {
    try {
        const fmt = comfyWorkflow.detectFormat(wfJson, filename);
        let apiWf = wfJson;
        if (fmt === "ui") {
            apiWf = await comfyWorkflow.convertUiToApi(wfJson);
        } else if (fmt !== "api") {
            return JSON.stringify(wfJson).substring(0, 4000);
        }
        const analysis = comfyWorkflow.analyzeWorkflow(apiWf);
        const text = _buildStructuredSummaryText(analysis);
        return text || JSON.stringify(wfJson).substring(0, 4000);
    } catch {
        return JSON.stringify(wfJson).substring(0, 4000);
    }
}

// ============================================
// Rendering Helpers
// ============================================

function badgeHtml(label) {
    const palette = getBadgePalette();
    const color = palette[label] || "";
    const style = color ? ` style="background:${escapeHtml(color)};color:#fff;"` : "";
    return `<span class="wfm-badge wfm-badge-model"${style}>${escapeHtml(label)}</span>`;
}

function wfBadgesHtml(wf) {
    const badges = wf.metadata?.badges || [];
    return badges.map(label => badgeHtml(label)).join("");
}

function getAllBadges() {
    const set = new Set();
    state.workflows.forEach((wf) =>
        (wf.metadata?.badges || []).forEach((b) => set.add(b))
    );
    return [...set].sort();
}

function renderModelFilters() {
    const container = document.getElementById("wfm-model-filters");
    if (!container) return;

    const palette = getBadgePalette();
    const badges = Object.keys(palette).sort();

    container.innerHTML = `
        <button class="wfm-filter-btn ${state.activeBadge === "ALL" ? "active" : ""}" data-filter="ALL">ALL</button>
        <button class="wfm-filter-btn ${state.activeBadge === "FAVORITE" ? "active" : ""}" data-filter="FAVORITE">&#9733;</button>
        <button class="wfm-filter-btn wfm-wf-batch-filter-btn${state.showBatchOnly ? " active" : ""}">B</button>
        ${badges.map((b) => {
            const color = palette[b] || "";
            const style = color ? ` style="background:${escapeHtml(color)};color:#fff;"` : "";
            return `<button class="wfm-filter-btn ${state.activeBadge === b ? "active" : ""}" data-filter="${escapeHtml(b)}"${style}>${escapeHtml(b)}</button>`;
        }).join("")}
    `;

    container.querySelectorAll(".wfm-filter-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            if (btn.classList.contains("wfm-wf-batch-filter-btn")) {
                state.showBatchOnly = !state.showBatchOnly;
                state.currentPage = 0;
                renderModelFilters();
                renderGrid();
                return;
            }
            state.activeBadge = btn.dataset.filter;
            state.currentPage = 0;
            renderModelFilters();
            renderGrid();
        });
    });
}

function filterWorkflows() {
    return state.workflows.filter((wf) => {
        if (wf.filename === ".index.json") return false;

        if (state.activeBadge === "FAVORITE") {
            if (!wf.metadata.favorite) return false;
        } else if (state.activeBadge !== "ALL") {
            if (!(wf.metadata?.badges || []).includes(state.activeBadge))
                return false;
        }

        // Batch filter
        if (state.showBatchOnly) {
            if (!(groups.data["Batch"] || []).includes(wf.filename)) return false;
        }

        // Group filter
        if (state.groupFilter) {
            const grpFiles = groups.data[state.groupFilter] || [];
            if (!grpFiles.includes(wf.filename)) return false;
        }

        if (state.searchText) {
            const fname = wf.filename.toLowerCase();
            const tags = (wf.metadata.tags || []).join(" ").toLowerCase();
            const memo = (wf.metadata.memo || "").toLowerCase();
            const summary = (wf.metadata.summary || "").toLowerCase();
            const q = state.searchText.toLowerCase();
            if (
                !fname.includes(q) &&
                !tags.includes(q) &&
                !memo.includes(q) &&
                !summary.includes(q)
            )
                return false;
        }

        return true;
    });
}

function sortWorkflows(list) {
    const sorted = [...list];
    switch (state.sortBy) {
        case "date_asc":
            sorted.sort((a, b) => a.mtime - b.mtime);
            break;
        case "name_asc":
            sorted.sort((a, b) => a.filename.localeCompare(b.filename));
            break;
        case "name_desc":
            sorted.sort((a, b) => b.filename.localeCompare(a.filename));
            break;
        case "date_desc":
        default:
            sorted.sort((a, b) => b.mtime - a.mtime);
            break;
    }
    return sorted;
}

// ============================================
// Grid Rendering (3 view modes)
// ============================================

function renderGrid() {
    const grid = document.getElementById("wfm-workflow-grid");
    if (!grid) return;

    grid.className = `wfm-grid wfm-view-${state.viewMode}`;

    const filtered = sortWorkflows(filterWorkflows());

    if (filtered.length === 0) {
        grid.innerHTML =
            '<p class="wfm-placeholder">No workflows found</p>';
        return;
    }

    if (state.viewMode === "table") {
        renderTableView(grid, filtered);
        return;
    }

    grid.innerHTML = "";
    filtered.forEach((wf) => {
        const card = document.createElement("div");
        card.className = "wfm-card";
        card.dataset.filename = wf.filename;
        const hasThumb = !!wf.thumbnail;
        const badges = wfBadgesHtml(wf);
        const favStar = wf.metadata.favorite ? "\u2605" : "\u2606";
        const favClass = wf.metadata.favorite ? "wfm-fav-btn active" : "wfm-fav-btn";

        card.innerHTML = `
                <div class="wfm-card-thumb">
                    ${hasThumb ? `<img src="${escapeHtml(wf.thumbnail)}" loading="lazy" />` : `<span class="wfm-card-thumb-placeholder">${t("noImage")}</span>`}
                    <button class="wfm-batch-btn${isInBatch(wf.filename) ? ' active' : ''}" title="Batch">B</button>
                </div>
                <div class="wfm-card-body">
                    <div class="wfm-card-title" title="${escapeHtml(wf.filename)}">${escapeHtml(wf.filename.replace(/\.json$/, ""))}</div>
                    <div class="wfm-card-meta">${badges}</div>
                </div>
                <button class="${favClass}" title="${t("favorite")}">${favStar}</button>`;

        card.querySelector(".wfm-batch-btn")?.addEventListener("click", (e) => {
            e.stopPropagation();
            toggleBatch(wf.filename);
        });

        card.querySelector(".wfm-fav-btn")?.addEventListener("click", (e) => {
            e.stopPropagation();
            toggleFavorite(wf, e.currentTarget);
        });
        card.addEventListener("click", () => showSidePanel(wf, card));
        card.addEventListener("dblclick", (e) => {
            e.stopPropagation();
            openDetailModal(wf);
        });
        grid.appendChild(card);
    });

    // Restore selection highlight
    if (state.selectedWf) {
        const sel = grid.querySelector(`[data-filename="${CSS.escape(state.selectedWf.filename)}"]`);
        if (sel) sel.classList.add("wfm-card-selected");
    }
}


function renderTableView(grid, filtered) {
    const table = document.createElement("table");
    table.className = "wfm-table";
    table.innerHTML = `<thead><tr>
        <th style="width:20px;"></th>
        <th style="width:48px;">Image</th>
        <th class="wfm-table-th-name">Filename</th>
        <th style="width:80px;">${t("model")}</th>
        <th style="width:90px;">I/O</th>
        <th style="width:60px;">${t("tags")}</th>
        <th class="wfm-table-th-memo">${t("memo")}</th>
        <th class="wfm-table-th-summary">${t("summary")}</th>
        <th style="width:30px;"></th>
    </tr></thead>`;
    const tbody = document.createElement("tbody");

    filtered.forEach((wf) => {
        const tr = document.createElement("tr");
        tr.className = "wfm-table-row";
        tr.dataset.filename = wf.filename;
        const badges = wfBadgesHtml(wf);
        const tags = (wf.metadata.tags || []).map((t) => `<span class="wfm-tag">#${escapeHtml(t)}</span>`).join("");
        const thumbHtml = wf.thumbnail
            ? `<img src="${escapeHtml(wf.thumbnail)}" class="wfm-table-thumb" loading="lazy" />`
            : `<div class="wfm-table-no-thumb">-</div>`;
        const io = `P:${wf.analysis.inputs?.prompts || 0} I:${wf.analysis.inputs?.images || 0} → ${wf.analysis.outputs?.images || 0}`;
        const favStar = wf.metadata.favorite ? "\u2605" : "\u2606";
        const favClass = wf.metadata.favorite ? "wfm-fav-btn active" : "wfm-fav-btn";

        tr.innerHTML = `
            <td><button class="${favClass}" title="${t("favorite")}">${favStar}</button></td>
            <td class="wfm-table-td-thumb">${thumbHtml}</td>
            <td class="wfm-table-td-name" title="${escapeHtml(wf.filename)}">${escapeHtml(wf.filename.replace(/\.json$/, ""))}</td>
            <td>${badges}</td>
            <td class="wfm-table-td-io">${io}</td>
            <td>${tags}</td>
            <td class="wfm-table-td-memo" title="${escapeHtml(wf.metadata.memo || "")}">${escapeHtml(wf.metadata.memo || "")}</td>
            <td class="wfm-table-td-summary" title="${escapeHtml(wf.metadata.summary || "")}">${escapeHtml(wf.metadata.summary || "")}</td>
            <td class="wfm-table-td-batch"><button class="wfm-batch-btn${isInBatch(wf.filename) ? ' active' : ''}" title="Batch">B</button></td>`;

        tr.querySelector(".wfm-batch-btn")?.addEventListener("click", (e) => {
            e.stopPropagation();
            toggleBatch(wf.filename);
        });

        tr.querySelector(".wfm-fav-btn")?.addEventListener("click", (e) => {
            e.stopPropagation();
            toggleFavorite(wf, e.currentTarget);
        });
        tr.addEventListener("click", () => showSidePanel(wf, tr));
        tr.addEventListener("dblclick", (e) => {
            e.stopPropagation();
            openDetailModal(wf);
        });
        tbody.appendChild(tr);
    });

    table.appendChild(tbody);
    grid.innerHTML = "";
    grid.appendChild(table);

    // Restore selection highlight
    if (state.selectedWf) {
        const sel = tbody.querySelector(`[data-filename="${CSS.escape(state.selectedWf.filename)}"]`);
        if (sel) sel.classList.add("wfm-card-selected");
    }
}

async function toggleFavorite(wf, btnEl) {
    const newVal = !wf.metadata.favorite;
    try {
        await saveMetadata(wf.filename, { favorite: newVal });
        wf.metadata.favorite = newVal;
        btnEl.textContent = newVal ? "\u2605" : "\u2606";
        btnEl.classList.toggle("active", newVal);
    } catch (err) {
        showToast(t("errorWithMsg", err.message), "error");
    }
}

// ============================================
// Side Panel
// ============================================

// Format badge (UI / API / App) — JSON tab, side panel compat row and detail modal share it
function setFormatBadge(el, fmt) {
    if (!el) return;
    const formatLabels = { ui: t("uiFormat"), api: t("apiFormat"), app: t("appFormat") };
    el.textContent = fmt ? (formatLabels[fmt] || fmt) : "";
    el.className = "wfm-format-badge" + (fmt ? " wfm-format-badge--" + fmt : "");
}

function renderCompatBadges(el, r) {
    if (!el) return;
    el.innerHTML = r
        ? compatBadgeHtml(t("compatConversion"), r.conversion, escapeHtml) + compatBadgeHtml(t("compatOperability"), r.operability, escapeHtml)
        : "";
}

async function showSidePanel(wf, cardEl) {
    const panel = document.getElementById("wfm-side-panel");
    const titleEl = document.getElementById("wfm-side-panel-title");
    const contentEl = document.getElementById("wfm-json-content");
    if (!panel || !contentEl) return;

    titleEl.textContent = wf.filename.replace(/\.json$/, "");
    contentEl.textContent = t("loading");

    state.selectedWf = wf;

    // Enable toolbar load buttons
    const listLoadBtn = document.getElementById("wfm-list-load-btn");
    if (listLoadBtn) { listLoadBtn.disabled = false; listLoadBtn.title = ""; }
    const listLoadVideoBtn = document.getElementById("wfm-list-load-video-btn");
    if (listLoadVideoBtn) { listLoadVideoBtn.disabled = false; listLoadVideoBtn.title = ""; }
    const listOpenComfyBtn = document.getElementById("wfm-list-open-comfyui-btn");
    if (listOpenComfyBtn) { listOpenComfyBtn.disabled = false; listOpenComfyBtn.title = ""; }

    // Highlight selected card/row
    document.querySelectorAll(".wfm-card, .wfm-table-row").forEach((c) =>
        c.classList.remove("wfm-card-selected")
    );
    if (cardEl) cardEl.classList.add("wfm-card-selected");

    // Update thumbnail tab
    sidePanelThumbUpdate(wf);

    // Update group tab
    renderSideGroup(wf);

    const badgeEl = document.getElementById("wfm-json-format-badge");
    const sideFormatEl = document.getElementById("wfm-side-format-badge");
    const sideCompatEl = document.getElementById("wfm-side-compat-result");
    setFormatBadge(sideFormatEl, null);
    if (sideCompatEl) sideCompatEl.textContent = "";
    try {
        const data = await getRawWorkflow(wf.filename);
        const fmt = comfyWorkflow.detectFormat(data, wf.filename);
        setFormatBadge(badgeEl, fmt);
        setFormatBadge(sideFormatEl, fmt);
        const jsonStr = JSON.stringify(data, null, 2);
        contentEl.innerHTML = highlightJSON(jsonStr);
        contentEl.dataset.rawJson = jsonStr;
        // GenerateUI compatibility badges (results only). The check takes ~20 ms once /object_info
        // is cached, so it runs on every selection; skip the result if another card got selected.
        if (sideCompatEl) {
            sideCompatEl.textContent = t("compatChecking");
            const r = await checkWorkflowCompat(data, wf.filename);
            if (state.selectedWf === wf) renderCompatBadges(sideCompatEl, r);
        }
    } catch (err) {
        contentEl.textContent = "Error: " + err.message;
        setFormatBadge(badgeEl, null);
        if (sideCompatEl) sideCompatEl.textContent = "";
    }
}

function closeSidePanel() {
    document.querySelectorAll(".wfm-card, .wfm-table-row").forEach((c) =>
        c.classList.remove("wfm-card-selected")
    );
    state.selectedWf = null;
    const titleEl = document.getElementById("wfm-side-panel-title");
    if (titleEl) titleEl.textContent = "";
    setFormatBadge(document.getElementById("wfm-side-format-badge"), null);
    const sideCompatEl = document.getElementById("wfm-side-compat-result");
    if (sideCompatEl) sideCompatEl.textContent = "";
    const listLoadBtn = document.getElementById("wfm-list-load-btn");
    if (listLoadBtn) { listLoadBtn.disabled = true; listLoadBtn.title = t("selectCardFirst"); }
    const listLoadVideoBtn = document.getElementById("wfm-list-load-video-btn");
    if (listLoadVideoBtn) { listLoadVideoBtn.disabled = true; listLoadVideoBtn.title = t("selectCardFirst"); }
    const listOpenComfyBtn = document.getElementById("wfm-list-open-comfyui-btn");
    if (listOpenComfyBtn) { listOpenComfyBtn.disabled = true; listOpenComfyBtn.title = t("selectCardFirst"); }
    renderSideGroup(null);
}

// ============================================
// Thumbnail Tab in Side Panel
// ============================================

function sidePanelThumbUpdate(wf) {
    const imgWrap = document.getElementById("wfm-side-thumb-img-wrap");
    const nameEl = document.getElementById("wfm-side-thumb-name");
    const metaEl = document.getElementById("wfm-side-thumb-meta");
    if (!imgWrap) return;

    if (wf && wf.thumbnail) {
        imgWrap.innerHTML = `<img src="${escapeHtml(wf.thumbnail)}" alt="${escapeHtml(wf.filename)}" />`;
    } else {
        imgWrap.innerHTML = `<span class="wfm-side-thumb-placeholder">${t("noImage")}</span>`;
    }

    if (nameEl) {
        nameEl.textContent = wf ? wf.filename.replace(/\.json$/, "") : "";
    }
    if (metaEl && wf) {
        const badges = wfBadgesHtml(wf);
        const io = `P:${wf.analysis.inputs?.prompts || 0} I:${wf.analysis.inputs?.images || 0} → ${wf.analysis.outputs?.images || 0}`;
        metaEl.innerHTML = `${badges} <span style="margin-left:4px;">${io}</span>`;
    } else if (metaEl) {
        metaEl.innerHTML = "";
    }
}

// ============================================
// Group Tab in Side Panel
// ============================================

function renderSideGroup(wf) {
    const el = document.getElementById("wfm-side-tab-group");
    if (!el) return;

    const allGroups = groups.groupNames();

    if (!wf) {
        el.innerHTML = `<p style="padding:12px;color:var(--wfm-text-secondary);font-size:12px;">${t("noSelection")}</p>`;
        _refreshGroupFilter();
        return;
    }

    const filename = wf.filename;
    const memberOf = groups.groupsOf(filename);
    const available = allGroups.filter(g => !memberOf.includes(g));

    el.innerHTML = `
        <div style="padding:8px;">
            <div style="margin-bottom:12px;">
                <div style="font-weight:600;font-size:13px;margin-bottom:6px;">${t("modelsCurrentGroups")}</div>
                ${memberOf.length === 0
                    ? `<p style="color:var(--wfm-text-secondary);font-size:12px;">${t("modelsNoGroup")}</p>`
                    : memberOf.map(g =>
                        `<div style="display:flex;align-items:center;justify-content:space-between;padding:3px 0;">
                            <span style="font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(g)}</span>
                            <button class="wfm-btn wfm-btn-sm wfm-btn-danger wfm-wf-grp-remove" data-group="${escapeHtml(g)}" title="${t("modelsRemoveFromGroup")}">&times;</button>
                        </div>`
                    ).join("")}
            </div>
            <div style="margin-bottom:12px;">
                <div style="font-weight:600;font-size:13px;margin-bottom:6px;">${t("modelsAssignGroup")}</div>
                <div style="display:flex;gap:4px;">
                    <select id="wfm-grp-assign-sel" class="wfm-select" style="flex:1;font-size:12px;padding:3px 6px;">
                        ${available.length === 0
                            ? `<option value="">${t("modelsNoGroupAvailable")}</option>`
                            : available.map(g => `<option value="${escapeHtml(g)}">${escapeHtml(g)}</option>`).join("")}
                    </select>
                    <button id="wfm-grp-assign-btn" class="wfm-btn wfm-btn-sm wfm-btn-primary"
                        ${available.length === 0 ? "disabled" : ""}>${t("modelsAdd")}</button>
                </div>
            </div>
            <div style="margin-bottom:12px;">
                <div style="font-weight:600;font-size:13px;margin-bottom:6px;">${t("modelsCreateGroup")}</div>
                <div style="display:flex;gap:4px;">
                    <input type="text" id="wfm-grp-new-input" class="wfm-input"
                        style="flex:1;font-size:12px;padding:3px 6px;" placeholder="${t("modelsGroupName")}">
                    <button id="wfm-grp-create-btn" class="wfm-btn wfm-btn-sm wfm-btn-primary">${t("modelsCreate")}</button>
                </div>
            </div>
            <div style="border-top:1px solid var(--wfm-border);padding-top:10px;margin-top:4px;">
                <div style="font-weight:600;font-size:13px;margin-bottom:6px;">${t("modelsManageGroups")}</div>
                <div style="display:flex;gap:4px;">
                    <select id="wfm-grp-manage-sel" class="wfm-select" style="flex:1;font-size:12px;padding:3px 6px;">
                        ${allGroups.length === 0
                            ? `<option value="">${t("modelsNoGroupAvailable")}</option>`
                            : allGroups.map(g => `<option value="${escapeHtml(g)}">${escapeHtml(g)}</option>`).join("")}
                    </select>
                    <button id="wfm-grp-rename-btn" class="wfm-btn wfm-btn-sm"
                        ${allGroups.length === 0 ? "disabled" : ""} title="${t("modelsRename")}">&#9998;</button>
                    <button id="wfm-grp-delete-btn" class="wfm-btn wfm-btn-sm wfm-btn-danger"
                        ${allGroups.length === 0 ? "disabled" : ""} title="${t("modelsDelete")}">&times;</button>
                </div>
            </div>
        </div>
    `;

    // グループから除外
    el.querySelectorAll(".wfm-wf-grp-remove").forEach(btn => {
        btn.addEventListener("click", () => {
            groups.remove(filename, btn.dataset.group);
            renderSideGroup(wf);
            _refreshGroupFilter();
            showToast(t("removedFromGroupName", btn.dataset.group), "success");
        });
    });

    // グループに追加
    el.querySelector("#wfm-grp-assign-btn")?.addEventListener("click", () => {
        const g = el.querySelector("#wfm-grp-assign-sel")?.value;
        if (!g) return;
        groups.assign(filename, g);
        renderSideGroup(wf);
        showToast(t("addedToGroupName", g), "success");
    });

    // グループ作成（作成後に現在のWFに追加）
    el.querySelector("#wfm-grp-create-btn")?.addEventListener("click", () => {
        const input = el.querySelector("#wfm-grp-new-input");
        const name = input?.value.trim();
        if (!name) return;
        if (!groups.createGroup(name)) {
            showToast(t("nameAlreadyExists", name), "warning");
            return;
        }
        groups.assign(filename, name);
        input.value = "";
        renderSideGroup(wf);
        _refreshGroupFilter();
        showToast(t("groupCreated", name), "success");
    });

    // グループ名変更
    el.querySelector("#wfm-grp-rename-btn")?.addEventListener("click", () => {
        const oldName = el.querySelector("#wfm-grp-manage-sel")?.value;
        if (!oldName) return;
        if (WF_RESERVED_GROUPS.includes(oldName)) {
            showToast(t("modelsGroupReserved"), "warning");
            return;
        }
        const newName = prompt(`Rename group "${oldName}" to:`, oldName);
        if (!newName || newName === oldName) return;
        if (!groups.renameGroup(oldName, newName)) {
            showToast(t("renameFailed"), "error");
            return;
        }
        if (state.groupFilter === oldName) state.groupFilter = newName;
        renderSideGroup(wf);
        _refreshGroupFilter();
        showToast(t("renamedTo", newName), "success");
    });

    // グループ削除
    el.querySelector("#wfm-grp-delete-btn")?.addEventListener("click", () => {
        const name = el.querySelector("#wfm-grp-manage-sel")?.value;
        if (!name) return;
        if (WF_RESERVED_GROUPS.includes(name)) {
            showToast(t("modelsGroupReserved"), "warning");
            return;
        }
        if (!confirm(`Delete group "${name}"?`)) return;
        groups.deleteGroup(name);
        if (state.groupFilter === name) {
            state.groupFilter = "";
            const filterSel = document.getElementById("wfm-group-filter");
            if (filterSel) filterSel.value = "";
        }
        renderSideGroup(wf);
        _refreshGroupFilter();
        showToast(t("groupDeleted", name), "success");
    });

    _refreshGroupFilter();
}

/** ツールバーのグループフィルタセレクトのみ更新 */
function _refreshGroupFilter() {
    const filterSel = document.getElementById("wfm-group-filter");
    if (!filterSel) return;
    const prevVal = filterSel.value;
    const grpNames = groups.groupNames();
    filterSel.innerHTML = `<option value="">${t("allGroups")}</option>`;
    grpNames.forEach(g => {
        const opt = document.createElement("option");
        opt.value = g;
        opt.textContent = g;
        filterSel.appendChild(opt);
    });
    if (grpNames.includes(prevVal)) filterSel.value = prevVal;
}

// ============================================
// View Settings Panel
// ============================================

function renderViewSettings() {
    const panel = document.getElementById("wfm-badge-settings-panel");
    if (!panel) return;

    const currentView = localStorage.getItem("wfm_default_view") || "thumb";
    const viewOptions = [
        { value: "thumb", label: t("viewThumbnail") },
        { value: "card", label: t("viewCard") },
        { value: "table", label: t("viewTable") },
    ];
    const viewRadios = viewOptions.map((opt) =>
        `<label class="wfm-settings-radio">
            <input type="radio" name="wfm-default-view" value="${opt.value}" ${opt.value === currentView ? "checked" : ""}>
            ${opt.label}
        </label>`
    ).join("");

    panel.innerHTML = `
        <div class="wfm-badge-settings-title">${t("defaultView")}</div>
        <div class="wfm-settings-radio-group">${viewRadios}</div>`;

    panel.querySelectorAll('input[name="wfm-default-view"]').forEach((radio) => {
        radio.addEventListener("change", () => {
            localStorage.setItem("wfm_default_view", radio.value);
            state.viewMode = radio.value;
            document.querySelectorAll(".wfm-view-btn").forEach((b) => {
                b.classList.toggle("active", b.dataset.view === radio.value);
            });
            renderGrid();
        });
    });
}

// ============================================
// Detail Modal
// ============================================

// Helper: save modal meta on blur (auto-save)
async function saveModalMeta(wf) {
    const tagsStr = document.getElementById("wfm-detail-tags")?.value || "";
    const tags = tagsStr.split(",").map((s) => s.trim()).filter(Boolean);
    const memo = document.getElementById("wfm-detail-memo")?.value || "";
    const summary = document.getElementById("wfm-detail-summary")?.value || "";
    const patch = { tags, memo, summary };
    try {
        await saveMetadata(wf.filename, patch);
        const cached = state.workflows.find((w) => w.filename === wf.filename);
        if (cached) Object.assign(cached.metadata, patch);
    } catch (err) {
        console.warn("Metadata save error:", err);
    }
}

function openDetailModal(wf) {
    const meta = wf.metadata;
    const isFav = !!meta.favorite;
    const palette = getBadgePalette();
    const allBadgeLabels = Object.keys(palette).sort();
    const activeBadges = meta.badges || [];
    const badgeCheckboxes = allBadgeLabels.length === 0
        ? `<span style="color:var(--wfm-text-secondary);font-size:12px;">${t("badgeNoneHint")}</span>`
        : allBadgeLabels.map((label) => {
            const color = palette[label] || "";
            const style = color ? ` style="background:${escapeHtml(color)};color:#fff;"` : "";
            const checked = activeBadges.includes(label) ? " checked" : "";
            return `<label class="wfm-badge-check-label">
                <input type="checkbox" class="wfm-badge-checkbox" value="${escapeHtml(label)}"${checked}>
                <span class="wfm-badge wfm-badge-model"${style}>${escapeHtml(label)}</span>
            </label>`;
        }).join("");

    const thumbSrc = wf.thumbnail || "";
    const html = `
        <div class="wfm-compat-row">
            <span id="wfm-detail-format-badge" class="wfm-format-badge"></span>
            <button class="wfm-btn wfm-btn-sm" id="wfm-detail-compat-check" title="${t("compatCheckHint")}">${t("compatCheck")}</button>
            <span id="wfm-detail-compat-result" class="wfm-compat-result"></span>
        </div>
        <div class="wfm-modal-thumb-section">
            ${thumbSrc
                ? `<img src="${escapeHtml(thumbSrc)}" class="wfm-modal-thumb-img" />`
                : `<div class="wfm-modal-thumb-placeholder">${t("noImage")}</div>`
            }
        </div>
        <div class="wfm-modal-two-col">
            <div class="wfm-modal-left">
                <section>
                    <h4>${t("modelsBadges")} <button class="wfm-btn wfm-btn-sm" id="wfm-detail-badge-manage">&#9881; ${t("badgeManage")}</button></h4>
                    <div id="wfm-detail-badge-checkboxes" class="wfm-badge-checkboxes">${badgeCheckboxes}</div>
                    <button class="wfm-btn wfm-btn-sm wfm-btn-primary" id="wfm-detail-badges-save" style="margin-top:6px;">${t("save")}</button>
                </section>
                <section>
                    <h4>${t("tags")} <span style="font-weight:normal;font-size:11px;">${t("tagsHint")}</span></h4>
                    <input type="text" class="wfm-input" id="wfm-detail-tags" value="${escapeHtml(meta.tags || []).join(", ")}" placeholder="${t("tagsPlaceholder")}">
                </section>
                <section>
                    <h4>${t("memo")}</h4>
                    <textarea class="wfm-textarea" id="wfm-detail-memo" rows="4" placeholder="${t("memoPlaceholder")}">${escapeHtml(meta.memo || "")}</textarea>
                </section>
                <div class="wfm-modal-actions">
                    <button class="wfm-btn wfm-btn-sm" id="wfm-detail-set-default">${t("setAsDefault")}</button>
                    <button class="wfm-btn wfm-btn-sm" id="wfm-detail-change-thumb">${t("changeThumbnail")}</button>
                    <input type="file" id="wfm-detail-thumb-file" accept="image/png,image/webp,image/jpeg" style="display:none">
                </div>
            </div>
            <div class="wfm-modal-right">
                <section style="display:flex;flex-direction:column;flex:1;">
                    <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
                        <h4>${t("summary")}</h4>
                        <button class="wfm-btn wfm-btn-sm" id="wfm-detail-summarize" title="${t("summarize")} (Ollama)">${t("summarize")}</button>
                        <button class="wfm-btn wfm-btn-danger wfm-btn-sm" id="wfm-detail-delete" style="margin-left:auto;">${t("delete")}</button>
                    </div>
                    <textarea class="wfm-textarea" id="wfm-detail-summary" style="flex:1;min-height:0;" placeholder="${t("summaryPlaceholder")}">${escapeHtml(meta.summary || "")}</textarea>
                </section>
            </div>
        </div>
    `;

    openModal(wf.filename.replace(".json", ""), html);

    // Favorite button in modal header (add dynamically, remove any existing first)
    const titleEl = document.getElementById("wfm-modal-title");
    if (titleEl) {
        titleEl.parentNode.querySelectorAll(".wfm-fav-btn").forEach((el) => el.remove());
        const favBtn = document.createElement("button");
        favBtn.className = isFav ? "wfm-fav-btn active" : "wfm-fav-btn";
        favBtn.style.cssText = "position:static;font-size:18px;margin-right:8px;";
        favBtn.textContent = isFav ? "\u2605" : "\u2606";
        favBtn.addEventListener("click", async () => {
            const newVal = !wf.metadata.favorite;
            try {
                await saveMetadata(wf.filename, { favorite: newVal });
                wf.metadata.favorite = newVal;
                favBtn.textContent = newVal ? "\u2605" : "\u2606";
                favBtn.classList.toggle("active", newVal);
                renderGrid();
            } catch (err) {
                showToast(t("errorWithMsg", err.message), "error");
            }
        });
        titleEl.parentNode.insertBefore(favBtn, titleEl);

        // Title click to inline rename
        titleEl.style.cursor = "pointer";
        titleEl.title = t("clickToRename");
        const titleInput = document.getElementById("wfm-modal-title-input");
        titleEl.addEventListener("click", () => {
            titleInput.value = titleEl.textContent;
            titleEl.style.display = "none";
            titleInput.style.display = "";
            titleInput.focus();
            titleInput.select();
        });
        const commitRename = async () => {
            const newStem = titleInput.value.trim();
            titleInput.style.display = "none";
            titleEl.style.display = "";
            if (!newStem || !wf) return;
            const oldFilename = wf.filename;
            const oldStem = oldFilename.replace(/\.json$/, "");
            if (newStem === oldStem) return;
            try {
                const result = await renameWorkflow(oldFilename, newStem);
                if (result.error) throw new Error(result.error);
                // Update local cache
                const cached = state.workflows.find((w) => w.filename === oldFilename);
                if (cached) {
                    cached.filename = result.newFilename;
                    if (cached.thumbnail) cached.thumbnail = cached.thumbnail.replace(oldStem, newStem);
                }
                wf.filename = result.newFilename;
                if (wf.thumbnail) wf.thumbnail = wf.thumbnail.replace(oldStem, newStem);
                groups.renameWorkflow(oldFilename, result.newFilename);
                titleEl.textContent = newStem;
                renderGrid();
                showToast(t("renamed"), "success");
            } catch (err) {
                showToast(t("renameError") + ": " + err.message, "error");
            }
        };
        if (titleInput._commitRename) titleInput.removeEventListener("blur", titleInput._commitRename);
        titleInput._commitRename = commitRename;
        titleInput.addEventListener("blur", commitRename);
        titleInput.addEventListener("keydown", (e) => {
            if (e.key === "Enter") { e.preventDefault(); titleInput.blur(); }
            if (e.key === "Escape") {
                titleInput.style.display = "none";
                titleEl.style.display = "";
            }
        });
    }

    // GenerateUI compatibility check (on demand; results kept in memory for this session only)
    const renderCompat = (r) => renderCompatBadges(document.getElementById("wfm-detail-compat-result"), r);
    renderCompat(getCachedCompat(wf.filename));
    getRawWorkflow(wf.filename)
        .then((raw) => setFormatBadge(document.getElementById("wfm-detail-format-badge"), comfyWorkflow.detectFormat(raw, wf.filename)))
        .catch(() => {});
    document.getElementById("wfm-detail-compat-check")?.addEventListener("click", async () => {
        const btn = document.getElementById("wfm-detail-compat-check");
        const el = document.getElementById("wfm-detail-compat-result");
        btn.disabled = true;
        if (el) el.textContent = t("compatChecking");
        try {
            const raw = await getRawWorkflow(wf.filename);
            const r = await checkWorkflowCompat(raw, wf.filename);
            renderCompat(r);
        } catch (err) {
            if (el) el.textContent = t("errorWithMsg", err.message);
        } finally {
            btn.disabled = false;
        }
    });

    // Auto-save tags/memo/summary on blur
    ["wfm-detail-tags", "wfm-detail-memo", "wfm-detail-summary"].forEach((id) => {
        document.getElementById(id)?.addEventListener("blur", () => saveModalMeta(wf));
    });

    // Badge manage button
    document.getElementById("wfm-detail-badge-manage")?.addEventListener("click", () => {
        openBadgeEditModal(() => {
            // Rebuild checkboxes after palette changes
            const palette = getBadgePalette();
            const allLabels = Object.keys(palette).sort();
            const currentBadges = [...document.querySelectorAll(".wfm-badge-checkbox:checked")].map(cb => cb.value);
            const el = document.getElementById("wfm-detail-badge-checkboxes");
            if (!el) return;
            el.innerHTML = allLabels.length === 0
                ? `<span style="color:var(--wfm-text-secondary);font-size:12px;">${t("badgeNoneHint")}</span>`
                : allLabels.map((label) => {
                    const color = palette[label] || "";
                    const style = color ? ` style="background:${escapeHtml(color)};color:#fff;"` : "";
                    const checked = currentBadges.includes(label) ? " checked" : "";
                    return `<label class="wfm-badge-check-label">
                        <input type="checkbox" class="wfm-badge-checkbox" value="${escapeHtml(label)}"${checked}>
                        <span class="wfm-badge wfm-badge-model"${style}>${escapeHtml(label)}</span>
                    </label>`;
                }).join("");
        });
    });

    // Badge save
    document.getElementById("wfm-detail-badges-save")?.addEventListener("click", async () => {
        const badges = [...document.querySelectorAll(".wfm-badge-checkbox:checked")].map(cb => cb.value);
        try {
            await saveMetadata(wf.filename, { badges });
            wf.metadata.badges = badges;
            const cached = state.workflows.find((w) => w.filename === wf.filename);
            if (cached) cached.metadata.badges = badges;
            renderGrid();
            renderModelFilters();
            showToast(t("modelsSaved"), "success");
        } catch (err) {
            showToast(t("saveError") + ": " + err.message, "error");
        }
    });

    // Set as default workflow
    document.getElementById("wfm-detail-set-default")?.addEventListener("click", async () => {
        try {
            const wfData = await getRawWorkflow(wf.filename);
            // Convert to API format if needed for auto-load
            const format = comfyWorkflow.detectFormat(wfData);
            let apiData = wfData;
            if (format === "ui") {
                apiData = await comfyWorkflow.convertUiToApi(wfData);
            }
            // Save to localStorage
            const settings = getSettings();
            settings.defaultWorkflow = wf.filename;
            settings.defaultWorkflowData = apiData;
            localStorage.setItem("wfm_settings", JSON.stringify(settings));
            showToast(t("defaultWorkflowSet", wf.filename), "success");
        } catch (err) {
            showToast(t("error") + ": " + err.message, "error");
        }
    });

    // Change Thumbnail
    const changeThumbBtn = document.getElementById("wfm-detail-change-thumb");
    const thumbFileInput = document.getElementById("wfm-detail-thumb-file");
    if (changeThumbBtn && thumbFileInput) {
        changeThumbBtn.addEventListener("click", () => {
            thumbFileInput.value = "";
            thumbFileInput.click();
        });
        thumbFileInput.addEventListener("change", async () => {
            const file = thumbFileInput.files?.[0];
            if (!file) return;
            changeThumbBtn.disabled = true;
            changeThumbBtn.textContent = t("uploading");
            try {
                const fd = new FormData();
                fd.append("filename", wf.filename);
                fd.append("file", file);
                const res = await fetch("/api/wfm/workflows/change-thumbnail", { method: "POST", body: fd });
                const data = await res.json();
                if (data.error) throw new Error(data.error);
                const newUrl = data.thumbnail + "?t=" + Date.now();
                wf.thumbnail = newUrl;
                const cached = state.workflows.find((w) => w.filename === wf.filename);
                if (cached) cached.thumbnail = newUrl;
                renderGrid();
                sidePanelThumbUpdate(wf);
                // Update modal thumbnail if visible
                const modalThumbImg = document.querySelector(".wfm-modal-thumb-img");
                if (modalThumbImg) modalThumbImg.src = newUrl;
                const modalThumbPlaceholder = document.querySelector(".wfm-modal-thumb-placeholder");
                if (modalThumbPlaceholder) {
                    modalThumbPlaceholder.outerHTML = `<img src="${escapeHtml(newUrl)}" class="wfm-modal-thumb-img" />`;
                }
                showToast(t("thumbnailChanged"), "success");
            } catch (err) {
                showToast(t("thumbnailError") + ": " + err.message, "error");
            } finally {
                changeThumbBtn.disabled = false;
                changeThumbBtn.textContent = t("changeThumbnail");
                thumbFileInput.value = "";
            }
        });
    }

    // Delete button
    document.getElementById("wfm-detail-delete").addEventListener("click", async () => {
        if (!confirm(t("deleteConfirm", wf.filename))) return;

        try {
            await deleteWorkflow(wf.filename);
            showToast(t("deleted"), "success");
            closeModal();
            if (state.selectedWf?.filename === wf.filename) {
                closeSidePanel();
            }
            await loadWorkflows();
        } catch (err) {
            showToast(t("deleteError") + ": " + err.message, "error");
        }
    });

    // Summarize button (Ollama)
    document.getElementById("wfm-detail-summarize")?.addEventListener("click", async () => {
        const btn = document.getElementById("wfm-detail-summarize");
        btn.disabled = true;
        btn.textContent = t("summarizing");
        try {
            const wfJson = await getRawWorkflow(wf.filename);
            const sourceText = await _buildSummarySourceText(wfJson, wf.filename);
            const promptText = getSummaryPrompt() + sourceText;
            const aiCfg = readJsonStorage("wfm_prompt_ai_settings", {});
            if (aiCfg.backend && aiCfg.backend !== "ollama") {
                throw new Error(t("summarizeOllamaOnly"));
            }
            const chatRes = await fetch("/api/wfm/ollama/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    url: aiCfg.backendUrl || undefined,
                    model: aiCfg.model || undefined,
                    messages: [{ role: "user", content: promptText }],
                }),
            });
            const chatData = await chatRes.json();
            if (chatData.error) throw new Error(chatData.error);
            const summary = chatData.message?.content || chatData.content || chatData.response || "";
            document.getElementById("wfm-detail-summary").value = summary;
            await saveModalMeta(wf);
            showToast(t("summaryGenerated"), "success");
        } catch (err) {
            showToast(t("summarizeError") + ": " + err.message, "error");
        } finally {
            btn.disabled = false;
            btn.textContent = t("summarize");
        }
    });
}

// ============================================
// Load & Initialize
// ============================================

async function loadWorkflows() {
    try {
        state.workflows = await fetchWorkflows();

        // Clean up stale group entries (deleted workflows)
        const validFiles = new Set(state.workflows.map(w => w.filename));
        let groupsDirty = false;
        for (const g of Object.keys(groups.data)) {
            const before = groups.data[g].length;
            groups.data[g] = groups.data[g].filter(fn => validFiles.has(fn));
            if (groups.data[g].length !== before) groupsDirty = true;
        }
        if (groupsDirty) groups.save();

        renderModelFilters();
        renderGrid();
    } catch (err) {
        console.error("Failed to load workflows:", err);
        const grid = document.getElementById("wfm-workflow-grid");
        if (grid) {
            grid.innerHTML =
                '<p class="wfm-placeholder">Failed to load workflows. Check console for details.</p>';
        }
    }
}

export function initWorkflowTab() {
    // Import input (inside label, no separate button needed)
    const importInput = document.getElementById("wfm-import-input");
    if (importInput) {
        importInput.addEventListener("change", async (e) => {
            const files = Array.from(e.target.files);
            if (!files.length) return;

            try {
                const data = await importFiles(files);
                const ok =
                    data.results?.filter((r) => r.status === "success").length ?? 0;
                const ng = data.results?.filter((r) => r.status === "error") ?? [];
                let msg = `${ok} file(s) imported`;
                if (ng.length)
                    msg +=
                        "\nFailed:\n" +
                        ng.map((r) => `${r.name}: ${r.message}`).join("\n");
                showToast(msg, ng.length ? "error" : "success");
                await loadWorkflows();
            } catch (err) {
                showToast(t("importErrorMsg", err.message), "error");
            }
            e.target.value = "";
        });
    }

    // View mode buttons - set initial active state from saved preference
    document.querySelectorAll(".wfm-view-btn").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.view === state.viewMode);
        btn.addEventListener("click", () => {
            document.querySelectorAll(".wfm-view-btn").forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");
            state.viewMode = btn.dataset.view;
            localStorage.setItem("wfm_default_view", state.viewMode);
            renderGrid();
        });
    });

    // Search input
    const searchInput = document.getElementById("wfm-search");
    if (searchInput) {
        searchInput.addEventListener("input", () => {
            state.searchText = searchInput.value;
            state.currentPage = 0;
            renderGrid();
        });
    }
    setupSearchClearBtn("wfm-search", "wfm-search-clear-btn", () => {
        state.searchText = "";
        state.currentPage = 0;
        renderGrid();
    });

    // Drag & drop on workflow grid
    const grid = document.getElementById("wfm-workflow-grid");
    if (grid) {
        grid.addEventListener("dragover", (e) => e.preventDefault());
        grid.addEventListener("drop", async (e) => {
            e.preventDefault();
            const files = Array.from(e.dataTransfer?.files || []).filter(
                (f) => f.name.endsWith(".json") || f.name.endsWith(".png")
            );
            if (!files.length) return;

            try {
                const data = await importFiles(files);
                const ok =
                    data.results?.filter((r) => r.status === "success").length ?? 0;
                showToast(t("importedViaDrop", ok), "success");
                await loadWorkflows();
            } catch (err) {
                showToast(t("importErrorMsg", err.message), "error");
            }
        });
    }

    // Side panel: tab switching
    document.querySelectorAll(".wfm-side-tab-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            document.querySelectorAll(".wfm-side-tab-btn").forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");
            const tabId = btn.dataset.sideTab;
            document.querySelectorAll(".wfm-side-tab-content").forEach((c) => {
                c.classList.remove("active");
                c.style.display = "none";
            });
            const target = document.getElementById("wfm-side-tab-" + tabId);
            if (target) {
                target.classList.add("active");
                target.style.display = "flex";
            }
        });
    });

    // Side panel: JSON copy button
    document.getElementById("wfm-json-copy-btn")?.addEventListener("click", () => {
        const el = document.getElementById("wfm-json-content");
        const content = el?.dataset.rawJson || el?.textContent || "";
        const copyBtn = document.getElementById("wfm-json-copy-btn");
        navigator.clipboard.writeText(content).then(() => {
            if (copyBtn) {
                copyBtn.textContent = t("copied");
                setTimeout(() => { copyBtn.textContent = t("copy"); }, 1500);
            }
        }).catch(() => {});
    });

    // Group management
    groups.load();
    _refreshGroupFilter();

    // Toolbar: group filter dropdown
    document.getElementById("wfm-group-filter")?.addEventListener("change", (e) => {
        state.groupFilter = e.target.value;
        state.currentPage = 0;
        renderGrid();
    });

    // Toolbar: sort dropdown
    const sortSel = document.getElementById("wfm-sort");
    if (sortSel) sortSel.value = state.sortBy;
    sortSel?.addEventListener("change", (e) => {
        state.sortBy = e.target.value;
        localStorage.setItem("wfm_workflow_sort", state.sortBy);
        state.currentPage = 0;
        renderGrid();
    });

    // Toolbar: Load in GenerateUI button
    document.getElementById("wfm-list-load-btn")?.addEventListener("click", async () => {
        if (!state.selectedWf) return;
        try {
            const wfData = await getRawWorkflow(state.selectedWf.filename);
            const loaded = await loadWorkflowIntoEditor(wfData, state.selectedWf.filename);
            if (loaded === false) return;
            document.querySelector('.wfm-tab[data-tab="generate"]')?.click();
        } catch (err) {
            showToast(t("loadError") + ": " + err.message, "error");
        }
    });

    // Toolbar: Load in Video button (MiniMax H3 / LTX-2.5 / Wan2.2対応。非対応ワークフローはloadWorkflowIntoVideoEditor内でエラートースト表示済み)
    document.getElementById("wfm-list-load-video-btn")?.addEventListener("click", async () => {
        if (!state.selectedWf) return;
        try {
            const wfData = await getRawWorkflow(state.selectedWf.filename);
            const loaded = await loadWorkflowIntoVideoEditor(wfData, state.selectedWf.filename);
            if (loaded === false) return;
            document.querySelector('.wfm-tab[data-tab="video"]')?.click();
        } catch (err) {
            showToast(t("loadError") + ": " + err.message, "error");
        }
    });

    // Toolbar: Send to Canvas button
    document.getElementById("wfm-list-open-comfyui-btn")?.addEventListener("click", async () => {
        if (!state.selectedWf) return;
        try {
            const wfData = await getRawWorkflow(state.selectedWf.filename);
            sendToCanvas(wfData, state.selectedWf.filename);
        } catch (err) {
            showToast(t("loadError") + ": " + err.message, "error");
        }
    });

    // Toolbar: Refresh button
    document.getElementById("wfm-refresh-btn")?.addEventListener("click", async () => {
        await loadWorkflows();
        showToast(t("refreshed"), "success");
    });

    // Toolbar: ⚙ settings button (view settings panel)
    const badgeSettingsBtn = document.getElementById("wfm-badge-settings-btn");
    const badgeSettingsPanel = document.getElementById("wfm-badge-settings-panel");
    if (badgeSettingsBtn && badgeSettingsPanel) {
        badgeSettingsBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            const isOpen = badgeSettingsPanel.style.display !== "none";
            if (isOpen) {
                badgeSettingsPanel.style.display = "none";
                return;
            }
            renderViewSettings();
            badgeSettingsPanel.style.display = "";
            // The button may be at the left edge when the toolbar wraps: keep the panel on screen
            badgeSettingsPanel.style.right = "0px";
            const left = badgeSettingsPanel.getBoundingClientRect().left;
            if (left < 8) badgeSettingsPanel.style.right = `${left - 8}px`;
        });
        document.addEventListener("click", (e) => {
            if (!badgeSettingsPanel.contains(e.target) && e.target !== badgeSettingsBtn) {
                badgeSettingsPanel.style.display = "none";
            }
        });
    }

    // Toolbar: ⚙ Badge button
    document.getElementById("wfm-badge-btn")?.addEventListener("click", () => {
        openBadgeEditModal(() => renderGrid());
    });

    // Toolbar: BC (batch clear) button
    document.getElementById("wfm-wf-batch-clear-btn")?.addEventListener("click", () => {
        clearBatch();
    });

    // Toolbar: Clear filters button
    const wfClearBtn = document.getElementById("wfm-wf-clear-filters-btn");
    if (wfClearBtn) {
        wfClearBtn.textContent = t("clearFilters");
        wfClearBtn.addEventListener("click", () => {
            state.activeBadge = "ALL";
            state.showBatchOnly = false;
            state.searchText = "";
            state.groupFilter = "";
            state.currentPage = 0;
            const searchInput = document.getElementById("wfm-search");
            if (searchInput) searchInput.value = "";
            const groupFilter = document.getElementById("wfm-group-filter");
            if (groupFilter) groupFilter.value = "";
            renderModelFilters();
            renderGrid();
        });
    }

    // Initial load
    loadWorkflows();
}
