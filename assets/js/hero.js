// Hero : le J du logo se reconstruit par épicycles, puis le visiteur dessine et son trait subit le même traitement.
import * as F from "./fourier.js";

const hero = document.querySelector("[data-hero]");
if (hero) demarrer();

function demarrer() {
  const $ = (n) => hero.querySelector(`[data-${n}]`);
  const toile = $("toile"), panneau = $("panneau"), curseur = hero.querySelector("input[type=range]"), titre = hero.querySelector("h1");
  const ecrits = [...hero.querySelectorAll("[data-encre]")];
  const fr = (v, d = 0) => v.toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d });
  const borne = (v) => Math.max(0, Math.min(1, v));

  let vue = F.dimensionner(toile);
  let raf = 0, avant = 0, visible = true, mode = false;

  /* ---------- Le J ---------- */

  const corpsBrut = F.depuisPath(F.LOGO.corps, 512), pliBrut = F.depuisPath(F.LOGO.pli, 384);
  const corpsNet = new Path2D(F.LOGO.corps), pliNet = new Path2D(F.LOGO.pli);
  const logo = { corps: new F.Serie(corpsBrut, true, 255), pli: new F.Serie(pliBrut, true, 191), age: 0, vie: 1, n: 1, x: 0, y: 0, e: 1 };
  const DUREE_LOGO = 4300;

  const placerLogo = () => {
    const petit = vue.l <= 640, moyen = vue.l <= 960;
    const bas = $("bas").getBoundingClientRect().top - hero.getBoundingClientRect().top;
    const invite = $("invite").getBoundingClientRect().top - hero.getBoundingClientRect().top;
    const h = petit ? Math.min((invite > 0 ? invite : bas) + 4, vue.l * 1.15) : moyen ? bas - 24 : vue.h * .97;
    const wrap = Math.max(0, (vue.l - 1360) / 2), g = petit ? -10 : moyen ? 24 : Math.max(wrap, vue.l * .04) * .7;
    logo.e = h / F.LOGO.h;
    logo.x = vue.l - g - F.LOGO.l * logo.e - F.LOGO.x * logo.e;
    logo.y = (petit ? 6 : vue.h * .018) - F.LOGO.y * logo.e;
  };

  function peindreLogo() {
    const { ctx } = vue, t = borne(logo.age / DUREE_LOGO), net = t >= 1 && logo.vie >= 1;
    const versEcran = (s) => { const X = new Float64Array(s.S), Y = new Float64Array(s.S); for (let i = 0; i < s.S; i++) { X[i] = s.X[i] * logo.e + logo.x; Y[i] = s.Y[i] * logo.e + logo.y; } return [X, Y]; };
    const K = logo.corps.K;
    // 1 harmonique pendant le premier tour, puis croissance géométrique jusqu'à la silhouette nette.
    const montee = borne((t - .2) / .7);
    let n = t >= 1 ? K : 1 + (Math.pow(60, montee) - 1) + Math.pow(borne((t - .86) / .14), 2) * (K - 60);
    if (logo.vie < 1) n = Math.max(1, Math.pow(Math.min(n, 40), logo.vie));
    logo.n = n;
    const matiere = borne((t - .17) / .22) * borne(logo.vie * 1.6);

    ctx.save();
    if (net) {
      ctx.translate(logo.x, logo.y); ctx.scale(logo.e, logo.e);
      let g = ctx.createLinearGradient(0, 23, 0, 948); g.addColorStop(0, "#5A2F83"); g.addColorStop(1, "#25B7D1");
      ctx.fillStyle = g; ctx.fill(corpsNet);
      g = ctx.createLinearGradient(0, 560, 0, 892); g.addColorStop(0, "#2F9ABC"); g.addColorStop(1, "#524A94");
      ctx.fillStyle = g; ctx.fill(pliNet);
      ctx.restore();
      return;
    }
    const [X, Y] = versEcran(logo.corps.reconstruire(n));
    if (matiere > 0) {
      const g = ctx.createLinearGradient(0, logo.y + 23 * logo.e, 0, logo.y + 948 * logo.e);
      g.addColorStop(0, "#5A2F83"); g.addColorStop(1, "#25B7D1");
      ctx.globalAlpha = matiere; F.remplir(ctx, X, Y, X.length, g);
      const pli = borne((n - 5) / 20) * matiere;
      if (pli > 0) {
        const [A, B] = versEcran(logo.pli.reconstruire(n)), d = ctx.createLinearGradient(0, logo.y + 560 * logo.e, 0, logo.y + 892 * logo.e);
        d.addColorStop(0, "#2F9ABC"); d.addColorStop(1, "#524A94");
        ctx.globalCompositeOperation = "source-atop"; ctx.globalAlpha = pli; F.remplir(ctx, A, B, A.length, d);
      }
    }
    ctx.restore();
    logo.contour = [X, Y];
  }

  function peindreMecaniqueLogo() {
    const t = borne(logo.age / DUREE_LOGO);
    if (t >= 1 && logo.vie >= 1) return;
    const { ctx } = vue, tour = 3 * F.adoucir(t), alpha = Math.min(borne(logo.age / 250), borne((1 - t) / .1), logo.vie ** 3);
    if (alpha <= 0) return;
    const [X, Y] = logo.contour, S = X.length, tete = tour * S, trainee = Math.min(tete, S * (tour < 1 ? 1 : .22 + .78 * borne((1.35 - tour) / .35)));
    F.bicolore(ctx, () => {
      ctx.lineCap = "round";
      const morceaux = 24;
      for (let m = 0; m < morceaux; m++) {
        const a = tete - trainee * (1 - m / morceaux), b = tete - trainee * (1 - (m + 1) / morceaux);
        const force = tour < 1 ? 1 : m / morceaux;
        ctx.globalAlpha = alpha * Math.max(force, .04); ctx.lineWidth = 1.5 + 2.5 * force;
        ctx.beginPath();
        for (let i = Math.floor(a); i <= Math.ceil(b); i++) { const j = ((i % S) + S) % S; ctx[i === Math.floor(a) ? "moveTo" : "lineTo"](X[j], Y[j]); }
        ctx.stroke();
      }
    });
    const chaine = logo.corps.cercles(tour % 1, Math.min(logo.n, 60)).map((c) => ({ x: c.x * logo.e + logo.x, y: c.y * logo.e + logo.y, r: c.r * logo.e }));
    F.mecanique(ctx, chaine, alpha, 1.5);
  }

  /* ---------- Le dessin du visiteur ---------- */

  let brut = null;      // trait en cours : [{x, y, e}]
  let dessin = null;    // {source, releves, serie, base, n, age, ...}
  const RETRACE_DEBUT = 380;

  const zoneLibre = () => {
    const r = hero.getBoundingClientRect(), bas = $("bas").getBoundingClientRect().top - r.top;
    const g = titre.getBoundingClientRect().left - r.left, marge = vue.l <= 640 ? 14 : 34;
    if (vue.l <= 960) {   // petit écran : le dessin se pose sous le titre, en mordant sur sa dernière ligne
      const haut = titre.offsetTop + titre.offsetHeight * (vue.l <= 640 ? .8 : .9);
      return { x: g + marge, y: haut, l: vue.l - 2 * (g + marge), h: Math.max(120, bas - haut - 26) };
    }
    return { x: g + marge, y: marge, l: vue.l - 2 * (g + marge), h: Math.max(140, bas - 2 * marge + 8) };
  };

  function reconstruire({ garderAge = false } = {}) {
    const d = dessin, zone = zoneLibre();
    let cible = zone;
    if (d.agrandir) {   // exemple ou lien : le dessin vient à droite, là où se tenait le J
      const petit = vue.l <= 960, l = petit ? zone.l * .8 : Math.min(zone.l * .46, zone.h * 1.15);
      cible = { x: zone.x + zone.l - l, y: zone.y, l, h: zone.h };
    }
    d.pose = F.ajuster(d.source, cible, { agrandir: d.agrandir });
    d.serie = F.analyser(F.transformer(d.source, d.pose));
    d.base = F.epaisseurRuban(d.serie);
    if (!d.n) d.n = F.harmoniquesUtiles(d.serie, F.cadre(d.source).diag * d.pose.e * (d.serie.fermee ? .003 : .006), 8, 40);
    d.duree = 1500 + Math.min(1700, F.longueur(d.source) * d.pose.e * .9);
    if (!garderAge) d.age = F.calme.matches ? Infinity : 0;
    d.cache = null;
    d.serie.reconstruire(d.n);
  }

  function adopter(source, { releves = source.length, n = 0, agrandir = false, focus = false } = {}) {
    dessin = { source, releves, n, agrandir };
    brut = null;
    hero.classList.add("a-resultat");
    panneau.hidden = false;
    reconstruire();
    dessin.repos = 0;
    curseur.value = dessin.n;
    if (logo.vie > 0 && F.calme.matches) logo.vie = 0;
    logo.sort = true;
    afficherMesures(true);
    if (focus) curseur.focus({ preventScroll: true });
    demander();
  }

  function afficherMesures(annoncer) {
    const { serie: s, n, releves } = dessin, e = s.ecart(), cercles = 2 * n;
    $("cercles").textContent = cercles; $("n").textContent = n;
    $("points").textContent = `${fr(releves)} points relevés`;
    $("ecart").textContent = `écart moyen ${fr(e, e < 10 ? 1 : 0)} px`;
    curseur.setAttribute("aria-valuetext", `${n} harmonique${n > 1 ? "s" : ""}, écart moyen ${fr(e, 1)} pixels`);
    toile.setAttribute("aria-label", `${dessin.nom ? `${dessin.nom}, dessin d'exemple,` : "Votre dessin"} reconstruit avec ${n} harmonique${n > 1 ? "s" : ""}, soit ${cercles} cercles.`);
    if (annoncer) dire(`Dessin reconstruit avec ${cercles} cercles. Le curseur Harmoniques règle la précision.`);
    peindreSpectre();
  }
  const dire = (t) => { $("annonce").textContent = t; };

  function peindreSpectre() {
    const c = $("spectre"), v = F.dimensionner(c), max = +curseur.max, { serie, n } = dessin;
    v.ctx.clearRect(0, 0, v.l, v.h);
    // Échelle logarithmique, comme sur un analyseur de spectre.
    const db = (k) => Math.log10(serie.energie(k) + 1e-3), haut = Math.max(...Array.from({ length: max }, (_, i) => db(i + 1)));
    for (let k = 1; k <= max; k++) {
      const h = Math.max(2, v.h * borne(1 - (haut - db(k)) / 3.4)), x = 4 + (k - 1) / (max - 1) * (v.l - 8), l = Math.max(2, v.l / max * .5);
      v.ctx.fillStyle = k <= n ? "#5A2F83" : "rgb(26 31 92 / .24)";
      v.ctx.fillRect(x - l / 2, v.h - h, l, h);
    }
  }

  function peindreDessin() {
    const d = dessin, { ctx, r } = vue, t = borne((d.age - RETRACE_DEBUT) / d.duree), plein = borne((d.age - RETRACE_DEBUT - d.duree) / 420);
    const fini = t >= 1 && plein >= 1;
    if (brut) return;   // un nouveau trait commence : la place est libre
    ctx.save();
    if (fini) {
      if (!d.cache) {   // le ruban ne bouge plus : on ne le recalcule que si les harmoniques changent
        d.cache = document.createElement("canvas"); d.cache.width = toile.width; d.cache.height = toile.height;
        const c = d.cache.getContext("2d"); c.setTransform(r, 0, 0, r, 0, 0);
        F.rendre(c, d.serie, d.base);
      }
      ctx.drawImage(d.cache, 0, 0, vue.l, vue.h);
    } else if (t > 0) F.rendre(ctx, d.serie, d.base, F.adoucir(t), plein);
    ctx.restore();
  }

  function peindreFils() {
    const d = dessin, { ctx } = vue;
    if (brut) return;
    const t = borne((d.age - RETRACE_DEBUT) / d.duree), pose = d.age === Infinity ? 1 : borne(d.age / RETRACE_DEBUT);
    if (pose < 1) {     // le trait brut glisse à sa place et s'affine
      const k = F.adoucir(pose), p = { e: 1 + (d.pose.e - 1) * k, dx: d.pose.dx * k, dy: d.pose.dy * k };
      const pts = d.agrandir ? F.transformer(d.source, d.pose) : d.source.map((q) => ({ x: q.x * p.e + p.dx, y: q.y * p.e + p.dy, e: q.e }));
      F.traitBrut(ctx, pts, 1 - .84 * k);
    } else F.fil(ctx, d.serie, 2, .95);
    // Le bras tourne pendant la reconstruction, puis encore quelques tours, plus discret.
    if (d.age === Infinity || pose < 1) return;
    const { serie: s } = d, arrivee = s.fermee ? 1 : (s.M - 1) / s.S;
    if (t < 1) F.mecanique(ctx, s.cercles(F.adoucir(t) * arrivee, d.n), borne((d.age - RETRACE_DEBUT) / 200), 1.5);
    else if (d.repos < REPOS) {
      const v = d.repos / 9000, doux = v - .06 * (1 - Math.exp(-v / .06));
      F.mecanique(ctx, s.cercles((arrivee + doux) % 1, d.n), Math.min(1, (REPOS - d.repos) / 900), 1.5);
    }
  }
  const REPOS = 27000;

  /* ---------- Lettres traversées ---------- */

  // Une copie jaune du texte, posée au pixel près, n'apparaît que là où la forme est peinte.
  const calque = document.createElement("canvas");
  let calqueSale = true, boite = null;   // boite : seule partie du calque à recopier
  function preparerCalque() {
    calqueSale = false;
    calque.width = toile.width; calque.height = toile.height;
    const c = calque.getContext("2d"), o = hero.getBoundingClientRect();
    c.setTransform(vue.r, 0, 0, vue.r, 0, 0); c.fillStyle = F.JAUNE; c.textBaseline = "alphabetic";
    boite = [Infinity, Infinity, 0, 0];
    for (const el of ecrits) {
      const st = getComputedStyle(el), lettres = el === titre;
      const q = el.getBoundingClientRect();
      if (!q.width) continue;
      const g = Math.floor((q.left - o.left - 12) * vue.r), h = Math.floor((q.top - o.top - 24) * vue.r);
      boite = [Math.max(0, Math.min(boite[0], g)), Math.max(0, Math.min(boite[1], h)), Math.max(boite[2], (q.right - o.left + 12) * vue.r), Math.max(boite[3], (q.bottom - o.top + 24) * vue.r)];
      c.font = lettres ? `${st.fontWeight} ${{ "100%": "normal", "125%": "extra-expanded" }[st.fontStretch] ?? "ultra-expanded"} ${st.fontSize} ${st.fontFamily}` : `${st.fontWeight} ${st.fontSize} ${st.fontFamily}`;
      const m = c.measureText("Hg"), montant = m.fontBoundingBoxAscent, descendant = m.fontBoundingBoxDescent;
      const marche = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), plage = document.createRange();
      while (marche.nextNode()) {
        const n = marche.currentNode;
        for (const mot of n.data.matchAll(lettres ? /\S/g : /[^ \n]+/g)) {
          plage.setStart(n, mot.index); plage.setEnd(n, mot.index + mot[0].length);
          const b = plage.getBoundingClientRect(), l = c.measureText(mot[0]).width;
          if (!l || !b.width) continue;
          const chasse = lettres ? parseFloat(st.letterSpacing) || 0 : 0;
          c.save();
          c.translate(b.left - o.left, (b.top + b.bottom) / 2 - o.top + (montant - descendant) / 2);
          c.scale((b.width - chasse) / l, 1);
          c.fillText(mot[0], 0, 0); c.restore();
        }
      }
    }
  }

  /* ---------- Boucle ---------- */

  function image(h) {
    raf = 0;
    const dt = Math.min(50, avant ? h - avant : 16); avant = h;
    let encore = false;
    if (logo.vie > 0) {
      if (logo.sort) { logo.vie = Math.max(0, logo.vie - dt / 420); encore = true; }
      if (logo.age < DUREE_LOGO) { logo.age = F.calme.matches ? DUREE_LOGO : logo.age + dt; encore = true; }
    }
    if (dessin && !brut && dessin.age !== Infinity) {
      dessin.age += dt;
      if (dessin.age > RETRACE_DEBUT + dessin.duree + 420) dessin.repos += dt;
      encore ||= dessin.repos < REPOS;
    }
    peindre();
    if (encore) demander(); else avant = 0;
  }

  function peindre() {
    const { ctx, l, h } = vue;
    ctx.clearRect(0, 0, l, h);
    if (logo.vie > 0) peindreLogo();
    // Grandes silhouettes : les lettres passent au jaune. Un ruban, lui, passe simplement par-dessus.
    const plein = dessin?.serie.fermee && dessin.age > RETRACE_DEBUT + dessin.duree;
    if (plein) peindreDessin();
    if (!mode && (logo.vie > 0 || plein)) {
      if (calqueSale) preparerCalque();
      const [a, b, c, d] = boite, L = Math.ceil(Math.min(c, calque.width) - a), H = Math.ceil(Math.min(d, calque.height) - b), { r } = vue;
      ctx.save(); ctx.globalCompositeOperation = "source-atop";
      if (L > 0 && H > 0) ctx.drawImage(calque, a, b, L, H, a / r, b / r, L / r, H / r);
      ctx.restore();
    }
    if (dessin && !plein) peindreDessin();
    if (logo.vie > 0) peindreMecaniqueLogo();
    if (dessin) peindreFils();
    if (brut) F.traitBrut(ctx, brut);
  }
  function demander() { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(image); }

  /* ---------- Gestes ---------- */

  let pointeur = null, attente = [];
  const position = (e) => { const r = hero.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, t: e.timeStamp }; };
  const ajouter = (p) => {
    const q = attente[attente.length - 1];
    if (q) {
      const d = Math.hypot(p.x - q.x, p.y - q.y);
      if (d < 1.5) return;
      // Lent = plein, rapide = délié, avec un peu d'inertie.
      const v = d / Math.max(1, p.t - q.t), cible = 1.18 - .5 * Math.min(1, v / 3.2);
      p.e = q.e + (cible - q.e) * .16;
    } else p.e = 1;
    attente.push(p);
  };

  hero.addEventListener("pointerdown", (e) => {
    if (pointeur !== null || e.button || !e.isPrimary) return;
    if (e.pointerType !== "mouse" && !mode) return;
    if (e.target.closest("a, button, input, label, .hero-panneau")) return;
    e.preventDefault();
    if (document.activeElement && hero.contains(document.activeElement)) document.activeElement.blur();
    pointeur = e.pointerId; attente = []; ajouter(position(e));
    try { hero.setPointerCapture(pointeur); } catch { /* pointeur déjà relâché */ }
  });
  hero.addEventListener("pointermove", (e) => {
    if (e.pointerId !== pointeur) return;
    const lot = e.getCoalescedEvents?.() ?? [];
    for (const c of lot.length ? lot : [e]) ajouter(position(c));
    if (!brut && F.longueur(attente) > 12) { brut = attente; if (!dessin) logo.sort = true; if (mode) $("mode").querySelector("p").textContent = "Dessinez d'un trait, sans lever le doigt."; }
    if (brut) demander();
  });
  const finir = (e) => {
    if (e.pointerId !== pointeur) return;
    pointeur = null;
    const trait = attente; attente = [];
    const etaitTrace = Boolean(brut); brut = null;
    const annule = e.type === "pointercancel", c = trait.length > 1 ? F.cadre(trait) : { diag: 0 };
    if (!annule && F.longueur(trait) >= 90 && c.diag >= 40 && trait.length >= 6) {
      if (mode) basculerMode(false);
      return adopter(trait);
    }
    if (!etaitTrace) return;
    if (!dessin) { logo.sort = false; logo.vie = 1; logo.age = F.calme.matches ? DUREE_LOGO : DUREE_LOGO * .3; }
    if (!annule) {
      const t = mode ? "Un peu court. Gardez le doigt posé et dessinez plus grand." : "Un peu court. Gardez le bouton appuyé et dessinez plus grand.";
      (mode ? $("mode").querySelector("p") : $("consigne")).textContent = t; dire(t);
    }
    demander();
  };
  hero.addEventListener("pointerup", finir);
  hero.addEventListener("pointercancel", finir);
  hero.addEventListener("dragstart", (e) => e.preventDefault());

  function basculerMode(actif) {
    mode = actif;
    hero.classList.toggle("est-dessin", actif);
    $("mode").hidden = !actif;
    if (actif) {
      $("mode").querySelector("p").textContent = "Dessinez d'un trait, sans lever le doigt.";
      hero.scrollIntoView({ block: "start", behavior: F.calme.matches ? "auto" : "smooth" });
      if (!dessin) logo.sort = true;
      $("terminer").focus({ preventScroll: true });
    } else if (!dessin && !brut) { logo.sort = false; logo.vie = 1; logo.age = DUREE_LOGO * (F.calme.matches ? 1 : .3); }
    demander();
  }
  $("dessiner").addEventListener("click", () => basculerMode(true));
  $("terminer").addEventListener("click", () => { basculerMode(false); $("dessiner").focus({ preventScroll: true }); });
  hero.addEventListener("keydown", (e) => { if (e.key === "Escape" && mode) { basculerMode(false); $("dessiner").focus({ preventScroll: true }); } });

  /* ---------- Exemples, réglage, suites ---------- */

  const EXEMPLES = [
    ["Une ampoule", "M58 98C52 104 42 102 40 96C44 92 58 95 61 90C58 86 41 90 39 84C43 80 60 83 61 77C60 62 82 54 81 32C80 13 66 3 50 3C33 3 19 15 19 32C19 54 41 62 41 76C44 60 34 48 40 42C46 38 47 50 50 50C54 50 53 38 60 42C66 47 56 60 58 74"],
    ["Une onde", "M0 50C5 8 12 8 17 50S30 88 36 50S47 20 53 50S64 74 70 50S80 34 86 50S97 60 104 50"],
    ["Un éclair", "M58 0L14 58L44 57L30 104L80 40L49 42L66 2Z"],
    ["Une maison", "M12 100L12 48L2 50L50 4L70 22L70 8L82 8L82 34L98 50L88 48L88 100L62 100L62 68L42 68L42 100Z"]
  ];
  let tour = 0;
  $("exemple").addEventListener("click", () => {
    const [nom, d] = EXEMPLES[tour++ % EXEMPLES.length], pts = F.depuisPath(d, 240);
    adopter(pts.map((p) => ({ x: p.x * 2, y: p.y * 2 })), { agrandir: true, focus: true });
    dessin.nom = nom; afficherMesures(false);
    dire(`${nom} en ${2 * dessin.n} cercles. Le curseur Harmoniques règle la précision.`);
  });

  curseur.addEventListener("input", () => {
    dessin.n = +curseur.value;
    dessin.serie.reconstruire(dessin.n);
    dessin.cache = null;
    const fin = RETRACE_DEBUT + dessin.duree + 421;
    if (dessin.age < fin) dessin.age = fin;
    dessin.repos = Math.min(dessin.repos, REPOS / 3);
    afficherMesures(false); demander();
  });

  $("recommencer").addEventListener("click", () => {
    dessin = null; hero.classList.remove("a-resultat"); panneau.hidden = true; calqueSale = true;
    Object.assign(logo, { sort: false, vie: 1, age: F.calme.matches ? DUREE_LOGO : DUREE_LOGO * .3 });
    $("consigne").textContent = "Dessinez quelque chose, ici, d'un trait.";
    toile.setAttribute("aria-label", "Le J du logo Junior ENSEA, reconstruit par une série de Fourier.");
    if (location.hash.startsWith("#d=")) history.replaceState(null, "", location.pathname + location.search);
    dire("Dessin effacé.");
    placerLogo(); demander();
    (matchMedia("(any-pointer: coarse)").matches ? $("dessiner") : $("exemple")).focus({ preventScroll: true });
  });

  $("joindre").addEventListener("click", () => {
    F.memoire.ecrire(F.encoder(dessin.source, dessin.n));
    const contact = document.getElementById("contact");
    if (!contact) { location.href = "/nous-contacter/"; return; }
    contact.scrollIntoView({ behavior: F.calme.matches ? "auto" : "smooth" });
    contact.querySelector("h2")?.focus({ preventScroll: true });
  });

  function depuisLien() {
    if (!location.hash.startsWith("#d=")) return;
    const d = F.decoder(location.hash.slice(3));
    if (!d) { $("consigne").textContent = "Ce lien de dessin est incomplet. Dessinez le vôtre, ici, d'un trait."; return; }
    scrollTo({ top: 0, behavior: "instant" });
    adopter(F.reechantillonner(d.points, 240), { releves: d.points.length, n: Math.min(d.harmoniques, +curseur.max), agrandir: true });
  }
  addEventListener("hashchange", depuisLien);

  /* ---------- Taille, visibilité ---------- */

  let largeur = 0, hauteur = 0;
  const redimensionner = () => {
    vue = F.dimensionner(toile); calqueSale = true; placerLogo();
    if (dessin && (largeur !== vue.l || hauteur !== vue.h)) { reconstruire({ garderAge: true }); afficherMesures(false); }
    largeur = vue.l; hauteur = vue.h;
    if (!raf) peindre();
  };
  new ResizeObserver(redimensionner).observe(hero);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; avant = 0; demander(); }).observe(hero);
  document.addEventListener("visibilitychange", () => { avant = 0; demander(); });
  document.fonts?.ready.then(() => { calqueSale = true; redimensionner(); });

  if (F.calme.matches) logo.age = DUREE_LOGO;
  hero.classList.add("est-vivant");
  redimensionner();
  depuisLien();
  demander();
}
