/**
 * Renders Tab 1: "Hogyan kelnek életre Rejtő hősei?"
 * Shows ONLY Piszkos Fred as an illustrative teaser of the method (no audio player here),
 * and provides a prominent headline-styled CTA button to explore the full 59-character dossier!
 */

window.AurisDossier = window.AurisDossier || {};

window.AurisDossier.renderIntroView = function renderIntroView(container, { introMd, masterDb, manifest, onOpenDossier, onOpenModal }) {
  const storyHtml = window.AurisDossier.renderMarkdownToHtml(introMd);
  const characters = masterDb?.characters || {};

  // Specifically show Piszkos Fred only as the archetype example
  const fred = characters["piszkos_fred"] || Object.values(characters)[0] || {};
  const name = fred.canonical_name || "Piszkos Fred";
  const stemKey = name.toLowerCase();
  const imgSrc = manifest?.webp?.[stemKey] || `rejto/${name}.webp`;
  const scriptObj = manifest?.scripts?.[name] || {};

  const lore = fred.narrative_lore || {};
  const evidenceList = (lore.literary_evidence || fred.sample_quotes || []).slice(0, 2);
  const contra = lore.signature_contradiction || fred.psychology?.signature_contradiction || "";
  const speech = fred.speech || {};
  const bio = lore.ki_o_valojaban || fred.role?.narrative_function || "";

  container.innerHTML = `
    <div class="intro-layout">
      <div class="intro-hero-banner">
        <div class="intro-stamp-badge">✦ REJTŐ JENŐ EMLÉKÉRE ÉS TISZTELETÉRE • IRODALMI HANG- ÉS KARAKTERKUTATÁS ✦</div>
        <div class="markdown-story" id="introMarkdownTop">
          ${storyHtml}
        </div>
      </div>

      <div class="intro-cta-wrap">
        <button type="button" class="intro-cta-btn" id="openFullDossierBtn">
          <span>📖 BELÉPÉS A TELJES REJTŐ KARAKTERDOSSZIÉBA (59 SZEREPLŐ)</span>
          <span>→</span>
        </button>
      </div>
    </div>
  `;

  const pImg = container.querySelector("#labPortraitImg");
  if (pImg && onOpenModal) {
    pImg.addEventListener("click", () => onOpenModal(imgSrc, name, contra));
  }

  const ctaBtn = container.querySelector("#openFullDossierBtn");
  if (ctaBtn && onOpenDossier) {
    ctaBtn.addEventListener("click", onOpenDossier);
  }
};
