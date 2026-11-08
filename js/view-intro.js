/**
 * Renders Tab 1: "Hogyan kelnek életre Rejtő hősei?"
 * 1. Intro hero banner: Authentic Fülig Jimmy letter.
 * 2. Method deep-dive: "Hogyan nyomozza ki a rendszer..." in separate styled parchment box.
 * 3. Prominent CTA button to explore the full 59-character dossier.
 */

window.AurisDossier = window.AurisDossier || {};

window.AurisDossier.renderIntroView = function renderIntroView(container, { introMd, masterDb, manifest, onOpenDossier, onOpenModal }) {
  const fullHtml = window.AurisDossier.renderMarkdownToHtml(introMd);

  // Split at the <hr> divider: Part 1 = Jimmy letter, Part 2 = Method & Casting explanation
  const parts = fullHtml.split("<hr>");
  const letterHtml = parts[0] || fullHtml;
  const methodHtml = parts.slice(1).join("<hr>") || "";

  container.innerHTML = `
    <div class="intro-layout">
      <!-- 1. BLOKK: Fülig Jimmy bevezető levele -->
      <div class="intro-hero-banner">
        <div class="intro-stamp-badge">✦ REJTŐ JENŐ EMLÉKÉRE ÉS TISZTELETÉRE • IRODALMI HANG- ÉS KARAKTERKUTATÁS ✦</div>
        <div class="markdown-story" id="introLetterBox">
          ${letterHtml}
        </div>
      </div>

      <!-- 2. BLOKK: Hogyan nyomozza ki a rendszer a karakterek hangját és arcát? -->
      ${methodHtml ? `
        <div class="intro-method-banner">
          <div class="markdown-story" id="introMethodBox">
            ${methodHtml}
          </div>
        </div>
      ` : ""}

      <!-- 3. BLOKK: Belépés a dossziéba gomb -->
      <div class="intro-cta-wrap">
        <button type="button" class="intro-cta-btn" id="openFullDossierBtn">
          <span>📖 BELÉPÉS A TELJES REJTŐ KARAKTERDOSSZIÉBA (59 SZEREPLŐ)</span>
          <span>→</span>
        </button>
      </div>
    </div>
  `;

  const ctaBtn = container.querySelector("#openFullDossierBtn");
  if (ctaBtn && onOpenDossier) {
    ctaBtn.addEventListener("click", onOpenDossier);
  }
};
