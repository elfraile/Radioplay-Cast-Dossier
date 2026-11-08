"""
SSoT Data & Asset Synchronizer for Auris-Cast-Dossier.
Syncs JSON, Markdown, Audio (.wav), Portraits (.png -> .webp), and Reference Scripts
directly from I:\\COMMON\\XTTS\\Voices\\Rejto into the modular static web app.

Does NOT generate or overwrite HTML/CSS/JS — the frontend reads from data/*.json and data/*.md dynamically!
"""
import html
import json
import re
import shutil
import subprocess
from pathlib import Path

DOSSIER_DIR = Path(__file__).resolve().parent
DATA_DIR = DOSSIER_DIR / "data"
REJTO_ASSETS_DIR = DOSSIER_DIR / "rejto"
SSOT_DIR = Path(r"I:\COMMON\XTTS\Voices\Rejto")

DATA_DIR.mkdir(exist_ok=True)
REJTO_ASSETS_DIR.mkdir(exist_ok=True)


def sync_ssot_files():
    """Copy master JSON, Markdown registry, WAVs, reference txts, and convert missing WebPs."""
    master_json = SSOT_DIR / "rejto_master_database.json"
    registry_md = SSOT_DIR / "REJTO_CAST_REGISTRY.md"

    if master_json.exists():
        shutil.copy2(master_json, DATA_DIR / "rejto_master_database.json")
        print(f"[OK] Synced {master_json.name} -> data/")
    else:
        print(f"[WARN] {master_json} not found!")

    if registry_md.exists():
        shutil.copy2(registry_md, DATA_DIR / "REJTO_CAST_REGISTRY.md")
        print(f"[OK] Synced {registry_md.name} -> data/")
    else:
        print(f"[WARN] {registry_md} not found!")

    # Sync WAV and TXT files, and collect performed scripts into data/rejto_scripts.json
    scripts_map = {}

    if SSOT_DIR.exists():
        for wav_file in SSOT_DIR.glob("*.wav"):
            dest = REJTO_ASSETS_DIR / wav_file.name
            if not dest.exists() or wav_file.stat().st_mtime > dest.stat().st_mtime:
                shutil.copy2(wav_file, dest)
                print(f"[OK] Synced audio: {wav_file.name}")

        for txt_file in SSOT_DIR.glob("*_*.txt"):
            dest = REJTO_ASSETS_DIR / txt_file.name
            if not dest.exists() or txt_file.stat().st_mtime > dest.stat().st_mtime:
                shutil.copy2(txt_file, dest)

        # Also convert any PNG in SSOT_DIR that doesn't have a matching WebP in REJTO_ASSETS_DIR
        try:
            from PIL import Image
            has_pil = True
        except ImportError:
            has_pil = False

        for png_file in SSOT_DIR.glob("*.png"):
            # Match case-insensitively or by stem
            webp_dest = REJTO_ASSETS_DIR / f"{png_file.stem}.webp"
            existing_matches = list(REJTO_ASSETS_DIR.glob(f"{png_file.stem}.webp"))
            if not existing_matches and has_pil:
                with Image.open(png_file) as img:
                    img.save(webp_dest, "WEBP", quality=82)
                print(f"[OK] Converted portrait: {png_file.name} -> {webp_dest.name}")

    # Build rejto_scripts.json from rejto/*_reference.txt and rejto/*_info.txt
    for ref_file in REJTO_ASSETS_DIR.glob("*_reference.txt"):
        char_name = ref_file.name[:-len("_reference.txt")]
        ref_text = ref_file.read_text(encoding="utf-8", errors="replace").strip()
        scripts_map.setdefault(char_name, {})["reference_text"] = ref_text

    for info_file in REJTO_ASSETS_DIR.glob("*_info.txt"):
        char_name = info_file.name[:-len("_info.txt")]
        info_text = info_file.read_text(encoding="utf-8", errors="replace")
        m_tagged = re.search(
            r"Elküldött Teljes Audio-Tagelt Szöveg.*?:\r?\n(.*?)\r?\n\r?\nTisztított Referencia",
            info_text,
            re.DOTALL,
        )
        if m_tagged:
            scripts_map.setdefault(char_name, {})["tagged_scene"] = m_tagged.group(1).strip()

    # Inventory actual webp and wav files in rejto/ (preserving exact case on disk for GitHub Pages!)
    webp_files = {p.stem.lower(): f"rejto/{p.name}" for p in REJTO_ASSETS_DIR.glob("*.webp")}
    wav_files = {p.stem.lower(): f"rejto/{p.name}" for p in REJTO_ASSETS_DIR.glob("*.wav")}

    assets_manifest = {
        "webp": webp_files,
        "wav": wav_files,
        "scripts": scripts_map,
    }
    (DATA_DIR / "rejto_assets_manifest.json").write_text(
        json.dumps(assets_manifest, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(f"[OK] Built data/rejto_assets_manifest.json ({len(webp_files)} portraits, {len(wav_files)} audio files, {len(scripts_map)} scripts)")


def extract_studio_actors():
    """Extract the 46 general studio actors from git HEAD:index.html into data/studio_actors.json."""
    out_path = DATA_DIR / "studio_actors.json"
    try:
        raw_html = subprocess.check_output(
            ["git", "-C", str(DOSSIER_DIR), "show", "HEAD:index.html"],
            text=True,
            encoding="utf-8",
        )
    except Exception as e:
        print(f"[WARN] Could not read git HEAD:index.html: {e}")
        return

    grid_start = raw_html.find('<div class="actor-grid" id="actorGrid">')
    grid_end = raw_html.find("</section>", grid_start)
    if grid_start == -1 or grid_end == -1:
        print("[WARN] actorGrid not found in HEAD:index.html")
        return

    block = raw_html[grid_start:grid_end]
    card_splits = block.split('<div class="actor-card"')[1:]
    actors = []

    for c in card_splits:
        if "rejto-card" in c[:120]:
            continue
        cat_m = re.search(r'data-category="([^"]*)"', c)
        gen_m = re.search(r'data-gender="([^"]*)"', c)
        name_m = re.search(r'<div class="actor-name">([^<]+)</div>', c)
        img_m = re.search(r'<img src="([^"]+)"', c)
        audio_m = re.search(r'<source src="([^"]+)"', c)
        wpm_m = re.search(r'<span class="badge badge-wpm">([^<]+)</span>', c)
        f0_m = re.search(r'<span class="badge badge-f0">([^<]+)</span>', c)
        tag_m = re.search(r'<div class="character-tagline">([^<]+)</div>', c)

        def extract_meta(label):
            m = re.search(
                rf'<div class="meta-label">{re.escape(label)}:</div>\s*<div class="meta-val[^"]*"[^>]*>(.*?)</div>',
                c,
                re.DOTALL,
            )
            if not m:
                return ""
            val = re.sub(r"<[^>]+>", "", m.group(1))
            return html.unescape(val).strip()

        el_m = re.search(r"🎙️ Eredeti Akusztikai Profil \(ElevenLabs\)</summary>\s*<div class=\"detail-box\">(.*?)</div>", c, re.DOTALL)
        img_prompt_m = re.search(r"🎨 Gemma 4 Kép Prompt.*?</summary>\s*<div class=\"detail-box[^\"]*\">(.*?)</div>", c, re.DOTALL)

        name = html.unescape(name_m.group(1).strip()) if name_m else ""
        if not name:
            continue

        actors.append({
            "name": name,
            "category": html.unescape(cat_m.group(1)) if cat_m else "",
            "gender": html.unescape(gen_m.group(1)) if gen_m else "",
            "image": html.unescape(img_m.group(1)) if img_m else f"{name}.webp",
            "audio": html.unescape(audio_m.group(1)) if audio_m else f"{name}.wav",
            "wpm": html.unescape(wpm_m.group(1)).strip() if wpm_m else "",
            "f0": html.unescape(f0_m.group(1)).replace("🎙️", "").strip() if f0_m else "",
            "tagline": html.unescape(tag_m.group(1)).strip("„”\"") if tag_m else "",
            "physique": extract_meta("Testalkat"),
            "register": extract_meta("Regiszter"),
            "acoustics": extract_meta("Akusztika"),
            "timbre": extract_meta("Hangszín"),
            "style": extract_meta("Stílus"),
            "emotions": extract_meta("Érzelmi"),
            "elevenlabs_prompt": html.unescape(el_m.group(1).strip()) if el_m else "",
            "portrait_prompt": html.unescape(img_prompt_m.group(1).strip()) if img_prompt_m else "",
        })

    out_path.write_text(json.dumps(actors, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[OK] Extracted {len(actors)} general studio actors -> data/studio_actors.json")


def build_file_protocol_fallback():
    """
    Creates data/local_fallback_bundle.js from the JSON/MD files in data/
    so that even if index.html is opened via double-click (file:// protocol where browsers block fetch()),
    it still loads all data seamlessly. On GitHub Pages (https://), fetch() always takes priority!
    """
    bundle = {}
    intro_p = DATA_DIR / "intro_story.md"
    reg_p = DATA_DIR / "REJTO_CAST_REGISTRY.md"
    db_p = DATA_DIR / "rejto_master_database.json"
    man_p = DATA_DIR / "rejto_assets_manifest.json"
    stu_p = DATA_DIR / "studio_actors.json"

    bundle["introMd"] = intro_p.read_text(encoding="utf-8") if intro_p.exists() else ""
    bundle["regMd"] = reg_p.read_text(encoding="utf-8") if reg_p.exists() else ""
    bundle["masterDb"] = json.loads(db_p.read_text(encoding="utf-8")) if db_p.exists() else {}
    bundle["manifest"] = json.loads(man_p.read_text(encoding="utf-8")) if man_p.exists() else {}
    bundle["studioActors"] = json.loads(stu_p.read_text(encoding="utf-8")) if stu_p.exists() else []

    js_content = (
        "// Auto-generated fallback for local file:// protocol only.\n"
        "// On GitHub Pages (http/https), app.js fetches data/*.json and data/*.md directly.\n"
        "window.__DOSSIER_FALLBACK__ = "
        + json.dumps(bundle, ensure_ascii=False)
        + ";\n"
    )
    (DATA_DIR / "local_fallback_bundle.js").write_text(js_content, encoding="utf-8")
    print("[OK] Updated data/local_fallback_bundle.js for local file:// double-click compatibility")


if __name__ == "__main__":
    sync_ssot_files()
    extract_studio_actors()
    build_file_protocol_fallback()

