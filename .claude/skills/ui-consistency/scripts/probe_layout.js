/**
 * In-page layout probe: overflow and tap-target measurement at phone width.
 *
 * Why an iframe rather than resizing the window: window resizing does not
 * reliably change the viewport in this environment, and a backgrounded tab
 * renders at ~2 FPS so screenshots come back stale. Element geometry read from
 * a same-origin iframe is accurate regardless of tab visibility, which makes it
 * the one visual measurement you can trust here.
 *
 * Paste into the page console (or the browser automation JS tool) on any page
 * of the app, then:
 *
 *   await probeRoutes(['/', '/marketplace', '/events', '/login']);
 */

window.__mountProbe = (path, w = 390, h = 844) =>
    new Promise((resolve, reject) => {
        const existing = document.getElementById("__probe");
        if (existing) existing.remove();
        const frame = document.createElement("iframe");
        frame.id = "__probe";
        frame.style.cssText =
            `position:fixed;top:0;left:0;width:${w}px;height:${h}px;` +
            `z-index:2147483647;border:2px solid red;background:#fff`;
        frame.src = path;
        frame.onload = () => setTimeout(() => resolve(frame), 3500);
        frame.onerror = reject;
        document.body.appendChild(frame);
    });

window.__report = () => {
    const frame = document.getElementById("__probe");
    const doc = frame.contentDocument;
    const win = frame.contentWindow;
    const vw = win.innerWidth;

    const overflowing = [];
    doc.querySelectorAll("*").forEach((el) => {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) return;
        if (r.right > vw + 1 || r.left < -1) {
            overflowing.push({
                tag: el.tagName,
                text: (el.textContent || "").trim().slice(0, 40),
                left: Math.round(r.left),
                right: Math.round(r.right),
            });
        }
    });

    // 44px is the comfortable minimum for a finger; most of this app's users
    // are on phones, and several controls have shipped at 20-22px.
    const smallTargets = [];
    doc.querySelectorAll("button,a,[role=button],input,select").forEach((el) => {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) return;
        // A Next <Link> renders an inline <a>; when it wraps a block button the
        // anchor's own box collapses to text height while the button inside is
        // what actually receives the tap. Measuring the wrapper reports a
        // problem that does not exist.
        if (el.tagName === "A" && el.querySelector("button,[role=button]")) return;
        // Half-pixel tolerance: sub-pixel layout renders a 44px control at
        // 43.98, and reporting those as failures buries the real ones.
        if (r.height < 43.5 || r.width < 43.5) {
            smallTargets.push({
                tag: el.tagName,
                label: (el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 30),
                w: Math.round(r.width),
                h: Math.round(r.height),
                unlabeled: !(el.textContent || "").trim() && !el.getAttribute("aria-label"),
            });
        }
    });

    const de = doc.documentElement;
    return {
        path: win.location.pathname,
        viewport: vw,
        horizontalOverflow: de.scrollWidth > de.clientWidth,
        overflowing: overflowing.slice(0, 10),
        smallTargets: smallTargets.slice(0, 15),
        smallTargetCount: smallTargets.length,
    };
};

window.probeRoutes = async (routes) => {
    const rows = [];
    for (const route of routes) {
        try {
            await window.__mountProbe(route);
            rows.push(window.__report());
        } catch (err) {
            rows.push({ path: route, error: String(err) });
        }
    }
    const frame = document.getElementById("__probe");
    if (frame) frame.remove();
    return rows
        .map((r) =>
            r.error
                ? `${r.path.padEnd(20)} ERROR ${r.error}`
                : `${r.path.padEnd(20)} overflow=${r.horizontalOverflow ? "YES" : "no "} ` +
                  `small-targets=${r.smallTargetCount}` +
                  (r.smallTargets.filter((t) => t.unlabeled).length
                      ? `  unlabeled=${r.smallTargets.filter((t) => t.unlabeled).length}`
                      : "")
        )
        .join("\n");
};

console.log("probe ready — await probeRoutes(['/', '/marketplace'])");
