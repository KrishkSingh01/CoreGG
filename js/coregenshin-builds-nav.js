(function () {
  "use strict";

  document.documentElement.classList.add("cg-build-nav-js");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lowPowerDevice = window.matchMedia("(max-width: 720px)").matches
    || (typeof navigator.deviceMemory === "number" && navigator.deviceMemory <= 4)
    || Boolean(navigator.connection && navigator.connection.saveData);
  if (reducedMotion || lowPowerDevice) document.documentElement.classList.add("cg-lite-fx");
  const toggle = document.getElementById("cgMenuToggle");
  const nav = document.getElementById("cgPrimaryNav");
  const materialsButton = document.getElementById("materialsNavBtn");
  const materialsPanel = document.getElementById("materialsExperience");
  const archiveIntro = document.getElementById("archiveIntro");

  function characterHashSlug(character) {
    return String(character.id || character.name || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
      .toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  }

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      const open = toggle.getAttribute("aria-expanded") !== "true";
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
      nav.classList.toggle("is-open", open);
    });
    nav.addEventListener("click", function (event) {
      if (event.target.closest("a") || event.target.closest("#materialsNavBtn")) {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "Open navigation");
      }
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && nav.classList.contains("is-open")) {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "Open navigation");
        toggle.focus();
      }
    });
  }

  function goToMaterials(shouldShow) {
    if (!materialsButton || !materialsPanel) return;
    const isShowing = !materialsPanel.classList.contains("hidden");
    if (isShowing !== shouldShow) materialsButton.click();
    if (shouldShow) {
      materialsPanel.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    } else if (archiveIntro) {
      archiveIntro.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    }
  }

  function characterFromHash() {
    const value = String(location.hash || "").replace(/^#/, "");
    if (!value || value.toLowerCase() === "materials" || value.toLowerCase() === "builds") return null;
    const legacyMatch = value.match(/^character=(.*)$/i);
    let requestedName;
    try {
      requestedName = decodeURIComponent(legacyMatch ? legacyMatch[1] : value).trim().toLowerCase();
    } catch (error) {
      return null;
    }
    if (!requestedName) return null;
    try {
      return characters.find(function (character) {
        const name = character.name.trim().toLowerCase();
        return characterHashSlug(character) === requestedName
          || characterHashSlug({ name: character.name }) === requestedName
          || name === requestedName
          || name.replace(/\s+/g, "-") === requestedName;
      }) || null;
    } catch (error) {
      return null;
    }
  }

  function routeFromHash() {
    if (location.hash === "#materials") {
      const overlay = document.getElementById("modal-overlay");
      if (overlay && overlay.classList.contains("active") && typeof closeModal === "function") closeModal(true);
      goToMaterials(true);
      return;
    }

    const character = characterFromHash();
    if (character) {
      goToMaterials(false);
      const overlay = document.getElementById("modal-overlay");
      const slug = characterHashSlug(character);
      if (typeof openModal === "function" && (!overlay || !overlay.classList.contains("active") || overlay.dataset.characterSlug !== slug)) {
        openModal(character, true);
      }
      return;
    }

    if (location.hash === "#builds") goToMaterials(false);
  }

  if (materialsButton && materialsPanel) {
    materialsButton.addEventListener("click", function () {
      const isShowing = !materialsPanel.classList.contains("hidden");
      const nextHash = isShowing ? "#materials" : "#builds";
      try {
        history.replaceState(null, "", location.pathname + location.search + nextHash);
      } catch (error) {
        location.hash = nextHash;
      }
    });
  }

  window.addEventListener("hashchange", routeFromHash);
  routeFromHash();
}());
