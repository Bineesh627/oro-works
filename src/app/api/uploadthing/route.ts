import { createRouteHandler } from "uploadthing/next";
import { ourFileRouter } from "@/lib/uploadthing/file-router";

// Without UPLOADTHING_TOKEN the SDK cannot start, so respond with a clear
// 503 instead of failing the whole route at import time.
const handlers = process.env.UPLOADTHING_TOKEN
  ? createRouteHandler({ router: ourFileRouter })
  : null;

const notConfigured = () =>
  Response.json({ error: "Uploads are not configured." }, { status: 503 });

export const GET = handlers?.GET ?? notConfigured;
export const POST = handlers?.POST ?? notConfigured;
