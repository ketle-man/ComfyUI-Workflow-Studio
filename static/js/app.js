/**
 * Workflow Studio - SPA Shell
 * Tab switching and initialization
 */

import { initI18n, t } from "./i18n.js";
import { getSettings } from "./util.js";

// Initialize i18n before anything else
initI18n();

// ============================================
// Toast Notification
// ============================================

let toastTimer = null;

export function showToast(message, type = "info", duration = 3000) {
    const toast = document.getElementById("wfm-toast");
    if (!toast) return;

    clearTimeout(toastTimer);
    toast.textContent = message;
    toast.className = "wfm-toast";
    if (type === "success" || type === "error") {
        toast.classList.add(type);
    }
    toast.style.display = "block";
    toast.style.opacity = "1";

    toastTimer = setTimeout(() => {
        toast.style.opacity = "0";
        setTimeout(() => {
            toast.style.display = "none";
        }, 300);
    }, duration);
}

// ============================================
// Modal
// ============================================

export function openModal(title, contentHtml) {
    const overlay = document.getElementById("wfm-modal-overlay");
    let titleEl = document.getElementById("wfm-modal-title");
    const bodyEl = document.getElementById("wfm-modal-body");
    const titleInput = document.getElementById("wfm-modal-title-input");

    if (!overlay || !titleEl || !bodyEl) return;

    // This modal shell is shared by every caller (Workflow/Models/Nodes detail
    // modals, Lab's keyframe editor, etc.). Some callers (e.g. workflow-tab.js's
    // openDetailModal) inject extra header chrome after calling openModal() — a
    // favorite star button, and a click-to-rename listener + tooltip/cursor on the
    // title — but nothing ever tore that down again. The next caller to reuse this
    // same DOM inherited it as stale leftovers: a Lab cell modal could show a
    // favorite star wired to the PREVIOUS caller's workflow object, and clicking it
    // silently toggled that unrelated workflow's favorite state. Clean slate every
    // time, before any caller-specific chrome is added back on top.
    titleEl.parentElement?.querySelectorAll(".wfm-fav-btn").forEach((el) => el.remove());
    const freshTitleEl = titleEl.cloneNode(false); // drops any addEventListener from a prior caller
    freshTitleEl.removeAttribute("title");
    freshTitleEl.removeAttribute("style"); // also clears any leftover display:none from an interrupted rename
    titleEl.replaceWith(freshTitleEl);
    titleEl = freshTitleEl;
    if (titleInput) {
        titleInput.style.display = "none";
        titleInput.value = "";
    }

    titleEl.textContent = title;
    bodyEl.innerHTML = contentHtml;
    overlay.style.display = "flex";
}

export function closeModal() {
    const overlay = document.getElementById("wfm-modal-overlay");
    if (overlay) {
        overlay.style.display = "none";
    }
}

// ============================================
// Tab Switching
// ============================================

function initTabs() {
    const tabs = document.querySelectorAll(".wfm-tab");
    const contents = document.querySelectorAll(".wfm-tab-content");

    tabs.forEach((tab) => {
        tab.addEventListener("click", () => {
            const targetId = tab.dataset.tab;

            // Update tab buttons
            tabs.forEach((tb) => tb.classList.remove("active"));
            tab.classList.add("active");

            // Update tab contents
            contents.forEach((c) => c.classList.remove("active"));
            const target = document.getElementById(`wfm-tab-${targetId}`);
            if (target) {
                target.classList.add("active");
            }
            tab.scrollIntoView({ block: "nearest", inline: "nearest" });
        });
    });
    initTabsOverflow(tabs);
}

