/**
 * Renders Tab 2: Rejtő Jenő Karakterdosszié
 * Fully customized according to user instructions:
 * 1. Cardtop left: Name (h2 font style: 28-32px Georgia) + Aliases directly below it.
 * 2. Cardtop right: Gender and age (e.g. "Nő · fiatal felnőtt").
 * 3. Figcaption: Tier and Novel (e.g. "FŐSZEREPLŐ · PISZKOS FRED KÖZBELÉP").
 * 4. Below photo: Short role summary (e.g. "kikötői nehézfiú / gyóntató").
 * 5. Then comes the narrative bio with drop cap (e.g. "A hírhedt Gyóntatók...").
 * 6. Sorting: Tier 1 first, then Tier 2; within each tier sorted by lines_count DESC.
 */

function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatMeta(c) {
  const gender = c.demographics?.gender || "";
  const gStr = gender.toLowerCase().includes("nő") ? "Nő" : (gender.toLowerCase().includes("férfi") ? "Férfi" : gender);
  const age = c.demographics?.age_bracket || c.visual?.age_appearance || "";
  return [gStr, age].filter(Boolean).join(" · ");
}

function extractBookDisplay(c) {
  const books = c.novels || [];
  if (Array.isArray(books) && books.length > 0) {
    const titles = books.map(b => typeof b === "string" ? b : b.title).filter(Boolean);
    return titles.join(" / ");
  }
  return "Rejtő Jenő regényei";
}

function extractBookFilterKey(c) {
  const books = c.novels || [];
  const text = (Array.isArray(books) ? books.map(b => typeof b === "string" ? b : b.title).join(" ") : String(books)).toLowerCase();
  if (text.includes("közbelép")) return "kozbelep";
  if (text.includes("kapitány")) return "kapitany";
  if (text.includes("cirkáló")) return "cirkalo";
  return "other";
}

function buildWaveformBars() {
  return Array.from({ length: 36 }, (_, j) => {
    const h = 4 + ((j * 17) % 22);
    return `<i style="--h:${h}px"></i>`;
  }).join("");
}

window.AurisDossier = window.AurisDossier || {};

