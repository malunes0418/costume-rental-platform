/**
 * Live before/after preview.
 * Original Next app: 3100. Refined Next app: 3000.
 * This process serves the comparison UI and two same-path proxies that
 * inject a scroll/spacing bridge into HTML responses.
 */
import http from "node:http";
import { request as httpRequest } from "node:http";

const UI_PORT = Number(process.env.COMPARE_PORT || 3099);
const BEFORE_PROXY_PORT = 3110;
const AFTER_PROXY_PORT = 3010;
const BEFORE_TARGET = Number(process.env.BEFORE_PORT || 3100);
const AFTER_TARGET = Number(process.env.AFTER_PORT || 3000);

const BRIDGE = `<style id="compare-spacing-style">
html.compare-spacing * {
  outline: 1px solid oklch(0.68 0.16 28 / 0.38);
  outline-offset: -1px;
}
</style>
<script id="compare-bridge">
(function () {
  var SOURCE = "snapcos-compare";
  var lock = false;
  function send(msg) {
    try { parent.postMessage(Object.assign({ source: SOURCE }, msg), "*"); } catch (e) {}
  }
  function pathOf() { return location.pathname + location.search; }
  window.addEventListener("scroll", function () {
    if (lock) return;
    send({ type: "scroll", y: window.scrollY, path: pathOf() });
  }, { passive: true });
  window.addEventListener("message", function (event) {
    var data = event.data;
    if (!data || data.source !== "snapcos-compare-host") return;
    if (data.type === "scroll") {
      lock = true;
      window.scrollTo(0, data.y);
      setTimeout(function () { lock = false; }, 60);
    }
    if (data.type === "spacing") {
      document.documentElement.classList.toggle("compare-spacing", !!data.on);
    }
  });
  document.addEventListener("click", function (event) {
    var anchor = event.target && event.target.closest ? event.target.closest("a[href]") : null;
    if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
    var url;
    try { url = new URL(anchor.href, location.href); } catch (e) { return; }
    if (url.origin !== location.origin) return;
    send({ type: "nav", path: url.pathname + url.search });
  }, true);
  send({ type: "ready", path: pathOf() });
})();
</script>`;

function proxyRequest(req, res, targetPort) {
  const headers = { ...req.headers, host: `127.0.0.1:${targetPort}` };
  delete headers["accept-encoding"];

  const upstream = httpRequest(
    {
      hostname: "127.0.0.1",
      port: targetPort,
      path: req.url,
      method: req.method,
      headers,
    },
    (upstreamRes) => {
      const type = String(upstreamRes.headers["content-type"] || "");
      if (!type.includes("text/html")) {
        res.writeHead(upstreamRes.statusCode || 502, upstreamRes.headers);
        upstreamRes.pipe(res);
        return;
      }

      const chunks = [];
      upstreamRes.on("data", (chunk) => chunks.push(chunk));
      upstreamRes.on("end", () => {
        let html = Buffer.concat(chunks).toString("utf8");
        if (html.includes("</head>")) {
          html = html.replace("</head>", `${BRIDGE}</head>`);
        } else {
          html = BRIDGE + html;
        }
        const out = { ...upstreamRes.headers };
        delete out["content-length"];
        delete out["content-encoding"];
        res.writeHead(upstreamRes.statusCode || 200, out);
        res.end(html);
      });
    }
  );

  upstream.on("error", () => {
    if (!res.headersSent) {
      res.writeHead(502, { "content-type": "text/plain; charset=utf-8" });
    }
    res.end(`Preview upstream on port ${targetPort} is not reachable.`);
  });

  req.pipe(upstream);
}

