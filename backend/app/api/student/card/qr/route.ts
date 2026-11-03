import { NextResponse } from "next/server";
import { qrDataUrl, qrSvg } from "../../../../../lib/qr";
import type { QrOptions } from "../../../../../lib/qr";

export async function OPTIONS() {
  return NextResponse.json({}, { status: 200 });
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const data = searchParams.get("data") || searchParams.get("url");

    if (!data) {
      return NextResponse.json(
        { message: "Query parameter 'data' or 'url' is required." },
        { status: 400 }
      );
    }

    const format = searchParams.get("format") || "svg";
    if (format !== "svg" && format !== "png") {
      return NextResponse.json({ message: "QR format must be svg or png." }, { status: 400 });
    }
    const options: QrOptions = {
      foreground: searchParams.get("fg") || undefined,
      background: searchParams.get("bg") || undefined,
      size: searchParams.has("size") ? Number(searchParams.get("size")) : undefined,
      margin: searchParams.has("margin") ? Number(searchParams.get("margin")) : undefined,
      errorCorrectionLevel: (searchParams.get("ec") || undefined) as QrOptions["errorCorrectionLevel"],
    };

    if (format === "svg") {
      const svg = await qrSvg(data, options);
      return new Response(svg, {
        status: 200,
        headers: {
          "Content-Type": "image/svg+xml",
          "Cache-Control": "public, max-age=86400, stale-while-revalidate=43200",
        },
      });
    }

    const dataUrl = await qrDataUrl(data, options);
    return NextResponse.json({ success: true, dataUrl }, { status: 200 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    const status = /QR payload|QR colors|QR size|QR margin|error correction|valid URL|http or https/i.test(message)
      ? 400
      : 500;
    return NextResponse.json({ message }, { status });
  }
}
