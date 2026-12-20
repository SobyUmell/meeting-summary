export function isAllowedRequest(request: Request) {
  const origin = request.headers.get("origin");
  const site = request.headers.get("sec-fetch-site");
  if (!origin || (site && site !== "same-origin")) return false;
  if (
    request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !==
    "application/json"
  )
    return false;
  if (process.env.VERCEL === "1") {
    return (
      [
        process.env.VERCEL_URL,
        process.env.VERCEL_PROJECT_PRODUCTION_URL,
        process.env.VERCEL_BRANCH_URL,
      ].some((host) => host && origin === "https://" + host) ||
      origin === process.env.APP_ORIGIN
    );
  }
  const url = new URL(request.url);
  const host = request.headers.get("host") ?? url.host;
  return (
    /^(localhost|127\.0\.0\.1|\[::1\])(:[0-9]+)?$/.test(host) &&
    origin === url.protocol + "//" + host
  );
}