window.AurisDossier.renderRejtoDossierView = function renderRejtoDossierView(container, { registry, masterDb, manifest, onOpenModal }) {
  const dbCharsById = masterDb?.characters || {};
  const dbCharsByName = {};
  for (const c of Object.values(dbCharsById)) {
    if (c.canonical_name) {
      dbCharsByName[c.canonical_name.toLowerCase()] = c;
    }
  }

  // Merge registry roster with master DB
  let merged = (registry?.all || []).map((regItem) => {
    const dbChar = dbCharsByName[regItem.canonical_name.toLowerCase()] || {};
    const name = regItem.canonical_name;
    const stemKey = name.toLowerCase();

    const portraitSrc = manifest?.webp?.[stemKey] || (regItem.has_webp ? `rejto/${name}.webp` : "");
    let audioSrc = manifest?.wav?.[stemKey] || "";
    if (!audioSrc && name === "A Főorvos Úr") {
      audioSrc = manifest?.wav?.["főorvos úr"] || "";
    }
    if (!audioSrc && regItem.recommended_actor) {
      audioSrc = `${regItem.recommended_actor}.wav`;
    }

    const aliases = (dbChar.aliases || []).filter(
      (a) => a.toLowerCase() !== name.toLowerCase()
    );

    const stats = dbChar.stats || {};
    const linesCount = typeof stats.lines_count === "number" ? stats.lines_count : 0;
    const wordsCount = typeof stats.words_count === "number" ? stats.words_count : 0;

    return {
      ...dbChar,
      canonical_name: name,
      tier: regItem.registry_tier || dbChar.tier || 1,
      registry_role: regItem.registry_role || dbChar.role?.social_role || "",
      recommended_actor: regItem.recommended_actor || "",
      portrait_src: portraitSrc,
      audio_src: audioSrc,
      script_obj: manifest?.scripts?.[name] || {},
      book_filter_key: extractBookFilterKey(dbChar),
      book_display: extractBookDisplay(dbChar),
      other_aliases: aliases,
      lines_count: linesCount,
      words_count: wordsCount,
    };
  });

  // Sort order requested by user:
  // Tier 1 first, then Tier 2; within each tier sorted by lines_count DESC
  merged.sort((a, b) => {
    if (a.tier !== b.tier) {
      return a.tier - b.tier; // 1 before 2
    }
    return b.lines_count - a.lines_count; // More lines first
  });

  container.innerHTML = `
    <div class="controls">
      <nav class="tabs" id="rejtoRoleTabs" aria-label="Szerepkör">
        <button type="button" class="active" data-role="all">Minden szereplő</button>
        <button type="button" data-role="1">Főszereplők</button>
        <button type="button" data-role="2">Mellékszereplők</button>
      </nav>

      <label class="search">
        <span>⌕</span>
        <input type="text" id="rejtoSearchInput" placeholder="Egy nevet keresek…" aria-label="Keresés név szerint">
      </label>

      <select id="rejtoBookSelect" aria-label="Regény kiválasztása">
        <option value="all">Minden regény</option>
        <option value="kapitany">Piszkos Fred, a kapitány</option>
        <option value="kozbelep">Piszkos Fred közbelép</option>
        <option value="cirkalo">Az elveszett cirkáló</option>
      </select>
    </div>

    <div class="rejto-cover-banner" id="rejtoCoverBanner" role="button" tabindex="0" title="Kattints a teljes illusztráció megtekintéséhez!">
      <div class="rejto-cover-overlay">
        <div class="rejto-cover-left">
          <button type="button" class="rejto-cover-play" id="rejtoCoverPlayBtn" aria-label="Rejtő Jenő - Piszkos Fred, a kapitány - 1 fejezet lejátszása" title="Lejátszás / Szünet">
            ${window.AurisDossier.ICONS.play}
          </button>
          <div class="rejto-cover-titles">
            <span class="rejto-cover-tag">✦ HANGOSKÖNYV ÍZELÍTŐ</span>
            <span class="rejto-cover-title">Rejtő Jenő - Piszkos Fred, a kapitány - 1 fejezet</span>
            <div class="rejto-cover-seek-row" id="rejtoCoverSeekRow">
              <input type="range" class="rejto-cover-seek" id="rejtoCoverSeek" min="0" max="100" value="0" step="0.1" aria-label="Lejátszás pozíciója">
              <span class="rejto-cover-time" id="rejtoCoverTime">0:00 / —:—</span>
            </div>
          </div>
        </div>
        <span class="rejto-cover-zoom">NAGYÍTÁS ↗</span>
      </div>
      <audio id="rejtoCoverAudio" src="Design/Piszkos_Fred_a_kapitány_SHORT_MIXED_FINAL.mp3" preload="metadata" style="display:none;"></audio>
    </div>

    <div class="indexline">
      <span id="rejtoDossierCountText">00 MEGNYITOTT DOSSZIÉ</span>
      <span>REJTŐ JENŐ SZEREPLŐARCHÍVUM</span>
    </div>

    <div class="grid" id="rejtoCardsGrid"></div>
  `;

  const gridEl = container.querySelector("#rejtoCardsGrid");
  const countEl = container.querySelector("#rejtoDossierCountText");
  const searchInput = container.querySelector("#rejtoSearchInput");
  const bookSelect = container.querySelector("#rejtoBookSelect");
  const roleButtons = container.querySelectorAll("#rejtoRoleTabs button");
  const coverBanner = container.querySelector("#rejtoCoverBanner");
  const coverPlayBtn = container.querySelector("#rejtoCoverPlayBtn");
  const coverAudio = container.querySelector("#rejtoCoverAudio");
  const coverSeekRow = container.querySelector("#rejtoCoverSeekRow");
  const coverSeek = container.querySelector("#rejtoCoverSeek");
  const coverTime = container.querySelector("#rejtoCoverTime");
  const icons = window.AurisDossier.ICONS;

  function fmtSec(sec) {
    if (!sec || isNaN(sec)) return "0:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, "0")}`;
  }

  if (coverPlayBtn && coverAudio) {
    let isSeeking = false;

    const updateCoverUi = () => {
      const dur = coverAudio.duration && !isNaN(coverAudio.duration) ? coverAudio.duration : 0;
      const cur = coverAudio.currentTime || 0;
      if (!isSeeking && coverSeek) {
        const pct = dur > 0 ? (cur / dur) * 100 : 0;
        coverSeek.value = pct;
        coverSeek.style.setProperty("--seek-pct", `${pct}%`);
      }
      if (coverTime) {
        coverTime.textContent = `${fmtSec(cur)} / ${dur > 0 ? fmtSec(dur) : "—:—"}`;
      }
    };

    coverAudio.addEventListener("loadedmetadata", updateCoverUi);
    coverAudio.addEventListener("timeupdate", updateCoverUi);

    if (coverSeekRow) {
      ["click", "mousedown", "touchstart"].forEach((evt) => {
        coverSeekRow.addEventListener(evt, (e) => e.stopPropagation());
      });
    }

    if (coverSeek) {
      coverSeek.addEventListener("input", (e) => {
        e.stopPropagation();
        isSeeking = true;
        const pct = parseFloat(coverSeek.value) || 0;
        coverSeek.style.setProperty("--seek-pct", `${pct}%`);
        if (coverAudio.duration && !isNaN(coverAudio.duration)) {
          const target = (pct / 100) * coverAudio.duration;
          if (coverTime) coverTime.textContent = `${fmtSec(target)} / ${fmtSec(coverAudio.duration)}`;
        }
      });

      coverSeek.addEventListener("change", (e) => {
        e.stopPropagation();
        const pct = parseFloat(coverSeek.value) || 0;
        if (coverAudio.duration && !isNaN(coverAudio.duration)) {
          coverAudio.currentTime = (pct / 100) * coverAudio.duration;
        }
        isSeeking = false;
      });
    }

    coverPlayBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (coverAudio.paused) {
        document.querySelectorAll("audio").forEach((other) => {
          if (other !== coverAudio && !other.paused) other.pause();
        });
        coverAudio.play().catch(() => {});
      } else {
        coverAudio.pause();
      }
    });

    coverAudio.addEventListener("play", () => {
      coverPlayBtn.innerHTML = icons.pause;
      coverPlayBtn.classList.add("playing");
    });

    coverAudio.addEventListener("pause", () => {
      coverPlayBtn.innerHTML = icons.play;
      coverPlayBtn.classList.remove("playing");
    });

    coverAudio.addEventListener("ended", () => {
      coverPlayBtn.innerHTML = icons.play;
      coverPlayBtn.classList.remove("playing");
      updateCoverUi();
    });
  }

  if (coverBanner && onOpenModal) {
    const openCover = () => onOpenModal(
      "Design/Cover RJ-PF1-5.png",
      "Fedélzeti életkép — Rejtő Jenő szereplői",
      "Illusztráció a Piszkos Fred, a kapitány és a tengeri kalandok világából."
    );
    coverBanner.addEventListener("click", openCover);
    coverBanner.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openCover();
      }
    });
  }

  let activeRole = "all";
  let activeBook = "all";
  let searchQuery = "";

  function renderCard(p) {
    const roleLabel = p.tier === 1 ? "FŐSZEREPLŐ" : "MELLÉKSZEREPLŐ";
    const metaStr = formatMeta(p);

    const lore = p.narrative_lore || {};
    const bioText = lore.ki_o_valojaban || p.role?.social_role || "";
    const shortRole = p.registry_role || p.role?.social_role || "";

    // Figcaption: role and book
    const figcaptionText = `${roleLabel} · ${p.book_display}`.toUpperCase();

    // 1. Look & Somatics
    const contra = lore.signature_contradiction || p.psychology?.signature_contradiction || "";
    const vis = p.visual || {};
    const lookItems = [
      contra && `<strong>Rejtői ellentmondás:</strong> ${contra}`,
      vis.physical_constitution && `<strong>Testalkat:</strong> ${vis.physical_constitution}`,
      vis.somatic_markers && `<strong>Arc és vonások:</strong> ${vis.somatic_markers}`,
      vis.attire_and_accessories && `<strong>Öltözet:</strong> ${vis.attire_and_accessories}`,
    ].filter(Boolean);
    const lookHtml = lookItems.length > 0 ? lookItems.map(it => `<p style="margin-bottom:8px;">${it}</p>`).join("") : `<p>${escapeHtml(p.role?.social_role || "A regénybeli megjelenése a dossziéban rögzítve.")}</p>`;

    // 2. Story in novel
    const actions = lore.mit_csinalt_a_regenyben || [];
    const storyHtml = actions.length > 0
      ? `<ul>${actions.map(a => `<li>${escapeHtml(a)}</li>`).join("")}</ul>`
      : `<p>${escapeHtml(p.role?.narrative_function || "A regény cselekményének jellegzetes résztvevője.")}</p>`;

    // 3. Psychology & Speech
    const psych = p.psychology || {};
    const speech = p.speech || {};
    const psyItems = [
      psych.dominant_temperament && `<strong>Vérmérséklet:</strong> ${psych.dominant_temperament}`,
      speech.register && `<strong>Beszédmodor:</strong> ${speech.register}`,
      speech.wit_and_sarcasm && `<strong>Humor és irónia:</strong> ${speech.wit_and_sarcasm}`,
      p.recommended_actor && `<strong>Ajánlott szinkronhang:</strong> ${p.recommended_actor}`,
    ].filter(Boolean);
    const psyHtml = psyItems.length > 0 ? psyItems.map(it => `<p style="margin-bottom:8px;">${it}</p>`).join("") : `<p>Karakteres rejtői személyiség.</p>`;

    // Stats for foot
    const statsText = p.lines_count > 0
      ? `${p.lines_count} sor · ${p.words_count || 0} szó`
      : (p.tier === 1 ? "Mesterhang-archívum" : "Stúdiószínész-párosítás");

    // Audio status & reference text
    const hasAudio = Boolean(p.audio_src);
    const refText = p.script_obj?.reference_text || "";
    const audioNote = hasAudio
      ? (p.tier === 1 ? "Rejtő egyedi arany-standard mesterhang." : `Ajánlott stúdióhang: ${p.recommended_actor}`)
      : "A hangfelvétel hamarosan a dossziéba kerül.";

    // Aliases markup
    const aliasesHtml = p.other_aliases.length > 0
      ? `<div class="card-aliases">Álnevek: ${escapeHtml(p.other_aliases.slice(0, 4).join(", "))}${p.other_aliases.length > 4 ? "…" : ""}</div>`
      : "";

    return `
      <article class="dossier">
        <div class="cardtop">
          <div class="cardtop-left">
            <h2 class="char-title-top">${escapeHtml(p.canonical_name)}</h2>
            ${aliasesHtml}
          </div>
          <div class="cardtop-right-meta">${escapeHtml(metaStr)}</div>
        </div>

        <figure class="portrait" data-img="${escapeHtml(p.portrait_src)}" data-name="${escapeHtml(p.canonical_name)}" data-caption="${escapeHtml(contra || bioText)}">
          ${p.portrait_src 
            ? `<img src="${escapeHtml(p.portrait_src)}" alt="${escapeHtml(p.canonical_name)} részletgazdag, tusrajzos portréja" loading="lazy">`
            : `<div class="portrait-placeholder-box"><span>Portré előkészületben</span></div>`
          }
          <figcaption>${escapeHtml(figcaptionText)}</figcaption>
        </figure>

        <div class="char-short-role">${escapeHtml(shortRole)}</div>

        <p class="bio">${escapeHtml(bioText)}</p>

        <section class="sound" data-audio="${escapeHtml(p.audio_src)}">
          <div class="soundtitle">
            <span>A SZEREPLŐ HANGJA</span>
            HANGDOSSZIÉ
          </div>

          <div class="player">
            <button type="button" class="play ${hasAudio ? "" : "disabled"}" aria-label="${escapeHtml(p.canonical_name)} hangminta" ${hasAudio ? "" : 'aria-disabled="true"'}>
              ${window.AurisDossier.ICONS.play}
            </button>
            <div class="wave" aria-hidden="true">
              ${buildWaveformBars()}
            </div>
            <span class="duration">—:—</span>
          </div>

          <p class="audio-note">${escapeHtml(audioNote)}</p>

          ${refText ? `
            <details class="script-toggle">
              <summary>Elhangzó mini-jelenet szövege</summary>
              <p>„${escapeHtml(refText)}”</p>
            </details>
          ` : ""}

          ${hasAudio ? `<audio src="${escapeHtml(p.audio_src)}" preload="none" style="display:none;"></audio>` : ""}
        </section>

        <details>
          <summary>Megjelenés és külső jegyek</summary>
          ${lookHtml}
        </details>

        <details>
          <summary>Mit csinált a regényben?</summary>
          ${storyHtml}
        </details>

        <details>
          <summary>Jellem és pszichológiai profil</summary>
          ${psyHtml}
        </details>

        <div class="foot">
          <span>${escapeHtml(statsText)}</span>
          <b>SZEREPLŐPROFIL</b>
        </div>
      </article>
    `;
  }

  function applyFilters() {
    const q = searchQuery.trim().toLowerCase();

    const filtered = merged.filter((p) => {
      if (activeRole !== "all" && String(p.tier) !== activeRole) {
        return false;
      }
      if (activeBook !== "all") {
        if (!p.book_filter_key.includes(activeBook)) {
          return false;
        }
      }
      if (q) {
        const hay = [
          p.canonical_name,
          ...(p.aliases || []),
          p.registry_role,
          p.recommended_actor,
          p.narrative_lore?.ki_o_valojaban,
          p.narrative_lore?.signature_contradiction,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    countEl.textContent = `${String(filtered.length).padStart(2, "0")} MEGNYITOTT DOSSZIÉ`;

    if (filtered.length === 0) {
      gridEl.innerHTML = `<p class="empty">Ilyen néven senkit sem tartunk nyilván a kikötőben.</p>`;
      return;
    }

    gridEl.innerHTML = filtered.map((p) => renderCard(p)).join("");

    // Bind Portrait Lightbox
    gridEl.querySelectorAll(".portrait[data-img]").forEach((fig) => {
      fig.addEventListener("click", () => {
        if (fig.dataset.img && onOpenModal) {
          onOpenModal(fig.dataset.img, fig.dataset.name, fig.dataset.caption);
        }
      });
    });

    // Bind Interactive Audio Player with waveform animation
    gridEl.querySelectorAll(".sound").forEach((soundBox) => {
      const audio = soundBox.querySelector("audio");
      const playBtn = soundBox.querySelector(".play");
      const wave = soundBox.querySelector(".wave");
      const durText = soundBox.querySelector(".duration");

      if (!audio) {
        playBtn.addEventListener("click", () => {
          const note = soundBox.querySelector(".audio-note");
          if (note) note.textContent = "Ehhez a szereplőhöz még nem elérhető a hangfelvétel.";
        });
        return;
      }

      function updateDuration() {
        if (audio.duration && !isNaN(audio.duration)) {
          const m = Math.floor(audio.duration / 60);
          const s = Math.floor(audio.duration % 60);
          durText.textContent = `${m}:${String(s).padStart(2, "0")}`;
        }
      }

      audio.addEventListener("loadedmetadata", updateDuration);

      audio.addEventListener("timeupdate", () => {
        if (audio.duration) {
          const rem = Math.max(0, audio.duration - audio.currentTime);
          const m = Math.floor(rem / 60);
          const s = Math.floor(rem % 60);
          durText.textContent = `${m}:${String(s).padStart(2, "0")}`;
        }
      });

      audio.addEventListener("play", () => {
        playBtn.innerHTML = icons.pause;
        playBtn.classList.add("playing");
        wave.classList.add("active");
      });

      audio.addEventListener("pause", () => {
        playBtn.innerHTML = icons.play;
        playBtn.classList.remove("playing");
        wave.classList.remove("active");
      });

      audio.addEventListener("ended", () => {
        playBtn.innerHTML = icons.play;
        playBtn.classList.remove("playing");
        wave.classList.remove("active");
        updateDuration();
      });

      playBtn.addEventListener("click", () => {
        if (audio.paused) {
          document.querySelectorAll("audio").forEach((other) => {
            if (other !== audio && !other.paused) other.pause();
          });
          audio.play().catch(() => {});
        } else {
          audio.pause();
        }
      });

      wave.addEventListener("click", () => {
        playBtn.click();
      });
    });
  }

  // Filter Bindings
  roleButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      roleButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeRole = btn.dataset.role;
      applyFilters();
    });
  });

  bookSelect.addEventListener("change", (e) => {
    activeBook = e.target.value;
    applyFilters();
  });

  searchInput.addEventListener("input", (e) => {
    searchQuery = e.target.value;
    applyFilters();
  });

  applyFilters();
};
