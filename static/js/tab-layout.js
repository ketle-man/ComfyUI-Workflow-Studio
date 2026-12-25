/**
 * Tab layout — which main tabs are shown and in what order.
 * Saved in wfm_settings.tabLayout = { order: [tab ids], hidden: [tab ids] } and edited in the Settings tab.
 */

import { t } from "./i18n.js";
import { escapeHtml, getSettings } from "./util.js";

// Always shown: the way back to this very setting
const ALWAYS_SHOWN = "settings";

const _tabButtons = () => [...document.querySelectorAll(".wfm-tabs > .wfm-tab")];

// Order of the tabs in index.html, read before anything is moved
let _defaultOrder = null;
function _defaults() {
    _defaultOrder ||= _tabButtons().map((b) => b.dataset.tab);
    return _defaultOrder;
}

// Saved ids that no longer exist are dropped. A tab added by an update goes right after the tab
// it follows by default, not to the end of the row.
function _currentLayout() {
    const defaults = _defaults();
    const saved = getSettings().tabLayout || {};
    const known = (list) => [...new Set(Array.isArray(list) ? list : [])].filter((id) => defaults.includes(id));
    const order = known(saved.order);
    defaults.forEach((id, i) => {
        if (!order.includes(id)) order.splice(i === 0 ? 0 : order.indexOf(defaults[i - 1]) + 1, 0, id);
    });
    return { order, hidden: known(saved.hidden).filter((id) => id !== ALWAYS_SHOWN) };
}

function _save(layout) {
    const settings = { ...getSettings(), tabLayout: layout };
    if (!layout) delete settings.tabLayout;
    localStorage.setItem("wfm_settings", JSON.stringify(settings));
    applyTabLayout();
}

export function applyTabLayout() {
    const { order, hidden } = _currentLayout();
    const buttons = new Map(_tabButtons().map((b) => [b.dataset.tab, b]));
    const row = document.querySelector(".wfm-tabs");
    if (order.some((id, i) => _tabButtons()[i]?.dataset.tab !== id)) order.forEach((id) => row.appendChild(buttons.get(id)));
    // CSS keeps the active tab visible, so "Load in GenerateUI" etc. still work with that tab turned off
    buttons.forEach((b, id) => b.classList.toggle("wfm-tab-off", hidden.includes(id)));
}

// Opens the first shown tab. `hidden` (the attribute) means the tab is not available, e.g. Game without its pack.
// Game becomes available only when `gameReady` settles, so look once more then, unless the user has moved on.
export async function openStartTab(gameReady) {
    const open = () => {
        const first = _tabButtons().find((b) => !b.hidden && !b.classList.contains("wfm-tab-off"));
        if (first && !first.classList.contains("active")) first.click();
    };
    open();
    let touched = false;
    const onClick = () => { touched = true; };
    document.addEventListener("pointerdown", onClick, { once: true, capture: true });
    try { await gameReady; } catch { /* no game pack */ }
    document.removeEventListener("pointerdown", onClick, { capture: true });
    if (!touched && document.querySelector(".wfm-tabs > .wfm-tab:not(.wfm-tab-off)")?.dataset.tab === "game") open();
}

export function mountTabLayoutEditor(container) {
    if (!container) return;

    const render = (focus = null) => {
        const { order, hidden } = _currentLayout();
        const buttons = new Map(_tabButtons().map((b) => [b.dataset.tab, b]));
        const ids = order.filter((id) => !buttons.get(id).hidden);
        container.innerHTML = `
            <div class="wfm-tab-layout-list">
                ${ids.map((id, i) => {
                    const name = escapeHtml(buttons.get(id).textContent);
                    const fixed = id === ALWAYS_SHOWN;
                    return `<div class="wfm-tab-layout-row" draggable="true" data-id="${id}">
                        <span class="wfm-tab-layout-handle" aria-hidden="true">⠿</span>
                        <label><input type="checkbox" ${hidden.includes(id) ? "" : "checked"} ${fixed ? "disabled" : ""}> ${name}${fixed ? ` <small>${t("tabLayoutAlwaysShown")}</small>` : ""}</label>
                        <button type="button" class="wfm-btn wfm-btn-xs" data-move="up" title="${t("tabLayoutUp")}" aria-label="${t("tabLayoutUp")}: ${name}" ${i === 0 ? "disabled" : ""}>▲</button>
                        <button type="button" class="wfm-btn wfm-btn-xs" data-move="down" title="${t("tabLayoutDown")}" aria-label="${t("tabLayoutDown")}: ${name}" ${i === ids.length - 1 ? "disabled" : ""}>▼</button>
                    </div>`;
                }).join("")}
            </div>
            <button type="button" class="wfm-btn wfm-btn-sm" data-reset>${t("tabLayoutReset")}</button>`;

        // Rows are placed relative to another row, so unavailable tabs keep their position
        const place = (id, refId, after) => {
            const next = order.filter((x) => x !== id);
            next.splice(next.indexOf(refId) + (after ? 1 : 0), 0, id);
            _save({ order: next, hidden });
        };

        container.querySelector("[data-reset]").addEventListener("click", () => { _save(null); render(); });
        container.querySelectorAll(".wfm-tab-layout-row").forEach((row, i) => {
            const id = row.dataset.id;
            row.querySelector("input").addEventListener("change", (e) => {
                _save({ order, hidden: e.target.checked ? hidden.filter((x) => x !== id) : [...hidden, id] });
                render({ id, selector: "input" });
            });
            row.querySelectorAll("[data-move]").forEach((btn) => btn.addEventListener("click", () => {
                const up = btn.dataset.move === "up";
                place(id, ids[i + (up ? -1 : 1)], !up);
                render({ id, selector: `[data-move="${btn.dataset.move}"]` });
            }));

            const isAfter = (e) => { const r = row.getBoundingClientRect(); return e.clientY > r.top + r.height / 2; };
            const clearMarks = () => container.querySelectorAll(".wfm-drop-before, .wfm-drop-after").forEach((r) => r.classList.remove("wfm-drop-before", "wfm-drop-after"));
            const dragged = () => container.querySelector(".wfm-dragging")?.dataset.id;
            row.addEventListener("dragstart", (e) => {
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("text/plain", "");
                row.classList.add("wfm-dragging");
            });
            row.addEventListener("dragend", () => { row.classList.remove("wfm-dragging"); clearMarks(); });
            row.addEventListener("dragover", (e) => {
                if (!dragged()) return;
                e.preventDefault();
                clearMarks();
                if (dragged() !== id) row.classList.add(isAfter(e) ? "wfm-drop-after" : "wfm-drop-before");
            });
            row.addEventListener("drop", (e) => {
                const from = dragged();
                if (!from) return;
                e.preventDefault();
                if (from === id) return;
                place(from, id, isAfter(e));
                render();
            });
        });

        if (focus) {
            const row = container.querySelector(`[data-id="${focus.id}"]`);
            const target = row?.querySelector(focus.selector);
            // At either end the button used last is disabled now; keep keyboard focus on its row
            (target?.disabled ? row.querySelector("button:not(:disabled)") : target)?.focus();
        }
    };

    render();
    // The Game tab becomes available only after its pack has been detected
    document.querySelector('.wfm-tab[data-tab="settings"]')?.addEventListener("click", () => render());
}
