import "server-only";

// The UploadThing token is a base64 JSON blob that includes our app id.
// File URLs for this app are served from `<appId>.ufs.sh`, so we can pin the
// expected host and reject URLs that belong to someone else's app.
export function getUploadThingHost(): string | undefined {
  const token = process.env.UPLOADTHING_TOKEN;
  if (!token) return undefined;
  try {
    const decoded = JSON.parse(Buffer.from(token, "base64").toString("utf8"));
    return typeof decoded.appId === "string" && decoded.appId
      ? `${decoded.appId}.ufs.sh`
      : undefined;
  } catch {
    return undefined;
  }
}

export function isUploadThingConfigured() {
  return Boolean(process.env.UPLOADTHING_TOKEN);
}
