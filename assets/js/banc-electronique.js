// Autorouteur : A* sur grille à 45°, deux couches de cuivre, vias, isolement d'une case.
import { C, borner, des, moteur, nombre, poignee, police, reduit, releves, rond, tirer, toile } from "./banc-socle.js";

const PAS_MM = 0.5;
// Coordonnées en cases, relatives à l'angle du composant. [x, y, équipotentielle]
const PIECES = [
  { id: "micro", nom: "Microcontrôleur", w: 10, h: 10, pos: [.5, .5], posH: [.5, .47], pads: [
    [0, 2, "V+"], [0, 4, "SDA"], [0, 6, "SCL"], [0, 8, "GND"], [10, 2, "MOSI"], [10, 4, "MISO"], [10, 6, "SCK"], [10, 8, "LED"],
    [2, 0, ""], [4, 0, "D-"], [6, 0, "D+"], [8, 0, ""], [2, 10, ""], [4, 10, "V+"], [6, 10, "GND"], [8, 10, ""]] },
  { id: "capteur", nom: "Capteur", w: 6, h: 8, pos: [.12, .27], posH: [.12, .18], pads: [[6, 1, "V+"], [6, 3, "SDA"], [6, 5, "SCL"], [6, 7, "GND"]] },
  { id: "radio", nom: "Radio", w: 11, h: 10, pos: [.87, .3], posH: [.88, .2], pads: [[0, 1, "V+"], [0, 3, "MOSI"], [0, 5, "MISO"], [0, 7, "SCK"], [0, 9, "GND"]] },
  { id: "pile", nom: "Pile", w: 10, h: 10, pos: [.2, .82], posH: [.2, .86], pads: [[3, 0, "V+"], [7, 0, "GND"]] },
  { id: "usb", nom: "USB", w: 8, h: 6, pos: [.5, .06], posH: [.52, .05], pads: [[1, 6, "V+"], [3, 6, "D-"], [5, 6, "D+"], [7, 6, "GND"]] },
  { id: "led", nom: "LED", w: 6, h: 4, pos: [.8, .82], posH: [.82, .84], pads: [[0, 2, "LED"], [6, 2, "GND"]] },
];
const ORDRE = ["SDA", "SCL", "D-", "D+", "MOSI", "MISO", "SCK", "LED", "V+", "GND"];
const DX = [1, 1, 0, -1, -1, -1, 0, 1], DY = [0, 1, 1, 1, 0, -1, -1, -1], D = [1, 1.4142, 1, 1.4142, 1, 1.4142, 1, 1.4142];

