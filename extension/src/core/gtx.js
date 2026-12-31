// Free endpoint without a key. It is unofficial, so it may rate-limit or change.
const ENDPOINT = "https://translate.googleapis.com/translate_a/single";

export function buildUrl(text, target) {
  const query = new URLSearchParams({ client: "gtx", sl: "auto", tl: target, dt: "t", q: text });
  return `${ENDPOINT}?${query}`;
}

export function parseResponse(body) {
  const segments = body?.[0];
  if (!Array.isArray(segments)) throw new Error("unexpected engine response");
  return segments.map((segment) => segment[0] ?? "").join("");
}
