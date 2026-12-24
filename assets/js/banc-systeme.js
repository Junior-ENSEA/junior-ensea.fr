// Une mesure traverse cinq métiers : le même échantillon change de forme de scène en scène, puis agit sur la source.
import { C, borner, des, moteur, nombre, police, reduit, reglage, releves, rond } from "./banc-socle.js";

const FENETRE = 2, TE = 1 / 3, SEUIL = -14, MARCHE = -16.5, ARRET = -18;

export default function monter(racine) {
  const lire = releves(racine), alea = des(5);
  const scenes = [...racine.querySelectorAll("canvas")].map((canvas) => ({ canvas, ctx: canvas.getContext("2d"), w: 0, h: 0 }));
  const porte = reglage(racine, "porte", (v) => v ? `${nombre(v)} %` : "fermée", () => boucle.reveiller());
  let t = 0, T = -18, froid = false, moyenne = -18, dernier = -1, continu = [], ech = [], dit = "";

  const code = (x) => borner(Math.round(x * 4), -128, 127) & 255;
  const avancer = (dt, ouverture = porte.valeur) => {
    // 1 seconde à l'écran = 1 minute dans la chambre froide
    t += dt;
    T += dt * ((18 - T) / 130 * (1 + 26 * ouverture / 100) - (froid ? 1.15 : 0));
    continu.push([t, T + (alea() - .5) * 1.1]);
    while (continu[0][0] < t - FENETRE) continu.shift();
    const k = Math.floor(t / TE);
    if (k !== dernier) {
      dernier = k;
      const brut = T + (alea() + alea() + alea() - 1.5) * 1.5, q = (code(brut) << 24 >> 24) / 4;
      moyenne += .35 * (q - moyenne);
      ech.push({ t: k * TE, q, c: code(brut), m: moyenne });
      while (ech.length && ech[0].t < t - 5.3 * FENETRE) ech.shift();
    }
    // La commande n'agit qu'avec l'information qui lui est parvenue, au bout de la chaîne.
    const arrive = a(t - 4 * FENETRE);
    if (arrive) { if (arrive.m > MARCHE) froid = true; else if (arrive.m < ARRET) froid = false; arrive.on = froid; }
  };
  const a = (q) => { for (let i = ech.length - 1; i >= 0; i--) if (ech[i].t <= q) return ech[i]; return ech[0]; };

  const ajuster = (s) => {
    const w = s.canvas.clientWidth, h = s.canvas.clientHeight, d = Math.min(devicePixelRatio || 1, 2);
    if (!w) return;
    s.canvas.width = w * d; s.canvas.height = h * d; s.ctx.setTransform(d, 0, 0, d, 0, 0); s.w = w; s.h = h;
    peindre(); boucle.reveiller();
  };
  const ro = new ResizeObserver((e) => e.forEach((x) => ajuster(scenes.find((s) => s.canvas === x.target))));
  scenes.forEach((s) => ro.observe(s.canvas));

  // Le plus récent est à gauche : l'information avance vers la droite, d'un métier au suivant.
  function peindre() {
    const Y = (s, v) => s.h * .5 - (borner(v, -25, 3) + 14) * s.h * .8 / 28;
    scenes.forEach((s, i) => {
      if (!s.w || !ech.length) return;
      const { ctx, w, h } = s, t0 = t - i * FENETRE, X = (q) => (t0 - q) * w / FENETRE;
      const vus = ech.filter((e) => e.t > t0 - FENETRE - 2 * TE && e.t <= t0 + TE);
      ctx.clearRect(0, 0, w, h); ctx.lineJoin = "round"; ctx.lineCap = "round";
      if (i === 0) {
        ctx.strokeStyle = C.jaune; ctx.lineWidth = 3; ctx.beginPath();
        for (const [q, v] of continu) ctx.lineTo(X(q), Y(s, v));
        ctx.stroke();
        ctx.strokeStyle = C.cyan; ctx.lineWidth = 4; ctx.beginPath();
        for (const e of vus) { ctx.moveTo(Math.max(0, X(e.t)), Y(s, e.q)); ctx.lineTo(Math.max(0, X(e.t + TE)), Y(s, e.q)); }
        ctx.stroke();
      }
      if (i === 1) {
        ctx.strokeStyle = C.cyan; ctx.lineWidth = 3; ctx.lineJoin = "miter"; ctx.beginPath();
        const bas = h * .72, haut = h * .28, L = w * TE / FENETRE;
        for (const e of vus) for (let b = 0; b < 8; b++) { const x = X(e.t) - (b + 1) * L / 8, y = e.c >> b & 1 ? haut : bas; ctx.lineTo(x + L / 8, y); ctx.lineTo(x, y); }
        ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255,.3)";
        for (const e of vus) ctx.fillRect(X(e.t), h * .16, 1.5, h * .68);
      }
      if (i === 2 || i === 3) {
        if (i === 3) { ctx.beginPath(); for (const e of vus) ctx.lineTo(X(e.t), Y(s, e.m)); ctx.lineTo(X(vus.at(-1).t), h); ctx.lineTo(X(vus[0].t), h); ctx.closePath(); ctx.fillStyle = C.bleu; ctx.globalAlpha = .55; ctx.fill(); ctx.globalAlpha = 1; }
        ctx.setLineDash([3, 7]); ctx.strokeStyle = C.clair; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, Y(s, SEUIL)); ctx.lineTo(w, Y(s, SEUIL)); ctx.stroke(); ctx.setLineDash([]);
        if (i === 3) { ctx.fillStyle = C.doux; ctx.font = police(14, 500); ctx.textAlign = "right"; ctx.fillText("seuil", w - 10, Y(s, SEUIL) - 9); ctx.fillStyle = C.clair; ctx.textAlign = "left"; ctx.font = '800 30px Anybody, sans-serif'; ctx.fillText(`${nombre(a(t0).m)} °C`, 14, 42); }
        ctx.strokeStyle = i === 2 ? C.cyan : C.clair; ctx.lineWidth = 4; ctx.beginPath(); for (const e of vus) ctx.lineTo(X(e.t), Y(s, e.m)); ctx.stroke();
        for (const e of vus) {
          if (i === 2) { ctx.fillStyle = C.clair; rond(ctx, X(e.t), Y(s, e.q), 4); ctx.fill(); if (e.m > SEUIL) { ctx.strokeStyle = C.clair; ctx.lineWidth = 2; rond(ctx, X(e.t), Y(s, e.q), 9); ctx.stroke(); } }
          else if (e.m > SEUIL) { ctx.fillStyle = C.clair; rond(ctx, X(e.t), Y(s, e.m), 7); ctx.fill(); }
        }
      }
      if (i === 4) {
        ctx.strokeStyle = C.cyan; ctx.lineWidth = 5; ctx.lineJoin = "miter"; ctx.beginPath();
        const y = (e) => e.on ? h * .26 : h * .74;
        for (const e of vus) { ctx.lineTo(X(e.t), y(e)); ctx.lineTo(X(e.t + TE), y(e)); }
        ctx.stroke();
        for (const e of vus) if (e.on) { ctx.fillStyle = C.bleu; ctx.globalAlpha = .55; ctx.fillRect(X(e.t + TE), h * .26, w * TE / FENETRE + .5, h * .48); ctx.globalAlpha = 1; }
      }
    });
    const e = (i) => a(t - i * FENETRE) || ech.at(-1);
    const R = 10 * Math.exp(3950 * (1 / (T + 273.15) - 1 / 298.15));
    lire.ecrire("reel", `${nombre(T, 1)} °C`);
    lire.ecrire("tension", `${nombre(3.3 * 10 / (10 + R), 2)} V`);
    lire.ecrire("trame", e(1).c.toString(2).padStart(8, "0").replace(/^(....)/, "$1 "));
    lire.ecrire("moyenne", `${nombre(e(2).m, 1)} °C`);
    lire.ecrire("alerte", e(3).m > SEUIL ? "Alerte envoyée" : "Rien à signaler");
    lire.ecrire("froid", froid ? "Groupe en marche" : "Groupe à l'arrêt");
  }

  // Quelqu'un vient d'ouvrir la porte : la bosse est déjà en route quand le visiteur arrive.
  for (let i = 0; i < 1500; i++) avancer(1 / 60, i > 1230 && i < 1350 ? 45 : 0);
  const boucle = moteur((dt) => {
    if (reduit()) for (let i = 0; i < 60 * 14; i++) avancer(1 / 60); else avancer(dt);
    peindre();
    const alerte = racine.querySelector('[data-releve="alerte"]').textContent;
    if (alerte !== dit) { if (dit) lire.dire(() => `Chambre froide à ${nombre(T, 1)} degrés. ${alerte}.`); dit = alerte; }
  });
  return boucle;
}