function proxyUpgrade(req, socket, head, targetPort) {
  const headers = { ...req.headers, host: `127.0.0.1:${targetPort}` };
  const upstream = httpRequest({
    hostname: "127.0.0.1",
    port: targetPort,
    path: req.url,
    method: req.method,
    headers,
  });

  upstream.on("upgrade", (upstreamRes, upstreamSocket, upstreamHead) => {
    const lines = [`HTTP/1.1 ${upstreamRes.statusCode} ${upstreamRes.statusMessage || ""}`];
    for (const [key, value] of Object.entries(upstreamRes.headers)) {
      if (Array.isArray(value)) {
        for (const item of value) lines.push(`${key}: ${item}`);
      } else if (value) {
        lines.push(`${key}: ${value}`);
      }
    }
    socket.write(`${lines.join("\r\n")}\r\n\r\n`);
    if (upstreamHead?.length) socket.write(upstreamHead);
    upstreamSocket.pipe(socket);
    socket.pipe(upstreamSocket);
    upstreamSocket.on("error", () => socket.destroy());
    socket.on("error", () => upstreamSocket.destroy());
  });

  upstream.on("error", () => socket.destroy());
  upstream.end();
}

function createProxy(listenPort, targetPort) {
  const server = http.createServer((req, res) => proxyRequest(req, res, targetPort));
  server.on("upgrade", (req, socket, head) => proxyUpgrade(req, socket, head, targetPort));
  server.listen(listenPort, "0.0.0.0");
  return server;
}

const ui = http.createServer((req, res) => {
  if (req.url === "/health") {
    res.writeHead(200, { "content-type": "text/plain" });
    res.end("ok");
    return;
  }
  res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
  res.end(PAGE);
});

ui.listen(UI_PORT, "0.0.0.0");
createProxy(BEFORE_PROXY_PORT, BEFORE_TARGET);
createProxy(AFTER_PROXY_PORT, AFTER_TARGET);

console.log(`Comparison UI http://127.0.0.1:${UI_PORT}`);
console.log(`Before proxy :${BEFORE_PROXY_PORT} -> ${BEFORE_TARGET}`);
console.log(`After proxy  :${AFTER_PROXY_PORT} -> ${AFTER_TARGET}`);

const PAGE = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>SnapCos before and after</title>
  <style>
    :root {
      color-scheme: light;
      --ink: oklch(0.22 0.02 30);
      --muted: oklch(0.48 0.02 30);
      --line: oklch(0.88 0.012 60);
      --paper: oklch(0.97 0.012 60);
      --card: oklch(0.995 0.006 60);
      --coral: oklch(0.62 0.16 28);
      --coral-soft: oklch(0.95 0.03 28);
    }
    * { box-sizing: border-box; }
    html, body { margin: 0; height: 100%; }
    body {
      font-family: "Source Sans 3", "Segoe UI", sans-serif;
      color: var(--ink);
      background: var(--paper);
      display: flex;
      flex-direction: column;
      min-height: 100%;
    }
    header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.75rem 1rem;
      padding: 0.7rem 1rem;
      border-bottom: 1px solid var(--line);
      background: var(--card);
    }
    h1 {
      margin: 0;
      font-size: 0.95rem;
      letter-spacing: -0.03em;
    }
    h1 span { color: var(--coral); }
    p.note {
      margin: 0;
      flex: 1 1 16rem;
      color: var(--muted);
      font-size: 0.78rem;
      line-height: 1.35;
    }
    .controls {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.45rem;
    }
    label {
      display: flex;
      align-items: center;
      gap: 0.35rem;
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--muted);
    }
    select, button {
      font: inherit;
      color: var(--ink);
      background: var(--card);
      border: 1px solid var(--line);
      border-radius: 999px;
      padding: 0.35rem 0.75rem;
    }
    button { cursor: pointer; }
    button[aria-pressed="true"] {
      background: var(--coral);
      border-color: var(--coral);
      color: white;
    }
    .stage {
      flex: 1;
      min-height: 0;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.75rem;
      padding: 0.75rem;
    }
    body[data-panes="one"] .stage { grid-template-columns: 1fr; }
    body[data-panes="one"] .pane[hidden] { display: none; }
    .pane {
      min-width: 0;
      min-height: 0;
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
    }
    .pane-label {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 0.5rem;
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
    }
    .pane-label em { font-style: normal; color: var(--muted); letter-spacing: 0; text-transform: none; font-weight: 600; }
    .before .pane-label strong { color: var(--muted); }
    .after .pane-label strong { color: var(--coral); }
    .frame-wrap {
      flex: 1;
      min-height: 0;
      overflow: auto;
      border: 1px solid var(--line);
      border-radius: 0.9rem;
      background:
        linear-gradient(45deg, oklch(0.94 0.01 60) 25%, transparent 25%) 0 0 / 16px 16px,
        linear-gradient(-45deg, oklch(0.94 0.01 60) 25%, transparent 25%) 0 8px / 16px 16px,
        var(--card);
      display: flex;
      justify-content: center;
      align-items: center;
      padding: 0.75rem;
    }
    .device {
      background: white;
      border-radius: 0.7rem;
      box-shadow: 0 10px 30px oklch(0.2 0.02 30 / 0.12);
      overflow: hidden;
      transform-origin: top left;
    }
    iframe {
      display: block;
      border: 0;
      background: white;
    }
    .switch { display: none; }
    @media (max-width: 980px) {
      .switch { display: inline-flex; }
    }
  </style>
