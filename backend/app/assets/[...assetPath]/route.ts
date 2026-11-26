import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { resolveTemplateArtifactsRoot } from "../../../lib/template-storage";
import { contentTypeForAssetPath } from "../../../lib/template-artifact-delivery";

export async function GET(req: Request, context: { params: Promise<{ assetPath: string[] }> }) {
  const { assetPath = [] } = await context.params;
  const posixPath = assetPath.join("/");
  const root = resolveTemplateArtifactsRoot();

  // Search across templates that have an assets directory
  const templates = ["tpl-mayank-vite/1.0.0", "tpl-ryan-modular/2.0.3", "tpl-devportfolio/1.0.0"];
  for (const t of templates) {
    const candidate = path.join(root, ...t.split("/"), "assets", ...assetPath);
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      let data = fs.readFileSync(candidate);
      // For ryan modular JS bundle, adjust base URL if needed
      if (candidate.endsWith(".js")) {
        let text = data.toString("utf8");
        if (text.includes("/react-portfolio-template/")) {
          text = text.split("/react-portfolio-template/").join("/");
        }
        text = text.replace(
          /\(BrowserRouter\s*,\s*\{(?:\s*basename:[^,}]+,)?\s*children:/g,
          "(BrowserRouter,{basename:window.location.pathname.replace(/\\/$/,''),children:"
        );
        data = Buffer.from(text, "utf8");
      }
      return new NextResponse(data, {
        status: 200,
        headers: {
          "Content-Type": contentTypeForAssetPath(posixPath),
          "Cache-Control": "public, max-age=31536000, immutable",
          "Access-Control-Allow-Origin": "*",
        },
      });
    }
  }
  return NextResponse.json({ message: "Asset not found." }, { status: 404 });
}
