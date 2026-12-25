"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const base = require("../js/lore-data.js").site.baseUrl;
const sitemap = fs.readFileSync(path.join(root, "sitemap.xml"), "utf8");
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1].replace(/&amp;/g, "&"));
function attribute(tag, name) {
  const match = tag.match(new RegExp("\\b" + name + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s>]+))", "i"));
  return match ? (match[1] ?? match[2] ?? match[3]).replace(/&amp;/g, "&") : "";
}
for (const url of urls) {
  const parsed = new URL(url);
  assert.equal(parsed.origin, base, "Unexpected site origin");
  assert.ok(!parsed.search && !parsed.hash && !/\.html$/i.test(parsed.pathname), "Redirecting sitemap URL: " + url);
  const route = decodeURIComponent(parsed.pathname);
  const file = route.endsWith("/") ? path.join(root, route.slice(1), "index.html") : path.join(root, route.slice(1) + ".html");
  assert.ok(fs.existsSync(file), "Missing page for " + url);
  const head = (fs.readFileSync(file, "utf8").match(/<head\b[^>]*>([\s\S]*?)<\/head>/i) || [])[1] || "";
  const links = head.match(/<link\b[^>]*>/gi) || [];
  const canonical = links.find(tag => attribute(tag, "rel").toLowerCase() === "canonical");
  assert.equal(attribute(canonical || "", "href"), url, "Canonical mismatch for " + url);
  const social = (head.match(/<meta\b[^>]*>/gi) || []).find(tag => attribute(tag, "property").toLowerCase() === "og:url");
  if (social) assert.equal(attribute(social, "content"), url, "Open Graph URL mismatch for " + url);
}
assert.ok(urls.length > 0, "Empty sitemap");
console.log("Canonical route checks passed for " + urls.length + " sitemap URLs.");
