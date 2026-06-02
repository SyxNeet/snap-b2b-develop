import type { ActionFunctionArgs } from "@remix-run/node";
import fs from "fs";
import path from "path";
import { uploadFileToShopify } from "~/domains/net-term/upload.server";
import { authenticate } from "~/services/shopify.server";

const UPLOAD_DIR = "/tmp/snap-b2b-chunks";

export const config = { runtime: "nodejs" };

// Function to detect MIME type from file extension
function getMimeTypeFromFileName(fileName: string): string {
  const ext = path.extname(fileName).toLowerCase();
  const mimeTypes: Record<string, string> = {
    // Images
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".gif": "image/gif",
    ".webp": "image/webp",
    ".svg": "image/svg+xml",
    ".bmp": "image/bmp",
    ".ico": "image/x-icon",
    ".tiff": "image/tiff",
    ".tif": "image/tiff",
    // Documents
    ".pdf": "application/pdf",
    ".doc": "application/msword",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".xls": "application/vnd.ms-excel",
    ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ".ppt": "application/vnd.ms-powerpoint",
    ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    // Text
    ".txt": "text/plain",
    ".csv": "text/csv",
    ".json": "application/json",
    ".xml": "application/xml",
    // Archives
    ".zip": "application/zip",
    ".rar": "application/x-rar-compressed",
    ".7z": "application/x-7z-compressed",
  };
  
  return mimeTypes[ext] || "application/octet-stream";
}

export async function action({ request }: ActionFunctionArgs) {
  try {
    const { fileName, fileId, totalChunks } = await request.json();
    if (!fileName || !fileId || !totalChunks) {
      return new Response(JSON.stringify({ error: "Missing required fields" }), { status: 400 });
    }
    const dir = path.join(UPLOAD_DIR, fileId);
    const assembledPath = path.join(dir, `assembled_${fileName}`);
    const writeStream = fs.createWriteStream(assembledPath);
    for (let i = 0; i < Number(totalChunks); i++) {
      const chunkPath = path.join(dir, `chunk_${i}`);
      if (!fs.existsSync(chunkPath)) {
        writeStream.close();
        return new Response(JSON.stringify({ error: `Missing chunk ${i}` }), { status: 400 });
      }
      const data = fs.readFileSync(chunkPath);
      writeStream.write(data);
    }
    writeStream.end();
    await new Promise<void>((resolve) => writeStream.on("finish", resolve));

    // Authenticate and upload to Shopify
    // No session needed for upload
    const { admin } = await authenticate.public.appProxy(request);
    const buffer = fs.readFileSync(assembledPath);
    
    // Detect MIME type from file extension
    const mimeType = getMimeTypeFromFileName(fileName);
    
    // Create a file-like object for Node.js environment with correct MIME type
    const file = {
      name: fileName,
      type: mimeType,
      size: buffer.length,
      arrayBuffer: async () => buffer
    } as unknown as File;
    
    const result = await uploadFileToShopify(buffer, admin, file);

    // Clean up
    fs.rmSync(dir, { recursive: true, force: true });

    return new Response(JSON.stringify(result), { status: 200 });
  } catch (error) {
    console.error("Assemble chunks error:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), { status: 500 });
  }
}