</head>
<body>
  <header>
    <h1>Snap<span>Cos</span> density comparison</h1>
    <p class="note">Live pages, same route and viewport. Original stays on main. The refined layout is on this branch and is not merged.</p>
    <div class="controls">
      <label>Page
        <select id="page"></select>
      </label>
      <label>Viewport
        <select id="viewport">
          <option value="desktop">Desktop 1280</option>
          <option value="pane">Fit pane</option>
          <option value="tablet">Tablet 768</option>
          <option value="mobile">Mobile 390</option>
        </select>
      </label>
      <button type="button" id="sync" aria-pressed="true">Sync scroll</button>
      <button type="button" id="spacing" aria-pressed="false">Show spacing</button>
      <span class="switch">
        <button type="button" id="show-before" aria-pressed="true">Before</button>
        <button type="button" id="show-after" aria-pressed="false">After</button>
      </span>
    </div>
  </header>
  <main class="stage">
    <section class="pane before" id="pane-before">
      <div class="pane-label"><strong>Before</strong><em>main</em></div>
      <div class="frame-wrap"><div class="device" id="device-before"><iframe id="frame-before" title="Original website"></iframe></div></div>
    </section>
    <section class="pane after" id="pane-after">
      <div class="pane-label"><strong>After</strong><em>refined</em></div>
      <div class="frame-wrap"><div class="device" id="device-after"><iframe id="frame-after" title="Refined website"></iframe></div></div>
    </section>
  </main>
  <script>
    const PAGES = [
      { id: "home", label: "Marketplace", path: "/" },
      { id: "costume", label: "Costume detail", path: "/costumes/1" },
      { id: "vendor", label: "Vendor house", path: "/vendors/2" },
      { id: "login", label: "Log in", path: "/login" },
      { id: "register", label: "Register", path: "/register" }
    ];
    const VIEWPORTS = {
      desktop: { width: 1280, height: 800 },
      tablet: { width: 768, height: 960 },
      mobile: { width: 390, height: 780 }
    };
    const pageSelect = document.querySelector("#page");
    const viewportSelect = document.querySelector("#viewport");
    const syncButton = document.querySelector("#sync");
    const spacingButton = document.querySelector("#spacing");
    const beforeFrame = document.querySelector("#frame-before");
    const afterFrame = document.querySelector("#frame-after");
    const beforeDevice = document.querySelector("#device-before");
    const afterDevice = document.querySelector("#device-after");
    const host = location.hostname;
    const beforeOrigin = location.protocol + "//" + host + ":3110";
    const afterOrigin = location.protocol + "//" + host + ":3010";
    let syncScroll = true;
    let showSpacing = false;
    let applyingNav = false;

    for (const page of PAGES) {
      const option = document.createElement("option");
      option.value = page.path;
      option.textContent = page.label;
      pageSelect.append(option);
    }

    function currentPath() {
      return pageSelect.value || "/";
    }

    function frameSrc(origin, path) {
      return origin + (path.startsWith("/") ? path : "/" + path);
    }

    function loadBoth(path) {
      applyingNav = true;
      beforeFrame.src = frameSrc(beforeOrigin, path);
      afterFrame.src = frameSrc(afterOrigin, path);
      const known = PAGES.some((page) => page.path === path);
      if (known) pageSelect.value = path;
      setTimeout(() => { applyingNav = false; }, 400);
    }

    function layout() {
      const narrow = window.innerWidth <= 980;
      document.body.dataset.panes = narrow ? "one" : "two";
      const panes = narrow ? 1 : 2;
      const wrap = document.querySelector(".frame-wrap");
      const available = Math.max(320, wrap.clientWidth - 28);
      const availableHeight = Math.max(420, wrap.clientHeight - 28);
      const mode = viewportSelect.value;
      let spec;
      let scale;
      if (mode === "pane") {
        spec = { width: Math.floor(available), height: Math.floor(availableHeight) };
        scale = 1;
      } else {
        const preset = VIEWPORTS[mode] || VIEWPORTS.desktop;
        scale = Math.min(1, available / preset.width);
        spec = {
          width: preset.width,
          height: Math.max(preset.height, Math.floor(availableHeight / scale))
        };
      }
      for (const device of [beforeDevice, afterDevice]) {
        device.style.width = spec.width + "px";
        device.style.height = spec.height + "px";
        device.style.transform = "scale(" + scale + ")";
        device.style.marginRight = (spec.width * (scale - 1)) + "px";
        device.style.marginBottom = (spec.height * (scale - 1)) + "px";
      }
      for (const frame of [beforeFrame, afterFrame]) {
        frame.style.width = spec.width + "px";
        frame.style.height = spec.height + "px";
      }
    }

    function post(frame, message) {
      if (!frame.contentWindow) return;
      frame.contentWindow.postMessage(Object.assign({ source: "snapcos-compare-host" }, message), "*");
    }

    function broadcast(message) {
      post(beforeFrame, message);
      post(afterFrame, message);
    }

    pageSelect.addEventListener("change", () => loadBoth(currentPath()));
    viewportSelect.addEventListener("change", layout);
    window.addEventListener("resize", layout);
    const frameObserver = new ResizeObserver(() => layout());
    document.querySelectorAll(".frame-wrap").forEach((wrap) => frameObserver.observe(wrap));

    syncButton.addEventListener("click", () => {
      syncScroll = !syncScroll;
      syncButton.setAttribute("aria-pressed", String(syncScroll));
    });

    spacingButton.addEventListener("click", () => {
      showSpacing = !showSpacing;
      spacingButton.setAttribute("aria-pressed", String(showSpacing));
      broadcast({ type: "spacing", on: showSpacing });
    });

    function setPane(which) {
      const narrow = window.innerWidth <= 980;
      document.querySelector("#pane-before").hidden = narrow && which !== "before";
      document.querySelector("#pane-after").hidden = narrow && which !== "after";
      document.querySelector("#show-before").setAttribute("aria-pressed", String(which === "before"));
      document.querySelector("#show-after").setAttribute("aria-pressed", String(which === "after"));
      layout();
    }
    document.querySelector("#show-before").addEventListener("click", () => setPane("before"));
    document.querySelector("#show-after").addEventListener("click", () => setPane("after"));

    window.addEventListener("message", (event) => {
      const data = event.data;
      if (!data || data.source !== "snapcos-compare") return;
      const fromBefore = event.origin === beforeOrigin;
      const fromAfter = event.origin === afterOrigin;
      if (!fromBefore && !fromAfter) return;
      if (data.type === "ready") {
        post(fromBefore ? beforeFrame : afterFrame, { type: "spacing", on: showSpacing });
      }
      if (data.type === "scroll" && syncScroll) {
        post(fromBefore ? afterFrame : beforeFrame, { type: "scroll", y: data.y });
      }
      if (data.type === "nav" && !applyingNav && data.path) {
        const other = fromBefore ? afterFrame : beforeFrame;
        const otherOrigin = fromBefore ? afterOrigin : beforeOrigin;
        const next = frameSrc(otherOrigin, data.path);
        if (other.src !== next && !other.src.endsWith(data.path)) {
          applyingNav = true;
          other.src = next;
          const known = PAGES.find((page) => page.path === data.path);
          if (known) pageSelect.value = known.path;
          setTimeout(() => { applyingNav = false; }, 500);
        }
      }
    });

    loadBoth("/");
    layout();
    window.matchMedia("(max-width: 980px)").addEventListener("change", () => setPane("after"));
  </script>
</body>
</html>`;
