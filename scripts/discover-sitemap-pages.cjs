"use strict";
const fs = require("node:fs");
const path = require("node:path");

function attribute(tag, name) {
  const match = tag.match(new RegExp("\\b" + name + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s>]+))", "i"));
  return match ? (match[1] ?? match[2] ?? match[3]).replace(/&amp;/g, "&") : "";
}

module.exports = function discoverSitemapPages(root, baseUrl) {
  const pages = [];
  const excluded = new Set([".git", "node_modules", "scripts", "audit-evidence"]);
  function walk(directory) {
    for (const item of fs.readdirSync(directory, { withFileTypes: true })) {
      if (item.name.startsWith(".") || excluded.has(item.name)) continue;
      const file = path.join(directory, item.name);
      if (item.isDirectory()) { walk(file); continue; }
      if (!item.isFile() || !item.name.toLowerCase().endsWith(".html")) continue;
      const html = fs.readFileSync(file, "utf8");
      const head = (html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i) || [])[1] || "";
      const metas = head.match(/<meta\b[^>]*>/gi) || [];
      if (metas.some(tag => /^(robots|googlebot)$/i.test(attribute(tag, "name")) && /\bnoindex\b/i.test(attribute(tag, "content")))) continue;
      const link = (head.match(/<link\b[^>]*>/gi) || []).find(tag => attribute(tag, "rel").toLowerCase().split(/\s+/).includes("canonical"));
      if (!link) continue;
      let canonical;
      try { canonical = new URL(attribute(link, "href")); } catch { continue; }
      if (canonical.origin !== baseUrl || canonical.search || canonical.hash) continue;
      const relative = path.relative(root, file).split(path.sep).join("/");
      const direct = "/" + relative;
      const clean = direct.replace(/\.html$/i, "");
      const directoryRoute = relative.endsWith("/index.html") ? "/" + relative.slice(0, -11) : relative === "index.html" ? "/" : null;
      const candidates = new Set([direct, clean]);
      if (directoryRoute !== null) { candidates.add(directoryRoute || "/"); candidates.add((directoryRoute || "/").replace(/\/?$/, "/")); }
      if (!candidates.has(canonical.pathname)) continue;
      pages.push({ loc: canonical.href, file: relative });
    }
  }
  walk(root);
  return pages;
};

