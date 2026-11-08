/**
 * Lightweight Markdown Parser for Auris-Cast-Dossier.
 * 1. Parses REJTO_CAST_REGISTRY.md tables into structured Tier 1 & Tier 2 records.
 * 2. Renders intro_story.md into semantic HTML without external library dependencies.
 */

window.AurisDossier = window.AurisDossier || {};

window.AurisDossier.parseCastRegistryMarkdown = function parseCastRegistryMarkdown(mdText) {
  const lines = mdText.split(/\r?\n/);
  const tier1 = [];
  const tier2 = [];
  let currentSection = 0;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line.startsWith("## 1.")) {
      currentSection = 1;
      continue;
    }
    if (line.startsWith("## 2.")) {
      currentSection = 2;
      continue;
    }
    if (!line.startsWith("|") || line.includes("|---|") || line.includes("| Név |")) {
      continue;
    }

    const cols = line
      .split("|")
      .slice(1, -1)
      .map((c) => c.trim());

    if (currentSection === 1 && cols.length >= 5) {
      const name = cols[0].replace(/\*\*/g, "").trim();
      const role = cols[1].trim();
      const hasWav = cols[2].includes("✅");
      const hasWebp = cols[3].includes("✅");
      const voiceId = cols[4].replace(/`/g, "").trim();
      tier1.push({
        canonical_name: name,
        registry_role: role,
        has_wav: hasWav,
        has_webp: hasWebp,
        voice_id_or_type: voiceId,
        registry_tier: 1,
      });
    } else if (currentSection === 2 && cols.length >= 4) {
      const name = cols[0].replace(/\*\*/g, "").trim();
      const role = cols[1].trim();
      const recommendedActor = cols[2].trim();
      const hasWebp = cols[3].includes("✅");
      tier2.push({
        canonical_name: name,
        registry_role: role,
        recommended_actor: recommendedActor,
        has_webp: hasWebp,
        registry_tier: 2,
      });
    }
  }

  return { tier1, tier2, all: [...tier1, ...tier2] };
}

window.AurisDossier.renderMarkdownToHtml = function renderMarkdownToHtml(mdText) {
  const lines = mdText.split(/\r?\n/);
  let html = "";
  let inList = false;
  let listType = "ul";

  const closeList = () => {
    if (inList) {
      html += `</${listType}>\n`;
      inList = false;
    }
  };

  const formatInline = (str) => {
    return str
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.+?)\*/g, "<em>$1</em>")
      .replace(/`(.+?)`/g, "<code>$1</code>");
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    if (!line) {
      closeList();
      continue;
    }

    if (line === "---") {
      closeList();
      html += "<hr>\n";
      continue;
    }

    if (line.startsWith("### ")) {
      closeList();
      html += `<h3>${formatInline(line.slice(4))}</h3>\n`;
      continue;
    }
    if (line.startsWith("## ")) {
      closeList();
      html += `<h2>${formatInline(line.slice(3))}</h2>\n`;
      continue;
    }
    if (line.startsWith("# ")) {
      closeList();
      html += `<h1>${formatInline(line.slice(2))}</h1>\n`;
      continue;
    }

    if (line.startsWith("> ")) {
      closeList();
      html += `<blockquote>${formatInline(line.slice(2))}</blockquote>\n`;
      continue;
    }

    if (line === "Igen tisztelt Olvasó úr, Szőr József és kedves macskája!") {
      closeList();
      html += `<div class="jimmy-salutation">${formatInline(line)}</div>\n`;
      continue;
    }

    if (line.includes("Fülig Jimmy, sajátulag.")) {
      closeList();
      html += `<div class="jimmy-signature">${formatInline(line)}</div>\n`;
      continue;
    }

    const ulMatch = line.match(/^[*+-]\s+(.+)$/);
    if (ulMatch) {
      if (!inList || listType !== "ul") {
        closeList();
        html += "<ul>\n";
        inList = true;
        listType = "ul";
      }
      html += `  <li>${formatInline(ulMatch[1])}</li>\n`;
      continue;
    }

    const olMatch = line.match(/^\d+\.\s+(.+)$/);
    if (olMatch) {
      if (!inList || listType !== "ol") {
        closeList();
        html += "<ol>\n";
        inList = true;
        listType = "ol";
      }
      html += `  <li>${formatInline(olMatch[1])}</li>\n`;
      continue;
    }

    closeList();
    html += `<p>${formatInline(line)}</p>\n`;
  }

  closeList();
  return html;
}
