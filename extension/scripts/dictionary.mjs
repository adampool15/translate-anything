// Downloads the FreeDict+WikDict English-Spanish dictionary (CC BY-SA 4.0) and compacts it.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

const VERSION = "2026.12.07";
const URL_ = `https://download.freedict.org/dictionaries/eng-spa/${VERSION}/freedict-eng-spa-${VERSION}.dictd.tar.xz`;
const SHA512 = "190a1b29c71a1777eb6c5172011f566ca68575c2";
const DIGITS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const TYPES = { n: "sust.", v: "verbo", adj: "adj.", adv: "adv." };

const number = (code) => [...code].reduce((total, c) => total * 64 + DIGITS.indexOf(c), 0);

/** Translations are the numbered lines, or the first line when there is a single sense. */
export function meaningsOf(entry) {
  const [, ...lines] = entry.split("\n");
  const numbered = lines.filter((line) => /^\d+\. /.test(line));
  const chosen = numbered.length ? numbered : lines.slice(0, 1);
  const clean = chosen.map((line) => line.replace(/^\d+\. |\s+\d+\.$/g, "").trim());
  return [...new Set(clean)].filter(Boolean).slice(0, 5).join("; ");
}

export async function buildDictionary(output) {
  const response = await fetch(URL_);
  if (!response.ok) throw new Error(`dictionary status ${response.status}`);
  const archive = Buffer.from(await response.arrayBuffer());
  const digest = createHash("sha512").update(archive).digest("hex");
  if (!digest.startsWith(SHA512)) throw new Error("the dictionary does not match its checksum");
  const folder = await mkdtemp(join(tmpdir(), "freedict-"));
  await writeFile(join(folder, "d.tar.xz"), archive);
  execFileSync("tar", ["-xf", "d.tar.xz"], { cwd: folder }); // relative, so GNU tar accepts it
  const data = gunzipSync(await readFile(join(folder, "eng-spa", "eng-spa.dict.dz")));
  const index = await readFile(join(folder, "eng-spa", "eng-spa.index"), "utf8");
  const words = new Map();
  for (const line of index.split("\n")) {
    const [headword, offset, length] = line.split("\t");
    if (!length || headword.startsWith("00")) continue;
    const start = number(offset);
    const entry = data.subarray(start, start + number(length)).toString("utf8");
    const type = TYPES[/<(\w+)>/.exec(entry.split("\n")[0])?.[1]];
    const meaning = meaningsOf(entry);
    if (!meaning) continue;
    const key = headword.toLowerCase();
    const text = type ? `(${type}) ${meaning}` : meaning;
    words.set(key, words.has(key) ? `${words.get(key)} · ${text}` : text);
  }
  await writeFile(output, JSON.stringify(Object.fromEntries(words)));
  await rm(folder, { recursive: true, force: true });
}
