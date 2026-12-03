import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const pages = readdirSync(root).filter((file) => file.endsWith(".html"));
const manifest = JSON.parse(read("manifest.webmanifest"));
const worker = read("sw.js");
const shell = [...worker.match(/const APP_SHELL = \[([\s\S]*?)\];/)[1].matchAll(/"\.\/(.*?)"/g)].map((m) => m[1]);

/** A PNG's width and height, from its header. */
function pngSize(path) {
  const png = readFileSync(new URL(path, root));
  return `${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`;
}

test("the service worker keeps every file the site loads, and none that isn't there", () => {
  const files = ["css", "fonts", "icons", "js"].flatMap((dir) =>
    readdirSync(new URL(dir, root), { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile() && /\.(css|js|png|svg|woff2)$/.test(entry.name))
      .map((entry) => `${entry.parentPath}/${entry.name}`.replace(/\/+/g, "/").slice(root.pathname.length))
  );
  const addresses = pages.map((page) => page.replace(/^index\.html$|\.html$/, ""));
  assert.deepEqual([...shell].sort(), [...addresses, ...files, "manifest.webmanifest", "favicon.svg"].sort());
});

test("the service worker keeps the klods that the pages load", () => {
  const klods = worker.match(/const KLODS = "(.*?)"/)[1];
  for (const page of pages) assert.ok(read(page).includes(`href="${klods}"`), page);
});

test("the manifest's icons are there, at the sizes it says", () => {
  for (const { src, sizes } of manifest.icons) {
    assert.ok(existsSync(new URL(src, root)), src);
    if (src.endsWith(".png")) assert.equal(pngSize(src), sizes, src);
  }
});

test("every page has its icons, the manifest, and a picture and words for sharing", () => {
  assert.equal(pngSize("og-image.png"), "1200x630");
  for (const page of pages) {
    const html = read(page);
    const title = html.match(/<title>(.*?)<\/title>/)[1];
    assert.ok(html.includes(`property="og:title" content="${title}"`), `${page}: og:title isn't its title`);
    assert.ok(html.includes('content="https://www.druewilding.com/toki-pona/og-image.png"'), `${page}: og:image`);
    for (const href of ["favicon.svg", "icons/favicon-32.png", "icons/apple-touch-icon.png", "manifest.webmanifest"])
      assert.ok(html.includes(`href="${href}"`), `${page}: ${href}`);
  }
});

test("the deploy takes everything the site needs", () => {
  const copied = read(".github/workflows/deploy-please.yml")
    .match(/cp -R (.*) _site\//)[1]
    .split(" ");
  for (const path of [...shell.filter((path) => /[./]/.test(path)), "og-image.png"])
    assert.ok(copied.includes(path.split("/")[0]), `${path} isn't deployed`);
});
