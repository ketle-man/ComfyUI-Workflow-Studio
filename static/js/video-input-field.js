/**
 * Video file picker for a workflow's LoadVideo input: choose an existing file from ComfyUI's
 * input folder, or drop / upload a new one. Shared by GenerateUI's Input > Image tab and the
 * Video Plan block editor.
 */

import { comfyUI } from "./comfyui-client.js";
import { escapeHtml } from "./util.js";
import { t } from "./i18n.js";

function _viewUrl(name) {
    const parts = String(name).replace(/\s*\[(input|output|temp)\]$/, "").split(/[\\/]/);
    const type = String(name).match(/\[(input|output|temp)\]$/)?.[1] || "input";
    const filename = parts.pop();
    return `${comfyUI.baseUrl}/api/view?${new URLSearchParams({ filename, subfolder: parts.join("/"), type })}`;
}

/**
 * opts.value: current file name ("" = none); opts.emptyLabel: when given, an empty choice with this
 * label is offered; opts.onChange(name): called with the chosen or uploaded file name.
 */
export function mountVideoInput(container, { value = "", emptyLabel = null, nodeClass = "LoadVideo", inputKey = "file", onChange }) {
    container.innerHTML = `
        <select class="wfm-select" style="margin-bottom:6px;"></select>
        <div class="wfm-i2i-preview-wrap"><video class="wfm-i2i-preview-img" controls muted loop preload="metadata"></video></div>
        <div class="wfm-i2i-drop-zone">
            <label class="wfm-i2i-drop-label">
                <span>${escapeHtml(t("videoInputDrop"))}</span>
                <input type="file" accept="video/*" style="display:none;">
            </label>
        </div>
        <span class="wfm-i2i-status"></span>`;
    const select = container.querySelector("select");
    const wrap = container.querySelector(".wfm-i2i-preview-wrap");
    const video = container.querySelector("video");
    const drop = container.querySelector(".wfm-i2i-drop-zone");
    const fileInput = container.querySelector("input[type=file]");
    const status = container.querySelector(".wfm-i2i-status");
    let files = null; // null until the list has been fetched
    let current = value || "";

    const show = () => {
        const option = (v, label) => `<option value="${escapeHtml(v)}" ${v === current ? "selected" : ""}>${escapeHtml(label)}</option>`;
        const missing = !!current && !!files && !files.includes(current);
        select.innerHTML = (emptyLabel != null || !current ? option("", emptyLabel ?? "—") : "")
            + (current && !files?.includes(current) ? option(current, missing ? `⚠ ${current} (${t("modelNotFound")})` : current) : "")
            + (files || []).map((f) => option(f, f)).join("");
        select.classList.toggle("wfm-select-missing", missing);
        wrap.style.display = current && !missing ? "" : "none";
        const src = current && !missing ? _viewUrl(current) : "";
        if (!src) video.removeAttribute("src");
        else if (video.getAttribute("src") !== src) video.src = src;
    };
    const choose = (name) => {
        current = name;
        show();
        onChange(name);
    };

    select.addEventListener("change", () => { if (select.value || emptyLabel != null) choose(select.value); });

    const upload = async (file) => {
        if (!file) return;
        if (!file.type.startsWith("video/")) {
            status.textContent = `✗ ${t("videoInputNotVideo")}`;
            status.style.color = "var(--wfm-danger)";
            return;
        }
        status.style.color = "";
        status.textContent = "Uploading...";
        try {
            // Never overwrite: another workflow may rely on a different video of the same name
            const result = await comfyUI.uploadImage(file, file.name, false);
            if (!result.name) throw new Error("Upload returned no filename");
            if (files && !files.includes(result.name)) files = [result.name, ...files];
            choose(result.name);
            status.textContent = `✓ ${result.name}`;
            status.style.color = "var(--wfm-success)";
        } catch (err) {
            status.textContent = `✗ ${err.message}`;
            status.style.color = "var(--wfm-danger)";
        }
    };
    fileInput.addEventListener("change", () => upload(fileInput.files[0]));
    drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("drag-over"); });
    drop.addEventListener("dragleave", () => drop.classList.remove("drag-over"));
    drop.addEventListener("drop", (e) => {
        e.preventDefault();
        drop.classList.remove("drag-over");
        upload(e.dataTransfer.files[0]);
    });

    show();
    comfyUI.fetchInputVideos(nodeClass, inputKey).then((list) => {
        files = [...new Set([...(current && list.length === 0 ? [current] : []), ...list])];
        show();
    });
}
