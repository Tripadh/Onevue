import * as QRCode from "qrcode";

export const DEFAULT_QR_SIZE = 360;
export const MIN_QR_SIZE = 80;
export const MAX_QR_SIZE = 1600;
export const DEFAULT_QR_ERROR_CORRECTION = "M" as const;

export type QrErrorCorrectionLevel = "L" | "M" | "Q" | "H";

export interface QrOptions {
  foreground?: string;
  background?: string;
  size?: number;
  margin?: number;
  errorCorrectionLevel?: QrErrorCorrectionLevel;
}

export function validateQrPayload(value: unknown): string {
  if (typeof value !== "string" || value.length === 0 || value.length > 2000) {
    throw new Error("QR payload must be a non-empty URL no longer than 2000 characters.");
  }
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("QR payload must be a valid URL.");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("QR payload must use http or https.");
  }
  return url.toString();
}

export function validateHexColor(value: unknown, fallback: string): string {
  if (value === undefined || value === null || value === "") return fallback;
  if (typeof value !== "string" || !/^#[0-9a-f]{6}$/i.test(value)) {
    throw new Error("QR colors must be six-digit hexadecimal values.");
  }
  return value;
}

export function normalizeQrOptions(options: QrOptions = {}) {
  const size = options.size === undefined ? DEFAULT_QR_SIZE : Number(options.size);
  if (!Number.isFinite(size) || size < MIN_QR_SIZE || size > MAX_QR_SIZE) {
    throw new Error(`QR size must be between ${MIN_QR_SIZE} and ${MAX_QR_SIZE}.`);
  }
  const margin = options.margin === undefined ? 1 : Number(options.margin);
  if (!Number.isInteger(margin) || margin < 0 || margin > 8) {
    throw new Error("QR margin must be an integer between 0 and 8.");
  }
  const errorCorrectionLevel = options.errorCorrectionLevel || DEFAULT_QR_ERROR_CORRECTION;
  if (!["L", "M", "Q", "H"].includes(errorCorrectionLevel)) {
    throw new Error("Invalid QR error correction level.");
  }
  return {
    color: {
      dark: validateHexColor(options.foreground, "#000000"),
      light: validateHexColor(options.background, "#ffffff"),
    },
    width: Math.round(size),
    margin,
    errorCorrectionLevel,
  } satisfies QRCode.QRCodeToDataURLOptions;
}

export function qrSvg(payload: string, options: QrOptions = {}): Promise<string> {
  return QRCode.toString(validateQrPayload(payload), {
    ...normalizeQrOptions(options),
    type: "svg",
  });
}

export function qrDataUrl(payload: string, options: QrOptions = {}): Promise<string> {
  return QRCode.toDataURL(validateQrPayload(payload), normalizeQrOptions(options));
}
