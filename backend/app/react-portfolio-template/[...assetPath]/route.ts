import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { resolveTemplateArtifactsRoot } from "../../../lib/template-storage";
import { contentTypeForAssetPath } from "../../../lib/template-artifact-delivery";
import { readStoredPreview, previewRoot } from "../../../lib/template-rendering/engine";
import { storedRuntimeFile } from "../../../lib/template-rendering/runtime-data";

export async function GET(req: Request, context: { params: Promise<{ assetPath: string[] }> }) {
  const { assetPath = [] } = await context.params;
  const posixPath = assetPath.join("/");
  const root = resolveTemplateArtifactsRoot();

  // 1. Check if it's a runtime file (e.g. data/profile.json) requested from a preview session
  const referer = req.headers.get("referer") || "";
  const previewMatch = referer.match(/\/api\/templates\/render\/([^/]+)/);
  if (previewMatch && previewMatch[1]) {
    const preview = readStoredPreview(previewRoot(), previewMatch[1]);
    if (preview) {
      const runtimeFile = storedRuntimeFile(preview, posixPath);
      if (runtimeFile.namespace && runtimeFile.content !== undefined) {
        return new NextResponse(runtimeFile.content, {
          status: 200,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Access-Control-Allow-Origin": "*",
          },
        });
      }
    }
  }

  // 2. Check in ryan modular template storage
  const candidate = path.join(root, "tpl-ryan-modular", "2.0.3", ...assetPath);
  if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    let data = fs.readFileSync(candidate);
    return new NextResponse(data, {
      status: 200,
      headers: {
        "Content-Type": contentTypeForAssetPath(posixPath),
        "Cache-Control": "public, max-age=31536000, immutable",
        "Access-Control-Allow-Origin": "*",
      },
    });
  }

  return NextResponse.json({ message: "Asset not found." }, { status: 404 });
}
