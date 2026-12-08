// =========================================================
// BS arcade center : logo et illustrations (design « Observatoire de nuit »).
// Dessins SVG en couleurs néon, avec dégradés, reliefs et petites animations
// (classes flotte, clignote, tourne, pulse : voir design.css).
// =========================================================
(() => {
  const svg = (vb, contenu, cls = "") => `<svg class="illu neo ${cls}" viewBox="${vb}" aria-hidden="true" focusable="false">${contenu}</svg>`;
  const lin = (id, c, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${c.map((v, i) => `<stop offset="${(i / (c.length - 1)).toFixed(2)}" stop-color="${v}"/>`).join("")}</linearGradient>`;
  const rad = (id, c, cx = .5, cy = .5) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r=".6">${c.map((v, i) => `<stop offset="${(i / (c.length - 1)).toFixed(2)}" stop-color="${v}"${v === "transparent" ? ' stop-opacity="0"' : ""}/>`).join("")}</radialGradient>`;
  const ROSE = "#d2a65b", CYAN = "#4db2cb", OR = "#edc14e", VERT = "#8dba7e", VIOLET = "#dcba7f", NUIT = "#1a1d24";
  const etin = (x, y, s = 1, c = "#fff", cls = "clignote") => `<path class="${cls}" d="M${x} ${y - 8 * s}C${x + 1 * s} ${y - 2 * s} ${x + 2 * s} ${y - 1 * s} ${x + 8 * s} ${y}C${x + 2 * s} ${y + 1 * s} ${x + 1 * s} ${y + 2 * s} ${x} ${y + 8 * s}C${x - 1 * s} ${y + 2 * s} ${x - 2 * s} ${y + 1 * s} ${x - 8 * s} ${y}C${x - 2 * s} ${y - 1 * s} ${x - 1 * s} ${y - 2 * s} ${x} ${y - 8 * s}Z" fill="${c}"/>`;
  // Jeton d'arcade (réutilisé dans le logo et les dessins)
  const jeton = (x, y, r, id, cls = "") => `<g class="${cls}" transform="translate(${x} ${y})">
    <ellipse cx="0" cy="${r * .18}" rx="${r}" ry="${r}" fill="#954b1a"/>
    <circle r="${r}" fill="url(#${id}b)"/><circle r="${r * .88}" fill="none" stroke="#aa5928" stroke-width="${r * .1}" stroke-dasharray="${r * .14} ${r * .2}"/>
    <circle r="${r * .7}" fill="url(#${id}c)"/><path d="M${-r * .22} ${-r * .34}L${r * .38} 0L${-r * .22} ${r * .34}Z" fill="#fff"/>
    <ellipse cx="${-r * .35}" cy="${-r * .45}" rx="${r * .35}" ry="${r * .16}" fill="#fff" opacity=".45" transform="rotate(-30 ${-r * .35} ${-r * .45})"/></g>`;
  const defsJeton = (id) => lin(id + "b", ["#f4db95", "#ecab41", "#ec7f41"]) + rad(id + "c", ["#e0c28e", ROSE, "#bd8b34"], .35, .3);

  // ---------- Logo : jeton d'arcade brillant ----------
  // ---------- Logo : l'atome (le même que Mon espace) ----------
  window.LOGO_BS = () => svg("0 0 100 100", `<defs><radialGradient id="lgAf" cx=".3" cy=".2" r="1.1"><stop offset="0" stop-color="#1F2330"/><stop offset="1" stop-color="#07080B"/></radialGradient><radialGradient id="lgAn" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#FFE7B8"/><stop offset=".45" stop-color="#E8B86A"/><stop offset="1" stop-color="#C9733F"/></radialGradient><radialGradient id="lgAh"><stop offset="0" stop-color="#E8B86A" stop-opacity=".5"/><stop offset="1" stop-color="#E8B86A" stop-opacity="0"/></radialGradient></defs><rect x="4" y="4" width="92" height="92" rx="26" fill="url(#lgAf)"/><rect x="4.6" y="4.6" width="90.8" height="90.8" rx="25.4" fill="none" stroke="#D9B26F" stroke-opacity=".45" stroke-width="1.2"/><circle cx="50" cy="50" r="22" fill="url(#lgAh)"/><g fill="none" stroke-width="3.4" stroke-linecap="round"><ellipse cx="50" cy="50" rx="34" ry="12.5" stroke="#8FD3E0"/><ellipse cx="50" cy="50" rx="34" ry="12.5" stroke="#D9B26F" transform="rotate(60 50 50)"/><ellipse cx="50" cy="50" rx="34" ry="12.5" stroke="#E9795A" transform="rotate(-60 50 50)"/></g><g transform="rotate(0 50 50)"><circle r="3.1" fill="#F3EEE6"><animateMotion dur="3.2s" begin="0s" repeatCount="indefinite" path="M84 50a34 12.5 0 1 1 -68 0a34 12.5 0 1 1 68 0"/></circle></g><g transform="rotate(60 50 50)"><circle r="3.1" fill="#F3EEE6"><animateMotion dur="4.1s" begin="-1.3s" repeatCount="indefinite" path="M84 50a34 12.5 0 1 1 -68 0a34 12.5 0 1 1 68 0"/></circle></g><g transform="rotate(-60 50 50)"><circle r="3.1" fill="#F3EEE6"><animateMotion dur="3.7s" begin="-2.2s" repeatCount="indefinite" path="M84 50a34 12.5 0 1 1 -68 0a34 12.5 0 1 1 68 0"/></circle></g><circle cx="50" cy="50" r="8.6" fill="url(#lgAn)"/><circle cx="47.4" cy="47.2" r="2.6" fill="#fff" opacity=".75"/>`, "logo-bs");
  window.FAVICON_BS = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><radialGradient id="ff" cx=".3" cy=".2" r="1.1"><stop offset="0" stop-color="#1F2330"/><stop offset="1" stop-color="#07080B"/></radialGradient><radialGradient id="fn" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#FFE7B8"/><stop offset=".45" stop-color="#E8B86A"/><stop offset="1" stop-color="#C9733F"/></radialGradient><radialGradient id="fh"><stop offset="0" stop-color="#E8B86A" stop-opacity=".5"/><stop offset="1" stop-color="#E8B86A" stop-opacity="0"/></radialGradient></defs><rect x="4" y="4" width="92" height="92" rx="26" fill="url(#ff)"/><rect x="4.6" y="4.6" width="90.8" height="90.8" rx="25.4" fill="none" stroke="#D9B26F" stroke-opacity=".45" stroke-width="1.2"/><circle cx="50" cy="50" r="22" fill="url(#fh)"/><g fill="none" stroke-width="3.4" stroke-linecap="round"><ellipse cx="50" cy="50" rx="34" ry="12.5" stroke="#8FD3E0"/><ellipse cx="50" cy="50" rx="34" ry="12.5" stroke="#D9B26F" transform="rotate(60 50 50)"/><ellipse cx="50" cy="50" rx="34" ry="12.5" stroke="#E9795A" transform="rotate(-60 50 50)"/></g><g transform="rotate(0 50 50)"><circle cx="84" cy="50" r="3.1" fill="#F3EEE6"/></g><g transform="rotate(60 50 50)"><circle cx="84" cy="50" r="3.1" fill="#F3EEE6"/></g><g transform="rotate(-60 50 50)"><circle cx="84" cy="50" r="3.1" fill="#F3EEE6"/></g><circle cx="50" cy="50" r="8.6" fill="url(#fn)"/><circle cx="47.4" cy="47.2" r="2.6" fill="#fff" opacity=".75"/></svg>`;

  window.ILLUS = {
    // Borne d'arcade (page Jeux)
    ludotheque: svg("0 0 400 300", `<defs>${rad("luH", [VIOLET, "transparent"])}${lin("luC", ["#a87b2e", "#2d323e", "#16181E"])}${lin("luS", ["#20293b", "#121E26"])}${lin("luM", [ROSE, VIOLET])}${defsJeton("luJ")}${lin("luK", [CYAN, "#39aac6"])}</defs>
      <ellipse cx="200" cy="150" rx="190" ry="140" fill="url(#luH)" opacity=".55"/>
      <ellipse cx="200" cy="282" rx="120" ry="12" fill="#000" opacity=".25"/>
      <path d="M130 40h140l14 30v200H116V70z" fill="url(#luC)"/><path d="M270 40l14 30v200h14V60z" fill="#13151A"/>
      <rect x="132" y="44" width="136" height="30" rx="6" fill="url(#luM)"/><text x="200" y="66" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="900" font-size="18" fill="#fff" class="clignote d2">PLAY</text>
      <rect x="136" y="84" width="128" height="96" rx="10" fill="#000"/><rect x="142" y="90" width="116" height="84" rx="6" fill="url(#luS)"/>
      <g fill="${VERT}" class="flotte"><rect x="186" y="110" width="28" height="8"/><rect x="180" y="118" width="40" height="8"/><rect x="182" y="126" width="8" height="8"/><rect x="210" y="126" width="8" height="8"/><rect x="192" y="102" width="6" height="8"/><rect x="202" y="102" width="6" height="8"/></g>
      <rect x="196" y="158" width="8" height="10" fill="${CYAN}" class="clignote"/><text x="150" y="104" font-family="Fraunces, Georgia, serif" font-size="9" font-weight="800" fill="${OR}">9999</text>
      <path d="M150 160h100" stroke="${ROSE}" stroke-width="2" stroke-dasharray="4 4" class="clignote d2"/>
      <path d="M116 196h168l-10 22H126z" fill="#a87b2e"/>
      <rect x="166" y="194" width="6" height="16" rx="3" fill="#ddd"/><circle cx="169" cy="190" r="11" fill="${ROSE}"/><circle cx="165" cy="186" r="4" fill="#fff" opacity=".6"/>
      <circle cx="214" cy="204" r="7" fill="${CYAN}" class="pulse"/><circle cx="234" cy="200" r="7" fill="${OR}"/><circle cx="254" cy="204" r="7" fill="${VERT}" class="pulse"/>
      <rect x="180" y="234" width="40" height="22" rx="4" fill="#13151A"/><rect x="194" y="238" width="12" height="14" rx="2" fill="${OR}" class="clignote"/>
      <path d="M116 70v200M284 70v200" stroke="${CYAN}" stroke-width="3" opacity=".8"/>
      ${jeton(64, 110, 24, "luJ", "flotte")}${jeton(340, 80, 18, "luJ", "flotte d2")}${jeton(330, 210, 14, "luJ", "flotte d3")}
      <g class="flotte d2"><rect x="40" y="190" width="40" height="52" rx="6" fill="${VIOLET}" transform="rotate(-14 60 216)"/><rect x="46" y="196" width="28" height="22" rx="3" fill="${CYAN}" transform="rotate(-14 60 216)"/></g>
      ${etin(98, 50, 1.2)}${etin(312, 150, 1, CYAN)}${etin(360, 260, .9, OR)}${etin(40, 270, .8, ROSE)}`, "il-ludo"),

    // Atelier : manette en construction (prochains jeux)
    atelier: svg("0 0 400 300", `<defs>${rad("atH", [CYAN, "transparent"])}${lin("atM", ["#d5ac66", "#a87b2e"])}${lin("atT", ["#a87b2e", "#1f222a"])}</defs>
      <ellipse cx="200" cy="150" rx="180" ry="130" fill="url(#atH)" opacity=".35"/>
      <g stroke="${CYAN}" stroke-opacity=".18">${Array.from({ length: 9 }, (_, i) => `<path d="M${40 + i * 40} 30v230"/>`).join("")}${Array.from({ length: 6 }, (_, i) => `<path d="M30 ${40 + i * 40}h340"/>`).join("")}</g>
      <path d="M60 238h280l-20 30H80z" fill="url(#atT)"/><rect x="60" y="230" width="280" height="10" rx="4" fill="#bc8a34"/>
      <g class="flotte"><path d="M140 150c-30 0-44 50-30 66 12 14 30 2 42-12h96c12 14 30 26 42 12 14-16 0-66-30-66z" fill="url(#atM)"/>
        <path d="M140 150c-30 0-44 50-30 66" stroke="#fff" stroke-opacity=".35" stroke-width="3" fill="none"/>
        <path d="M150 168v22M139 179h22" stroke="#fff" stroke-width="7" stroke-linecap="round"/>
        <circle cx="250" cy="170" r="7" fill="${ROSE}"/><circle cx="266" cy="184" r="7" fill="${OR}"/><circle cx="234" cy="184" r="7" fill="${CYAN}"/><circle cx="250" cy="198" r="7" fill="${VERT}"/>
        <path d="M188 150v-40" stroke="${OR}" stroke-width="3" stroke-dasharray="5 4" class="clignote"/></g>
      <g class="tourne" style="transform-origin:300px 80px"><circle cx="300" cy="80" r="26" fill="none" stroke="${OR}" stroke-width="12" stroke-dasharray="8 6"/><circle cx="300" cy="80" r="14" fill="${OR}"/><circle cx="300" cy="80" r="6" fill="${NUIT}"/></g>
      <g class="tourne" style="transform-origin:96px 90px;animation-direction:reverse"><circle cx="96" cy="90" r="18" fill="none" stroke="${ROSE}" stroke-width="9" stroke-dasharray="6 5"/><circle cx="96" cy="90" r="9" fill="${ROSE}"/></g>
      <path d="M250 110l40-30 8 8-40 30z" fill="#e7cfa7"/><circle cx="296" cy="82" r="3" fill="#fff"/>
      ${etin(214, 110, 1.4, OR)}${etin(230, 96, .8, "#fff")}${etin(206, 92, .7, CYAN, "clignote d2")}${etin(340, 160, 1, VERT)}`, "il-atelier"),

    // Lettre : enveloppe qui s'envole (contact)
    lettre: svg("0 0 400 300", `<defs>${rad("leH", [ROSE, "transparent"])}${lin("leE", ["#ffffff", "#e7cfa7"])}${lin("leR", [ROSE, VIOLET])}</defs>
      <ellipse cx="200" cy="160" rx="170" ry="120" fill="url(#leH)" opacity=".35"/>
      <path d="M40 240C100 200 120 120 200 130" fill="none" stroke="${CYAN}" stroke-width="3" stroke-dasharray="2 10" stroke-linecap="round"/>
      <g class="flotte"><rect x="120" y="120" width="170" height="110" rx="12" fill="url(#leE)" transform="rotate(-8 205 175)"/>
        <path d="M128 132l82 60 80-72" fill="none" stroke="#e6cfa7" stroke-width="4" transform="rotate(-8 205 175)"/>
        <path d="M206 150c-10-14-32-6-26 12 4 12 26 24 26 24s22-12 26-24c6-18-16-26-26-12z" fill="url(#leR)" class="pulse"/></g>
      <g class="flotte d2"><path d="M300 70l70-26-40 66-10-24z" fill="${CYAN}"/><path d="M300 70l20 16 10 24" fill="#39aac6"/></g>
      <path d="M90 90c-8-10-22-4-18 8 3 8 18 16 18 16s15-8 18-16c4-12-10-18-18-8z" fill="${OR}" class="flotte d3"/>
      ${etin(330, 200, 1.2, OR)}${etin(70, 160, 1, "#fff")}${etin(250, 60, .9, ROSE)}`, "il-lettre"),

    // Étapes : choisir, jouer, partager
    choisir: svg("0 0 400 300", `<defs>${lin("chC", [VIOLET, "#a87b2e"])}${rad("chH", [OR, "transparent"])}</defs>
      <ellipse cx="200" cy="150" rx="150" ry="110" fill="url(#chH)" opacity=".3"/>
      <g class="flotte d2"><rect x="90" y="80" width="90" height="120" rx="12" fill="${CYAN}" transform="rotate(-10 135 140)"/><rect x="104" y="94" width="62" height="46" rx="6" fill="#20293b" transform="rotate(-10 135 140)"/></g>
      <g class="flotte"><rect x="200" y="70" width="100" height="134" rx="14" fill="url(#chC)"/><rect x="214" y="86" width="72" height="54" rx="7" fill="${ROSE}"/><rect x="226" y="160" width="48" height="10" rx="5" fill="#fff" opacity=".7"/></g>
      <circle cx="262" cy="196" r="20" fill="none" stroke="${OR}" stroke-width="4" class="pulse"/><circle cx="262" cy="196" r="36" fill="none" stroke="${OR}" stroke-width="2" opacity=".5" class="pulse"/>
      <path d="M262 196l6 52 12-16 16 22 10-8-16-22 20-4z" fill="#fff" stroke="${NUIT}" stroke-width="4" stroke-linejoin="round"/>
      ${etin(320, 90, 1.1, OR)}${etin(80, 230, .9, ROSE)}`, "il-etape"),
    jouer: svg("0 0 400 300", `<defs>${lin("joM", [ROSE, "#a87b2e"])}${rad("joH", [ROSE, "transparent"])}</defs>
      <ellipse cx="200" cy="150" rx="160" ry="110" fill="url(#joH)" opacity=".3"/>
      <g stroke="${CYAN}" stroke-width="5" stroke-linecap="round" class="clignote"><path d="M70 120h-30M64 150h-40M70 180h-30"/><path d="M330 120h30M336 150h40M330 180h30"/></g>
      <g class="flotte"><path d="M140 100c-40 0-60 70-40 92 16 18 40 2 56-16h88c16 18 40 34 56 16 20-22 0-92-40-92z" fill="url(#joM)"/>
        <path d="M150 128v30M135 143h30" stroke="#fff" stroke-width="9" stroke-linecap="round"/>
        <circle cx="252" cy="128" r="9" fill="${OR}" class="pulse"/><circle cx="272" cy="146" r="9" fill="${CYAN}"/><circle cx="232" cy="146" r="9" fill="${VERT}"/><circle cx="252" cy="164" r="9" fill="#fff" class="pulse"/>
        <ellipse cx="150" cy="108" rx="24" ry="6" fill="#fff" opacity=".35"/></g>
      ${etin(200, 60, 1.3, OR)}${etin(110, 240, .9, CYAN)}${etin(300, 240, 1, VERT)}`, "il-etape"),
    partager: svg("0 0 400 300", `<defs>${lin("paT", ["#a87b2e", "#16181E"])}${rad("paH", [CYAN, "transparent"])}</defs>
      <ellipse cx="200" cy="150" rx="160" ry="110" fill="url(#paH)" opacity=".3"/>
      <rect x="150" y="50" width="100" height="200" rx="20" fill="url(#paT)"/><rect x="160" y="68" width="80" height="150" rx="8" fill="#20293b"/><rect x="186" y="56" width="28" height="5" rx="2.5" fill="#000"/>
      <rect x="168" y="80" width="50" height="16" rx="8" fill="${ROSE}"/><rect x="182" y="104" width="50" height="16" rx="8" fill="${CYAN}"/><rect x="168" y="128" width="40" height="16" rx="8" fill="${OR}"/>
      <g class="flotte"><rect x="250" y="70" width="90" height="44" rx="14" fill="${VERT}"/><path d="M262 114l-6 16 18-16z" fill="${VERT}"/><circle cx="276" cy="92" r="5" fill="${NUIT}"/><circle cx="294" cy="92" r="5" fill="${NUIT}"/><circle cx="312" cy="92" r="5" fill="${NUIT}"/></g>
      <g class="flotte d2"><path d="M86 150c-12-16-36-6-30 14 4 14 30 28 30 28s26-14 30-28c6-20-18-30-30-14z" fill="${ROSE}"/></g>
      <path d="M100 210c-8-10-22-4-18 8 3 8 18 16 18 16s15-8 18-16c4-12-10-18-18-8z" fill="${OR}" class="flotte d3"/>
      ${etin(330, 200, 1.1, CYAN)}${etin(60, 90, .9, "#fff")}`, "il-etape"),

    // Bloc mystère (prochain jeu)
    mystere: svg("0 0 400 300", `<defs>${lin("myA", ["#f4db95", OR])}${lin("myB", ["#ec9941", "#c26320"])}${lin("myC", ["#efb55a", "#d27a27"])}${rad("myH", [OR, "transparent"])}</defs>
      <ellipse cx="200" cy="150" rx="150" ry="120" fill="url(#myH)" opacity=".45" class="pulse"/>
      <ellipse cx="200" cy="270" rx="70" ry="10" fill="#000" opacity=".25"/>
      <g class="flotte"><path d="M200 60l90 40-90 40-90-40z" fill="url(#myA)"/><path d="M110 100l90 40v110l-90-40z" fill="url(#myB)"/><path d="M290 100l-90 40v110l90-40z" fill="url(#myC)"/>
        <text x="155" y="205" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="900" font-size="64" fill="#fff" transform="skewY(24) translate(0 -64)">?</text>
        <text x="245" y="205" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="900" font-size="64" fill="#fff" transform="skewY(-24) translate(0 116)">?</text>
        <circle cx="122" cy="110" r="4" fill="#fff" opacity=".8"/><circle cx="278" cy="110" r="4" fill="#fff" opacity=".8"/></g>
      ${etin(90, 70, 1.4, "#fff")}${etin(320, 60, 1.1, ROSE)}${etin(330, 220, 1, CYAN)}${etin(70, 220, 1, VERT, "clignote d2")}`, "il-mystere"),

    // Portrait holographique (à propos)
    portrait: svg("0 0 400 300", `<defs>${lin("poR", [ROSE, OR, VERT, CYAN, VIOLET], 1, 1)}${lin("poF", ["#a87b2e", "#16181E"])}</defs>
      <g class="tourne" style="transform-origin:200px 150px"><ellipse cx="200" cy="150" rx="150" ry="40" fill="none" stroke="url(#poR)" stroke-width="4" stroke-dasharray="20 12" transform="rotate(-20 200 150)"/></g>
      <circle cx="200" cy="150" r="96" fill="url(#poR)"/><circle cx="200" cy="150" r="88" fill="url(#poF)"/>
      <circle cx="200" cy="126" r="32" fill="#e7cfa7"/><path d="M140 214c8-36 34-52 60-52s52 16 60 52" fill="#e7cfa7"/>
      <path d="M170 74c20-14 56-10 70 8" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none" opacity=".5"/>
      ${etin(310, 70, 1.4, OR)}${etin(90, 230, 1.1, CYAN)}${etin(320, 230, .9, ROSE)}`, "il-portrait"),

    // 404 : soucoupe qui aspire une manette perdue
    perdu: svg("0 0 400 300", `<defs>${lin("peS", ["#e7cfa7", "#a29173"])}${lin("peB", [CYAN, "transparent"])}${rad("peP", ["#e3c798", VIOLET, "#282d37"], .35, .3)}</defs>
      <circle cx="320" cy="230" r="46" fill="url(#peP)"/><ellipse cx="320" cy="230" rx="76" ry="14" fill="none" stroke="${OR}" stroke-width="5" transform="rotate(-16 320 230)"/>
      <path d="M160 110l-50 160h180l-50-160z" fill="url(#peB)" opacity=".45" class="clignote d2"/>
      <g class="flotte"><ellipse cx="200" cy="100" rx="90" ry="24" fill="url(#peS)"/><path d="M150 96c0-30 22-48 50-48s50 18 50 48z" fill="${CYAN}" opacity=".85"/><ellipse cx="185" cy="70" rx="14" ry="6" fill="#fff" opacity=".6"/>
        <circle cx="140" cy="104" r="5" fill="${ROSE}" class="clignote"/><circle cx="170" cy="112" r="5" fill="${OR}" class="clignote d2"/><circle cx="200" cy="114" r="5" fill="${VERT}" class="clignote"/><circle cx="230" cy="112" r="5" fill="${ROSE}" class="clignote d2"/><circle cx="260" cy="104" r="5" fill="${OR}" class="clignote"/></g>
      <g class="flotte d3"><path d="M180 200c-16 0-24 28-16 36 7 8 17 1 24-7h28c7 8 17 15 24 7 8-8 0-36-16-36z" fill="${ROSE}" transform="rotate(-18 200 215)"/></g>
      ${etin(60, 60, 1.2, "#fff")}${etin(80, 180, .9, OR)}${etin(350, 60, 1, CYAN)}`, "il-perdu"),

    // Vide : boîte ouverte et étincelles
    vide: svg("0 0 400 300", `<defs>${lin("viA", ["#d5ac66", "#a87b2e"])}${lin("viB", ["#c49036", "#2d323e"])}</defs>
      <ellipse cx="200" cy="262" rx="100" ry="12" fill="#000" opacity=".2"/>
      <path d="M120 140l80 30 80-30v100l-80 30-80-30z" fill="url(#viB)"/><path d="M200 170v100" stroke="#000" stroke-opacity=".2" stroke-width="3"/>
      <path d="M120 140l80-30 80 30-80 30z" fill="#1a1d24"/>
      <path d="M120 140l-30-36 80-26 30 32z" fill="url(#viA)" class="flotte d2"/><path d="M280 140l30-36-80-26-30 32z" fill="url(#viA)" class="flotte"/>
      ${etin(200, 80, 1.6, OR)}${etin(160, 50, 1, CYAN, "clignote d2")}${etin(250, 56, 1.1, ROSE)}${etin(320, 200, .9, VERT)}`, "il-vide"),
  };
})();
