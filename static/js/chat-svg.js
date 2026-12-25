/**
 * chat-svg.js — SVG code written by a chat model: repair it for display, clean it for saving.
 * Ported from ComfyUI Comic Creator (chat-svg.js / svg-sanitize.js).
 *
 * The chat shows SVGs only as <img src="data:...">, where browsers run no scripts and load nothing
 * from outside. A saved file can be opened directly, so it always goes through sanitizeSvgCode().
 */

const SVG_NS = "http://www.w3.org/2000/svg";
const XLINK_NS = "http://www.w3.org/1999/xlink";

const _parse = (code) => {
    const doc = new DOMParser().parseFromString(code, "image/svg+xml");
    return doc.querySelector("parsererror") ? null : doc.documentElement;
};
const _text = (root) => new XMLSerializer().serializeToString(root);

export const svgDataUrl = (code) => `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(code)))}`;

/**
 * Small models leave out xmlns / viewBox or write an attribute twice. Fix that here instead of asking
 * the model again. Code that is fine, or too broken to read, comes back unchanged.
 */
export function repairSvg(code) {
    const at = code.search(/<svg[\s>]/i);
    if (at < 0) return code;
    const src = code.slice(at).replace(/^<svg\b([^>]*)/i, (_, attrs) => {
        let add = "";
        if (!/\sxmlns\s*=/.test(attrs)) add += ` xmlns="${SVG_NS}"`;
        if (/xlink:/.test(code) && !/xmlns:xlink\s*=/.test(attrs)) add += ` xmlns:xlink="${XLINK_NS}"`;
        return `<svg${add}${attrs}`;
    });
    let root = _parse(src);
    let changed = src !== code;
    if (!root) {
        // Not well-formed XML, but readable as HTML: normalise it and read it again
        const loose = new DOMParser().parseFromString(src, "text/html").querySelector("svg");
        root = loose && _parse(_text(loose));
        if (!root) return code;
        changed = true;
    }
    if (root.localName !== "svg" || root.namespaceURI !== SVG_NS) return code;
    if (!root.hasAttribute("viewBox")) {
        const [w, h] = ["width", "height"].map((k) => (/^\s*[\d.]+(px)?\s*$/.test(root.getAttribute(k) || "") ? parseFloat(root.getAttribute(k)) : 0));
        if (w > 0 && h > 0) {
            root.setAttribute("viewBox", `0 0 ${w} ${h}`);
            changed = true;
        }
    }
    return changed ? _text(root) : code;
}

const ALLOWED_TAGS = new Set([
    "svg", "g", "defs", "symbol", "use", "path", "rect", "circle", "ellipse", "line", "polyline", "polygon",
    "text", "tspan", "textPath", "image", "title", "desc", "marker", "style",
    "linearGradient", "radialGradient", "stop", "clipPath", "mask", "pattern", "filter",
    "feGaussianBlur", "feOffset", "feBlend", "feColorMatrix", "feComposite", "feFlood", "feMerge", "feMergeNode", "feMorphology",
    "feDropShadow", "feComponentTransfer", "feFuncR", "feFuncG", "feFuncB", "feFuncA", "feTurbulence", "feDisplacementMap", "feTile",
]);
const SAFE_HREF = /^(#[\w.:-]+|data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+)$/i;
const SAFE_URL = /url\((['"]?)(#[^'"()\\]+|data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+)\1\)/gi;
// CSS that can load something from outside. "\" can hide a function name (u\72l), so it is refused as well
const UNSAFE_VALUE = /\\|(?:url|src|image-set|cross-fade|expression)\(|@import/i;
const _unsafeCss = (value) => UNSAFE_VALUE.test(value.replace(SAFE_URL, ""));

/** Allow-list clean-up: no scripts, event handlers, animation or external references. Throws if it is not an SVG. */
export function sanitizeSvgCode(code) {
    const root = _parse(code);
    if (!root || root.localName !== "svg" || root.namespaceURI !== SVG_NS) throw new Error("Invalid SVG");
    const doc = root.ownerDocument;
    const walker = doc.createTreeWalker(root, NodeFilter.SHOW_COMMENT | NodeFilter.SHOW_PROCESSING_INSTRUCTION | NodeFilter.SHOW_CDATA_SECTION);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const n of nodes) {
        if (n.nodeType === Node.CDATA_SECTION_NODE) n.replaceWith(doc.createTextNode(n.data));
        else n.remove();
    }
    for (const el of [root, ...root.querySelectorAll("*")]) {
        if (el !== root && !root.contains(el)) continue;   // already removed with its parent
        // Browsers read only the text directly inside <style>. Flatten it first, so that child elements cannot
        // split "@import" and make the checked text differ from the CSS that is applied
        if (el.localName === "style") el.textContent = el.textContent;
        if (!ALLOWED_TAGS.has(el.localName) || el.namespaceURI !== SVG_NS || (el.localName === "style" && _unsafeCss(el.textContent))) {
            el.remove();
            continue;
        }
        for (const attr of [...el.attributes]) {
            const name = attr.name.toLowerCase();
            const value = attr.value.replace(/[\u0000-\u0020\u007f-\u009f]/g, "");
            const isHref = name === "href" || name.endsWith(":href");
            if (name.startsWith("on") || (isHref ? !SAFE_HREF.test(value) : _unsafeCss(value))) el.removeAttributeNode(attr);
        }
    }
    return _text(root);
}
