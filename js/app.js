/**
 * Main Application Entry Point for Auris-Cast-Dossier.
 * 1. On HTTP/HTTPS (GitHub Pages or local web server): dynamically fetches data/*.md and data/*.json at runtime!
 * 2. On file:// (direct double-click in Windows Explorer): falls back to data/local_fallback_bundle.js.
 */

window.AurisDossier = window.AurisDossier || {};

async function loadAllData() {
  const { parseCastRegistryMarkdown } = window.AurisDossier;

  if (window.location.protocol !== "file:") {
    try {
      const [introRes, regRes, dbRes, manifestRes, studioRes] = await Promise.all([
        fetch("./data/intro_story.md"),
        fetch("./data/REJTO_CAST_REGISTRY.md"),
        fetch("./data/rejto_master_database.json"),
        fetch("./data/rejto_assets_manifest.json"),
        fetch("./data/studio_actors.json"),
      ]);

      if (introRes.ok && regRes.ok && dbRes.ok) {
        const introMd = await introRes.text();
        const regMd = await regRes.text();
        const masterDb = await dbRes.json();
        const manifest = manifestRes.ok ? await manifestRes.json() : { webp: {}, wav: {}, scripts: {} };
        const studioActors = studioRes.ok ? await studioRes.json() : [];
        const registry = parseCastRegistryMarkdown(regMd);
        return { introMd, registry, masterDb, manifest, studioActors };
      }
    } catch (e) {
      console.warn("Fetch fallback triggered:", e);
    }
  }

  // Fallback for file:// double-click
  if (window.__DOSSIER_FALLBACK__) {
    const fb = window.__DOSSIER_FALLBACK__;
    return {
      introMd: fb.introMd || "",
      registry: parseCastRegistryMarkdown(fb.regMd || ""),
      masterDb: fb.masterDb || { characters: {} },
      manifest: fb.manifest || { webp: {}, wav: {}, scripts: {} },
      studioActors: fb.studioActors || [],
    };
  }

  throw new Error("Nem sikerült betölteni az adatfájlokat a data/ mappából.");
}

function setupModal() {
  const modal = document.getElementById("portraitModal");
  const modalImg = document.getElementById("modalImg");
  const modalTitle = document.getElementById("modalTitle");
  const modalDesc = document.getElementById("modalDesc");
  const closeBtn = document.getElementById("modalCloseBtn");

  function openModal(imgSrc, title, desc) {
    if (!imgSrc) return;
    modalImg.src = imgSrc;
    modalImg.alt = title || "";
    modalTitle.textContent = title || "";
    modalDesc.textContent = desc || "";
    modal.classList.add("active");
  }

  function closeModal() {
    modal.classList.remove("active");
    modalImg.src = "";
  }

  closeBtn.addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("active")) {
      closeModal();
    }
  });

  return { openModal, closeModal };
}

function setupIntroPopup() {
  const modal = document.getElementById("introPopupModal");
  const closeBtn = document.getElementById("introPopupCloseBtn");
  const backdrop = document.getElementById("introPopupBackdrop");
  const dossierBtn = document.getElementById("introPopupDossierBtn");
  const storyBtn = document.getElementById("introPopupStoryBtn");
  const openBtn = document.getElementById("openIntroPopupBtn");
  const dismissCheck = document.getElementById("introPopupDismissCheck");

  if (!modal) return { openIntroPopup: () => {}, closeIntroPopup: () => {} };

  function openIntroPopup() {
    modal.classList.add("active");
  }

  function closeIntroPopup() {
    modal.classList.remove("active");
    if (dismissCheck && dismissCheck.checked) {
      try {
        localStorage.setItem("rejto_hide_intro_popup", "1");
      } catch (e) {}
    }
  }

  if (closeBtn) closeBtn.addEventListener("click", closeIntroPopup);
  if (backdrop) backdrop.addEventListener("click", closeIntroPopup);
  if (openBtn) openBtn.addEventListener("click", openIntroPopup);

  if (dossierBtn) {
    dossierBtn.addEventListener("click", () => {
      closeIntroPopup();
      switchTab("rejto");
    });
  }

  if (storyBtn) {
    storyBtn.addEventListener("click", () => {
      closeIntroPopup();
      switchTab("intro");
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("active")) {
      closeIntroPopup();
    }
  });

  if (dismissCheck) {
    try {
      if (localStorage.getItem("rejto_hide_intro_popup") === "1") {
        dismissCheck.checked = true;
      }
    } catch (e) {}
    dismissCheck.addEventListener("change", () => {
      try {
        if (dismissCheck.checked) {
          localStorage.setItem("rejto_hide_intro_popup", "1");
        } else {
          localStorage.removeItem("rejto_hide_intro_popup");
        }
      } catch (e) {}
    });
  }

  // Auto show on load if not explicitly opted out
  try {
    const isHidden = localStorage.getItem("rejto_hide_intro_popup") === "1";
    if (!isHidden) {
      setTimeout(openIntroPopup, 250);
    }
  } catch (e) {
    setTimeout(openIntroPopup, 250);
  }

  return { openIntroPopup, closeIntroPopup };
}

