// Régulateur PID qui tient un drone en altitude : masse, traînée, retard et saturation des moteurs simulés.
import { C, borner, moteur, nombre, poignee, police, reduit, reglage, releves, tirer, toile } from "./banc-socle.js";

const M = 1, G = 9.81, FROT = .35, TAU = .09, UMAX = 26, H = 1 / 500, DUREE = 7;

export default function monter(racine) {
  const canvas = racine.querySelector("canvas"), couche = racine.querySelector(".banc-poignees");
  const lire = releves(racine);
  let z = 3, v = 0, poussee = M * G, integ = M * G, vent = 0, t = 0, r = 3, dt0 = 0, tourne = 0;
  let trace = [], essai = null, tire = false, lance = false;

  const change = () => { if (reduit()) repondre(z, r); boucle.reveiller(); };
  const Kp = reglage(racine, "kp", (x) => nombre(x, 1), change), Ki = reglage(racine, "ki", (x) => nombre(x, 1), change), Kd = reglage(racine, "kd", (x) => nombre(x, 1), change);

  const integrer = (d) => {
    for (dt0 += d; dt0 >= H; dt0 -= H) {
      const e = r - z, brut = Kp.valeur * e + integ - Kd.valeur * v, u = borner(brut, 0, UMAX);
      if (brut === u || (brut - u) * e < 0) integ += Ki.valeur * e * H;
      poussee += (u - poussee) * H / TAU;
      vent *= Math.exp(-H / .42);
      v += H * ((poussee - FROT * v * Math.abs(v) - .4 * v + vent) / M - G);
      z += H * v; t += H;
      if (z < .15) { z = .15; v = Math.max(0, v); }
      if (z > 10.6) { z = 10.6; v = Math.min(0, v); }
      if (essai) {
        const amp = r - essai.z0, dep = (z - r) * Math.sign(amp);
        if (dep > essai.pic) essai.pic = dep;
        if (Math.abs(z - r) > .05 * Math.abs(amp)) essai.calme = t;
      }
    }
  };
  const noter = () => { trace.push([t, r, z]); while (trace.length && trace[0][0] < t - DUREE * 1.3) trace.shift(); };
  const marche = (z0) => { essai = { z0, t0: t, pic: 0, calme: t }; };
  const mesurer = () => {
    if (!essai) return;
    const amp = Math.abs(r - essai.z0);
    lire.ecrire("depassement", amp > .3 ? `${nombre(100 * essai.pic / amp)} %` : "0 %");
    const stable = t - essai.calme > .6;
    lire.ecrire("reponse", t - essai.t0 > 12 && !stable ? "instable" : stable ? `${nombre(essai.calme - essai.t0, 1)} s` : "en cours");
    lire.ecrire("ecart", `${nombre(100 * (r - z))} cm`);
  };
  // Mouvement réduit : la réponse entière est calculée puis montrée d'un coup.
  const repondre = (z0, cible) => {
    z = z0; v = 0; poussee = integ = M * G; r = z0; trace = [];
    for (let i = 0; i < 30; i++) { integrer(1 / 30); noter(); }
    r = cible; marche(z0);
    for (let i = 0; i < 170; i++) { integrer(1 / 30); noter(); }
  };

  const g = { x: 0, sol: 0, haut: 0 };
  const T = toile(canvas, ({ w, h }) => {
    g.x = w < 600 ? w * .64 : w * .76; g.sol = h - 34; g.haut = w < 600 ? 40 : 34;
    if (!trace.length) { for (let i = 0; i < 80; i++) trace.push([t - DUREE * 1.3 * (1 - i / 79), r, z]); }
    situer(); peindre(); boucle?.reveiller();
  });
  const Y = (a) => g.sol - (g.sol - g.haut) * a / 10;

  const cible = poignee(couche, { nom: "Altitude demandée", classe: "banc-poignee--cible", role: "slider" });
  cible.setAttribute("aria-valuemin", 1); cible.setAttribute("aria-valuemax", 9); cible.setAttribute("aria-orientation", "vertical");
  function situer() {
    if (!cible) return;
    cible.style.top = `${Y(r)}px`;
    cible.setAttribute("aria-valuenow", nombre(r, 1).replace(",", ".")); cible.setAttribute("aria-valuetext", `${nombre(r, 1)} mètres`);
  }
  let r0, z0;
  const viser = (x) => { r = borner(x, 1, 9); situer(); boucle.reveiller(); };
  tirer(cible, {
    debut() { r0 = r; z0 = z; tire = true; lance = true; },
    geste(_, dy) { viser(r0 - dy * 10 / (g.sol - g.haut)); if (!reduit()) marche(z0); },
    fin() { tire = false; if (reduit()) { repondre(z0, r); boucle.reveiller(); } dire(); },
  });
  cible.addEventListener("keydown", (e) => {
    const d = { ArrowUp: .5, ArrowRight: .5, ArrowDown: -.5, ArrowLeft: -.5, PageUp: 2, PageDown: -2, Home: -9, End: 9 }[e.key];
    if (!d) return;
    e.preventDefault(); lance = true;
    const de = z; viser(r + d);
    if (reduit()) repondre(de, r); else marche(de);
    dire();
  });
  const dire = () => lire.dire(() => `Altitude demandée ${nombre(r, 1)} mètres, dépassement ${racine.querySelector('[data-releve="depassement"]').textContent}.`);
  racine.querySelector('[data-action="rafale"]').addEventListener("click", () => {
    lance = true;
    if (reduit()) { z = r; v = 0; trace = []; for (let i = 0; i < 30; i++) { integrer(1 / 30); noter(); } vent = -36; marche(z + 2); for (let i = 0; i < 170; i++) { integrer(1 / 30); noter(); } essai = null; }
    else vent = -36;
    boucle.reveiller();
  });

  function drone(ctx, x, y, e) {
    ctx.save(); ctx.translate(x, y); ctx.scale(e, e);
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    const jet = 8 + 30 * poussee / UMAX;
    for (const c of [-1, 1]) {
      ctx.fillStyle = C.bleu; ctx.globalAlpha = .75;
      ctx.beginPath(); ctx.moveTo(c * 62 - 11, 4); ctx.lineTo(c * 62 + 11, 4); ctx.lineTo(c * 62, 4 + jet * 1.7); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = C.clair; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-62, 0); ctx.lineTo(62, 0); ctx.moveTo(-62, 4); ctx.lineTo(-62, -12); ctx.moveTo(62, 4); ctx.lineTo(62, -12);
    ctx.moveTo(-20, 12); ctx.lineTo(-30, 30); ctx.moveTo(20, 12); ctx.lineTo(30, 30); ctx.stroke();
    ctx.fillStyle = C.encre; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(-27, -15, 54, 30, [0, 11, 11, 11]); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.cyan; ctx.beginPath(); ctx.arc(10, 0, 5.5, 0, 7); ctx.fill();
    ctx.strokeStyle = C.clair; ctx.lineWidth = 3;
    for (const c of [-1, 1]) { const l = 30 * Math.abs(Math.cos(tourne * c + (c > 0 ? 1 : 0))) + 4; ctx.beginPath(); ctx.moveTo(c * 62 - l, -14); ctx.lineTo(c * 62 + l, -14); ctx.stroke(); }
    ctx.restore();
  }

  function peindre() {
    if (!T?.w) return;
    const { ctx, w, h } = T, petit = w < 600;
    ctx.clearRect(0, 0, w, h);
    ctx.font = police(14, 500); ctx.textBaseline = "middle"; ctx.textAlign = "left";
    for (let a = 0; a <= 10; a += 2) {
      ctx.strokeStyle = a ? C.fin : C.doux; ctx.lineWidth = a ? 1 : 2;
      ctx.beginPath(); ctx.moveTo(petit ? 12 : 24, Math.round(Y(a)) + .5); ctx.lineTo(w, Math.round(Y(a)) + .5); ctx.stroke();
      if (a) { ctx.fillStyle = C.doux; ctx.fillText(`${a} m`, petit ? 12 : 24, Y(a) - 11); }
    }
    const X = (q) => g.x - (t - q) * g.x / DUREE;
    ctx.save(); ctx.beginPath(); ctx.rect(petit ? 46 : 74, 0, w, h); ctx.clip();
    // Écart entre ce qui est demandé et ce qui est obtenu
    ctx.beginPath(); trace.forEach(([q, a]) => ctx.lineTo(X(q), Y(a)));
    for (let i = trace.length - 1; i >= 0; i--) ctx.lineTo(X(trace[i][0]), Y(trace[i][2]));
    ctx.fillStyle = "rgba(29,127,199,.38)"; ctx.fill();
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    ctx.beginPath(); trace.forEach(([q, , a]) => ctx.lineTo(X(q), Y(a))); ctx.strokeStyle = C.cyan; ctx.lineWidth = 5; ctx.stroke();
    ctx.beginPath(); trace.forEach(([q, a]) => ctx.lineTo(X(q), Y(a))); ctx.lineTo(g.x, Y(r)); ctx.strokeStyle = C.jaune; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.restore();
    ctx.setLineDash([3, 8]); ctx.strokeStyle = C.jaune; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(g.x, Y(r)); ctx.lineTo(w, Y(r)); ctx.stroke(); ctx.setLineDash([]);
    if (Math.abs(vent) > 1) { ctx.strokeStyle = C.jaune; ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.beginPath(); for (const k of [-44, 0, 44]) { const y1 = Y(z) - 74, l = 6 + Math.abs(vent) * 2; ctx.moveTo(g.x + k, y1 - l); ctx.lineTo(g.x + k, y1); } ctx.stroke(); }
    drone(ctx, g.x, Y(z), petit ? .62 : 1.2);
  }

  const boucle = moteur((dt) => {
    if (!dt) { if (!lance) { lance = true; repondre(3, 6.5); situer(); } }
    else {
      if (!lance && t > .9) { lance = true; const de = z; viser(6.5); marche(de); }
      integrer(dt); noter(); tourne += dt * (12 + poussee * 2.2);
    }
    mesurer(); peindre();
  });
  situer();
  return boucle;
}
