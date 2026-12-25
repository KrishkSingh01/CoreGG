"use strict";
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const data = require(path.join(root, "js", "lore-data.js"));
const baseUrl = data.site.baseUrl;
const dates = require("./sitemap-lastmod.json");
const entries = new Map();

function add(loc, priority) {
  const lastmod = dates[loc];
  entries.set(loc, { loc, lastmod, changefreq: "monthly", priority });
}

const staticPages = [
  ["/", 1], ["/minecraft/java-archive/", 0.75], ["/minecraft/bedrock-archive/", 0.75],
  ["/coregenshin", 0.8], ["/coregenshin-builds", 0.8], ["/coreminecraft", 0.6],
  ["/coreminecraftbedrock", 0.6], ["/coreminecraftpro", 0.6],
  ["/minecraft-bedrock-professional", 0.6], ["/privacy", 0.4], ["/lore", 0.8]
];
for (const [route, priority] of staticPages) add(baseUrl + route, priority);
for (const [index, entry] of data.entries.entries()) {
  const folder = "lore-entries-" + String(Math.floor(index / 66) + 1).padStart(2, "0");
  const file = path.join(root, folder, entry.slug + ".html");
  if (!fs.existsSync(file)) throw new Error("Sitemap target is missing: " + file);
  add(baseUrl + "/" + folder + "/" + entry.slug, 0.5);
}
for (const page of require("./discover-sitemap-pages.cjs")(root, baseUrl)) {
  if (!entries.has(page.loc)) add(page.loc, 0.5);
}
const pages = [...entries.values()].sort((a, b) =>
  b.priority - a.priority || (b.lastmod || "").localeCompare(a.lastmod || "") || a.loc.localeCompare(b.loc));
if (pages.length > 50000) throw new Error("This sitemap needs an index and multiple child files.");
const escape = value => String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
const xml = '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  pages.map(page => {
    if (page.lastmod && !/^\d{4}-\d{2}-\d{2}$/.test(page.lastmod)) throw new Error("Invalid lastmod for " + page.loc);
    return "  <url>\n    <loc>" + escape(page.loc) + "</loc>\n" +
      (page.lastmod ? "    <lastmod>" + page.lastmod + "</lastmod>\n" : "") +
      "    <changefreq>" + page.changefreq + "</changefreq>\n    <priority>" +
      page.priority.toFixed(1) + "</priority>\n  </url>";
  }).join("\n") + "\n</urlset>\n";
fs.writeFileSync(path.join(root, "sitemap.xml"), xml, "utf8");
fs.writeFileSync(path.join(root, "sitemap.txt"), pages.map(page => page.loc).join("\n") + "\n", "utf8");
console.log(JSON.stringify({ totalUrls: pages.length, loreEntries: data.entries.length, outputBytes: Buffer.byteLength(xml) }, null, 2));
