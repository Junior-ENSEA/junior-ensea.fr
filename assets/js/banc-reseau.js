// Réseau maillé : les tables de routage viennent d'un Dijkstra lancé depuis le serveur à chaque coupure.
import { C, moteur, nombre, poignee, police, reduit, releves, rond, toile } from "./banc-socle.js";

const NOEUDS = [
  { nom: "Atelier", x: .06, y: .16 }, { nom: "Bureaux", x: .05, y: .56 }, { nom: "Entrepôt", x: .14, y: .9 },
  { x: .25, y: .3 }, { x: .28, y: .66 }, { x: .42, y: .12 }, { x: .47, y: .46 }, { x: .45, y: .84 },
  { x: .66, y: .24 }, { x: .68, y: .66 }, { x: .8, y: .9 }, { nom: "Serveur", x: .93, y: .44 },
];
const LIENS = [[0, 3], [0, 5], [1, 3], [1, 4], [2, 4], [2, 7], [3, 4], [3, 5], [3, 6], [4, 6], [4, 7], [5, 6], [5, 8], [6, 8], [6, 9], [7, 9], [7, 10], [8, 9], [8, 11], [9, 11], [9, 10], [10, 11]];
const LETTRES = "ABCDEFGH", SERVEUR = 11, SOURCES = [0, 1, 2], VITESSE = .26;
const nomDe = (i) => NOEUDS[i].nom || `relais ${LETTRES[i - 3]}`;

