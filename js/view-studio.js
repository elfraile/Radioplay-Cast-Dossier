/**
 * Renders Tab 3: Általános Színésztár (46 studio actors)
 * Using the same authentic dossier card design.
 */

function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildWaveformBars() {
  return Array.from({ length: 36 }, (_, j) => {
    const h = 4 + ((j * 17) % 22);
    return `<i style="--h:${h}px"></i>`;
  }).join("");
}

window.AurisDossier = window.AurisDossier || {};

window.AurisDossier.renderStudioActorsView = function renderStudioActorsView(container, { studioActors, registry, onOpenModal }) {
  const actors = studioActors || [];

  // Map which Rejtő characters are voiced by each actor
  const actorRolesMap = {};
  for (const t2 of registry?.tier2 || []) {
    if (t2.recommended_actor) {
      const key = t2.recommended_actor.toLowerCase();
      if (!actorRolesMap[key]) actorRolesMap[key] = [];
      actorRolesMap[key].push(t2.canonical_name);
    }
  }

  container.innerHTML = `
    <div class="controls">
      <nav class="tabs" id="studioGenderTabs" aria-label="Színész neme">
        <button type="button" class="active" data-gender="all">Minden színész</button>
        <button type="button" data-gender="Férfi">Férfiak</button>
        <button type="button" data-gender="Nő">Nők</button>
      </nav>

      <label class="search">
        <span>⌕</span>
        <input type="text" id="studioSearchInput" placeholder="Keresés név, hangszín vagy szerep szerint…" aria-label="Keresés">
      </label>

      <select id="studioCatSelect" aria-label="Korcsoport kiválasztása">
        <option value="all">Minden korosztály</option>
        <option value="Fiatal (20-30)">Fiatal (20–30)</option>
        <option value="Felnőtt (30-45)">Felnőtt (30–45)</option>
        <option value="Érett (45-60)">Érett (45–60)</option>
        <option value="Idős (60+)">Idős (60+)</option>
      </select>
    </div>

    <div class="indexline">
      <span id="studioDossierCountText">00 STÚDIÓ SZÍNÉSZ</span>
      <span>AURIS HANGSTÚDIÓ · ÁLLANDÓ GÁRDA</span>
    </div>

    <div class="grid" id="studioCardsGrid"></div>
  `;

  const gridEl = container.querySelector("#studioCardsGrid");
  const countEl = container.querySelector("#studioDossierCountText");
  const searchInput = container.querySelector("#studioSearchInput");
  const catSelect = container.querySelector("#studioCatSelect");
  const genderButtons = container.querySelectorAll("#studioGenderTabs button");

  let activeGender = "all";
  let activeCat = "all";
  let searchQuery = "";

  function renderActorCard(a, index) {
    const num = String(index + 1).padStart(3, "0");
    const roles = actorRolesMap[a.name.toLowerCase()] || [];
    const rolesStr = roles.length > 0 ? `Rejtő-szerepek: ${roles.join(", ")}` : "Auris Szinkronstúdió állandó színésze";
    const metaStr = `${a.gender || "Színész"} · ${a.category || "Felnőtt"} · ${a.register || "Karakterhang"}`;

    return `
      <article class="dossier" data-index="${num}">
        <div class="cardtop">
          <span>SZÍNÉSZ / ${num}</span>
          <span class="role">STÚDIÓGÁRDA</span>
        </div>

        <figure class="portrait" data-img="${escapeHtml(a.image)}" data-name="${escapeHtml(a.name)}" data-caption="${escapeHtml(a.tagline)}">
          <img src="${escapeHtml(a.image)}" alt="${escapeHtml(a.name)} műtermi színészportréja" loading="lazy">
          <figcaption>SZÍNÉSZPORTFÓLIÓ · ${num}</figcaption>
        </figure>

        <h2>${escapeHtml(a.name)}</h2>
        <div class="novel">${escapeHtml(rolesStr)}</div>
        <div class="meta">${escapeHtml(metaStr)}</div>

        <p class="bio">„${escapeHtml(a.tagline)}” — ${escapeHtml(a.physique || "")}</p>

        <section class="sound" data-audio="${escapeHtml(a.audio)}">
          <div class="soundtitle">
            <span>MESTERHANG MINTA</span>
            HANGDOSSZIÉ
          </div>

          <div class="player">
            <button type="button" class="play" aria-label="${escapeHtml(a.name)} hangminta">
              ${window.AurisDossier.ICONS.play}
            </button>
            <div class="wave" aria-hidden="true">
              ${buildWaveformBars()}
            </div>
            <span class="duration">—:—</span>
          </div>

          <p class="audio-note">24 kHz 16-bit mono stúdió mesterhang.</p>
          <audio src="${escapeHtml(a.audio)}" preload="none" style="display:none;"></audio>
        </section>

        <details>
          <summary>Hangszín és színészi alkat</summary>
          <p><strong>Hangszín és stílus:</strong> ${escapeHtml([a.timbre, a.style].filter(Boolean).join(" — "))}</p>
          <p><strong>Érzelmi skála:</strong> ${escapeHtml(a.emotions || "")}</p>
          <p><strong>Mért akusztika:</strong> ${escapeHtml(a.acoustics || "")}</p>
        </details>

        <details>
          <summary>ElevenLabs Akusztikai Utasítás</summary>
          <p style="font-family:monospace;font-size:12px;background:rgba(255,255,255,0.4);padding:8px;">${escapeHtml(a.elevenlabs_prompt || "Nincs rögzítve.")}</p>
        </details>

        <div class="foot">
          <span>${escapeHtml(a.f0 || "145 Hz")} · ${escapeHtml(a.wpm || "140 WPM")}</span>
          <b>SZÍNÉSZDOSSZIÉ</b>
        </div>
      </article>
    `;
  }

  function applyFilters() {
    const q = searchQuery.trim().toLowerCase();

    const filtered = actors.filter((a) => {
      if (activeGender !== "all" && a.gender !== activeGender) return false;
      if (activeCat !== "all" && a.category !== activeCat) return false;
      if (q) {
        const roles = actorRolesMap[a.name.toLowerCase()] || [];
        const hay = [a.name, a.tagline, a.register, a.timbre, a.style, ...roles].join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    countEl.textContent = `${String(filtered.length).padStart(2, "0")} STÚDIÓ SZÍNÉSZ`;

    if (filtered.length === 0) {
      gridEl.innerHTML = `<p class="empty">Nincs a keresésnek megfelelő színész az adatbázisban.</p>`;
      return;
    }

    gridEl.innerHTML = filtered.map((a, idx) => renderActorCard(a, idx)).join("");

    // Lightbox
    gridEl.querySelectorAll(".portrait[data-img]").forEach((fig) => {
      fig.addEventListener("click", () => {
        if (fig.dataset.img && onOpenModal) {
          onOpenModal(fig.dataset.img, fig.dataset.name, fig.dataset.caption);
        }
      });
    });

    // Audio players
    gridEl.querySelectorAll(".sound").forEach((soundBox) => {
      const audio = soundBox.querySelector("audio");
      const playBtn = soundBox.querySelector(".play");
      const wave = soundBox.querySelector(".wave");
      const durText = soundBox.querySelector(".duration");

      if (!audio) return;

      audio.addEventListener("loadedmetadata", () => {
        if (audio.duration && !isNaN(audio.duration)) {
          const m = Math.floor(audio.duration / 60);
          const s = Math.floor(audio.duration % 60);
          durText.textContent = `${m}:${String(s).padStart(2, "0")}`;
        }
      });

      audio.addEventListener("timeupdate", () => {
        if (audio.duration) {
          const rem = Math.max(0, audio.duration - audio.currentTime);
          const m = Math.floor(rem / 60);
          const s = Math.floor(rem % 60);
          durText.textContent = `${m}:${String(s).padStart(2, "0")}`;
        }
      });

      audio.addEventListener("play", () => {
        playBtn.innerHTML = window.AurisDossier.ICONS.pause;
        playBtn.classList.add("playing");
        wave.classList.add("active");
      });

      audio.addEventListener("pause", () => {
        playBtn.innerHTML = window.AurisDossier.ICONS.play;
        playBtn.classList.remove("playing");
        wave.classList.remove("active");
      });

      audio.addEventListener("ended", () => {
        playBtn.innerHTML = window.AurisDossier.ICONS.play;
        playBtn.classList.remove("playing");
        wave.classList.remove("active");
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

  genderButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      genderButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeGender = btn.dataset.gender;
      applyFilters();
    });
  });

  catSelect.addEventListener("change", (e) => {
    activeCat = e.target.value;
    applyFilters();
  });

  searchInput.addEventListener("input", (e) => {
    searchQuery = e.target.value;
    applyFilters();
  });

  applyFilters();

  return {
    filterByActorName(name) {
      searchInput.value = name;
      searchQuery = name;
      applyFilters();
    }
  };
}
