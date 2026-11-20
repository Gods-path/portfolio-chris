/* ============================================================
   build-sprite.mjs
   Génère un sprite SVG inline à partir de assets/icons/*.svg
   (logos Simple Icons, licence CC0) et l'injecte dans index.html
   entre les marqueurs <!-- ICONS:START --> et <!-- ICONS:END -->.

   Pourquoi un sprite plutôt que 14 <svg> dupliqués ?
     - un seul jeu de tracés, référencé par <use href="#i-xxx">
     - reste du SVG inline => colorable en CSS (contrairement à <img>)
     - le dégradé cyan→violet est défini une fois dans <defs>

   Usage : node scripts/build-sprite.mjs
   ============================================================ */

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ICON_DIR = join(ROOT, "assets", "icons");
const HTML = join(ROOT, "index.html");

/* Ordre d'apparition dans le sprite (lisibilité du HTML généré) */
const ICONS = [
  "aws", "gcp", "linux",
  "jenkins", "gitlab", "git",
  "terraform", "ansible", "packer",
  "docker", "kubernetes", "bash",
  "jira", "confluence",
];

const START = "<!-- ICONS:START -->";
const END = "<!-- ICONS:END -->";

/* --- Extraction du contenu utile de chaque fichier SVG ------- */
function extractSymbol(slug) {
  const path = join(ICON_DIR, `${slug}.svg`);
  if (!existsSync(path)) {
    console.warn(`  ! manquant : assets/icons/${slug}.svg`);
    return null;
  }
  const raw = readFileSync(path, "utf8");

  /* viewBox d'origine (Simple Icons : toujours 0 0 24 24, mais on lit
     la valeur réelle pour rester robuste) */
  const viewBox = (raw.match(/viewBox="([^"]+)"/) || [, "0 0 24 24"])[1];

  /* Contenu interne du <svg>, sans le <title> (on gère l'accessibilité
     côté HTML avec aria-hidden + libellé texte visible) */
  let inner = raw
    .replace(/^[\s\S]*?<svg[^>]*>/, "")
    .replace(/<\/svg>[\s\S]*$/, "")
    .replace(/<title>[\s\S]*?<\/title>/g, "")
    .trim();

  /* On retire les attributs fill codés en dur : la couleur doit venir
     du CSS (fill hérité par <use>) */
  inner = inner.replace(/\s+fill="(?!none)[^"]*"/g, "");

  if (!inner) {
    console.warn(`  ! vide : ${slug}.svg`);
    return null;
  }
  return `    <symbol id="i-${slug}" viewBox="${viewBox}">${inner}</symbol>`;
}

/* --- Construction du sprite ---------------------------------- */
const symbols = ICONS.map(extractSymbol).filter(Boolean);

const sprite = `${START}
  <svg class="icon-sprite" width="0" height="0" aria-hidden="true" focusable="false">
    <defs>
      <!-- Dégradé d'accent réutilisé par tous les logos au survol -->
      <linearGradient id="iconGrad" x1="0" y1="1" x2="1" y2="0">
        <stop offset="0%" stop-color="#22D3EE" />
        <stop offset="100%" stop-color="#8B5CF6" />
      </linearGradient>
    </defs>
${symbols.join("\n")}
  </svg>
  ${END}`;

/* --- Injection dans index.html ------------------------------- */
const html = readFileSync(HTML, "utf8");
const i = html.indexOf(START);
const j = html.indexOf(END);

if (i === -1 || j === -1) {
  console.error("Marqueurs ICONS:START / ICONS:END introuvables dans index.html");
  process.exit(1);
}

const out = html.slice(0, i) + sprite + html.slice(j + END.length);
writeFileSync(HTML, out, "utf8");

console.log(`Sprite injecté : ${symbols.length}/${ICONS.length} logos.`);
