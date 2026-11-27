"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.resolve(__dirname, "..");
const script = fs.readFileSync(path.join(root, "js", "coregenshin-builds-nav.js"), "utf8");
const buildsScript = fs.readFileSync(path.join(root, "js", "coregenshin.js"), "utf8");

assert.match(buildsScript, /function characterHashSlug\(char\)/, "share hashes should use the existing character ID");
assert.match(buildsScript, /function characterFromHash\(hash = window\.location\.hash\)/, "direct character hashes should resolve through the existing data");
assert.match(buildsScript, /window\.addEventListener\('hashchange', checkHashForModal\)/, "hash edits and direct fragment changes should be handled");
assert.match(buildsScript, /window\.addEventListener\('popstate', checkHashForModal\)/, "browser back and forward should update the overlay");
assert.match(buildsScript, /history\.replaceState\(null, '', window\.location\.pathname \+ window\.location\.search\)/, "closing or rejecting a hash should not reload the page");
assert.match(buildsScript, /history\.pushState\(\{ modalOpen: true, character: char\.name \}, '', newHash\)/, "manual selection should create a navigable history entry");
assert.match(buildsScript, /currentHash && currentHash !== '#materials' && currentHash !== '#builds'/, "unknown fragments should not interfere with known builds-page routes");

const helperStart = buildsScript.indexOf("        function characterHashSlug(char) {");
const helperEnd = buildsScript.indexOf("        function openModal(char, skipHistory) {", helperStart);
assert.ok(helperStart >= 0 && helperEnd > helperStart, "character hash helpers should remain in the builds implementation");
const hashHelpers = buildsScript.slice(helperStart, helperEnd);
function resolveCharacterHash(hash) {
  return vm.runInNewContext(`${hashHelpers}\n({ slug: characterHashSlug(characters[0]), match: characterFromHash()?.name || null })`, {
    characters: [{ id: "zibai", name: "Zibai" }, { id: "linnea", name: "Linnea" }, { id: "kuki-shinobu", name: "Kuki Shinobu" }],
    window: { location: { hash } }, decodeURIComponent
  });
}
const zibaiHash = resolveCharacterHash("#zibai");
assert.equal(zibaiHash.slug, "zibai");
assert.equal(zibaiHash.match, "Zibai");
assert.equal(resolveCharacterHash("#linnea").match, "Linnea");
assert.equal(resolveCharacterHash("#character=Zibai").match, "Zibai", "legacy name hashes should resolve to existing character data");
assert.equal(resolveCharacterHash("#kuki-shinobu").match, "Kuki Shinobu", "existing multiword IDs should remain shareable");
assert.equal(resolveCharacterHash("#%E0%A4").match, null, "malformed hashes should safely return no character");

function classList(initial = []) {
  const values = new Set(initial);
  return {
    add(value) { values.add(value); },
    remove(value) { values.delete(value); },
    contains(value) { return values.has(value); },
    toggle(value, force) {
      const next = force === undefined ? !values.has(value) : Boolean(force);
      if (next) values.add(value); else values.delete(value);
      return next;
    }
  };
}

function element(id, startingClasses = []) {
  const listeners = {};
  return {
    id,
    dataset: {},
    attributes: { "aria-expanded": "false", "aria-label": "Open navigation", "aria-pressed": "false" },
    classList: classList(startingClasses),
    listeners,
    addEventListener(type, callback) { (listeners[type] ||= []).push(callback); },
    setAttribute(name, value) { this.attributes[name] = String(value); },
    getAttribute(name) { return this.attributes[name] ?? null; },
    focus() { this.focused = true; },
    scrollIntoView(options) { this.scrollOptions = options; },
    emit(type, event = {}) { for (const callback of listeners[type] || []) callback(event); },
    click() { this.emit("click", { target: this }); }
  };
}