export default function monter(racine) {
  const canvas = racine.querySelector("canvas");
  const couche = racine.querySelector(".banc-poignees");
  const lire = releves(racine), alea = des(3);
  let pas = 12, ox = 0, oy = 0, W = 0, H = 0, premier = true, enMain = null;
  let resultat = null, age = 9, glisse = null;
  let mur, halo, but, g, vu, venu, dirs, tas, cle, tampon = 0;

  const pieces = PIECES.map((p) => ({ ...p, x: 0, y: 0 }));

  // --- Calcul -----------------------------------------------------------
  const allouer = () => {
    const n = W * H * 2;
    mur = new Uint8Array(n); halo = new Int16Array(n); but = new Int32Array(n); g = new Float32Array(n);
    vu = new Int32Array(n); venu = new Int32Array(n); dirs = new Int8Array(n); tas = new Int32Array(n * 6); cle = new Float32Array(n * 6);
  };
  const marquer = (x, y, l, net) => {
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const X = x + i, Y = y + j;
      if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const k = l * W * H + Y * W + X;
      if (halo[k] === 0) halo[k] = net; else if (halo[k] !== net) halo[k] = -1;
    }
  };
  const trous = () => [[2, 2], [W - 3, 2], [2, H - 3], [W - 3, H - 3]];

  const chercher = (depart, net, boite) => {
    tampon++;
    const n = W * H;
    const h = (k) => {
      const c = k % n, x = c % W, y = (c / W) | 0;
      const dx = Math.max(boite[0] - x, 0, x - boite[2]), dy = Math.max(boite[1] - y, 0, y - boite[3]);
      return dx > dy ? dx + .4142 * dy : dy + .4142 * dx;
    };
    let taille = 0;
    const empiler = (k, f) => {
      let i = taille++;
      while (i > 0) { const p = (i - 1) >> 1; if (cle[p] <= f) break; tas[i] = tas[p]; cle[i] = cle[p]; i = p; }
      tas[i] = k; cle[i] = f;
    };
    const depiler = () => {
      const r = tas[0]; taille--;
      const k = tas[taille], f = cle[taille];
      let i = 0;
      for (;;) { let c = 2 * i + 1; if (c >= taille) break; if (c + 1 < taille && cle[c + 1] < cle[c]) c++; if (cle[c] >= f) break; tas[i] = tas[c]; cle[i] = cle[c]; i = c; }
      tas[i] = k; cle[i] = f;
      return r;
    };
    g[depart] = 0; vu[depart] = tampon; venu[depart] = -1; dirs[depart] = -1; empiler(depart, h(depart));
    while (taille) {
      const k = depiler();
      if (vu[k] === -tampon) continue;
      if (but[k] === net) { const ch = []; for (let c = k; c >= 0; c = venu[c]) ch.push(c); return ch; }
      vu[k] = -tampon;
      const l = k >= n ? 1 : 0, c = k - l * n, x = c % W, y = (c / W) | 0, d0 = dirs[k];
      for (let d = 0; d < 9; d++) {
        let q, cout, nd = d;
        if (d === 8) {
          if (k === depart) continue;
          q = l ? k - n : k + n; cout = 7; nd = d0;
        } else {
          const X = x + DX[d], Y = y + DY[d];
          if (X < 1 || Y < 1 || X >= W - 1 || Y >= H - 1) continue;
          q = l * n + Y * W + X; cout = D[d];
          if (d0 >= 0) { let v = Math.abs(d - d0); if (v > 4) v = 8 - v; if (v > 2) continue; cout += v === 2 ? 1.6 : v * .45; }
        }
        if (mur[q] || (halo[q] !== 0 && halo[q] !== net) || vu[q] === -tampon) continue;
        const cg = g[k] + cout;
        if (vu[q] === tampon && cg >= g[q]) continue;
        g[q] = cg; vu[q] = tampon; venu[q] = k; dirs[q] = nd; empiler(q, cg + h(q));
      }
    }
    return null;
  };

  const essai = (ordre) => {
    const n = W * H;
    mur.fill(0); halo.fill(0); but.fill(0);
    for (const [x, y] of trous()) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
      const X = x + i, Y = y + j;
      if (X >= 0 && Y >= 0 && X < W && Y < H) mur[Y * W + X] = mur[n + Y * W + X] = 1;
    }
    const parNet = new Map(ORDRE.map((o) => [o, []]));
    for (const p of pieces) for (let j = 0; j <= p.h; j++) for (let i = 0; i <= p.w; i++) mur[(p.y + j) * W + p.x + i] = 1;
    let muet = 100;
    for (const p of pieces) for (const [i, j, nom] of p.pads) {
      const x = p.x + i, y = p.y + j;
      mur[y * W + x] = 0;
      const net = nom ? ORDRE.indexOf(nom) + 1 : muet++;
      marquer(x, y, 0, net);
      if (!nom) continue;
      parNet.get(nom).push([x, y]);
      // Couloir de sortie réservé devant chaque pastille, pour qu'aucune piste ne l'enferme.
      const sx = i === 0 ? -1 : i === p.w ? 1 : 0, sy = sx ? 0 : j === 0 ? -1 : 1;
      for (const k of [1, 2]) marquer(borner(x + k * sx, 0, W - 1), borner(y + k * sy, 0, H - 1), 0, net);
    }
    const pistes = [], manques = [];
    let longueur = 0, vias = 0;
    for (const nom of ordre) {
      const net = ORDRE.indexOf(nom) + 1, reste = parNet.get(nom).slice();
      const premierPad = reste.shift(), boite = [premierPad[0], premierPad[1], premierPad[0], premierPad[1]];
      but[premierPad[1] * W + premierPad[0]] = net;
      const arbre = [premierPad];
      while (reste.length) {
        let mi = 0, md = 1e9;
        reste.forEach(([x, y], i) => arbre.forEach(([a, b]) => { const d = Math.hypot(x - a, y - b); if (d < md) { md = d; mi = i; } }));
        const [pad] = reste.splice(mi, 1);
        const ch = chercher(pad[1] * W + pad[0], net, boite);
        if (!ch) {
          const pres = arbre.reduce((m, a) => Math.hypot(a[0] - pad[0], a[1] - pad[1]) < Math.hypot(m[0] - pad[0], m[1] - pad[1]) ? a : m);
          manques.push([pad, pres, nom]); continue;
        }
        const pts = ch.map((k) => [(k % n) % W, ((k % n) / W) | 0, k >= n ? 1 : 0]).reverse();
        for (let i = 0; i < pts.length; i++) {
          const [x, y, l] = pts[i];
          but[l * n + y * W + x] = net;
          marquer(x, y, l, net);
          boite[0] = Math.min(boite[0], x); boite[1] = Math.min(boite[1], y); boite[2] = Math.max(boite[2], x); boite[3] = Math.max(boite[3], y);
          if (i) { if (pts[i - 1][2] !== l) { vias++; marquer(x, y, 1 - l, net); } else longueur += Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]); }
        }
        arbre.push(pad);
        pistes.push(pts);
      }
    }
    return { pistes, manques, longueur, vias, total: pistes.length + manques.length };
  };

  // Première passe immédiate, puis quelques reprises par image tant qu'une liaison manque.
  let ordre = ORDRE.slice(), reprises = 0, ms = 0;
  const meilleur = (r) => !resultat || r.manques.length < resultat.manques.length;
  const reprendre = (budget) => {
    const t0 = performance.now();
    while (reprises > 0 && resultat.manques.length && performance.now() - t0 < budget) {
      reprises--;
      // L'équipotentielle bloquée passe devant et tout le cuivre est reposé.
      const bloque = dernier.manques[Math.floor(alea() * dernier.manques.length)][2];
      ordre = [bloque, ...ordre.filter((o) => o !== bloque)];
      if (reprises % 5 === 0) { const i = Math.floor(alea() * ordre.length); ordre.push(...ordre.splice(i, 1)); }
      dernier = essai(ordre);
      if (meilleur(dernier)) resultat = dernier;
    }
    ms += performance.now() - t0;
    afficher();
  };
  let dernier = null;
  const router = (budget = 8) => {
    const t0 = performance.now();
    ordre = ORDRE.slice(); reprises = 160;
    resultat = dernier = essai(ordre);
    ms = performance.now() - t0;
    reprendre(budget);
  };
  const afficher = () => {
    lire.ecrire("pistes", `${resultat.pistes.length}/${resultat.total}`);
    lire.ecrire("cuivre", `${nombre(resultat.longueur * PAS_MM)} mm`);
    lire.ecrire("vias", String(resultat.vias));
    lire.ecrire("temps", `${nombre(ms, ms < 100 ? 1 : 0)} ms`);
    lire.dire(() => `${resultat.pistes.length} pistes sur ${resultat.total} routées, ${nombre(resultat.longueur * PAS_MM)} millimètres de cuivre, ${resultat.vias} vias.`);
  };

  // --- Placement --------------------------------------------------------
  const libre = (p, x, y, autres = pieces, e = 4) => x >= 3 && y >= 2 && x + p.w <= W - 4 && y + p.h <= H - 3 &&
    autres.every((o) => o === p || x > o.x + o.w + e || x + p.w + e < o.x || y > o.y + o.h + e || y + p.h + e < o.y);
  const poser = (p, x, y) => {
    x = borner(Math.round(x), 3, W - 4 - p.w); y = borner(Math.round(y), 2, H - 3 - p.h);
    for (const [a, b] of [[x, y], [x, p.y], [p.x, y]]) if ((a !== p.x || b !== p.y) && libre(p, a, b)) { p.x = a; p.y = b; return true; }
    return false;
  };
  const caler = () => {
    const haut = H > W * .85;
    for (const p of pieces) {
      const [fx, fy] = haut ? p.posH : p.pos;
      p.x = borner(Math.round(fx * W - p.w / 2), 3, W - 4 - p.w); p.y = borner(Math.round(fy * H - p.h / 2), 2, H - 3 - p.h);
    }
  };
  const melanger = () => {
    const avant = pieces.map((p) => [p.x, p.y]);
    for (let essais = 0; essais < 300; essais++) {
      const mis = [];
      for (const p of pieces) {
        for (let k = 0; k < 40; k++) {
          p.x = 3 + Math.floor(Math.random() * (W - 6 - p.w)); p.y = 2 + Math.floor(Math.random() * (H - 4 - p.h));
          // Au hasard, mais raisonnable : de l'air entre les composants et devant les pastilles.
          const degage = p.pads.every(([a, b]) => { const X = p.x + a + (a === 0 ? -7 : a === p.w ? 7 : 0), Y = p.y + b + (b === 0 ? -6 : b === p.h ? 6 : 0); return X > 0 && X < W && Y > 0 && Y < H; });
          if (degage && libre(p, p.x, p.y, mis, essais < 200 ? 7 : 4)) { mis.push(p); break; }
        }
      }
      if (mis.length === pieces.length) break;
      if (essais === 299) pieces.forEach((p, i) => [p.x, p.y] = avant[i]);
    }
    router(); age = 0; glisse = { t: 0, avant };
    placerPoignees(); boucle.reveiller();
  };

  // --- Dessin -----------------------------------------------------------
  const px = (x) => ox + (x + .5) * pas, py = (y) => oy + (y + .5) * pas;
  const T = toile(canvas, ({ w, h }) => {
    const marge = w < 600 ? 10 : 20;
    pas = borner(w / 70, 7.4, 15);
    const nW = Math.floor((w - 2 * marge) / pas), nH = Math.floor((h - marge) / pas);
    ox = (w - nW * pas) / 2; oy = h - nH * pas;
    if (nW !== W || nH !== H) { W = nW; H = nH; allouer(); caler(); router(); if (premier) { premier = false; age = 0; } }
    placerPoignees(); dessiner(); boucle.reveiller();
  });

  function dessinerPiece(ctx, p, x, y) {
    const X = px(x), Y = py(y), w = p.w * pas, h = p.h * pas, vif = enMain === p;
    ctx.fillStyle = C.encre; ctx.strokeStyle = C.jaune; ctx.lineWidth = vif ? 3 : 2;
    const m = pas * .55;
    ctx.beginPath(); ctx.roundRect(X + m, Y + m, w - 2 * m, h - 2 * m, [0, pas * .7, pas * .7, pas * .7]); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.jaune;
    for (const [i, j] of p.pads) {
      const cote = i === 0 || i === p.w;
      const a = cote ? pas * 1.5 : pas * .95, b = cote ? pas * .95 : pas * 1.5;
      ctx.fillRect(X + i * pas - a / 2, Y + j * pas - b / 2, a, b);
    }
    ctx.lineWidth = 1.5; ctx.lineJoin = "round"; ctx.beginPath();
    const cx = X + w / 2, cy = Y + h / 2;
    if (p.id === "radio") {
      let bx = X + 3.2 * pas; const y1 = Y + 1.6 * pas, y2 = Y + 4.4 * pas;
      ctx.moveTo(bx, Y + 5.4 * pas); ctx.lineTo(bx, y1);
      for (let i = 0; i < 6; i++) { bx += pas; ctx.lineTo(bx, i % 2 ? y2 : y1); ctx.lineTo(bx, i % 2 ? y1 : y2); }
    } else if (p.id === "pile") { ctx.arc(cx, cy + pas * .2, pas * 3.4, 0, 7); }
    else if (p.id === "usb") { ctx.roundRect(X + 1.6 * pas, Y + 1.4 * pas, w - 3.2 * pas, 1.5 * pas, pas * .7); }
    else if (p.id === "led") { ctx.moveTo(cx - pas, cy - pas); ctx.lineTo(cx + pas, cy); ctx.lineTo(cx - pas, cy + pas); ctx.closePath(); ctx.moveTo(cx + pas, cy - pas); ctx.lineTo(cx + pas, cy + pas); }
    else if (p.id === "capteur") { ctx.arc(X + 2.4 * pas, Y + 2.7 * pas, pas * 1.05, 0, 7); }
    ctx.stroke();
    ctx.fillStyle = C.clair; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const court = pas < 11;
    ctx.font = police(court ? 14 : 15, 700);
    if (p.id === "micro") ctx.fillText("Micro", cx, cy);
    if (p.id === "radio") ctx.fillText("Radio", X + 6 * pas, Y + 7.4 * pas);
    if (p.id === "pile") ctx.fillText("Pile", cx, cy + pas * .3);
    if (p.id === "capteur" && !court) { ctx.font = police(14, 700); ctx.fillText("Capteur", X + 2.9 * pas, Y + 5.9 * pas, 4.6 * pas); }
    if (p.id === "usb" && !court) ctx.fillText("USB", cx, Y + 4.3 * pas);
  }

  function dessiner() {
    const { ctx, w, h } = T || {};
    if (!ctx || !resultat) return;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = C.encre2;
    ctx.beginPath(); ctx.roundRect(ox, oy, W * pas, H * pas, [0, 20, 20, 20]); ctx.fill();
    ctx.fillStyle = C.fin;
    for (let y = 1; y < H - 1; y += 2) for (let x = 1; x < W - 1; x += 2) ctx.fillRect(px(x) - .75, py(y) - .75, 1.5, 1.5);
    for (const [x, y] of trous()) { ctx.fillStyle = C.encre; rond(ctx, px(x), py(y), pas * 1.15); ctx.fill(); ctx.strokeStyle = C.doux; ctx.lineWidth = 1.5; ctx.stroke(); }

    const e = glisse ? 1 - (1 - borner(glisse.t / .55, 0, 1)) ** 3 : 1;
    const pos = pieces.map((p, i) => glisse ? [glisse.avant[i][0] + (p.x - glisse.avant[i][0]) * e, glisse.avant[i][1] + (p.y - glisse.avant[i][1]) * e] : [p.x, p.y]);

    if (!glisse) {
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      for (const l of [1, 0]) {
        ctx.strokeStyle = l ? C.bleu : C.cyan; ctx.lineWidth = pas * .62;
        ctx.beginPath();
        resultat.pistes.forEach((pts, i) => {
          const part = borner((age - i * .045) / .5, 0, 1), fin = Math.round(part * (pts.length - 1));
          for (let k = 1; k <= fin; k++) if (pts[k][2] === l && pts[k - 1][2] === l) {
            if (k === 1 || pts[k - 2][2] !== l) ctx.moveTo(px(pts[k - 1][0]), py(pts[k - 1][1]));
            ctx.lineTo(px(pts[k][0]), py(pts[k][1]));
          }
        });
        ctx.stroke();
      }
      if (age > 1.2) { ctx.setLineDash([4, 6]); ctx.strokeStyle = C.clair; ctx.lineWidth = 1.5; ctx.beginPath(); for (const [a, b] of resultat.manques) { ctx.moveTo(px(a[0]), py(a[1])); ctx.lineTo(px(b[0]), py(b[1])); } ctx.stroke(); ctx.setLineDash([]); }
    } else {
      // Pendant le déplacement : le chevelu, les liaisons encore à router.
      ctx.strokeStyle = "rgba(244,246,255,.45)"; ctx.lineWidth = 1; ctx.beginPath();
      const prem = {};
      pieces.forEach((p, i) => p.pads.forEach(([a, b, nom]) => {
        if (!nom) return;
        const q = [px(pos[i][0] + a), py(pos[i][1] + b)];
        if (prem[nom]) { ctx.moveTo(...prem[nom]); ctx.lineTo(...q); }
        prem[nom] = q;
      }));
      ctx.stroke();
    }
    pieces.forEach((p, i) => dessinerPiece(ctx, p, ...pos[i]));
    if (!glisse) {
      resultat.pistes.forEach((pts, i) => {
        const fin = Math.round(borner((age - i * .045) / .5, 0, 1) * (pts.length - 1));
        for (let k = 1; k <= fin; k++) if (pts[k][2] !== pts[k - 1][2]) {
          ctx.fillStyle = C.clair; rond(ctx, px(pts[k][0]), py(pts[k][1]), pas * .62); ctx.fill();
          ctx.fillStyle = C.encre; rond(ctx, px(pts[k][0]), py(pts[k][1]), pas * .27); ctx.fill();
        }
      });
    }
  }

  // --- Gestes -----------------------------------------------------------
  function placerPoignees() {
    for (const p of pieces) if (p.bouton) {
      const l = Math.max(44, (p.w + 1) * pas), h = Math.max(44, (p.h + 1) * pas);
      p.bouton.style.cssText = `width:${l}px;height:${h}px;left:${px(p.x + p.w / 2) - l / 2}px;top:${py(p.y + p.h / 2) - h / 2}px`;
    }
  }
  const bouger = (p, x, y) => {
    if (!poser(p, x, y)) return;
    age = 9; router(); placerPoignees(); boucle.reveiller();
  };
  for (const p of pieces) {
    p.bouton = poignee(couche, { nom: `${p.nom}, déplaçable avec les flèches du clavier`, classe: "banc-poignee--piece" });
    let x0, y0;
    tirer(p.bouton, {
      debut() { x0 = p.x; y0 = p.y; enMain = p; glisse = null; age = 9; boucle.reveiller(); },
      geste(dx, dy) { bouger(p, x0 + dx / pas, y0 + dy / pas); },
      fin() { enMain = null; boucle.reveiller(); },
    });
    p.bouton.addEventListener("keydown", (e) => {
      const v = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!v) return;
      e.preventDefault(); glisse = null;
      bouger(p, p.x + 2 * v[0], p.y + 2 * v[1]);
    });
  }
  racine.querySelector('[data-action="melanger"]').addEventListener("click", melanger);

  const boucle = moteur((dt) => {
    if (reduit()) { glisse = null; age = 9; }
    if (glisse) { glisse.t += dt; if (glisse.t > .7) { glisse = null; age = 0; } } else age += dt;
    const chercheEncore = resultat?.manques.length && reprises > 0;
    if (chercheEncore) reprendre(reduit() ? 400 : 7);
    dessiner();
    return Boolean(glisse || enMain || chercheEncore || age < 2);
  });
  placerPoignees();
  return boucle;
}