// Narrow window: the tab row scrolls sideways. Fade the side that has more tabs and let the wheel scroll it.
function initTabsOverflow(tabs) {
    const row = document.querySelector(".wfm-tabs");
    if (!row) return;
    const update = () => {
        const rest = row.scrollWidth - row.clientWidth;
        row.classList.toggle("wfm-more-start", rest > 1 && row.scrollLeft > 1);
        row.classList.toggle("wfm-more-end", rest > 1 && row.scrollLeft < rest - 1);
    };
    row.addEventListener("scroll", update, { passive: true });
    row.addEventListener("wheel", (e) => {
        if (e.ctrlKey || row.scrollWidth - row.clientWidth <= 1 || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
        e.preventDefault();
        row.scrollLeft += e.deltaMode === 1 ? e.deltaY * 30 : e.deltaY;
    }, { passive: false });
    // The labels change width with the language and theme, and the Game tab appears later
    const observer = new ResizeObserver(update);
    observer.observe(row);
    tabs.forEach((tab) => observer.observe(tab));
}

// ============================================
// Apply i18n to static HTML elements
// ============================================

function applyI18nToHtml() {
    // Tab labels
    const tabMap = { workflow: "tabWorkflow", nodes: "tabNodes", models: "tabModels", generate: "tabGenerate", controlnet: "tabControlNet", prompt: "tabPrompt", gallery: "tabGallery", "image-edit": "tabImageEdit", video: "tabVideo", settings: "tabSettings", help: "tabHelp", ai: "tabAi", tagger: "tabTagger", tagspace: "tabTagSpace", game: "tabGame" };
    document.querySelectorAll(".wfm-tab").forEach((tab) => {
        const key = tabMap[tab.dataset.tab];
        if (key) tab.textContent = t(key);
    });

    // Toolbar elements
    const searchInput = document.getElementById("wfm-search");
    if (searchInput) searchInput.placeholder = t("searchPlaceholder");

    const groupFilter = document.getElementById("wfm-group-filter");
    if (groupFilter) {
        const firstOpt = groupFilter.querySelector("option[value='']");
        if (firstOpt) firstOpt.textContent = t("allGroups");
    }

    const listLoadBtn = document.getElementById("wfm-list-load-btn");
    if (listLoadBtn) {
        listLoadBtn.textContent = t("loadInGenerate");
        if (listLoadBtn.disabled) listLoadBtn.title = t("selectCardFirst");
    }

    const listLoadVideoBtn = document.getElementById("wfm-list-load-video-btn");
    if (listLoadVideoBtn) {
        listLoadVideoBtn.textContent = t("loadInVideo");
        if (listLoadVideoBtn.disabled) listLoadVideoBtn.title = t("selectCardFirst");
    }

    const listOpenComfyBtn = document.getElementById("wfm-list-open-comfyui-btn");
    if (listOpenComfyBtn) {
        listOpenComfyBtn.textContent = t("sendToCanvas");
        if (listOpenComfyBtn.disabled) listOpenComfyBtn.title = t("selectCardFirst");
    }

    const refreshBtn = document.getElementById("wfm-refresh-btn");
    if (refreshBtn) refreshBtn.textContent = t("refresh");

    const reanalyzeBtn = document.getElementById("wfm-reanalyze-btn");
    if (reanalyzeBtn) reanalyzeBtn.textContent = t("reanalyzeAll");

    // Import label
    const importLabel = document.querySelector("#wfm-import-input")?.closest("label");
    if (importLabel) {
        const input = importLabel.querySelector("input");
        importLabel.textContent = t("import");
        if (input) importLabel.appendChild(input);
    }

    // Side panel
    const sidePanelTabs = document.querySelectorAll(".wfm-side-tab-btn");
    sidePanelTabs.forEach((btn) => {
        if (btn.dataset.sideTab === "thumb") btn.textContent = t("viewThumbnail");
        if (btn.dataset.sideTab === "json") btn.textContent = "JSON";
        if (btn.dataset.sideTab === "group") btn.textContent = t("groupsLabel");
    });

    const copyBtn = document.getElementById("wfm-json-copy-btn");
    if (copyBtn) copyBtn.textContent = t("copy");

    // Nodes tab
    const nodesSubBtns = document.querySelectorAll(".wfm-nodes-subview-btn");
    nodesSubBtns.forEach(btn => {
        if (btn.dataset.subview === "browser") btn.textContent = t("nodesAllNodes");
        if (btn.dataset.subview === "sets") btn.textContent = t("nodesNodeSets");
    });
    const nodesSearch = document.getElementById("wfm-nodes-search");
    if (nodesSearch) nodesSearch.placeholder = t("nodesSearchPlaceholder");
    const nodesRefreshBtn = document.getElementById("wfm-nodes-refresh-btn");
    if (nodesRefreshBtn) nodesRefreshBtn.textContent = t("nodesRefresh");
    const nodeSetCreateBtn = document.getElementById("wfm-node-set-create-btn");
    if (nodeSetCreateBtn) nodeSetCreateBtn.textContent = t("nodesCreateSet");
    const nodesSideTabBtns = document.querySelectorAll(".wfm-nodes-side-tab-btn");
    nodesSideTabBtns.forEach(btn => {
        if (btn.dataset.sideTab === "details") btn.textContent = t("nodesDetails");
        if (btn.dataset.sideTab === "io") btn.textContent = t("nodesIoSpec");
        if (btn.dataset.sideTab === "nodegroup") btn.textContent = t("nodesGroups");
    });
    const nodesPlaceholder = document.getElementById("wfm-nodes-placeholder");
    if (nodesPlaceholder) nodesPlaceholder.textContent = t("nodesClickToLoad");

    // Models tab
    const modelsTypeBtns = document.querySelectorAll(".wfm-models-type-btn");
    modelsTypeBtns.forEach(btn => {
        const key = "models" + btn.dataset.modelType.charAt(0).toUpperCase() + btn.dataset.modelType.slice(1);
        const label = t(key);
        if (label && label !== key) btn.textContent = label;
    });
    const modelsSearch = document.getElementById("wfm-models-search");
    if (modelsSearch) modelsSearch.placeholder = t("modelsSearchPlaceholder");
    const modelsRefreshBtn = document.getElementById("wfm-models-refresh-btn");
    if (modelsRefreshBtn) modelsRefreshBtn.textContent = t("modelsRefresh");
    const modelsPlaceholder = document.getElementById("wfm-models-placeholder");
    if (modelsPlaceholder) modelsPlaceholder.textContent = t("modelsClickToLoad");
    const modelsTagFilter = document.getElementById("wfm-models-tag-filter");
    if (modelsTagFilter) {
        const firstOpt = modelsTagFilter.querySelector("option[value='']");
        if (firstOpt) firstOpt.textContent = t("modelsAllTags");
    }
    const modelsSideTabBtns = document.querySelectorAll(".wfm-models-side-tab-btn");
    modelsSideTabBtns.forEach(btn => {
        if (btn.dataset.sideTab === "info") btn.textContent = t("modelsSideInfo");
        if (btn.dataset.sideTab === "group") btn.textContent = t("modelsSideGroup");
        if (btn.dataset.sideTab === "civitai") btn.textContent = t("modelsSideCivitai");
    });

    // Gallery tab
    const gallerySideTabBtns = document.querySelectorAll(".wfm-gallery-detail-tab-btn");
    gallerySideTabBtns.forEach(btn => {
        if (btn.dataset.detailTab === "info") btn.textContent = t("modelsSideInfo");
        if (btn.dataset.detailTab === "meta") btn.textContent = t("gallerySideMetadata");
        if (btn.dataset.detailTab === "group") btn.textContent = t("modelsSideGroup");
        if (btn.dataset.detailTab === "prompt") btn.textContent = t("gallerySidePrompt");
    });
    const galleryBulkDeselect = document.getElementById("wfm-gallery-bulk-deselect");
    if (galleryBulkDeselect) galleryBulkDeselect.textContent = t("galleryBulkDeselectAll");
    const galleryBulkSelectAll = document.getElementById("wfm-gallery-bulk-select-all");
    if (galleryBulkSelectAll) galleryBulkSelectAll.textContent = t("galleryBulkSelectAll");
    const galleryBulkGroupSelect = document.getElementById("wfm-gallery-bulk-group-select");
    if (galleryBulkGroupSelect) {
        const opt = galleryBulkGroupSelect.querySelector("option[value='']");
        if (opt) opt.textContent = t("galleryBulkAddToGroup");
    }
    const galleryBulkGroupAdd = document.getElementById("wfm-gallery-bulk-group-add");
    if (galleryBulkGroupAdd) galleryBulkGroupAdd.textContent = t("galleryBulkAdd");
    const galleryBulkGroupRemove = document.getElementById("wfm-gallery-bulk-group-remove");
    if (galleryBulkGroupRemove) galleryBulkGroupRemove.textContent = t("galleryBulkGroupRemove");
    const galleryBulkFav = document.getElementById("wfm-gallery-bulk-fav");
    if (galleryBulkFav) galleryBulkFav.textContent = t("galleryBulkFavAll");
    const galleryBulkUnfav = document.getElementById("wfm-gallery-bulk-unfav");
    if (galleryBulkUnfav) galleryBulkUnfav.textContent = t("galleryBulkUnfavAll");
    const galleryBulkMove = document.getElementById("wfm-gallery-bulk-move");
    if (galleryBulkMove) galleryBulkMove.textContent = t("galleryBulkMoveTo");
    const galleryBulkExport = document.getElementById("wfm-gallery-bulk-export");
    if (galleryBulkExport) galleryBulkExport.textContent = t("galleryBulkExport");
    const galleryBulkPsd = document.getElementById("wfm-gallery-bulk-psd");
    if (galleryBulkPsd) galleryBulkPsd.textContent = t("galleryBulkPsd");
    const galleryBulkEditLayers = document.getElementById("wfm-gallery-bulk-edit-layers");
    if (galleryBulkEditLayers) galleryBulkEditLayers.textContent = t("galleryBulkEditLayers");
    const galleryBulkConvert = document.getElementById("wfm-gallery-bulk-convert");
    if (galleryBulkConvert) galleryBulkConvert.textContent = t("galleryBulkConvert");
    const galleryBulkDelete = document.getElementById("wfm-gallery-bulk-delete");
    if (galleryBulkDelete) galleryBulkDelete.textContent = t("galleryBulkDelete");
    const galleryOpenTaggerBtn = document.getElementById("wfm-gallery-open-tagger-btn");
    if (galleryOpenTaggerBtn) galleryOpenTaggerBtn.textContent = t("tabTagger");

    // Gallery サブタブ (Output / ImagePrompt / Style_Catalog)
    const galleryOutputSubtab = document.getElementById("wfm-gallery-subtab-output");
    if (galleryOutputSubtab) galleryOutputSubtab.textContent = t("galleryTabOutput");
    const galleryImagePromptSubtab = document.getElementById("wfm-gallery-subtab-imageprompt");
    if (galleryImagePromptSubtab) galleryImagePromptSubtab.textContent = t("galleryTabImagePrompt");
    const galleryStyleCatalogSubtab = document.getElementById("wfm-gallery-subtab-styleCatalog");
    if (galleryStyleCatalogSubtab) galleryStyleCatalogSubtab.textContent = t("galleryTabStyleCatalog");
    const galleryMetadataSubtab = document.getElementById("wfm-gallery-subtab-metadata");
    if (galleryMetadataSubtab) galleryMetadataSubtab.textContent = t("galleryTabMetadata");

    // ImagePrompt ギャラリーパネル
    const imagePromptSearch = document.getElementById("wfm-imageprompt-search");
    if (imagePromptSearch) imagePromptSearch.placeholder = t("gallerySearchPlaceholder");
    const imagePromptRefreshBtn = document.getElementById("wfm-imageprompt-refresh-btn");
    if (imagePromptRefreshBtn) imagePromptRefreshBtn.textContent = t("refresh");
    const imagePromptTreeTitle = document.getElementById("wfm-imageprompt-tree-title");
    if (imagePromptTreeTitle) imagePromptTreeTitle.textContent = t("galleryFolders");
    const imagePromptListPlaceholder = document.getElementById("wfm-imageprompt-list-placeholder");
    if (imagePromptListPlaceholder) imagePromptListPlaceholder.textContent = t("gallerySelectFolder");
    const imagePromptNoSelection = document.getElementById("wfm-imageprompt-no-selection");
    if (imagePromptNoSelection) imagePromptNoSelection.textContent = t("galleryNoSelection");
    const imagePromptSelectedPromptTitle = document.getElementById("wfm-imageprompt-selected-prompt-title");
    if (imagePromptSelectedPromptTitle) imagePromptSelectedPromptTitle.textContent = t("imagePromptSelectedPrompt");
    const imagePromptSelectedPrompt = document.getElementById("wfm-imageprompt-selected-prompt");
    if (imagePromptSelectedPrompt) imagePromptSelectedPrompt.placeholder = t("imagePromptNoPrompt");
    const imagePromptSavePromptBtn = document.getElementById("wfm-imageprompt-save-prompt-btn");
    if (imagePromptSavePromptBtn) imagePromptSavePromptBtn.textContent = t("save");
    const imagePromptAddBtn = document.getElementById("wfm-imageprompt-add-btn");
    if (imagePromptAddBtn) imagePromptAddBtn.textContent = t("imagePromptAddBtn");
    const imagePromptChipsTitle = document.getElementById("wfm-imageprompt-chips-title");
    if (imagePromptChipsTitle) imagePromptChipsTitle.textContent = t("imagePromptChipsTitle");
    const imagePromptClearBtn = document.getElementById("wfm-imageprompt-clear-btn");
    if (imagePromptClearBtn) imagePromptClearBtn.textContent = t("imagePromptClearBtn");
    const imagePromptFinalPromptTitle = document.getElementById("wfm-imageprompt-final-prompt-title");
    if (imagePromptFinalPromptTitle) imagePromptFinalPromptTitle.textContent = t("imagePromptFinalPromptTitle");
    const imagePromptCopyBtn = document.getElementById("wfm-imageprompt-copy-btn");
    if (imagePromptCopyBtn) imagePromptCopyBtn.textContent = t("copy");

    // Style_Catalog ギャラリーパネル
    const scSearch = document.getElementById("wfm-stylecatalog-search");
    if (scSearch) scSearch.placeholder = t("stylecatalogSearchPlaceholder");
    const scRefreshBtn = document.getElementById("wfm-stylecatalog-refresh-btn");
    if (scRefreshBtn) scRefreshBtn.textContent = t("refresh");
    const scTreeTitle = document.getElementById("wfm-stylecatalog-tree-title");
    if (scTreeTitle) scTreeTitle.textContent = t("galleryFolders");
    const scListPlaceholder = document.getElementById("wfm-stylecatalog-list-placeholder");
    if (scListPlaceholder) scListPlaceholder.textContent = t("gallerySelectFolder");
    const scNoSelection = document.getElementById("wfm-stylecatalog-no-selection");
    if (scNoSelection) scNoSelection.textContent = t("galleryNoSelection");
    const scPositiveTitle = document.getElementById("wfm-stylecatalog-positive-title");
    if (scPositiveTitle) scPositiveTitle.textContent = t("stylecatalogPositive");
    const scCopyPositiveBtn = document.getElementById("wfm-stylecatalog-copy-positive-btn");
    if (scCopyPositiveBtn) scCopyPositiveBtn.textContent = t("copy");
    const scNegativeTitle = document.getElementById("wfm-stylecatalog-negative-title");
    if (scNegativeTitle) scNegativeTitle.textContent = t("stylecatalogNegative");
    const scCopyNegativeBtn = document.getElementById("wfm-stylecatalog-copy-negative-btn");
    if (scCopyNegativeBtn) scCopyNegativeBtn.textContent = t("copy");
    const scSelectStyleBtn = document.getElementById("wfm-stylecatalog-select-style-btn");
    if (scSelectStyleBtn) scSelectStyleBtn.textContent = t("stylecatalogSelectStyleBtn");
    const scLoadGenuiBtn = document.getElementById("wfm-stylecatalog-load-genui-btn");
    if (scLoadGenuiBtn) scLoadGenuiBtn.textContent = t("stylecatalogLoadGenuiBtn");
    const scOpenMetadataBtn = document.getElementById("wfm-stylecatalog-open-metadata-btn");
    if (scOpenMetadataBtn) scOpenMetadataBtn.textContent = t("stylecatalogOpenMetadataBtn");

    // Prompt tab
    const assistantHeader = document.querySelector(".wfm-prompt-split-left .wfm-prompt-split-header");
    if (assistantHeader) assistantHeader.textContent = t("assistantSubtab");
    const presetsHeader = document.querySelector(".wfm-prompt-split-right .wfm-prompt-split-header");
    if (presetsHeader) presetsHeader.textContent = t("presetsSubtab");
    const ollamaSettingsBtn = document.getElementById("wfm-ollama-settings-btn");
    if (ollamaSettingsBtn) ollamaSettingsBtn.title = t("settings");
    const ollamaAttachBtn = document.getElementById("wfm-ollama-attach-btn");
    if (ollamaAttachBtn) ollamaAttachBtn.textContent = t("attachImage");
    const ollamaClearBtn = document.getElementById("wfm-ollama-clear-btn");
    if (ollamaClearBtn) ollamaClearBtn.textContent = t("clearChat");
    const ollamaSendBtn = document.getElementById("wfm-ollama-send-btn");
    if (ollamaSendBtn) ollamaSendBtn.textContent = t("send");
    const ja2enBtn = document.getElementById("wfm-ollama-ja2en-btn");
    if (ja2enBtn) ja2enBtn.textContent = t("ja2en");
    const en2jaBtn = document.getElementById("wfm-ollama-en2ja-btn");
    if (en2jaBtn) en2jaBtn.textContent = t("en2ja");
    const presetApplyBtn = document.getElementById("wfm-preset-apply-btn");
    if (presetApplyBtn) presetApplyBtn.textContent = t("applyPreset");
    const presetSaveBtn = document.getElementById("wfm-preset-save-btn");
    if (presetSaveBtn) presetSaveBtn.textContent = t("savePreset");
    const presetCopyPosBtn = document.getElementById("wfm-preset-copy-pos-btn");
    if (presetCopyPosBtn) presetCopyPosBtn.textContent = t("copyPositivePrompt");
    const presetCopyNegBtn = document.getElementById("wfm-preset-copy-neg-btn");
    if (presetCopyNegBtn) presetCopyNegBtn.textContent = t("copyNegativePrompt");

    // AI tab
    document.querySelectorAll(".wfm-ai-subtab-btn").forEach(btn => {
        if (btn.dataset.aiSubtab === "translate") btn.textContent = t("aiSubTabTranslate");
        if (btn.dataset.aiSubtab === "vlm") btn.textContent = t("aiSubTabVlm");
        if (btn.dataset.aiSubtab === "ai-settings") btn.textContent = t("aiSubTabSettings");
    });
    const aiLangMap = { ja: "aiLangJa", en: "aiLangEn", zh: "aiLangZh", free: "aiLangFree" };
    [document.getElementById("wfm-ai-src-lang"), document.getElementById("wfm-ai-dst-lang")].forEach(sel => {
        if (!sel) return;
        sel.querySelectorAll("option").forEach(opt => {
            const key = aiLangMap[opt.value];
            if (key) opt.textContent = t(key);
        });
    });
    const aiTransInput = document.getElementById("wfm-ai-trans-input");
    if (aiTransInput) aiTransInput.placeholder = t("aiTransInputPlaceholder");
    const aiTransOutput = document.getElementById("wfm-ai-trans-output");
    if (aiTransOutput) aiTransOutput.placeholder = t("aiTransOutputPlaceholder");
    const aiTransBtn = document.getElementById("wfm-ai-trans-btn");
    if (aiTransBtn) aiTransBtn.textContent = t("aiTranslateBtn");
    const aiTransCopyBtn = document.getElementById("wfm-ai-trans-copy-btn");
    if (aiTransCopyBtn) aiTransCopyBtn.textContent = t("aiCopyBtn");
    const aiVlmLabel = document.getElementById("wfm-ai-vlm-label");
    if (aiVlmLabel) aiVlmLabel.textContent = t("aiVlmDropLabel");
    const aiVlmTask = document.getElementById("wfm-ai-vlm-task");
    if (aiVlmTask) {
        aiVlmTask.querySelectorAll("option").forEach(opt => {
            if (opt.value === "describe") opt.textContent = t("aiVlmDescribe");
            if (opt.value === "prompt") opt.textContent = t("aiVlmPromptCreate");
            if (opt.value === "ocr") opt.textContent = t("aiVlmOcr");
            if (opt.value === "tags") opt.textContent = t("aiVlmTagsCreate");
            if (opt.value === "wildcard") opt.textContent = t("aiVlmWildcardCreate");
        });
    }
    const aiVlmRunBtn = document.getElementById("wfm-ai-vlm-run");
    if (aiVlmRunBtn) aiVlmRunBtn.textContent = t("aiVlmRunBtn");
    const aiVlmResult = document.getElementById("wfm-ai-vlm-result");
    if (aiVlmResult) aiVlmResult.placeholder = t("aiVlmResultPlaceholder");
    const aiVlmCopyBtn = document.getElementById("wfm-ai-vlm-copy");
    if (aiVlmCopyBtn) aiVlmCopyBtn.textContent = t("aiCopyBtn");
    const aiVlmToTrans = document.getElementById("wfm-ai-vlm-to-trans");
    if (aiVlmToTrans) aiVlmToTrans.textContent = t("aiVlmToTranslation");
    const aiVlmToChat = document.getElementById("wfm-ai-vlm-to-chat");
    if (aiVlmToChat) aiVlmToChat.textContent = t("aiVlmToChat");
    const aiOcrModelLabel = document.getElementById("wfm-ai-ocr-model-label");
    if (aiOcrModelLabel) aiOcrModelLabel.textContent = t("aiOcrModelLabel");
    const aiOcrBoxesLabel = document.getElementById("wfm-ai-ocr-boxes-label");
    if (aiOcrBoxesLabel) aiOcrBoxesLabel.textContent = t("aiOcrShowBoxes");
    const aiOcrRefresh = document.getElementById("wfm-ai-ocr-refresh");
    if (aiOcrRefresh) aiOcrRefresh.title = t("aiOcrRefresh");
    document.querySelectorAll(".wfm-ai-pane-collapse-btn").forEach((b) => { b.title = t("aiPaneCollapse"); });
    const aiBackendTitle = document.getElementById("wfm-ai-settings-backend-title");
    if (aiBackendTitle) aiBackendTitle.textContent = t("aiSettingsBackend");
    const aiConnTitle = document.getElementById("wfm-ai-settings-conn-title");
    if (aiConnTitle) aiConnTitle.textContent = t("aiSettingsConnection");
    const aiTestBtn = document.getElementById("wfm-ai-test-btn");
    if (aiTestBtn) aiTestBtn.textContent = t("aiSettingsTestBtn");
    const aiModelTitle = document.getElementById("wfm-ai-settings-model-title");
    if (aiModelTitle) aiModelTitle.textContent = t("aiSettingsModelSection");
    const aiModelSel = document.getElementById("wfm-ai-model-select");
    if (aiModelSel) {
        const firstOpt = aiModelSel.querySelector("option[value='']");
        if (firstOpt) firstOpt.textContent = t("aiSettingsModelPlaceholder");
    }
    const aiModelRefreshBtn = document.getElementById("wfm-ai-model-refresh-btn");
    if (aiModelRefreshBtn) aiModelRefreshBtn.textContent = t("aiSettingsRefreshBtn");
    const aiGenerationTitle = document.getElementById("wfm-ai-settings-generation-title");
    if (aiGenerationTitle) aiGenerationTitle.textContent = t("aiSettingsGenerationTitle");
    const aiThinkingModeLabel = document.getElementById("wfm-ai-thinking-mode-label");
    if (aiThinkingModeLabel) aiThinkingModeLabel.textContent = t("aiSettingsThinkingMode");
    const aiMaxTokensLabel = document.getElementById("wfm-ai-max-tokens-label");
    if (aiMaxTokensLabel) aiMaxTokensLabel.textContent = t("aiSettingsMaxTokens");
    const aiMaxTokensInput = document.getElementById("wfm-ai-max-tokens");
    if (aiMaxTokensInput) aiMaxTokensInput.placeholder = t("aiSettingsMaxTokensPlaceholder");
    const aiFreeLangTitle = document.getElementById("wfm-ai-settings-freelang-title");
    if (aiFreeLangTitle) aiFreeLangTitle.textContent = t("aiSettingsFreeLang");
    const aiFreeSrcLabel = document.getElementById("wfm-ai-free-src-label");
    if (aiFreeSrcLabel) aiFreeSrcLabel.textContent = t("aiSettingsInputLang");
    const aiFreeDstLabel = document.getElementById("wfm-ai-free-dst-label");
    if (aiFreeDstLabel) aiFreeDstLabel.textContent = t("aiSettingsOutputLang");
    for (const [id, key] of [
        ["wfm-ai-settings-autosave-note", "aiSettingsAutoSaved"], ["wfm-ai-unload-btn", "aiUnloadModel"],
        ["wfm-ai-chat-send-btn", "aiChatSendBtn"], ["wfm-ai-chat-new-btn", "aiChatNewBtn"],
    ]) {
        const el = document.getElementById(id);
        if (el) el.textContent = t(key);
    }
    for (const [id, attr, key] of [
        ["wfm-ai-chat-input", "placeholder", "aiChatInputPlaceholder"], ["wfm-ai-chat-list", "title", "aiChatListTip"],
        ["wfm-ai-chat-new-btn", "title", "aiChatNewTip"], ["wfm-ai-chat-delete-btn", "title", "aiChatDeleteTip"],
    ]) {
        const el = document.getElementById(id);
        if (el) el[attr] = t(key);
    }
    const aiChatImgGenLabel = document.getElementById("wfm-ai-chat-imggen-label-text");
    if (aiChatImgGenLabel) aiChatImgGenLabel.textContent = t("aiChatImgGenToggle");
    const aiChatCheckLabelText = document.getElementById("wfm-ai-chat-check-label-text");
    if (aiChatCheckLabelText) aiChatCheckLabelText.textContent = t("aiChatCheckToggle");
    const aiChatCheckLabel = document.getElementById("wfm-ai-chat-check-label");
    if (aiChatCheckLabel) aiChatCheckLabel.title = t("aiChatCheckToggleTip");
    const aiChatToolsLabelText = document.getElementById("wfm-ai-chat-tools-label-text");
    if (aiChatToolsLabelText) aiChatToolsLabelText.textContent = t("aiChatToolsToggle");
    const aiChatToolsLabel = document.getElementById("wfm-ai-chat-tools-label");
    if (aiChatToolsLabel) aiChatToolsLabel.title = t("aiChatToolsToggleTip");
    const aiChatStopBtn = document.getElementById("wfm-ai-chat-stop-btn");
    if (aiChatStopBtn) aiChatStopBtn.textContent = t("aiChatStopBtn");
    const aiCheckTitle = document.getElementById("wfm-ai-settings-check-title");
    if (aiCheckTitle) aiCheckTitle.textContent = t("aiSettingsCheckTitle");
    const aiJudgeLabel = document.getElementById("wfm-ai-judge-model-label");
    if (aiJudgeLabel) aiJudgeLabel.textContent = t("aiJudgeModelLabel");
    const aiJudgeRefresh = document.getElementById("wfm-ai-judge-refresh-btn");
    if (aiJudgeRefresh) aiJudgeRefresh.textContent = t("aiJudgeRefresh");
    const aiRoundsLabel = document.getElementById("wfm-ai-check-rounds-label");
    if (aiRoundsLabel) aiRoundsLabel.textContent = t("aiCheckRoundsLabel");
    const aiRoundsManual = document.querySelector("#wfm-ai-check-rounds-select option[value='0']");
    if (aiRoundsManual) aiRoundsManual.textContent = t("aiCheckRoundsManual");
    const aiSkillImportText = document.getElementById("wfm-ai-skill-import-text");
    if (aiSkillImportText) aiSkillImportText.textContent = t("aiSkillImportText");
    const aiSkillImportLabel = document.getElementById("wfm-ai-skill-import-label");
    if (aiSkillImportLabel) aiSkillImportLabel.title = t("aiSkillImportTip");
    const aiChatGenTitle = document.getElementById("wfm-ai-settings-chatgen-title");
    if (aiChatGenTitle) aiChatGenTitle.textContent = t("aiSettingsChatGenTitle");
    const aiChatGenDedicatedLabel = document.getElementById("wfm-ai-chatgen-dedicated-label");
    if (aiChatGenDedicatedLabel) aiChatGenDedicatedLabel.textContent = t("aiSettingsChatGenDedicated");
    const aiChatGenI2ITitle = document.getElementById("wfm-ai-settings-chatgen-i2i-title");
    if (aiChatGenI2ITitle) aiChatGenI2ITitle.textContent = t("aiSettingsChatI2IGenTitle");
    const aiChatGenI2IDedicatedLabel = document.getElementById("wfm-ai-chatgen-i2i-dedicated-label");
    if (aiChatGenI2IDedicatedLabel) aiChatGenI2IDedicatedLabel.textContent = t("aiSettingsChatGenDedicated");
    const aiSkillSel = document.getElementById("wfm-ai-chat-skill-select");
    if (aiSkillSel) {
        const firstOpt = aiSkillSel.querySelector("option[value='']");
        if (firstOpt) firstOpt.textContent = `-- ${t("aiSkillNone")} --`;
    }
    const aiSkillManageBtn = document.getElementById("wfm-ai-chat-skill-manage-btn");
    if (aiSkillManageBtn) aiSkillManageBtn.title = t("aiSkillManageBtnTitle");
    const aiSkillPanelTitle = document.querySelector(".wfm-ai-skill-panel-title");
    if (aiSkillPanelTitle) aiSkillPanelTitle.textContent = t("aiSkillPanelTitle");
    const aiSkillNewBtn = document.getElementById("wfm-ai-skill-new-btn");
    if (aiSkillNewBtn) aiSkillNewBtn.textContent = t("aiSkillNewBtn");
    const aiSkillContentTA = document.getElementById("wfm-ai-skill-editor-content");
    if (aiSkillContentTA) aiSkillContentTA.placeholder = t("aiSkillContentPlaceholder");

    // Group panel labels
    const propTitle = document.querySelector("#wfm-side-tab-group .wfm-group-section-title");
    if (propTitle) propTitle.textContent = t("properties");

    const groupMgmtTitles = document.querySelectorAll("#wfm-side-tab-group .wfm-group-section-title");
    if (groupMgmtTitles[1]) groupMgmtTitles[1].textContent = t("groupManagement");
    if (groupMgmtTitles[2]) groupMgmtTitles[2].textContent = t("workflowActions");

    const groupNameInput = document.getElementById("wfm-group-name-input");
    if (groupNameInput) groupNameInput.placeholder = t("groupNamePlaceholder");

    const addGroupBtn = document.getElementById("wfm-group-add-btn");
    if (addGroupBtn) addGroupBtn.textContent = t("addGroup");

    const groupSelect = document.getElementById("wfm-group-select");
    if (groupSelect) {
        const firstOpt = groupSelect.querySelector("option[value='']");
        if (firstOpt) firstOpt.textContent = t("selectGroup");
    }

    const assignBtn = document.getElementById("wfm-assign-group-btn");
    if (assignBtn) assignBtn.textContent = t("addToGroup");

    const removeBtn = document.getElementById("wfm-remove-group-btn");
    if (removeBtn) removeBtn.textContent = t("removeFromGroup");

    // Help & Support tab
    const helpManualTitle = document.getElementById("wfm-help-manual-title");
    if (helpManualTitle) helpManualTitle.textContent = t("helpManualTitle");

    const helpIdMap = {
        "wfm-help-about-title": "helpAboutTitle",
        "wfm-help-about-desc": "helpAboutDesc",
        "wfm-help-about-1": "helpAbout1", "wfm-help-about-2": "helpAbout2",
        "wfm-help-wf-1": "helpWf1", "wfm-help-wf-2": "helpWf2", "wfm-help-wf-3": "helpWf3",
        "wfm-help-wf-4": "helpWf4", "wfm-help-wf-5": "helpWf5", "wfm-help-wf-6": "helpWf6",
        "wfm-help-wf-7": "helpWf7", "wfm-help-wf-8": "helpWf8",
        "wfm-help-gen-1": "helpGen1", "wfm-help-gen-2": "helpGen2",
        "wfm-help-gen-3": "helpGen3", "wfm-help-gen-4": "helpGen4",
        "wfm-help-gen-5": "helpGen5", "wfm-help-gen-6": "helpGen6", "wfm-help-gen-7": "helpGen7",
        "wfm-help-gen-8": "helpGen8", "wfm-help-gen-9": "helpGen9", "wfm-help-gen-10": "helpGen10",
        "wfm-help-gen-11": "helpGen11", "wfm-help-gen-12": "helpGen12",
        "wfm-help-gen-13": "helpGen13", "wfm-help-gen-14": "helpGen14",
        "wfm-help-gen-15": "helpGen15", "wfm-help-gen-16": "helpGen16",
        "wfm-help-gen-17": "helpGen17", "wfm-help-gen-18": "helpGen18",
        "wfm-help-gen-19": "helpGen19",
        "wfm-help-gen-20": "helpGen20", "wfm-help-gen-21": "helpGen21",
        "wfm-help-gen-22": "helpGen22", "wfm-help-gen-23": "helpGen23",
        "wfm-help-gen-24": "helpGen24", "wfm-help-gen-25": "helpGen25",
        "wfm-help-gen-26": "helpGen26", "wfm-help-gen-27": "helpGen27",
        "wfm-help-gen-28": "helpGen28",
        "wfm-help-gen-29": "helpGen29",
        "wfm-help-gen-30": "helpGen30",
        "wfm-help-gen-31": "helpGen31",
        "wfm-help-gen-32": "helpGen32",
        "wfm-help-gen-33": "helpGen33",
        "wfm-help-cn-title": "helpCnTitle",
        "wfm-help-cn-desc": "helpCnDesc",
        "wfm-help-cn-pre-title": "helpCnPreTitle",
        "wfm-help-cn-1": "helpCn1",
        "wfm-help-cn-2": "helpCn2",
        "wfm-help-cn-3": "helpCn3",
        "wfm-help-cn-apply-title": "helpCnApplyTitle",
        "wfm-help-cn-4": "helpCn4",
        "wfm-help-cn-11": "helpCn11",
        "wfm-help-cn-5": "helpCn5",
        "wfm-help-cn-6": "helpCn6",
        "wfm-help-cn-9": "helpCn9",
        "wfm-help-cn-7": "helpCn7",
        "wfm-help-cn-8": "helpCn8",
        "wfm-help-cn-10": "helpCn10",
        "wfm-help-feeder-title": "helpFeederTitle",
        "wfm-help-feeder-desc": "helpFeederDesc",
        "wfm-help-feeder-imgloop-title": "helpFeederImgloopTitle",
        "wfm-help-feeder-imgloop-desc": "helpFeederImgloopDesc",
        "wfm-help-feeder-1": "helpFeeder1", "wfm-help-feeder-2": "helpFeeder2",
        "wfm-help-feeder-3": "helpFeeder3", "wfm-help-feeder-4": "helpFeeder4",
        "wfm-help-feeder-5": "helpFeeder5", "wfm-help-feeder-6": "helpFeeder6",
        "wfm-help-feeder-7": "helpFeeder7", "wfm-help-feeder-8": "helpFeeder8",
        "wfm-help-feeder-9": "helpFeeder9",
        "wfm-help-feeder-gal-title": "helpFeederGalTitle",
        "wfm-help-feeder-gal-desc": "helpFeederGalDesc",
        "wfm-help-feeder-gal-1": "helpFeederGal1", "wfm-help-feeder-gal-2": "helpFeederGal2",
        "wfm-help-feeder-gal-3": "helpFeederGal3", "wfm-help-feeder-gal-4": "helpFeederGal4",
        "wfm-help-feeder-gal-5": "helpFeederGal5", "wfm-help-feeder-gal-6": "helpFeederGal6",
        "wfm-help-lab-title": "helpLabTitle",
        "wfm-help-lab-desc": "helpLabDesc",
        "wfm-help-lab-card-columns-title": "helpLabCardColumnsTitle",
        "wfm-help-lab-1": "helpLab1", "wfm-help-lab-2": "helpLab2",
        "wfm-help-lab-3": "helpLab3", "wfm-help-lab-4": "helpLab4",
        "wfm-help-lab-5": "helpLab5", "wfm-help-lab-6": "helpLab6",
        "wfm-help-lab-7": "helpLab7", "wfm-help-lab-8": "helpLab8",
        "wfm-help-lab-9": "helpLab9", "wfm-help-lab-10": "helpLab10",
        "wfm-help-lab-11": "helpLab11", "wfm-help-lab-12": "helpLab12",
        "wfm-help-lab-13": "helpLab13", "wfm-help-lab-14": "helpLab14",
        "wfm-help-lab-15": "helpLab15",
        "wfm-help-lab-16": "helpLab16", "wfm-help-lab-17": "helpLab17",
        "wfm-help-lab-18": "helpLab18", "wfm-help-lab-19": "helpLab19",
        "wfm-help-lab-card-plan-title": "helpLabCardPlanTitle",
        "wfm-help-lab-plan-1": "helpLabPlan1", "wfm-help-lab-plan-2": "helpLabPlan2",
        "wfm-help-lab-plan-3": "helpLabPlan3", "wfm-help-lab-plan-4": "helpLabPlan4",
        "wfm-help-lab-plan-5": "helpLabPlan5", "wfm-help-lab-plan-6": "helpLabPlan6",
        "wfm-help-lab-plan-7": "helpLabPlan7", "wfm-help-lab-plan-8": "helpLabPlan8",
        "wfm-help-lab-plan-9": "helpLabPlan9", "wfm-help-lab-plan-10": "helpLabPlan10",
        "wfm-help-lab-plan-11": "helpLabPlan11", "wfm-help-lab-plan-12": "helpLabPlan12",
        "wfm-help-lab-card-results-title": "helpLabCardResultsTitle",
        "wfm-help-lab-results-1": "helpLabResults1", "wfm-help-lab-results-2": "helpLabResults2",
        "wfm-help-lab-results-3": "helpLabResults3",
        "wfm-help-prompt-1": "helpPrompt1", "wfm-help-prompt-2": "helpPrompt2",
        "wfm-help-prompt-3": "helpPrompt3", "wfm-help-prompt-4": "helpPrompt4",
        "wfm-help-prompt-5": "helpPrompt5", "wfm-help-prompt-6": "helpPrompt6",
        "wfm-help-prompt-7": "helpPrompt7", "wfm-help-prompt-8": "helpPrompt8",
        "wfm-help-prompt-9": "helpPrompt9",
        "wfm-help-prompt-card-style-title": "helpPromptCardStyleTitle",
        "wfm-help-prompt-10": "helpPrompt10", "wfm-help-prompt-11": "helpPrompt11",
        "wfm-help-prompt-12": "helpPrompt12", "wfm-help-prompt-13": "helpPrompt13",
        "wfm-help-prompt-14": "helpPrompt14",
        "wfm-help-prompt-card-toplevel-title": "helpPromptCardToplevel",
        "wfm-help-prompt-15": "helpPrompt15",
        "wfm-help-prompt-card-table-title": "helpPromptCardTable",
        "wfm-help-prompt-16": "helpPrompt16", "wfm-help-prompt-17": "helpPrompt17",
        "wfm-help-prompt-18": "helpPrompt18", "wfm-help-prompt-19": "helpPrompt19",
        "wfm-help-prompt-20": "helpPrompt20", "wfm-help-prompt-21": "helpPrompt21",
        "wfm-help-prompt-22": "helpPrompt22", "wfm-help-prompt-23": "helpPrompt23",
        "wfm-help-prompt-24": "helpPrompt24", "wfm-help-prompt-25": "helpPrompt25",
        "wfm-help-prompt-26": "helpPrompt26",
        "wfm-help-settings-1": "helpSettings1", "wfm-help-settings-2": "helpSettings2",
        "wfm-help-settings-3": "helpSettings3", "wfm-help-settings-4": "helpSettings4",
        "wfm-help-settings-5": "helpSettings5", "wfm-help-settings-6": "helpSettings6",
        "wfm-help-settings-7": "helpSettings7", "wfm-help-settings-8": "helpSettings8",
        "wfm-help-settings-9": "helpSettings9", "wfm-help-settings-10": "helpSettings10",
        "wfm-help-settings-11": "helpSettings11", "wfm-help-settings-12": "helpSettings12",
        "wfm-help-settings-13": "helpSettings13", "wfm-help-settings-14": "helpSettings14",
        "wfm-help-settings-15": "helpSettings15", "wfm-help-settings-16": "helpSettings16",
        "wfm-help-settings-17": "helpSettings17",
        "wfm-help-settings-18": "helpSettings18", "wfm-help-settings-19": "helpSettings19",
        "wfm-help-settings-20": "helpSettings20", "wfm-help-settings-21": "helpSettings21",
        "wfm-help-settings-22": "helpSettings22",
        "wfm-help-settings-23": "helpSettings23", "wfm-help-settings-24": "helpSettings24", "wfm-help-settings-25": "helpSettings25",
        "wfm-help-settings-26": "helpSettings26", "wfm-help-settings-27": "helpSettings27",
        "wfm-help-settings-28": "helpSettings28",
        "wfm-help-nodes-1": "helpNodes1", "wfm-help-nodes-2": "helpNodes2",
        "wfm-help-nodes-3": "helpNodes3", "wfm-help-nodes-4": "helpNodes4",
        "wfm-help-nodes-5": "helpNodes5", "wfm-help-nodes-6": "helpNodes6",
        "wfm-help-nodes-7": "helpNodes7",
        "wfm-help-models-1": "helpModels1", "wfm-help-models-2": "helpModels2",
        "wfm-help-models-3": "helpModels3", "wfm-help-models-4": "helpModels4",
        "wfm-help-models-5": "helpModels5", "wfm-help-models-6": "helpModels6",
        "wfm-help-models-7": "helpModels7", "wfm-help-models-8": "helpModels8",
        "wfm-help-models-9": "helpModels9", "wfm-help-models-10": "helpModels10",
        "wfm-help-models-11": "helpModels11", "wfm-help-models-12": "helpModels12",
        "wfm-help-gallery-title": "helpGalleryTitle",
        "wfm-help-gallery-1": "helpGallery1", "wfm-help-gallery-2": "helpGallery2",
        "wfm-help-gallery-3": "helpGallery3", "wfm-help-gallery-4": "helpGallery4",
        "wfm-help-gallery-5": "helpGallery5", "wfm-help-gallery-6": "helpGallery6",
        "wfm-help-gallery-7": "helpGallery7", "wfm-help-gallery-8": "helpGallery8",
        "wfm-help-gallery-9": "helpGallery9", "wfm-help-gallery-10": "helpGallery10",
        "wfm-help-gallery-11": "helpGallery11", "wfm-help-gallery-12": "helpGallery12",
        "wfm-help-gallery-13": "helpGallery13", "wfm-help-gallery-14": "helpGallery14",
        "wfm-help-gallery-15": "helpGallery15", "wfm-help-gallery-16": "helpGallery16",
        "wfm-help-gallery-17": "helpGallery17", "wfm-help-gallery-27": "helpGallery27",
        "wfm-help-gallery-18": "helpGallery18", "wfm-help-gallery-19": "helpGallery19",
        "wfm-help-gallery-20": "helpGallery20", "wfm-help-gallery-21": "helpGallery21",
        "wfm-help-gallery-22": "helpGallery22", "wfm-help-gallery-23": "helpGallery23",
        "wfm-help-gallery-24": "helpGallery24", "wfm-help-gallery-25": "helpGallery25",
        "wfm-help-gallery-26": "helpGallery26",
        "wfm-help-gallery-28": "helpGallery28", "wfm-help-gallery-29": "helpGallery29",
        "wfm-help-gallery-30": "helpGallery30", "wfm-help-gallery-31": "helpGallery31",
        "wfm-help-gallery-32": "helpGallery32", "wfm-help-gallery-33": "helpGallery33", "wfm-help-gallery-34": "helpGallery34", "wfm-help-gallery-35": "helpGallery35", "wfm-help-gallery-36": "helpGallery36", "wfm-help-gallery-37": "helpGallery37", "wfm-help-gallery-38": "helpGallery38",
        "wfm-help-gallery-card-styleprompt-title": "helpGalleryCardStyleprompt",
        "wfm-help-gallery-card-stylecatalog-title": "helpGalleryCardStylecatalog",
        "wfm-help-tagger-title": "helpTaggerTitle",
        "wfm-help-tagspace-title": "helpTagSpaceTitle", "wfm-help-tagspace-card-overview-title": "helpTagSpaceCardOverview", "wfm-help-tagspace-card-use-title": "helpTagSpaceCardUse", "wfm-help-tagspace-1": "helpTagSpace1", "wfm-help-tagspace-2": "helpTagSpace2", "wfm-help-tagspace-3": "helpTagSpace3", "wfm-help-tagspace-4": "helpTagSpace4", "wfm-help-tagspace-5": "helpTagSpace5", "wfm-help-tagspace-6": "helpTagSpace6", "wfm-help-tagspace-7": "helpTagSpace7", "wfm-help-tagspace-8": "helpTagSpace8", "wfm-help-tagspace-9": "helpTagSpace9", "wfm-help-tagspace-10": "helpTagSpace10",
        "wfm-help-game-title": "helpGameTitle", "wfm-help-game-card-overview-title": "helpGameCardOverview", "wfm-help-game-card-gen-title": "helpGameCardGen", "wfm-help-game-1": "helpGame1", "wfm-help-game-2": "helpGame2", "wfm-help-game-3": "helpGame3", "wfm-help-game-4": "helpGame4", "wfm-help-game-5": "helpGame5", "wfm-help-game-6": "helpGame6", "wfm-help-game-7": "helpGame7", "wfm-help-game-8": "helpGame8", "wfm-help-game-9": "helpGame9", "wfm-help-game-10": "helpGame10", "wfm-help-game-11": "helpGame11", "wfm-help-game-12": "helpGame12", "wfm-help-game-13": "helpGame13", "wfm-help-game-14": "helpGame14", "wfm-help-game-15": "helpGame15", "wfm-help-game-16": "helpGame16", "wfm-help-game-17": "helpGame17", "wfm-help-game-18": "helpGame18", "wfm-help-game-19": "helpGame19", "wfm-help-game-20": "helpGame20",
        "wfm-help-tagger-1": "helpTagger1", "wfm-help-tagger-2": "helpTagger2",
        "wfm-help-tagger-3": "helpTagger3", "wfm-help-tagger-4": "helpTagger4",
        "wfm-help-tagger-5": "helpTagger5", "wfm-help-tagger-6": "helpTagger6",
        "wfm-help-tagger-7": "helpTagger7", "wfm-help-tagger-8": "helpTagger8",
        "wfm-help-tagger-9": "helpTagger9",
        "wfm-help-sidepanel-title": "helpSidepanelTitle",
        "wfm-help-sidepanel-1": "helpSidepanel1", "wfm-help-sidepanel-2": "helpSidepanel2",
        "wfm-help-sidepanel-3": "helpSidepanel3", "wfm-help-sidepanel-4": "helpSidepanel4",
        "wfm-help-sidepanel-5": "helpSidepanel5", "wfm-help-sidepanel-6": "helpSidepanel6",
        "wfm-help-sidepanel-7": "helpSidepanel7", "wfm-help-sidepanel-8": "helpSidepanel8",
        "wfm-help-sidepanel-9": "helpSidepanel9", "wfm-help-sidepanel-10": "helpSidepanel10",
        "wfm-help-sidepanel-11": "helpSidepanel11", "wfm-help-sidepanel-12": "helpSidepanel12",
        "wfm-help-sidepanel-13": "helpSidepanel13",
        "wfm-help-sidepanel-14": "helpSidepanel14", "wfm-help-sidepanel-15": "helpSidepanel15",
        "wfm-help-sidepanel-16": "helpSidepanel16",
        "wfm-help-sidepanel-17": "helpSidepanel17",
        "wfm-help-ai-title": "helpAiTitle",
        "wfm-help-ai-1": "helpAi1", "wfm-help-ai-2": "helpAi2", "wfm-help-ai-3": "helpAi3",
        "wfm-help-ai-4": "helpAi4", "wfm-help-ai-6": "helpAi6",
        "wfm-help-ai-7": "helpAi7",
        "wfm-help-ai-8": "helpAi8",
        "wfm-help-ai-9": "helpAi9",
        "wfm-help-ai-10": "helpAi10",
        "wfm-help-ai-11": "helpAi11",
        "wfm-help-ai-12": "helpAi12",
        "wfm-help-ai-13": "helpAi13",
        "wfm-help-ai-14": "helpAi14",
        "wfm-help-ai-card-layout-title": "helpAiCardLayout",
        "wfm-help-ai-card-translate-title": "helpAiCardTranslate",
        "wfm-help-ai-card-chat-title": "helpAiCardChat",
        "wfm-help-ai-card-svg-title": "helpAiCardSvg",
        "wfm-help-ai-card-skills-title": "helpAiCardSkills",
        "wfm-help-ai-card-skilltips-title": "helpAiCardSkillTips",
        "wfm-help-ai-card-tools-title": "helpAiCardTools",
        "wfm-help-ai-card-settings-title": "helpAiCardSettings",
        "wfm-help-ai-card-skilloptions-title": "helpAiCardSkillOptions",
        "wfm-help-ai-card-skillsmore-title": "helpAiCardSkillsMore",
        "wfm-help-ai-card-imagecheck-title": "helpAiCardImageCheck",
        "wfm-help-ai-card-studiotools-title": "helpAiCardStudioTools",
        "wfm-help-ai-card-ocr-title": "helpAiCardOcr",
        "wfm-help-imageedit-title": "helpImageEditTitle",
        "wfm-help-imageedit-tools-title": "helpImageEditToolsTitle",
        "wfm-help-imageedit-layer-title": "helpImageEditLayerTitle",
        "wfm-help-imageedit-text-title": "helpImageEditTextTitle",
        "wfm-help-imageedit-export-title": "helpImageEditExportTitle",
        "wfm-help-imageedit-kbd-title": "helpImageEditKbdTitle",
        "wfm-help-imageedit-1": "helpImageEdit1", "wfm-help-imageedit-2": "helpImageEdit2", "wfm-help-imageedit-3": "helpImageEdit3",
        "wfm-help-imageedit-4": "helpImageEdit4", "wfm-help-imageedit-5": "helpImageEdit5",
        "wfm-help-imageedit-6": "helpImageEdit6", "wfm-help-imageedit-7": "helpImageEdit7",
        "wfm-help-imageedit-8": "helpImageEdit8", "wfm-help-imageedit-9": "helpImageEdit9",
        "wfm-help-imageedit-10": "helpImageEdit10", "wfm-help-imageedit-11": "helpImageEdit11",
        "wfm-help-imageedit-12": "helpImageEdit12", "wfm-help-imageedit-13": "helpImageEdit13",
        "wfm-help-imageedit-14": "helpImageEdit14", "wfm-help-imageedit-15": "helpImageEdit15",
        "wfm-help-imageedit-16": "helpImageEdit16", "wfm-help-imageedit-17": "helpImageEdit17",
        "wfm-help-imageedit-18": "helpImageEdit18",
        "wfm-help-imageedit-19b": "helpImageEdit19b",
        "wfm-help-imageedit-20": "helpImageEdit20", "wfm-help-imageedit-21": "helpImageEdit21",
        "wfm-help-imageedit-22": "helpImageEdit22", "wfm-help-imageedit-23": "helpImageEdit23",
        "wfm-help-imageedit-24": "helpImageEdit24", "wfm-help-imageedit-25": "helpImageEdit25",
        "wfm-help-imageedit-26": "helpImageEdit26", "wfm-help-imageedit-27": "helpImageEdit27",
        "wfm-help-imageedit-28": "helpImageEdit28", "wfm-help-imageedit-29": "helpImageEdit29",
        "wfm-help-imageedit-30": "helpImageEdit30",
        "wfm-help-imageedit-draw-palette": "helpImageEditDrawPalette", "wfm-help-imageedit-draw-kbd": "helpImageEditDrawKbd",
        "wfm-help-imageedit-tabkbd-draw": "helpImageEditDrawKbd",
        "wfm-help-imageedit-31": "helpImageEdit31", "wfm-help-imageedit-32": "helpImageEdit32",
        "wfm-help-imageedit-33": "helpImageEdit33", "wfm-help-imageedit-34": "helpImageEdit34",
        "wfm-help-imageedit-7b": "helpImageEdit7b", "wfm-help-imageedit-7c": "helpImageEdit7c",
        "wfm-help-imageedit-7d": "helpImageEdit7d", "wfm-help-imageedit-7e": "helpImageEdit7e",
        "wfm-help-imageedit-8b": "helpImageEdit8b",
        "wfm-help-imageedit-blur-title": "helpImageEditBlurTitle",
        "wfm-help-imageedit-blur-1": "helpImageEditBlur1", "wfm-help-imageedit-blur-2": "helpImageEditBlur2",
        "wfm-help-imageedit-blur-3": "helpImageEditBlur3", "wfm-help-imageedit-blur-4": "helpImageEditBlur4",
        "wfm-help-imageedit-blur-5": "helpImageEditBlur5", "wfm-help-imageedit-blur-6": "helpImageEditBlur6",
        "wfm-help-imageedit-bgremove-title": "helpImageEditBgRemoveTitle",
        "wfm-help-imageedit-bgremove-1": "helpImageEditBgRemove1", "wfm-help-imageedit-bgremove-2": "helpImageEditBgRemove2",
        "wfm-help-imageedit-bgremove-3": "helpImageEditBgRemove3", "wfm-help-imageedit-bgremove-4": "helpImageEditBgRemove4",
        "wfm-help-imageedit-bgremove-5": "helpImageEditBgRemove5",
        "wfm-help-imageedit-mask-title": "helpImageEditMaskTitle",
        "wfm-help-imageedit-mask-1": "helpImageEditMask1", "wfm-help-imageedit-mask-2": "helpImageEditMask2",
        "wfm-help-imageedit-mask-3": "helpImageEditMask3", "wfm-help-imageedit-mask-4": "helpImageEditMask4",
        "wfm-help-imageedit-mask-5": "helpImageEditMask5", "wfm-help-imageedit-mask-6": "helpImageEditMask6",
        "wfm-help-imageedit-mask-7": "helpImageEditMask7", "wfm-help-imageedit-mask-8": "helpImageEditMask8",
        "wfm-help-imageedit-mask-9": "helpImageEditMask9", "wfm-help-imageedit-mask-10": "helpImageEditMask10",
        "wfm-help-imageedit-mask-11": "helpImageEditMask11", "wfm-help-imageedit-mask-12": "helpImageEditMask12",
        "wfm-help-imageedit-mask-13": "helpImageEditMask13",
        "wfm-help-imageedit-mask-14": "helpImageEditMask14",
        "wfm-help-imageedit-gmic-title": "helpImageEditGmicTitle",
        "wfm-help-imageedit-gmic-1": "helpImageEditGmic1", "wfm-help-imageedit-gmic-2": "helpImageEditGmic2",
        "wfm-help-imageedit-gmic-3": "helpImageEditGmic3", "wfm-help-imageedit-gmic-4": "helpImageEditGmic4",
        "wfm-help-imageedit-gmic-install-title": "helpImageEditGmicInstallTitle",
        "wfm-help-imageedit-gmic-install-1": "helpImageEditGmicInstall1",
        "wfm-help-imageedit-gmic-install-2": "helpImageEditGmicInstall2",
        "wfm-help-imageedit-gmic-install-3": "helpImageEditGmicInstall3",
        "wfm-help-imageedit-tabkbd-title": "helpImageEditTabKbdTitle",
        "wfm-help-imageedit-tabkbd-1": "helpImageEdit22", "wfm-help-imageedit-tabkbd-2": "helpImageEdit23",
        "wfm-help-imageedit-tabkbd-3": "helpImageEdit24", "wfm-help-imageedit-tabkbd-4": "helpImageEdit25",
        "wfm-help-imageedit-tabkbd-5": "helpImageEdit26", "wfm-help-imageedit-tabkbd-6": "helpImageEdit27",
        "wfm-help-imageedit-tabkbd-7": "helpImageEdit28", "wfm-help-imageedit-tabkbd-8": "helpImageEdit29",
        "wfm-help-shortcuts-title": "helpShortcutsTitle",
        "wfm-help-shortcuts-1": "helpShortcuts1", "wfm-help-shortcuts-2": "helpShortcuts2",
        "wfm-help-shortcuts-3": "helpShortcuts3", "wfm-help-shortcuts-4": "helpShortcuts4",
        "wfm-help-trouble-title": "helpTroubleTitle",
        "wfm-help-trouble-1": "helpTrouble1", "wfm-help-trouble-2": "helpTrouble2",
        "wfm-help-trouble-3": "helpTrouble3", "wfm-help-trouble-4": "helpTrouble4",
        "wfm-help-trouble-5": "helpTrouble5", "wfm-help-trouble-6": "helpTrouble6",
        "wfm-help-trouble-7": "helpTrouble7", "wfm-help-trouble-8": "helpTrouble8",
        "wfm-help-trouble-9": "helpTrouble9", "wfm-help-trouble-10": "helpTrouble10", "wfm-help-trouble-11": "helpTrouble11", "wfm-help-trouble-12": "helpTrouble12",
        "wfm-help-support-title": "helpSupportTitle",
        "wfm-help-support-desc": "helpSupportDesc",
        "wfm-help-github-desc": "helpGithubDesc",
        "wfm-help-kofi-desc": "helpKofiDesc",
        "wfm-help-thanks": "helpThanks",
        // -- Help card headings (card-based redesign) --
        "wfm-help-about-card-getting-started-title": "helpAboutCardGettingStarted",
        "wfm-help-wf-title": "helpWfTitle",
        "wfm-help-wf-card-browse-title": "helpWfCardBrowse",
        "wfm-help-wf-card-groups-title": "helpWfCardGroups",
        "wfm-help-wf-card-panel-title": "helpWfCardPanel",
        "wfm-help-gen-title": "helpGenTitle",
        "wfm-help-gen-card-connect-title": "helpGenCardConnect",
        "wfm-help-gen-card-tabs-title": "helpGenCardTabs",
        "wfm-help-gen-card-seed-title": "helpGenCardSeed",
        "wfm-help-gen-card-batchsetup-title": "helpGenCardBatchSetup",
        "wfm-help-gen-card-batchtypes-title": "helpGenCardBatchTypes",
        "wfm-help-gen-card-lora-title": "helpGenCardLora",
        "wfm-help-prompt-title": "helpPromptTitle",
        "wfm-help-prompt-card-ai-title": "helpPromptCardAi",
        "wfm-help-prompt-card-presets-title": "helpPromptCardPresets",
        "wfm-help-prompt-card-wildcards-title": "helpPromptCardWildcards",
        "wfm-help-metadata-card-overview-title": "helpMetadataCardOverview",
        "wfm-help-metadata-card-extracted-title": "helpMetadataCardExtracted",
        "wfm-help-metadata-card-formats-title": "helpMetadataCardFormats",
        "wfm-help-settings-title": "helpSettingsTitle",
        "wfm-help-settings-card-general-title": "helpSettingsCardGeneral",
        "wfm-help-settings-card-connections-title": "helpSettingsCardConnections",
        "wfm-help-settings-card-workflow-title": "helpSettingsCardWorkflow",
        "wfm-help-settings-card-editor-title": "helpSettingsCardEditor",
        "wfm-help-settings-card-misc-title": "helpSettingsCardMisc",
        "wfm-help-nodes-title": "helpNodesTitle",
        "wfm-help-nodes-card-browse-title": "helpNodesCardBrowse",
        "wfm-help-nodes-card-groups-title": "helpNodesCardGroups",
        "wfm-help-nodes-card-panel-title": "helpNodesCardPanel",
        "wfm-help-gallery-card-browse-title": "helpGalleryCardBrowse",
        "wfm-help-gallery-card-folder-title": "helpGalleryCardFolder",
        "wfm-help-gallery-card-detail-title": "helpGalleryCardDetail",
        "wfm-help-gallery-card-actions-title": "helpGalleryCardActions",
        "wfm-help-gallery-card-formats-title": "helpGalleryCardFormats",
        "wfm-help-models-title": "helpModelsTitle",
        "wfm-help-models-card-browse-title": "helpModelsCardBrowse",
        "wfm-help-models-card-civitai-title": "helpModelsCardCivitai",
        "wfm-help-models-card-apply-title": "helpModelsCardApply",
        "wfm-help-models-card-groups-title": "helpModelsCardGroups",
        "wfm-help-models-card-bulk-title": "helpModelsCardBulk",
        "wfm-help-sidepanel-card-tabs-title": "helpSidepanelCardTabs",
        "wfm-help-sidepanel-card-dnd-title": "helpSidepanelCardDnd",
        "wfm-help-sidepanel-card-info-title": "helpSidepanelCardInfo",
        "wfm-help-sidepanel-card-ai-title": "helpSidepanelCardAi",
        "wfm-help-sidepanel-card-nav-title": "helpSidepanelCardNav",
        "wfm-help-tagger-card-overview-title": "helpTaggerCardOverview",
        "wfm-help-tagger-card-single-title": "helpTaggerCardSingle",
        "wfm-help-tagger-card-sending-title": "helpTaggerCardSending",
        "wfm-help-tagger-card-batch-title": "helpTaggerCardBatch",
        "wfm-help-imageedit-card-overview-title": "helpImageEditCardOverview",
        "wfm-help-shortcuts-card-general-title": "helpShortcutsCardGeneral",
        "wfm-help-trouble-card-connection-title": "helpTroubleCardConnection",
        "wfm-help-trouble-card-workflow-title": "helpTroubleCardWorkflow",
        "wfm-help-trouble-card-tagger-title": "helpTroubleCardTagger",
        "wfm-help-trouble-card-semantic-title": "helpTroubleCardSemantic",
        "wfm-help-video-title": "helpVideoTitle",
        "wfm-help-video-desc": "helpVideoDesc",
        "wfm-help-video-1": "helpVideo1", "wfm-help-video-2": "helpVideo2",
        "wfm-help-video-3": "helpVideo3", "wfm-help-video-4": "helpVideo4",
        "wfm-help-video-5": "helpVideo5", "wfm-help-video-6": "helpVideo6",
        "wfm-help-video-7": "helpVideo7", "wfm-help-video-8": "helpVideo8",
        "wfm-help-video-9": "helpVideo9", "wfm-help-video-10": "helpVideo10",
        "wfm-help-video-11": "helpVideo11", "wfm-help-video-12": "helpVideo12",
    };
    for (const [id, key] of Object.entries(helpIdMap)) {
        const el = document.getElementById(id);
        if (el) el.textContent = t(key);
    }

    // Search box placeholder
    const helpSearch = document.getElementById("wfm-help-search");
    if (helpSearch) {
        helpSearch.placeholder = t("helpSearchPlaceholder");
        helpSearch.addEventListener("input", _onHelpSearch);
    }

    // Jump-to-tab buttons
    document.querySelectorAll(".wfm-help-jump-btn").forEach((btn) => {
        btn.textContent = t("helpJumpToTab");
    });
}

function _onHelpSearch(e) {
    const q = e.target.value.trim().toLowerCase();
    const navItems = document.querySelectorAll("[data-help-page]");
    if (!q) {
        navItems.forEach(btn => btn.classList.remove("search-hidden"));
        return;
    }

    const matchedPages = new Set();
    document.querySelectorAll(".wfm-help-page").forEach(page => {
        const pageId = page.id.replace("wfm-help-page-", "");
        if (page.textContent.toLowerCase().includes(q)) matchedPages.add(pageId);
    });

    let firstBtn = null;
    navItems.forEach(btn => {
        const pageId = btn.dataset.helpPage;
        if (matchedPages.has(pageId)) {
            btn.classList.remove("search-hidden");
            if (!firstBtn) firstBtn = btn;
        } else {
            btn.classList.add("search-hidden");
        }
    });

    if (firstBtn && !firstBtn.classList.contains("active")) firstBtn.click();
}

// ============================================
// Modal close handlers
// ============================================

function initModal() {
    const overlay = document.getElementById("wfm-modal-overlay");
    const closeBtn = document.querySelector(".wfm-modal-close");

    if (closeBtn) {
        closeBtn.addEventListener("click", closeModal);
    }

    if (overlay) {
        overlay.addEventListener("click", (e) => {
            if (e.target === overlay) {
                closeModal();
            }
        });
    }

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            closeModal();
        }
    });
}