function setupSingleAudioPlayback() {
  document.addEventListener(
    "play",
    (e) => {
      if (e.target && e.target.tagName === "AUDIO") {
        document.querySelectorAll("audio").forEach((aud) => {
          if (aud !== e.target && !aud.paused) {
            aud.pause();
          }
        });
      }
    },
    true
  );
}

const TAB_HEADER_DATA = {
  intro: {
    eyebrow: "Irodalmi hang- és karakterkutatás",
    title: "Hogyan születnek a hangok?",
    subtitle: "A regények sorai mögött rejtőző valódi beszédhangok és arcok nyomában.",
    titleFontMeddon: false,
  },
  rejto: {
    eyebrow: "A kikötőből, a fedélzetről, az alvilágból",
    title: "A szereplők dossziéja",
    subtitle: "Ismerős csirkefogók. Gyanús úriemberek. Felejthetetlen hangok.",
    titleFontMeddon: true,
  },
  studio: {
    eyebrow: "Auris Hangstúdió Repertoár",
    title: "Általános Színésztár",
    subtitle: "Az Auris Audio Engine 46 fős állandó szinkrontársulata.",
    titleFontMeddon: false,
  },
};

function switchTab(tabId) {
  document.querySelectorAll(".main-nav-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === tabId);
  });
  document.querySelectorAll(".tab-panel").forEach((panel) => {
    panel.classList.toggle("active", panel.id === `panel-${tabId}`);
  });

  // Dynamically update masthead text and typography according to the active tab
  const headerData = TAB_HEADER_DATA[tabId];
  if (headerData) {
    const eye = document.getElementById("mastEyebrow");
    const tit = document.getElementById("mastTitle");
    const sub = document.getElementById("mastSubtitle");
    if (eye) eye.textContent = headerData.eyebrow;
    if (tit) {
      tit.textContent = headerData.title;
      if (headerData.titleFontMeddon) {
        tit.style.fontFamily = "'Meddon', cursive";
        tit.style.letterSpacing = "1px";
      } else {
        tit.style.fontFamily = "Georgia, 'Times New Roman', serif";
        tit.style.letterSpacing = "-2px";
      }
    }
    if (sub) sub.textContent = headerData.subtitle;
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function initApp() {
  setupSingleAudioPlayback();
  const { openModal } = setupModal();
  const { openIntroPopup } = setupIntroPopup();
  const { renderIntroView, renderRejtoDossierView, renderStudioActorsView } = window.AurisDossier;

  document.querySelectorAll(".main-nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  const directLink = document.getElementById("navDirectLink");
  if (directLink) {
    directLink.addEventListener("click", (e) => {
      e.preventDefault();
      switchTab("rejto");
    });
  }

  try {
    const data = await loadAllData();

    const rejtoCountBadge = document.getElementById("rejtoTabCount");
    if (rejtoCountBadge && data.registry?.all?.length) {
      rejtoCountBadge.textContent = `${data.registry.all.length} szereplő`;
    }
    const studioCountBadge = document.getElementById("studioTabCount");
    if (studioCountBadge && data.studioActors?.length) {
      studioCountBadge.textContent = `${data.studioActors.length} színész`;
    }

    let studioController = null;

    // 1. Render Intro Story & Live Character Lab
    renderIntroView(document.getElementById("panel-intro"), {
      introMd: data.introMd,
      masterDb: data.masterDb,
      manifest: data.manifest,
      onOpenDossier: () => switchTab("rejto"),
      onOpenModal: openModal,
      onOpenIntroPopup: openIntroPopup,
    });

    // 2. Render Rejtő Character Dossier (59 characters)
    renderRejtoDossierView(document.getElementById("panel-rejto"), {
      registry: data.registry,
      masterDb: data.masterDb,
      manifest: data.manifest,
      onOpenModal: openModal,
      onJumpToStudioActor: (actorName) => {
        switchTab("studio");
        if (studioController) {
          studioController.filterByActorName(actorName);
        }
      },
    });

    // 3. Render Secondary Studio Actors Archive (46 actors)
    studioController = renderStudioActorsView(document.getElementById("panel-studio"), {
      studioActors: data.studioActors,
      registry: data.registry,
      onOpenModal: openModal,
    });
  } catch (err) {
    console.error("Hiba az adatok betöltésekor:", err);
  }
}

document.addEventListener("DOMContentLoaded", initApp);