function makePage(hash = "") {
  const toggle = element("cgMenuToggle");
  const nav = element("cgPrimaryNav");
  const materialsPanel = element("materialsExperience", ["hidden"]);
  const materialsButton = element("materialsNavBtn");
  const archiveIntro = element("archiveIntro");
  const modalOverlay = element("modal-overlay");
  const elements = new Map([
    [toggle.id, toggle], [nav.id, nav], [materialsPanel.id, materialsPanel],
    [materialsButton.id, materialsButton], [archiveIntro.id, archiveIntro], [modalOverlay.id, modalOverlay]
  ]);
  const docListeners = {};
  const windowListeners = {};
  const location = { hash, pathname: "/coregenshin-builds", search: "" };
  const calls = { opened: [], closed: 0 };
  const history = {
    lastUrl: "",
    replaceState(_state, _title, url) {
      this.lastUrl = url;
      location.hash = url.includes("#") ? url.slice(url.indexOf("#")) : "";
    }
  };
  materialsButton.addEventListener("click", () => {
    const shouldShow = materialsPanel.classList.contains("hidden");
    materialsPanel.classList.toggle("hidden", !shouldShow);
    materialsButton.setAttribute("aria-pressed", String(shouldShow));
  });
  const document = {
    documentElement: { classList: classList() },
    getElementById(id) { return elements.get(id) || null; },
    addEventListener(type, callback) { (docListeners[type] ||= []).push(callback); }
  };
  const window = {
    addEventListener(type, callback) { (windowListeners[type] ||= []).push(callback); },
    matchMedia() { return { matches: false }; }
  };
  const context = vm.createContext({
    document, window, navigator: {}, location, history, URL, decodeURIComponent,
    matchMedia: () => ({ matches: false }),
    characters: [{ id: "Columbina", name: "Columbina" }, { id: "zibai", name: "Zibai" }, { id: "linnea", name: "Linnea" }],
    openModal: (character) => {
      calls.opened.push(character.name);
      modalOverlay.dataset.characterSlug = String(character.id || character.name).toLowerCase();
      modalOverlay.classList.add("active");
    },
    closeModal: () => { calls.closed += 1; modalOverlay.classList.remove("active"); modalOverlay.dataset.characterSlug = ""; }
  });
  vm.runInContext(script, context, { filename: "coregenshin-builds-nav.js" });
  return { toggle, nav, materialsPanel, materialsButton, archiveIntro, modalOverlay, document, windowListeners, docListeners, location, history, calls };
}

const menuPage = makePage();
assert.equal(menuPage.toggle.getAttribute("aria-expanded"), "false");
menuPage.toggle.click();
assert.equal(menuPage.toggle.getAttribute("aria-expanded"), "true");
assert.equal(menuPage.nav.classList.contains("is-open"), true);
menuPage.docListeners.keydown[0]({ key: "Escape" });
assert.equal(menuPage.nav.classList.contains("is-open"), false);
assert.equal(menuPage.toggle.focused, true);
menuPage.toggle.click();
menuPage.nav.emit("click", { target: { closest: (selector) => selector === "a" ? {} : null } });
assert.equal(menuPage.toggle.getAttribute("aria-expanded"), "false");

const materialsPage = makePage("#materials");
assert.equal(materialsPage.materialsPanel.classList.contains("hidden"), false);
assert.equal(materialsPage.materialsButton.getAttribute("aria-pressed"), "true");
assert.ok(materialsPage.history.lastUrl.endsWith("#materials"));
assert.ok(materialsPage.materialsPanel.scrollOptions);
materialsPage.location.hash = "#character=Columbina";
materialsPage.windowListeners.hashchange[0]();
assert.deepEqual(materialsPage.calls.opened, ["Columbina"]);
assert.equal(materialsPage.materialsPanel.classList.contains("hidden"), true);

const sharedZibai = makePage("#zibai");
assert.deepEqual(sharedZibai.calls.opened, ["Zibai"], "#zibai directly opens the existing character overlay");
sharedZibai.windowListeners.hashchange[0]();
assert.deepEqual(sharedZibai.calls.opened, ["Zibai"], "the same hash must not open a duplicate overlay");
sharedZibai.location.hash = "#linnea";
sharedZibai.windowListeners.hashchange[0]();
assert.deepEqual(sharedZibai.calls.opened, ["Zibai", "Linnea"], "a second shared URL opens its own character in the existing overlay");

const legacyCharacter = makePage("#character=Zibai");
assert.deepEqual(legacyCharacter.calls.opened, ["Zibai"], "existing character=name links remain supported");

const directories = [root];
for (let index = 0; index < directories.length; index += 1) {
  for (const item of fs.readdirSync(directories[index], { withFileTypes: true })) {
    if (item.isDirectory()) directories.push(path.join(directories[index], item.name));
  }
}
for (const directory of directories) {
  const count = fs.readdirSync(directory, { withFileTypes: true }).filter((item) => item.isFile()).length;
  assert.ok(count < 100, `${path.relative(root, directory) || "project root"} has ${count} direct files; expected fewer than 100`);
}

console.log("CoreGenshin navigation smoke checks passed: menu, materials route, legacy and short character hashes, duplicate-open protection, browser history hooks, and the 100-file directory cap.");