// ============================================
// Initialization
// ============================================

import { initWorkflowTab } from "./workflow-tab.js";
import { initNodesTab } from "./nodes-tab.js";
import { initGenerateTab } from "./generate-tab.js";
import { initPromptTab } from "./prompt-tab.js";
import { initPromptTableTab } from "./prompt-table.js";
import { initSettingsTab, applyTheme, getSavedTheme, applyTextareaFontSize, applyJsonColors, applyModelTabActiveColor } from "./settings-tab.js";
import { initModelsTab } from "./models-tab.js";
import { initGalleryTab } from "./gallery-tab.js";
import { initMetadataTab } from "./metadata-tab.js";
import { initAiTab } from "./ai-tab.js";
import { initTaggerTab } from "./tagger-tab.js";
import { initControlNetTab } from "./controlnet-tab.js";
import { initTagSpaceTab } from "./tagspace-tab.js";
import { initGameTab } from "./game-tab.js";
import { imageEditTab } from "./image-edit-tab.js";
import { initVideoTab } from "./video-tab.js";
import { initPhraseTranslation } from "./i18n-phrases.js";
import { applyTabLayout, openStartTab } from "./tab-layout.js";

// Apply saved theme immediately to prevent flash of default theme
applyTheme(getSavedTheme());

// Apply saved textarea font size & JSON highlight colors
try {
    const _s = getSettings();
    if (_s.textareaFontSize) applyTextareaFontSize(_s.textareaFontSize);
    applyJsonColors(_s.jsonColors);
    applyModelTabActiveColor(_s.modelTabActiveColor);
} catch {}

