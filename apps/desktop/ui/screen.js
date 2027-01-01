// Shows a picture of the screen with the translations laid over its text.
import { createReader } from "./src/core/ocr.js";

const read = createReader(new URL("vendor/", location.href).href);
const picture = document.getElementById("picture");
const section = document.getElementById("screen");

function show(visible) {
  section.hidden = !visible;
  document.body.classList.toggle("reading", visible);
}

document.getElementById("close-screen").addEventListener("click", () => show(false));

function place(element, box, width, height) {
  element.style.left = `${(box.x / width) * 100}%`;
  element.style.top = `${(box.y / height) * 100}%`;
  element.style.minWidth = `${(box.width / width) * 100}%`;
  element.style.minHeight = `${(box.height / height) * 100}%`;
}

export async function readScreen(url, language, translate, say) {
  const image = new Image();
  image.src = url;
  await image.decode();
  picture.replaceChildren(image);
  show(true);
  say("Leyendo la pantalla…");
  const { width, paragraphs } = await read(url, language);
  if (!paragraphs.length) return say("No encontré texto en la pantalla.", true);
  // Box positions are relative to the width the reader worked with.
  const height = (image.naturalHeight * width) / image.naturalWidth;
  for (const { box, text } of paragraphs) {
    const element = document.createElement("div");
    const { result } = await translate(text);
    element.textContent = result;
    place(element, box, width, height);
    picture.append(element);
  }
  say("Pantalla traducida");
}
