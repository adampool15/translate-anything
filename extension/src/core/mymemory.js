// Documented free API used as a backup. Small daily quota and 500 bytes per request.
const ENDPOINT = "https://api.mymemory.translated.net/get";
const MAX_BYTES = 500;

export function buildMyMemoryUrl(text, target) {
  if (new TextEncoder().encode(text).length > MAX_BYTES) throw new Error("text too long");
  const query = new URLSearchParams({ q: text, langpair: `autodetect|${target}` });
  return `${ENDPOINT}?${query}`;
}

export function parseMyMemory(body) {
  if (Number(body?.responseStatus) !== 200) {
    throw new Error(`MyMemory status ${body?.responseStatus}`);
  }
  return body.responseData.translatedText;
}
