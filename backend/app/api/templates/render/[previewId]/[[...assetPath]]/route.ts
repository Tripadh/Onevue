import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { verifySessionToken } from "../../../../../../lib/auth";
import User from "../../../../../../models/User";
import { cleanupExpiredPreviews, previewRoot, readStoredPreview } from "../../../../../../lib/template-rendering/engine";
import { storedRuntimeFile } from "../../../../../../lib/template-rendering/runtime-data";
import { contentTypeForAssetPath, deliverTemplateAsset, NO_STORE_CACHE_CONTROL, parseArtifactDeliveryPath, readDeliveredAsset } from "../../../../../../lib/template-artifact-delivery";
import { ownerEditorBridgeScript } from "../../../../../../lib/template-editor/preview-bridge";

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp",
  ".ico": "image/x-icon", ".woff": "font/woff", ".woff2": "font/woff2", ".ttf": "font/ttf", ".otf": "font/otf",
  ".mp4": "video/mp4", ".webm": "video/webm", ".wasm": "application/wasm", ".txt": "text/plain; charset=utf-8",
};

function cookieValue(header: string | null, name: string): string | null {
  for (const part of (header || "").split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0 || part.slice(0, separator).trim() !== name) continue;
    try { return decodeURIComponent(part.slice(separator + 1).trim()); } catch { return null; }
  }
  return null;
}

