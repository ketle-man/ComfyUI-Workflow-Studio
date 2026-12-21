/**
 * Chat store - keeps the AI TOOL chats on the ComfyUI side (/api/wfm/ai-chats).
 *
 * A saved chat has the history (what the LLM gets), the log (what the bubbles are rebuilt from)
 * and the attached images, each stored once and scaled down. No DOM or app imports here.
 */

import { isStudioResult, markStudioResult } from "./chat-tools.js";

const API = "/api/wfm/ai-chats";
const MAX_IMAGE_SIDE = 1024;
const CHECK_STATUSES = ["pass", "uncertain", "fail"];

const _shrunk = new WeakMap(); // attached image object -> promise of the smaller copy

async function _request(path, body) {
    const res = await fetch(API + path, body && {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(data.error || `HTTP ${res.status}`), { status: res.status });
    return data;
}

// Not crypto.randomUUID(): it is missing when the page is opened over plain http from another PC.
const _newId = () => (Date.now().toString(36) + Math.random().toString(36).slice(2, 12)).padEnd(16, "0");

export const newSession = () => ({ id: "", base: "" });
export const listChats = async () => (await _request("")).chats;
export const deleteChat = (id) => _request("/delete", { id });

/** Save under session.id. If another tab changed that chat, keep both: this one gets a new id. */
export async function saveChat(session, title, body) {
    const isNew = !session.id;
    session.id ||= _newId();
    const send = () => _request("/save", { id: session.id, title, base: session.base, body });
    let saved;
    try {
        saved = await send();
    } catch (e) {
        if (e.status !== 409) {
            if (isNew) session.id = "";
            throw e;
        }
        Object.assign(session, { id: _newId(), base: "" });
        saved = await send();
    }
    session.base = saved.updated_at;
}

/** @returns {{session, history, log, lastRequest}} */
export async function loadChat(id) {
    const data = await _request(`/item?id=${encodeURIComponent(id)}`);
    return { session: { id: data.id, base: data.updated_at }, ...unpackChat(data.body) };
}

/** Plain-data copy of a chat. The copy is taken before the first await, so the chat may go on changing. */
export async function packChat({ history, log, lastRequest }) {
    const images = [];
    const ref = (img) => {
        const i = images.indexOf(img);
        return i >= 0 ? i : images.push(img) - 1;
    };
    const body = {
        lastRequest,
        history: history.map((m) => ({
            ...m,
            ...(m.images ? { images: m.images.map(ref) } : {}),
            ...(isStudioResult(m) ? { studio: true } : {}),
        })),
        log: log.map((e) => (e.image ? { ...e, image: ref(e.image) } : { ...e })),
    };
    body.images = await Promise.all(images.map(_shrink));
    return body;
}

export function unpackChat(body) {
    const images = (body.images || []).filter((i) => i?.base64);
    const history = (body.history || []).map(({ studio, ...m }) => {
        if (m.images) m.images = m.images.map((i) => images[i]).filter(Boolean);
        if (studio) markStudioResult(m);
        return m;
    });
    const log = (body.log || []).map((e) => {
        if (e.type === "check") {
            return { ...e, result: { ...e.result, items: (e.result?.items || []).filter((it) => CHECK_STATUSES.includes(it.status)) } };
        }
        return "image" in e ? { ...e, image: images[e.image] } : e;
    });
    for (const img of images) _shrunk.set(img, Promise.resolve(img)); // already small
    return { history, log, lastRequest: String(body.lastRequest || "") };
}

function _shrink(img) {
    if (!_shrunk.has(img)) {
        _shrunk.set(img, _toSmallJpeg(img).catch(() => ({ base64: img.base64, mimeType: img.mimeType })));
    }
    return _shrunk.get(img);
}

async function _toSmallJpeg({ base64, mimeType }) {
    const el = new Image();
    el.src = `data:${mimeType};base64,${base64}`;
    await el.decode();
    const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(el.naturalWidth, el.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(el.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(el.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff"; // JPEG has no transparency
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(el, 0, 0, canvas.width, canvas.height);
    return { base64: canvas.toDataURL("image/jpeg", 0.88).split(",")[1], mimeType: "image/jpeg" };
}