function initHelpTab() {
    document.querySelectorAll(".wfm-help-nav-item").forEach((btn) => {
        btn.addEventListener("click", () => {
            const page = btn.dataset.helpPage;
            document.querySelectorAll(".wfm-help-nav-item").forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");
            document.querySelectorAll(".wfm-help-page").forEach((p) => p.classList.remove("active"));
            document.getElementById(`wfm-help-page-${page}`)?.classList.add("active");
        });
    });

    // Jump-to-tab buttons: switch to the real feature tab this help page documents
    document.querySelectorAll(".wfm-help-jump-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            document.querySelector(`.wfm-tab[data-tab="${btn.dataset.jumpTab}"]`)?.click();
            if (btn.dataset.jumpSubtab) {
                document.querySelector(`.wfm-gallery-subtab-btn[data-gallery-subtab="${btn.dataset.jumpSubtab}"]`)?.click();
            }
        });
    });
}

document.addEventListener("DOMContentLoaded", () => {
    applyI18nToHtml();
    initPhraseTranslation();
    applyTabLayout();
    initTabs();
    initModal();
    initHelpTab();
    initSettingsTab(); // Settings first (applies saved URL)
    initWorkflowTab();
    initNodesTab();
    initModelsTab();
    initGenerateTab();
    initControlNetTab();
    initPromptTab();
    initPromptTableTab();
    initMetadataTab();
    initGalleryTab();
    initAiTab();
    initTaggerTab();
    initTagSpaceTab();
    const gameReady = initGameTab(); // ゲームパック(ComfyUI-WFS-Games)があるときだけタブを表示
    imageEditTab.init();
    initVideoTab();
    openStartTab(gameReady); // 並び順の先頭のタブ（各タブの初期化が済んでから）

    console.log("Workflow Studio: App initialized");
});
