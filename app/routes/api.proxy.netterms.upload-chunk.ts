import type { ActionFunctionArgs } from "@remix-run/node";
import fs from "fs";
import path from "path";
import { authenticate } from "~/services/shopify.server";

export const config = { runtime: "nodejs" };

const UPLOAD_DIR = "/tmp/snap-b2b-chunks";

export async function action({ request }: ActionFunctionArgs) {
  try {
    await authenticate.public.appProxy(request);
    const formData = await request.formData();
    const chunk = formData.get("chunk") as File;
    const fileName = formData.get("fileName") as string;
    const fileId = formData.get("fileId") as string;
    const chunkIndex = formData.get("chunkIndex") as string;
    const totalChunks = formData.get("totalChunks") as string;

    if (!chunk || !fileName || !fileId || !chunkIndex || !totalChunks) {
      return new Response(JSON.stringify({ error: "Missing required fields" }), { status: 400 });
    }

    const dir = path.join(UPLOAD_DIR, fileId);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const chunkPath = path.join(dir, `chunk_${chunkIndex}`);
    const buffer = Buffer.from(await chunk.arrayBuffer());
    fs.writeFileSync(chunkPath, buffer);

    return new Response(JSON.stringify({ status: "ok" }), { status: 200 });
  } catch (error) {
    console.error("Chunk upload error:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), { status: 500 });
  }
}