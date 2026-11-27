(function () {
  "use strict";

  const page = document.body;
  const edition = page.dataset.edition;
  const editionName = edition === "Java" ? "Java Edition" : "Bedrock Edition";
  const $ = (selector) => document.querySelector(selector);
  const ui = {
    latest: $("#latest-version"), latestDate: $("#latest-date"), latestTitle: $("#latest-title"),
    search: $("#version-search"), trigger: $("#version-trigger"), selected: $("#selected-version"),
    list: $("#version-list"), status: $("#catalog-status"), filters: $("#filters"),
    version: $("#detail-version"), title: $("#detail-title"), date: $("#detail-date"), type: $("#detail-type"),
    summary: $("#detail-summary"), notes: $("#detail-notes"), source: $("#detail-source"),
    previous: $("#previous-version"), next: $("#next-version"), latestButton: $("#latest-link")
  };
  const detailLabels = {
    features: "Features", blocksItems: "Blocks and items", mobs: "Mobs and entities",
    gameplay: "Gameplay changes", worldGeneration: "World generation", technical: "Technical changes",
    fixes: "Bug fixes", experimental: "Experimental features", platform: "Platform notes", notes: "Important notes"
  };
  const sources = edition === "Java" ? [
    "https://launchermeta.mojang.com/mc/game/version_manifest_v2.json",
    "https://feedback.minecraft.net/api/v2/help_center/sections/360001186971/articles.json?locale=en-us&per_page=100",
    "https://feedback.minecraft.net/api/v2/help_center/sections/360002267532/articles.json?locale=en-us&per_page=100"
  ] : [
    "https://feedback.minecraft.net/api/v2/help_center/sections/360001186971/articles.json?locale=en-us&per_page=100",
    "https://feedback.minecraft.net/api/v2/help_center/sections/360001185332/articles.json?locale=en-us&per_page=100"
  ];
  let data;
  let versions = [];
  let selectedIndex = 0;
  let activeFilter = "all";
  let liveStatus = "local";

  function canonicalVersion(value) {
    return String(value || "").toLowerCase().replace(/pre-release|prerelease/g, "pre").replace(/release candidate/g, "rc").replace(/[^a-z0-9]/g, "");
  }

  function formatManifestId(id) {
    return String(id).replace(/-snapshot-(\d+)/i, " Snapshot $1").replace(/-pre-?(\d+)/i, " Pre-release $1")
      .replace(/-rc-?(\d+)/i, " Release Candidate $1").replace(/-rc/i, " Release Candidate");
  }

  function dateLabel(value) {
    if (!value) return "Date not verified";
    const date = new Date(value.length === 10 ? value + "T00:00:00Z" : value);
    if (Number.isNaN(date.getTime())) return "Date not verified";
    return new Intl.DateTimeFormat("en", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }).format(date);
  }

  function safeUrl(value) {
    try { const url = new URL(value); return url.protocol === "https:" ? url.href : ""; }
    catch { return ""; }
  }

  function sortVersions(list) {
    return list.sort((a, b) => {
      const dateOrder = String(b.date || "").localeCompare(String(a.date || ""));
      return dateOrder || String(b.version).localeCompare(String(a.version), "en", { numeric: true, sensitivity: "base" });
    });
  }

  function mergeVersions(base, incoming) {
    const map = new Map(base.map((entry) => [canonicalVersion(entry.version), entry]));
    for (const item of incoming) {
      const key = canonicalVersion(item.version);
      if (!key) continue;
      const old = map.get(key);
      map.set(key, old ? { ...item, ...old, sourceUrl: old.sourceUrl || item.sourceUrl, date: old.date || item.date } : item);
    }
    return sortVersions([...map.values()]);
  }

  function typeFromTitle(title, fallback) {
    const value = String(title || "").toLowerCase();
    if (/snapshot/.test(value)) return "snapshot";
    if (/pre-release|pre release/.test(value)) return "pre-release";
    if (/release candidate/.test(value)) return "release-candidate";
    if (/preview/.test(value)) return "preview";
    if (/\bbeta\b/.test(value)) return "beta";
    if (/hotfix/.test(value)) return "hotfix";
    return fallback || "release";
  }

  function versionFromArticle(title) {
    const match = String(title || "").match(/(\d+\.\d+(?:\.\d+)?)(?:[\s-]+(snapshot|pre-release|pre release|release candidate|rc)[\s-]*(\d+))?/i);
    if (!match) return "";
    if (!match[2]) return match[1];
    const tag = /snapshot/i.test(match[2]) ? "Snapshot" : /pre/i.test(match[2]) ? "Pre-release" : "Release Candidate";
    return match[1] + " " + tag + " " + match[3];
  }

  async function fetchJson(url) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5500);
    try {
      const response = await fetch(url, { signal: controller.signal, cache: "no-cache" });
      if (!response.ok) throw new Error("HTTP " + response.status);
      return await response.json();
    } finally { clearTimeout(timer); }
  }

  async function fetchArticlePages(sectionUrl) {
    const articles = [];
    let url = sectionUrl;
    for (let pageNumber = 0; url && pageNumber < 12; pageNumber += 1) {
      const result = await fetchJson(url);
      if (!Array.isArray(result.articles)) break;
      articles.push(...result.articles);
      const next = safeUrl(result.next_page || "");
      url = next && new URL(next).hostname === "feedback.minecraft.net" ? next : "";
    }
    return articles;
  }

  function articleRecords(articles, fallbackType) {
    return articles.map((article) => {
      const articleTitle = article.title || article.name || "";
      const version = versionFromArticle(articleTitle);
      if (!version) return null;
      return {
        version,
        date: String(article.created_at || article.updated_at || "").slice(0, 10),
        type: typeFromTitle(articleTitle, fallbackType),
        title: articleTitle.replace(/^Minecraft\s+(?:Java|Bedrock)\s+Edition\s+/i, "").replace(/\s+(?:Changelog|Hotfix Changelog)$/i, ""),
        summary: "Official changelog catalogue entry. This version is listed by Minecraft; its locally written detail summary has not been added yet.",
        details: {}, sourceUrl: safeUrl(article.html_url), sourceLabel: "Official Minecraft changelog"
      };
    }).filter(Boolean);
  }

  function localDetail(version) {
    return versions.find((entry) => canonicalVersion(entry.version) === canonicalVersion(version));
  }

  function renderLatest() {
    const latest = localDetail(data.latestStable) || versions.find((entry) => entry.type === "release") || versions[0];
    if (!latest) return;
    ui.latest.textContent = latest.version;
    ui.latestDate.textContent = dateLabel(latest.date) + " · Verified " + data.verifiedOn;
    ui.latestTitle.textContent = latest.title || editionName + " release";
    ui.latestButton.setAttribute("aria-label", "Read latest " + editionName + " version " + latest.version);
    ui.latestButton.onclick = () => selectVersion(latest.version);
  }

  function matchesFilter(version) { return activeFilter === "all" || version.type === activeFilter; }

  function renderCatalog() {
    const query = ui.search.value.trim().toLowerCase();
    const matched = versions.filter((entry) => matchesFilter(entry) && [entry.version, entry.title, entry.summary, entry.type].join(" ").toLowerCase().includes(query));
    const visible = matched.slice(0, query ? 80 : 40);
    ui.list.replaceChildren();
    visible.forEach((entry) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "version-option";
      button.setAttribute("aria-current", canonicalVersion(entry.version) === canonicalVersion(versions[selectedIndex]?.version) ? "true" : "false");
      const name = document.createElement("span"); name.className = "version-option-name"; name.textContent = entry.version;
      const badge = document.createElement("span"); badge.className = "version-option-type"; badge.textContent = entry.type.replaceAll("-", " ");
      const meta = document.createElement("span"); meta.className = "version-option-meta"; meta.textContent = [entry.title, entry.date && dateLabel(entry.date)].filter(Boolean).join(" · ");
      button.append(name, badge, meta);
      button.addEventListener("click", () => { selectVersion(entry.version); closeList(); ui.trigger.focus(); });
      ui.list.append(button);
    });
    ui.status.textContent = (liveStatus === "live" ? "Live official catalogue" : "Curated local catalogue") + " · " + versions.length.toLocaleString() + " " + editionName + " entries" + (matched.length > visible.length ? " · showing " + visible.length + " matches; refine your search" : "");
    if (!visible.length) {
      const empty = document.createElement("p"); empty.className = "panel-help"; empty.textContent = "No versions match this search and filter."; ui.list.append(empty);
    }
  }

  function renderDetails(entry) {
    if (!entry) return;
    ui.version.textContent = entry.version;
    ui.title.textContent = entry.title || editionName + " update";
    ui.date.textContent = dateLabel(entry.date);
    ui.type.textContent = entry.type.replaceAll("-", " ");
    ui.summary.textContent = entry.summary || "This official version is in the catalogue. A locally written summary is not available yet.";
    ui.notes.replaceChildren();
    let sections = 0;
    for (const [key, label] of Object.entries(detailLabels)) {
      const values = Array.isArray(entry.details?.[key]) ? entry.details[key].filter((item) => typeof item === "string" && item.trim()) : [];
      if (!values.length) continue;
      const group = document.createElement("details"); group.className = "note-group"; group.open = sections === 0;
      const heading = document.createElement("summary"); heading.textContent = label;
      const list = document.createElement("ul");
      values.forEach((value) => { const li = document.createElement("li"); li.textContent = value; list.append(li); });
      group.append(heading, list); ui.notes.append(group); sections += 1;
    }
    if (!sections) {
      const message = document.createElement("p"); message.className = "empty-notes";
      message.textContent = "This version is part of the official catalogue, but a detailed CoreGG-written summary is not available in the offline archive yet. The version, edition, and source are shown here without guessing at its changes.";
      ui.notes.append(message);
    }
    const href = safeUrl(entry.sourceUrl) || (edition === "Java" ? "https://feedback.minecraft.net/hc/en-us/sections/360001186971-Release-Changelogs" : "https://feedback.minecraft.net/hc/en-us/sections/360001186971-Release-Changelogs");
    const link = document.createElement("a"); link.href = href; link.target = "_blank"; link.rel = "noopener noreferrer"; link.textContent = entry.sourceLabel || "Official Minecraft changelog catalogue";
    ui.source.replaceChildren(link);
    const position = versions.findIndex((item) => canonicalVersion(item.version) === canonicalVersion(entry.version));
    selectedIndex = Math.max(0, position);
    ui.previous.disabled = selectedIndex >= versions.length - 1;
    ui.next.disabled = selectedIndex <= 0;
    ui.selected.textContent = entry.version + " · " + (entry.title || editionName);
    renderCatalog();
  }

  function selectVersion(version) {
    const found = versions.find((entry) => canonicalVersion(entry.version) === canonicalVersion(version));
    if (found) renderDetails(found);
  }

  function closeList() { ui.list.hidden = true; ui.trigger.setAttribute("aria-expanded", "false"); }

  function showList() {
    ui.list.hidden = false; ui.trigger.setAttribute("aria-expanded", "true");
    ui.search.focus(); renderCatalog();
  }

  function setFilter(filter) {
    activeFilter = filter;
    ui.filters.querySelectorAll("button").forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.filter === filter)));
    renderCatalog();
  }

  function connectControls() {
    ui.trigger.addEventListener("click", () => ui.list.hidden ? showList() : closeList());
    $("#selector-open").addEventListener("click", () => ui.list.hidden ? showList() : closeList());
    ui.search.addEventListener("input", renderCatalog);
    ui.filters.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-filter]"); if (button) setFilter(button.dataset.filter);
    });
    ui.previous.addEventListener("click", () => { if (selectedIndex < versions.length - 1) selectVersion(versions[selectedIndex + 1].version); });
    ui.next.addEventListener("click", () => { if (selectedIndex > 0) selectVersion(versions[selectedIndex - 1].version); });
    document.addEventListener("click", (event) => { if (!event.target.closest(".catalog-panel")) closeList(); });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !ui.list.hidden) { closeList(); ui.trigger.focus(); }
      if (event.key === "ArrowDown" && document.activeElement === ui.trigger) { event.preventDefault(); showList(); }
    });
  }

  function renderFilterButtons() {
    const kinds = edition === "Java" ? [["all", "All"], ["release", "Releases"], ["snapshot", "Snapshots"], ["pre-release", "Pre-releases"], ["release-candidate", "Release candidates"], ["legacy", "Legacy builds"]] : [["all", "All"], ["release", "Releases"], ["hotfix", "Hotfixes"], ["preview", "Previews"], ["beta", "Betas"]];
    kinds.forEach(([key, label]) => { const button = document.createElement("button"); button.type = "button"; button.className = "filter-button"; button.dataset.filter = key; button.setAttribute("aria-pressed", String(key === "all")); button.textContent = label; ui.filters.append(button); });
  }

  async function upgradeCatalog() {
    try {
      if (edition === "Java") {
        const manifest = await fetchJson(sources[0]);
        const manifestEntries = (manifest.versions || []).map((item) => {
          const id = item.id;
          const local = localDetail(formatManifestId(id)) || localDetail(id);
          const type = item.type === "release" ? "release" : item.type === "old_beta" || item.type === "old_alpha" ? "legacy" : /pre/i.test(id) ? "pre-release" : /rc/i.test(id) ? "release-candidate" : "snapshot";
          const sourceUrl = type === "snapshot" || type === "pre-release" || type === "release-candidate" ? sources[2] : sources[1];
          return { version: formatManifestId(id), date: String(item.releaseTime || "").slice(0, 10), type, title: local?.title || (type === "legacy" ? "Historical Java build" : type === "snapshot" ? "Java test build" : "Java Edition release"), summary: local?.summary || "Official Mojang version catalogue entry. A detailed local change summary has not yet been written for this build.", details: local?.details || {}, sourceUrl: local?.sourceUrl || sourceUrl, sourceLabel: local?.sourceLabel || "Official Minecraft changelog catalogue" };
        });
        versions = mergeVersions(versions, manifestEntries);
        if (manifest.latest?.release) data.latestStable = manifest.latest.release;
        liveStatus = "live";
      }
      const sections = edition === "Java" ? [sources[1], sources[2]] : sources;
      const articleResults = await Promise.allSettled(sections.map((url) => fetchArticlePages(url)));
      const records = articleResults.flatMap((result, index) => result.status === "fulfilled" ? articleRecords(result.value, edition === "Java" ? (index === 0 ? "release" : "snapshot") : (index === 0 ? "release" : "preview")) : []);
      if (records.length) { versions = mergeVersions(versions, records); liveStatus = "live"; }
      renderLatest();
      selectVersion(versions.find((entry) => canonicalVersion(entry.version) === canonicalVersion(data.latestStable))?.version || versions[0]?.version);
    } catch (error) {
      ui.status.setAttribute("title", "Official live catalogue could not be reached: " + String(error.message || error));
    }
    renderCatalog();
  }

  async function start() {
    if (!edition || !ui.status) return;
    renderFilterButtons(); connectControls();
    try {
      const response = await fetch(page.dataset.dataUrl, { cache: "no-cache" });
      if (!response.ok) throw new Error("Local edition data returned HTTP " + response.status);
      data = await response.json();
      if (data.edition !== edition || !Array.isArray(data.versions) || !data.versions.length) throw new Error("Archive data does not match this edition");
      versions = sortVersions(data.versions.slice());
      renderLatest();
      const initial = versions.find((entry) => canonicalVersion(entry.version) === canonicalVersion(data.latestStable)) || versions[0];
      selectVersion(initial.version);
      upgradeCatalog();
    } catch (error) {
      ui.status.textContent = "The local " + editionName + " archive data could not be loaded. Check that this site is served from its website folder.";
      ui.status.setAttribute("title", String(error.message || error));
    }
  }

  start();
}());
