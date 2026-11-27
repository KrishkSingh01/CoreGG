"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.resolve(__dirname, "..");
const read = (relative) => fs.readFileSync(path.join(root, relative), "utf8");
const home = read("index.html");
const appSource = read("minecraft/archive.js");

assert.ok(home.indexOf('id="beginner-option"') < home.indexOf('id="version-archive-option"'));
assert.ok(home.indexOf('id="version-archive-option"') < home.indexOf('id="professional-option"'));
assert.match(home, /if \(level === 'Archive'\)[\s\S]*?\.\/minecraft\/java-archive\/[\s\S]*?\.\/minecraft\/bedrock-archive\//);
assert.match(home, /versionArchiveOption\.textContent = edition\.toUpperCase\(\) \+ ' VERSION ARCHIVE'/);
assert.match(home, /versionArchiveOption\.addEventListener\('click',[\s\S]*?launchMinecraft\('Archive'\)/);
assert.match(home, /s\.dataset\.zone='12252123',s\.src='https:\/\/al5sm\.com\/tag\.min\.js'/);
assert.ok(!home.includes("CoreGGVersionArchive"), "the old modal hookup must be removed");
assert.doesNotMatch(appSource, /innerHTML\s*=/, "archive content should be rendered without injecting feed HTML");
new vm.Script(appSource, { filename: "minecraft/archive.js" });

const oldFiles = ["minecraft-version-archive.html", "css/minecraft-version-archive.css", "js/minecraft-version-archive.js", "js/minecraft-version-data.js", "scripts/test-minecraft-version-archive.cjs"];
for (const relative of oldFiles) assert.ok(!fs.existsSync(path.join(root, relative)), relative + " should be removed");

for (const edition of ["java", "bedrock"]) {
  const expected = edition === "java" ? "Java" : "Bedrock";
  const page = read(`minecraft/${edition}-archive/index.html`);
  const data = JSON.parse(read(`minecraft/${edition}-archive/data/versions.json`));
  assert.equal(data.edition, expected);
  assert.ok(data.verifiedOn && data.latestStable && data.versions.length >= 10);
  assert.match(page, new RegExp(`data-edition="${expected}"`));
  assert.match(page, /data\/versions\.json/);
  assert.match(page, /version-search/);
  assert.match(page, /previous-version/);
  assert.match(page, /next-version/);
  assert.match(page, /detail-notes/);
  assert.match(page, /archive\.css/);
  assert.match(page, /archive\.js/);
  assert.equal((page.match(/<h1\b/g) || []).length, 1);
  assert.equal((page.match(/<main\b/g) || []).length, 1);
  assert.match(page, /<link rel="canonical" href="https:\/\/coregg\.pages\.dev\/minecraft\//);
  assert.ok(data.versions.some((entry) => entry.version === data.latestStable));
  assert.equal(new Set(data.versions.map((entry) => entry.version.toLowerCase())).size, data.versions.length, expected + " version IDs must be unique");
  for (const entry of data.versions) {
    assert.ok(entry.version && entry.title && entry.type, expected + " entries need a version, title, and type");
    if (entry.sourceUrl) assert.match(entry.sourceUrl, /^https:\/\//);
  }
  for (const reference of [...page.matchAll(/(?:href|src)="([^"]+)"/g)].map((match) => match[1])) {
    if (/^(?:https?:|#|mailto:)/i.test(reference)) continue;
    const target = path.resolve(path.dirname(path.join(root, `minecraft/${edition}-archive/index.html`)), reference.split(/[?#]/, 1)[0]);
    assert.ok(fs.existsSync(target) || (!path.extname(target) && fs.existsSync(path.join(target, "index.html"))), `${edition} page has a missing path: ${reference}`);
  }
}
assert.match(read("minecraft/archive.css"), /@media \(max-width: 780px\)/);
assert.match(read("minecraft/archive.css"), /@media \(max-width: 520px\)/);
assert.match(read("minecraft/archive.css"), /prefers-reduced-motion/);

class FakeElement {
  constructor(tagName = "DIV") { this.tagName = tagName.toUpperCase(); this.children = []; this.listeners = {}; this.attributes = {}; this.dataset = {}; this.hidden = false; this.disabled = false; this._textContent = ""; this.value = ""; }
  get textContent() { return this._textContent + this.children.map((child) => child.textContent).join(""); }
  set textContent(value) { this._textContent = String(value); }
  append(...items) { for (const item of items) { if (!item) continue; item.parentElement = this; this.children.push(item); } }
  replaceChildren(...items) { this.children = []; this._textContent = ""; this.append(...items); }
  addEventListener(type, fn) { this.listeners[type] = fn; }
  emit(type, event = {}) { const payload = { target: this, ...event }; if (this.listeners[type]) this.listeners[type](payload); if (type === "click" && typeof this.onclick === "function") this.onclick(payload); }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  getAttribute(name) { return this.attributes[name] || null; }
  focus() { this.ownerDocument.activeElement = this; }
  closest(selector) { if (selector === "button[data-filter]" && this.tagName === "BUTTON" && this.dataset.filter) return this; if (selector === ".catalog-panel") return null; return this.parentElement?.closest(selector) || null; }
  querySelectorAll(selector) {
    const all = [];
    const visit = (node) => { for (const child of node.children) { if ((selector === "button" && child.tagName === "BUTTON") || (selector === "button[data-filter]" && child.tagName === "BUTTON" && child.dataset.filter)) all.push(child); visit(child); } };
    visit(this); return all;
  }
}

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
async function runPage(edition, live) {
  const ids = ["latest-version", "latest-date", "latest-title", "version-search", "version-trigger", "selected-version", "version-list", "catalog-status", "filters", "detail-version", "detail-title", "detail-date", "detail-type", "detail-summary", "detail-notes", "detail-source", "previous-version", "next-version", "latest-link", "selector-open"];
  const elements = new Map(ids.map((id) => ["#" + id, new FakeElement(id.includes("button") ? "BUTTON" : "DIV")]));
  for (const [selector, element] of elements) { element.id = selector.slice(1); element.ownerDocument = null; }
  elements.get("#version-list").hidden = true;
  const document = {
    activeElement: null,
    querySelector(selector) { return elements.get(selector) || null; },
    createElement(tag) { const element = new FakeElement(tag); element.ownerDocument = document; return element; },
    addEventListener() {}
  };
  document.body = new FakeElement("BODY");
  document.body.ownerDocument = document;
  document.body.dataset.edition = edition;
  document.body.dataset.dataUrl = "./data/versions.json";
  for (const element of elements.values()) element.ownerDocument = document;
  const editionKey = edition.toLowerCase();
  const localData = JSON.parse(read(`minecraft/${editionKey}-archive/data/versions.json`));
  const fetch = async (url) => {
    const value = String(url);
    if (value.endsWith("data/versions.json")) return { ok: true, json: async () => localData };
    if (!live) throw new Error("offline test feed");
    if (value.includes("version_manifest_v2.json")) return { ok: true, json: async () => ({ latest: { release: "26.3" }, versions: [
      { id: "26.3", type: "release", releaseTime: "2026-09-15T00:00:00Z" },
      { id: "26.4-snapshot-10", type: "snapshot", releaseTime: "2026-11-18T00:00:00Z" }
    ] }) };
    if (value.includes("/sections/360001186971/articles.json")) return { ok: true, json: async () => ({ articles: [{ title: "Minecraft Java Edition 26.3 Changelog", html_url: "https://feedback.minecraft.net/hc/en-us/articles/1", created_at: "2026-09-15T00:00:00Z" }], next_page: null }) };
    if (value.includes("/sections/360002267532/articles.json")) return { ok: true, json: async () => ({ articles: [{ title: "Minecraft Java Edition 26.4 Snapshot 10", html_url: "https://feedback.minecraft.net/hc/en-us/articles/2", created_at: "2026-11-18T00:00:00Z" }], next_page: null }) };
    throw new Error("unmocked feed request " + value);
  };
  const context = { document, fetch, URL, AbortController, Intl, setTimeout, clearTimeout, console };
  vm.runInNewContext(appSource, context, { filename: `minecraft/${editionKey}-archive` });
  await wait(40);
  if (live) await wait(50);
  return elements;
}

(async () => {
  const java = await runPage("Java", true);
  assert.equal(java.get("#latest-version").textContent, "26.3");
  assert.match(java.get("#catalog-status").textContent, /Live official catalogue/);
  java.get("#version-trigger").emit("click");
  java.get("#version-search").value = "26.4 Snapshot 10";
  java.get("#version-search").emit("input");
  assert.equal(java.get("#version-list").children.length, 1, "Java search returns the requested snapshot");
  java.get("#version-list").children[0].emit("click");
  assert.equal(java.get("#detail-version").textContent, "26.4 Snapshot 10");
  java.get("#previous-version").emit("click");
  assert.equal(java.get("#detail-version").textContent, "26.4 Snapshot 9", "older navigation moves to the preceding Java build");
  java.get("#next-version").emit("click");
  assert.equal(java.get("#detail-version").textContent, "26.4 Snapshot 10", "newer navigation returns to the next Java build");
  java.get("#latest-link").emit("click");
  assert.equal(java.get("#detail-version").textContent, "26.3", "latest shortcut selects the latest stable Java entry");
  java.get("#filters").children.find((button) => button.dataset.filter === "snapshot").emit("click");
  assert.ok(java.get("#version-list").children.every((button) => /snapshot/i.test(button.textContent)), "Java snapshot filter excludes stable releases");

  const javaOffline = await runPage("Java", false);
  assert.equal(javaOffline.get("#latest-version").textContent, "26.3");
  assert.match(javaOffline.get("#catalog-status").textContent, /Curated local catalogue/);

  const bedrock = await runPage("Bedrock", false);
  assert.equal(bedrock.get("#latest-version").textContent, "26.63");
  assert.match(bedrock.get("#catalog-status").textContent, /Curated local catalogue/);
  bedrock.get("#filters").children.find((button) => button.dataset.filter === "preview").emit("click");
  assert.ok(bedrock.get("#version-list").children.length > 0, "Bedrock preview filter retains Bedrock preview records");
  assert.ok(bedrock.get("#version-list").children.every((button) => !/Java/i.test(button.textContent)));

  const directFiles = (dir) => fs.readdirSync(dir, { withFileTypes: true }).filter((entry) => entry.isFile()).length;
  assert.ok(directFiles(root) < 100, "website root stays below the GitHub folder limit");
  for (const entry of fs.readdirSync(root, { withFileTypes: true }).filter((item) => item.isDirectory())) assert.ok(directFiles(path.join(root, entry.name)) < 100, entry.name + " stays below 100 direct files");
  console.log("Minecraft edition archive checks passed: separate datasets, local paths, homepage routes, live Java catalog, offline Bedrock fallback, search, filters, latest update, and previous/next navigation.");
})().catch((error) => { console.error(error); process.exitCode = 1; });
