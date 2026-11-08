/**
 * Renders Tab 1: "Hogyan kelnek életre Rejtő hősei?"
 * 1. Intro hero banner: Authentic Fülig Jimmy letter.
 * 2. Method deep-dive: "Hogyan nyomozza ki a rendszer..."
 * 3. 3-column showcase block: Piszkos Fred példája (1. lépés, 2. lépés, 3. lépés - lejátszó nélkül).
 * 4. Prominent headline CTA button.
 */

window.AurisDossier = window.AurisDossier || {};

window.AurisDossier.renderIntroView = function renderIntroView(container, { introMd, masterDb, manifest, onOpenDossier, onOpenModal, onOpenIntroPopup }) {
  const fullHtml = window.AurisDossier.renderMarkdownToHtml(introMd);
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

  // Split letter from general explanation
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

      <!-- Kocsmai kavalkád életkép kedvcsináló -->
      <div class="intro-tavern-callout" id="introTavernCalloutBtn" role="button" tabindex="0" title="Kattints a monumentális életkép megnyitásához!">
        <div class="intro-tavern-thumb">
          <picture>
            <source srcset="Design/kocsmai_kavalkad.webp" type="image/webp">
            <img src="Design/kocsmai_kavalkad.png" alt="Kocsmai kavalkád az Öreg Tengerésznél">
          </picture>
        </div>
        <div class="intro-tavern-info">
          <div class="intro-tavern-pill">🍺 SZINGAPÚRI TABLÓ · EXKLUZÍV REJTŐ ÉLETKÉP</div>
          <h4>Kocsmai kavalkád az Öreg Tengerésznél</h4>
          <p>„A repülő söröskorsókért és a tévedésből kiosztott pofonokért a vezetőség semmiféle felelősséget nem vállal.” Kattints ide a monumentális jelenet megnyitásához!</p>
        </div>
        <div class="intro-tavern-cta">
          <span>MEGTEKINTÉS ↗</span>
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

      <!-- 3. BLOKK: A 3 HASÁBOS ISMERTETŐ (PÉLDA: PISZKOS FRED) -->
      <div class="lab-showcase-box" id="liveLabSection">
        <div class="lab-header">
          <div class="lab-title-group">
            <h3>🔬 A Módszer a Gyakorlatban: Hogyan lesz a regényszövegből élő figura?</h3>
            <p>Példa: Piszkos Fred karakterének, hangszínének és portréjának felépítése a regény lapjairól:</p>
          </div>
        </div>

        <div class="lab-pipeline-grid">
          <div class="lab-step-card">
            <div class="lab-step-num">1. LÉPÉS • AZ IRODALMI NYOMOK</div>
            <div class="lab-step-title">Mit írt le róla Rejtő a regényben?</div>
            <p style="font-size:16px;color:var(--ink);line-height:1.65;">${bio}</p>
            ${evidenceList
              .map((q) => `<div class="lab-quote-item">${q}</div>`)
              .join("")}
          </div>

          <div class="lab-step-card">
            <div class="lab-step-num">2. LÉPÉS • JELLEM ÉS BESZÉDPROFIL</div>
            <div class="lab-step-title">A „Rejtői Ellentmondás” és a hangszín</div>
            <div class="dossier-kv">
              <span class="detail-label" style="font-weight:bold;font-size:11px;">Fő belső ellentmondás:</span>
              <p style="font-size:15px;color:var(--ink);line-height:1.6;margin-bottom:12px;">${contra}</p>
            </div>
            <div class="dossier-kv">
              <span class="detail-label" style="font-weight:bold;font-size:11px;">Beszédmodor és tempó:</span>
              <p style="font-size:15px;color:var(--ink);line-height:1.6;margin-bottom:12px;">${speech.register || ""} — <em>${speech.syntax_rhythm || ""}</em></p>
            </div>
            <div class="dossier-kv">
              <span class="detail-label" style="font-weight:bold;font-size:11px;">Humor és irónia:</span>
              <p style="font-size:15px;color:var(--ink);line-height:1.6;">${speech.wit_and_sarcasm || ""}</p>
            </div>
          </div>

          <div class="lab-step-card">
            <div class="lab-step-num">3. LÉPÉS • A MEGSZÜLETETT KARAKTER</div>
            <div class="lab-step-title">${name} arcképe és színpadi jelenete</div>
            <div class="lab-result-portrait-row">
              <img src="${imgSrc}" alt="${name}" class="lab-result-img" title="Kattints a nagyításhoz!" id="labPortraitImg">
              <div style="flex:1;">
                <div style="font:11px monospace;color:var(--red);font-weight:bold;margin-bottom:6px;letter-spacing:1px;">
                  ✦ EGYEDI MESTERHANG REKONSTRUKCIÓ
                </div>
                <p style="font-size:14px;color:#6b604f;line-height:1.5;margin:0;">
                  A hangminta és a többi 58 szereplő meghallgatható a teljes dossziéban!
                </p>
              </div>
            </div>
            ${
              scriptObj.reference_text
                ? `<div class="lab-script-box">
                    <strong style="font:10px monospace;color:var(--red);display:block;margin-bottom:6px;letter-spacing:1px;">
                      📜 ELHANGZÓ MINI-JELENET:
                    </strong>
                    <em>„${scriptObj.reference_text}”</em>
                  </div>`
                : ""
            }
          </div>
        </div>
      </div>

      <!-- 4. BLOKK: Belépés a dossziéba gomb -->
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

  const tavernCallout = container.querySelector("#introTavernCalloutBtn");
  if (tavernCallout && onOpenIntroPopup) {
    tavernCallout.addEventListener("click", onOpenIntroPopup);
    tavernCallout.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onOpenIntroPopup();
      }
    });
  }

  const ctaBtn = container.querySelector("#openFullDossierBtn");
  if (ctaBtn && onOpenDossier) {
    ctaBtn.addEventListener("click", onOpenDossier);
  }
};
