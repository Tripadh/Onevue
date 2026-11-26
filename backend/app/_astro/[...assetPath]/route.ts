import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { resolveTemplateArtifactsRoot } from "../../../lib/template-storage";
import { contentTypeForAssetPath } from "../../../lib/template-artifact-delivery";

export async function GET(req: Request, context: { params: Promise<{ assetPath: string[] }> }) {
  const { assetPath = [] } = await context.params;
  const posixPath = assetPath.join("/");
  const root = resolveTemplateArtifactsRoot();
  
  // Search in devportfolio first
  const candidate = path.join(root, "tpl-devportfolio", "1.0.0", "_astro", ...assetPath);
  if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    const data = fs.readFileSync(candidate);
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