export default function monter(racine) {
  const canvas = racine.querySelector("canvas"), couche = racine.querySelector(".banc-poignees");
  const lire = releves(racine);
  const liens = LIENS.map(([a, b]) => ({ a, b, ok: true, charge: 0, l: Math.hypot((NOEUDS[a].x - NOEUDS[b].x) * 1.7, NOEUDS[a].y - NOEUDS[b].y) }));
  let suivant = [], dist = [], paquets = [], eclats = [], livres = 0, perdus = 0, horloge = [0, .45, .9], survol = -1, pos = [], dessus = false;

  const dijkstra = () => {
    dist = NOEUDS.map(() => Infinity); suivant = NOEUDS.map(() => -1); dist[SERVEUR] = 0;
    const fait = new Set();
    for (;;) {
      let u = -1;
      dist.forEach((d, i) => { if (!fait.has(i) && d < Infinity && (u < 0 || d < dist[u])) u = i; });
      if (u < 0) break;
      fait.add(u);
      liens.forEach((k, i) => { if (!k.ok || (k.a !== u && k.b !== u)) return; const o = k.a === u ? k.b : k.a; if (dist[u] + k.l < dist[o]) { dist[o] = dist[u] + k.l; suivant[o] = i; } });
    }
  };
  const calculer = () => {
    // Un calcul est plus court que la résolution de l'horloge : moyenne sur 60.
    const t0 = performance.now();
    for (let i = 0; i < 60; i++) dijkstra();
    const ms = (performance.now() - t0) / 60;
    liens.forEach((k) => k.charge = 0);
    const sauts = SOURCES.map((n) => { let c = 0; while (n !== SERVEUR && suivant[n] >= 0) { const k = liens[suivant[n]]; k.charge++; n = k.a === n ? k.b : k.a; c++; } return n === SERVEUR ? c : 0; });
    const isoles = SOURCES.filter((n) => dist[n] === Infinity);
    const coupes = liens.filter((k) => !k.ok).length;
    lire.ecrire("etat", isoles.length ? `${3 - isoles.length} sur 3` : "3 sur 3");
    lire.ecrire("calcul", `${nombre(1000 * ms)} µs`);
    lire.dire(() => `${coupes} ${coupes > 1 ? "liens coupés" : "lien coupé"}. ` + SOURCES.map((n, i) => sauts[i] ? `${NOEUDS[n].nom} joint le serveur en ${sauts[i]} liens` : `${NOEUDS[n].nom} est isolé`).join(", ") + ".");
  };

  const basculer = (i) => {
    const k = liens[i]; k.ok = !k.ok;
    if (!k.ok) paquets = paquets.filter((p) => { if (p.lien !== i) return true; perdus++; eclats.push({ p: point(p), t: 0 }); return false; });
    calculer(); nommer(i); compter(); boucle.reveiller();
  };
  const compter = () => { lire.ecrire("livres", nombre(livres)); lire.ecrire("perdus", nombre(perdus)); };

  const T = toile(canvas, ({ w, h }) => {
    const haut = h > w * .9, mx = w < 600 ? 44 : 70, mh = haut ? 66 : 38, mb = 56;
    dessus = haut;
    pos = NOEUDS.map((n) => haut ? [mx + (w - 2 * mx) * (1 - n.y), mh + (h - mh - mb) * n.x] : [mx + (w - 2 * mx) * n.x, mh + (h - mh - mb) * (n.y - .12) / .78]);
    situer(); peindre(); boucle?.reveiller();
  });

  // Équivalent clavier : un bouton par lien, une seule étape de tabulation, flèches pour passer de l'un à l'autre.
  const boutons = liens.map((k, i) => {
    const b = poignee(couche, { nom: "", classe: "banc-poignee--lien" });
    b.tabIndex = i ? -1 : 0;
    b.addEventListener("click", () => basculer(i));
    b.addEventListener("focus", () => { survol = i; boucle.reveiller(); });
    b.addEventListener("blur", () => { survol = -1; });
    b.addEventListener("keydown", (e) => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      const j = (i + d + liens.length) % liens.length;
      b.tabIndex = -1; boutons[j].tabIndex = 0; boutons[j].focus();
    });
    return b;
  });
  const nommer = (i) => { const k = liens[i]; boutons[i].setAttribute("aria-label", `Lien ${nomDe(k.a)} vers ${nomDe(k.b)}`); boutons[i].setAttribute("aria-pressed", String(!k.ok)); };
  liens.forEach((_, i) => nommer(i));
  function situer() { if (pos.length) liens.forEach((k, i) => { boutons[i].style.left = `${(pos[k.a][0] + pos[k.b][0]) / 2}px`; boutons[i].style.top = `${(pos[k.a][1] + pos[k.b][1]) / 2}px`; }); }

  const plusProche = (e) => {
    const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    let m = e.pointerType === "mouse" ? 24 : 34, id = -1;
    liens.forEach((k, i) => {
      const [ax, ay] = pos[k.a], [bx, by] = pos[k.b], dx = bx - ax, dy = by - ay;
      const u = Math.min(.9, Math.max(.1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))), d = Math.hypot(ax + u * dx - x, ay + u * dy - y);
      if (d < m) { m = d; id = i; }
    });
    return id;
  };
  canvas.addEventListener("click", (e) => { const i = plusProche(e); if (i >= 0) basculer(i); });
  canvas.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; survol = plusProche(e); canvas.style.cursor = survol >= 0 ? "pointer" : ""; boucle.reveiller(); });
  canvas.addEventListener("pointerleave", () => { survol = -1; });
  racine.querySelector('[data-action="couper"]').addEventListener("click", () => { const utiles = liens.map((k, i) => i).filter((i) => liens[i].ok && liens[i].charge); if (utiles.length) basculer(utiles[Math.floor(Math.random() * utiles.length)]); });
  racine.querySelector('[data-action="retablir"]').addEventListener("click", () => { liens.forEach((k, i) => { k.ok = true; nommer(i); }); calculer(); boucle.reveiller(); });

  function point(p) { const k = liens[p.lien], [ax, ay] = pos[p.de], [bx, by] = pos[k.a === p.de ? k.b : k.a]; return [ax + (bx - ax) * p.u, ay + (by - ay) * p.u]; }

  function peindre() {
    if (!T?.w || !pos.length) return;
    const { ctx, w, h } = T;
    ctx.clearRect(0, 0, w, h); ctx.lineCap = "round";
    const seg = (a, b, u0 = 0, u1 = 1) => { const [ax, ay] = pos[a], [bx, by] = pos[b]; ctx.beginPath(); ctx.moveTo(ax + (bx - ax) * u0, ay + (by - ay) * u0); ctx.lineTo(ax + (bx - ax) * u1, ay + (by - ay) * u1); ctx.stroke(); };
    liens.forEach((k, i) => {
      if (k.ok) {
        ctx.strokeStyle = k.charge ? C.bleu : "rgba(255,255,255,.28)"; ctx.lineWidth = k.charge ? 4 + 5 * k.charge : 2; seg(k.a, k.b);
      } else {
        ctx.strokeStyle = C.jaune; ctx.lineWidth = 3; seg(k.a, k.b, 0, .36); seg(k.a, k.b, .64, 1);
        const [ax, ay] = pos[k.a], [bx, by] = pos[k.b], L = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / L * 9, ny = (bx - ax) / L * 9;
        for (const u of [.36, .64]) { const x = ax + (bx - ax) * u, y = ay + (by - ay) * u; ctx.beginPath(); ctx.moveTo(x - nx, y - ny); ctx.lineTo(x + nx, y + ny); ctx.stroke(); }
      }
      if (i === survol) { ctx.strokeStyle = C.jaune; ctx.lineWidth = 3; ctx.setLineDash([2, 8]); seg(k.a, k.b, .08, .92); ctx.setLineDash([]); }
    });
    for (const p of paquets) { const [x, y] = point(p); ctx.fillStyle = C.encre; rond(ctx, x, y, 8.5); ctx.fill(); ctx.fillStyle = C.cyan; rond(ctx, x, y, 6); ctx.fill(); }
    for (const e of eclats) { const r = 6 + 26 * e.t; ctx.strokeStyle = C.jaune; ctx.globalAlpha = 1 - e.t; ctx.lineWidth = 2.5; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + .4; ctx.beginPath(); ctx.moveTo(e.p[0] + Math.cos(a) * r * .55, e.p[1] + Math.sin(a) * r * .55); ctx.lineTo(e.p[0] + Math.cos(a) * r, e.p[1] + Math.sin(a) * r); ctx.stroke(); } ctx.globalAlpha = 1; }
    NOEUDS.forEach((n, i) => {
      const [x, y] = pos[i], isole = dist[i] === Infinity;
      if (!n.nom) { ctx.fillStyle = C.encre; ctx.strokeStyle = isole ? C.doux : C.clair; ctx.lineWidth = 2.5; if (isole) ctx.setLineDash([3, 5]); rond(ctx, x, y, 9); ctx.fill(); ctx.stroke(); ctx.setLineDash([]); return; }
      const c = i === SERVEUR ? 21 : 15;
      ctx.beginPath(); ctx.roundRect(x - c, y - c, 2 * c, 2 * c, [0, c * .7, c * .7, c * .7]);
      ctx.fillStyle = isole ? C.encre : i === SERVEUR ? C.cyan : C.clair; ctx.fill();
      ctx.strokeStyle = isole ? C.clair : C.encre; ctx.lineWidth = isole ? 2 : 4; if (isole) ctx.setLineDash([4, 5]); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = C.clair; ctx.font = police(15, 700); ctx.textAlign = x < 60 ? "left" : x > w - 60 ? "right" : "center"; ctx.textBaseline = "alphabetic";
      const tx = ctx.textAlign === "left" ? x - c : ctx.textAlign === "right" ? x + c : x;
      ctx.lineWidth = 5; ctx.strokeStyle = C.encre; ctx.lineJoin = "round";
      const libelle = isole ? `${n.nom} isolé` : n.nom;
      const ty = dessus && i !== SERVEUR ? y - c - 9 : y + c + 19;
      ctx.strokeText(libelle, tx, ty); ctx.fillText(libelle, tx, ty);
    });
  }

  const emettre = (n, u = 0) => { if (suivant[n] >= 0) paquets.push({ lien: suivant[n], de: n, u }); };
  const boucle = moteur((dt) => {
    if (reduit()) {
      paquets = []; SOURCES.forEach((s) => { let n = s; while (suivant[n] >= 0) { emettre(n, .5); const k = liens[suivant[n]]; n = k.a === n ? k.b : k.a; } }); eclats = [];
    } else {
      SOURCES.forEach((s, i) => { horloge[i] += dt; if (horloge[i] > 1) { horloge[i] = 0; emettre(s); } });
      paquets = paquets.filter((p) => {
        p.u += dt * VITESSE / liens[p.lien].l;
        if (p.u < 1) return true;
        const k = liens[p.lien], ici = k.a === p.de ? k.b : k.a;
        if (ici === SERVEUR) { livres++; return false; }
        if (suivant[ici] < 0) { perdus++; eclats.push({ p: pos[ici], t: 0 }); return false; }
        p.de = ici; p.lien = suivant[ici]; p.u = 0; return true;
      });
      eclats = eclats.filter((e) => (e.t += dt * 1.8) < 1);
    }
    compter(); peindre();
  });
  calculer(); situer();
  // Le réseau est déjà en service quand le visiteur arrive.
  SOURCES.forEach((s) => { let n = s; while (suivant[n] >= 0) { emettre(n, .3); emettre(n, .8); const k = liens[suivant[n]]; n = k.a === n ? k.b : k.a; } });
  return boucle;
}