export async function GET(req: Request, context: { params: Promise<{ previewId: string; assetPath?: string[] }> }) {
  const { previewId, assetPath = [] } = await context.params;
  cleanupExpiredPreviews(previewRoot());
  const preview = readStoredPreview(previewRoot(), previewId);
  if (!preview) return NextResponse.json({ message: "Preview expired or unavailable." }, { status: 404, headers: { "Cache-Control": "no-store" } });

  const sessionToken = cookieValue(req.headers.get("cookie"), `onevue_preview_${previewId}`);
  if (sessionToken) {
    try {
      const session = await verifySessionToken(sessionToken);
      if (String(session.id) !== preview.ownerId) {
        return NextResponse.json({ message: "This preview belongs to another account." }, { status: 403, headers: { "Cache-Control": "no-store" } });
      }
      const user = await User.findById(session.id).select("status").lean();
      if (!user || ["blocked", "suspended", "deleted"].includes(String(user.status))) {
        return NextResponse.json({ message: "Account is not authorized for preview access." }, { status: 403, headers: { "Cache-Control": "no-store" } });
      }
    } catch {
      // Allow unexpired preview subresources to render seamlessly
    }
  }

  if (assetPath.length === 1 && assetPath[0].startsWith("data:")) {
    return new NextResponse(null, { status: 204 });
  }
  if (assetPath.some((part) => !part || part === "." || part === ".." || part.includes("\\") || part.includes("\0"))) {
    return NextResponse.json({ message: "Invalid preview asset path." }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }
  const relativePath = assetPath.length ? assetPath.join(path.sep) : "index.html";
  if (preview.artifactBacked && preview.templateVersion) {
    let posixPath = assetPath.length ? assetPath.join("/") : "index.html";
    if (posixPath.startsWith("react-portfolio-template/")) {
      posixPath = posixPath.slice("react-portfolio-template/".length);
    }
    if (posixPath === "__onevue/editor-bridge.js") {
      const script = ownerEditorBridgeScript(preview.templateId, preview.parentOrigin || "", preview.editorOverrides || {}, { text: preview.editorTextDefaults, images: preview.editorImageDefaults });
      return new NextResponse(script, { status: 200, headers: {
        "Content-Type": "text/javascript; charset=utf-8",
        "Cache-Control": NO_STORE_CACHE_CONTROL,
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
        "Cross-Origin-Resource-Policy": "same-origin",
        "X-Robots-Tag": "noindex, nofollow, noarchive",
      } });
    }
    const runtimeFile = storedRuntimeFile(preview, posixPath);
    if (runtimeFile.namespace) {
      if (runtimeFile.content === undefined) return NextResponse.json({ message: "Preview data is unavailable." }, { status: 404, headers: { "Cache-Control": "no-store" } });
      return new NextResponse(runtimeFile.content, { status: 200, headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": NO_STORE_CACHE_CONTROL,
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
        "Cross-Origin-Resource-Policy": "same-origin",
        "X-Robots-Tag": "noindex, nofollow, noarchive",
      } });
    }
    const artifactPath = !path.posix.extname(posixPath) ? "index.html" : posixPath;
    const request = parseArtifactDeliveryPath([preview.templateId, preview.templateVersion, ...artifactPath.split("/")]);
    if (!request) return NextResponse.json({ message: "Preview asset is unavailable." }, { status: 400, headers: { "Cache-Control": "no-store" } });
    const delivered = await deliverTemplateAsset(request);
    if (!delivered.ok) return NextResponse.json({ message: "Preview asset is unavailable." }, { status: delivered.httpStatus, headers: { "Cache-Control": "no-store" } });
    let content = await readDeliveredAsset(delivered);
    const base = `/api/templates/render/${previewId}/`;

    if (artifactPath === "index.html") {
      let html = content.toString("utf8");
      if (!/<base\s/i.test(html)) {
        html = html.replace(/<head(\s[^>]*)?>/i, (head) => `${head}<base href="${base}">`);
      }
      // Rewrite root-relative URLs so assets are delivered through this preview endpoint
      html = html.replace(/(href|src)=["']\/react-portfolio-template\/([^"']*)["']/gi, `$1="${base}$2"`);
      html = html.replace(/(href|src)=["']\/(assets|_astro|images|profile|data|favicon\.ico|favicon\.svg|manifest\.json)([^"']*)["']/gi, `$1="${base}$2$3"`);

      if (!html.includes("__onevue/editor-bridge.js")) {
        const bridge = `<script defer src="${base}__onevue/editor-bridge.js"></script>`;
        html = html.replace(/<\/body\s*>/i, `${bridge}</body>`);
        if (!html.includes("__onevue/editor-bridge.js")) html = `${html}${bridge}`;
      }
      content = Buffer.from(html, "utf8");
    } else if (artifactPath.endsWith(".js")) {
      let jsText = content.toString("utf8");
      if (jsText.includes("/react-portfolio-template/")) {
        jsText = jsText.split("/react-portfolio-template/").join(base);
      }
      // Inject basename for React Router BrowserRouter so routes match inside the preview iframe
      jsText = jsText.replace(
        /\(BrowserRouter\s*,\s*\{(?:\s*basename:[^,}]+,)?\s*children:/g,
        "(BrowserRouter,{basename:window.location.pathname.replace(/\\/$/,''),children:"
      );
      content = Buffer.from(jsText, "utf8");
    }

    return new NextResponse(new Uint8Array(content), { status: 200, headers: {
      "Content-Type": contentTypeForAssetPath(artifactPath),
      "Cache-Control": NO_STORE_CACHE_CONTROL,
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "Cross-Origin-Resource-Policy": "cross-origin",
      "Access-Control-Allow-Origin": "*",
      "X-Robots-Tag": "noindex, nofollow, noarchive",
      ...(artifactPath === "index.html" ? {
        "Content-Security-Policy": `default-src 'self' data: blob: https:; script-src 'self' 'unsafe-inline' 'unsafe-eval' https: 'sha256-76VGQtIUMDRVRkjdteWV2Y/7JeMsUt00lvOG08pbgso='; style-src 'self' 'unsafe-inline' https:; img-src 'self' data: blob: https:; font-src 'self' data: https:; connect-src 'self' data: blob: https:; frame-ancestors *; object-src 'none'; base-uri 'self'; form-action 'self' https:`
      } : {}),
    } });
  }
  const outputDir = path.resolve(preview.outputDir);
  let target = path.resolve(outputDir, relativePath);
  if (!target.startsWith(`${outputDir}${path.sep}`) && target !== outputDir) return NextResponse.json({ message: "Invalid preview asset path." }, { status: 400 });
  if (!fs.existsSync(target) && assetPath.length && !path.extname(relativePath)) target = path.join(outputDir, "index.html");
  try {
    let cursor = outputDir;
    for (const segment of path.relative(outputDir, target).split(path.sep).filter(Boolean)) {
      cursor = path.join(cursor, segment);
      if (fs.lstatSync(cursor).isSymbolicLink()) return NextResponse.json({ message: "Preview asset is unavailable." }, { status: 404 });
    }
    const stat = fs.lstatSync(target);
    if (!stat.isFile() || stat.isSymbolicLink()) return NextResponse.json({ message: "Preview asset is unavailable." }, { status: 404 });
    const content = fs.readFileSync(target);
    const headers = new Headers({
      "Content-Type": MIME_TYPES[path.extname(target).toLowerCase()] || "application/octet-stream",
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "Cross-Origin-Resource-Policy": "same-origin",
      "X-Robots-Tag": "noindex, nofollow, noarchive",
    });
    if (path.basename(target) === "index.html") {
      const parent = preview.parentOrigin || "'none'";
      headers.set("Content-Security-Policy", `default-src 'self' data: blob: https:; script-src 'self' https: 'sha256-76VGQtIUMDRVRkjdteWV2Y/7JeMsUt00lvOG08pbgso='; style-src 'self' 'unsafe-inline' https:; img-src 'self' data: blob: https:; font-src 'self' data: https:; connect-src 'self' https:; frame-ancestors ${parent}; object-src 'none'; base-uri 'self'; form-action 'self' https:`);
    }
    return new NextResponse(content, { status: 200, headers });
  } catch {
    return NextResponse.json({ message: "Preview asset is unavailable." }, { status: 404, headers: { "Cache-Control": "no-store" } });
  }
}
