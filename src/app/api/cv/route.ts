import { readFile } from "node:fs/promises";
import { join } from "node:path";

const CV_FILE_PATH = join(process.cwd(), "public", "cv.pdf");
const FALLBACK_BASENAME = "sekhudin-cv";
const MAX_BASENAME_LENGTH = 100;

function toDownloadFileName(configuredName: string | undefined): string {
  const basename = (configuredName ?? "")
    .trim()
    .replace(/\.pdf$/i, "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_BASENAME_LENGTH)
    .replace(/-+$/g, "");

  return `${basename || FALLBACK_BASENAME}.pdf`;
}

type DownloadError = {
  status: number;
  message: string;
};

function mapDownloadError(error: unknown): DownloadError {
  const status: number =
    error instanceof Error && "code" in error && error.code === "ENOENT" ? 404 : 500;

  const message =
    status === 404 ? "CV is currently unavailable." : "An internal server error occurred.";

  return { status, message };
}

export async function GET() {
  try {
    const fileName = toDownloadFileName(process.env.CV_DOWNLOAD_NAME);
    const file: Buffer = await readFile(CV_FILE_PATH);

    const body = new Uint8Array(file);

    return new Response(body, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Content-Length": String(body.byteLength),
        "Cache-Control": "no-store",
      },
    });
  } catch (error: unknown) {
    const { status, message } = mapDownloadError(error);

    return new Response(message, {
      status,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }
}
