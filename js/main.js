/* ============================================================
   PORTFOLIO — Chris Dylan Kemdjeu
   main.js — JavaScript vanilla, zéro dépendance

   SOMMAIRE
     0. Utilitaires & boucle d'animation partagée
     1. Préloader (compteur 0→100 + rideau)
     2. Titre hero découpé lettre par lettre
     3. Curseur personnalisé (suivi retardé / lerp)
     4. Parallaxe de la photo
     5. État du header au scroll
     6. Divers (année du footer)
     7. Scroll reveal (IntersectionObserver + cascade)
     8. Compteurs animés
     9. Marquee infini qui ralentit au survol
    10. Timeline qui se remplit au scroll
    11. Pipeline CI/CD dessiné au scroll
    12. Cartes projets en tilt 3D
    13. Menu mobile (clavier + piège à focus)
    14. Navigation active au scroll
    15. Formulaire de contact (validation + mailto)
   ============================================================ */

(function () {
  "use strict";

  /* ==========================================================
     0. UTILITAIRES & BOUCLE D'ANIMATION PARTAGÉE
     Une seule requestAnimationFrame pour tout le site : moins
     de pression sur le thread principal que plusieurs boucles.
     ========================================================== */

  var root = document.documentElement;

  /* L'utilisateur demande-t-il moins d'animations ? */
  var REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Pointeur fin (souris) — conditionne curseur custom et parallaxe */
  var FINE_POINTER = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* Boucle d'animation partagée, à l'arrêt par défaut.

     Une boucle qui tourne en continu empêche le thread principal
     d'être jamais inactif : le navigateur ne considère alors plus
     la page comme « interactive », et la moindre interaction se
     retrouve derrière une frame de travail. On ne tourne donc que
     tant qu'au moins une tâche en a besoin.

     Chaque tâche renvoie `true` si elle veut une frame de plus.
     Quand toutes renvoient autre chose, la boucle s'arrête ; un
     événement (souris, scroll, entrée dans le viewport) la
     réveille via wake(). */
  var rafTasks = [];
  var rafRunning = false;

  function addTask(fn) {
    rafTasks.push(fn);
  }

  function wake() {
    if (rafRunning) return;
    rafRunning = true;
    requestAnimationFrame(runTasks);
  }

  function runTasks() {
    var active = false;
    for (var i = 0; i < rafTasks.length; i++) {
      if (rafTasks[i]() === true) active = true;
    }
    if (active) requestAnimationFrame(runTasks);
    else rafRunning = false;
  }

  /* Interpolation linéaire : rapproche `current` de `target` */
  function lerp(current, target, amount) {
    return current + (target - current) * amount;
  }

  /* Limite une valeur entre min et max */
  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  /* ==========================================================
     1. PRÉLOADER
     La progression suit deux contraintes : une durée minimale
     (pour que l'animation soit lisible) et le vrai chargement
     de la page. On plafonne à 92 % tant que `load` n'a pas eu
     lieu, puis on termine à 100 %.
     ========================================================== */
  function initPreloader(onReady) {
    var el = document.getElementById("preloader");
    var countEl = document.getElementById("preloaderCount");
    var fillEl = document.getElementById("preloaderFill");

    /* Sans préloader, ou en mode « animations réduites » :
       on révèle le site immédiatement. */
    if (!el || REDUCED) {
      if (el) el.parentNode.removeChild(el);
      document.body.classList.remove("is-loading");
      onReady();
      return;
    }

    var MIN_DURATION = 1200;          // ms — plancher de lisibilité
    var started = performance.now();
    var pageLoaded = document.readyState === "complete";
    var shown = 0;
    var finished = false;

    window.addEventListener("load", function () { pageLoaded = true; }, { once: true });

    function render(value) {
      countEl.textContent = String(Math.round(value));
      fillEl.style.transform = "scaleX(" + (value / 100) + ")";
    }

    function finish() {
      if (finished) return;
      finished = true;

      render(100);
      el.classList.add("is-done");          // le contenu s'efface, le rideau monte

      /* Le hero démarre pendant que le rideau se lève */
      setTimeout(onReady, 220);

      /* On retire le calque une fois l'animation terminée */
      setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 1200);
    }

    function tick() {
      if (finished) return false;

      var elapsed = performance.now() - started;
      var timeBased = Math.min(92, (elapsed / MIN_DURATION) * 100);
      var target = (pageLoaded && elapsed >= MIN_DURATION) ? 100 : timeBased;

      shown = lerp(shown, target, 0.12);
      if (target === 100 && 100 - shown < 0.5) shown = 100;

      render(shown);
      if (shown >= 100) { finish(); return false; }
      return true;                     /* encore du travail */
    }

    addTask(tick);
    wake();

    /* Filet de sécurité : quoi qu'il arrive, on ne bloque jamais
       la page plus de 6 secondes. */
    setTimeout(finish, 6000);
  }

  /* ==========================================================
     2. TITRE HERO DÉCOUPÉ LETTRE PAR LETTRE
     Chaque lettre devient <span class="char"><span
     class="char__in">X</span></span> : le parent sert de masque,
     l'enfant monte depuis le bas (voir animations.css).
     ========================================================== */
  function splitTitles() {
    var lines = document.querySelectorAll("[data-split]");
    var index = 0;   // cascade continue d'une ligne à l'autre

    Array.prototype.forEach.call(lines, function (line) {
      var text = line.textContent.trim();
      var frag = document.createDocumentFragment();

      /* Array.from découpe correctement les caractères accentués */
      Array.from(text).forEach(function (ch) {
        var outer = document.createElement("span");
        outer.className = "char";
        outer.style.setProperty("--i", index++);

        if (ch === " ") {
          outer.className = "char char--space";
          outer.innerHTML = "&nbsp;";
          frag.appendChild(outer);
          return;
        }

        var inner = document.createElement("span");
        inner.className = "char__in";
        inner.textContent = ch;
        outer.appendChild(inner);
        frag.appendChild(outer);
      });

      line.textContent = "";
      line.appendChild(frag);
      line.classList.add("is-split");
    });

    paintGradientLines();
  }

  /* Le dégradé doit traverser le mot entier, pas chaque lettre.
     On donne donc à chaque lettre la largeur de sa ligne (--gw)
     et son propre décalage horizontal (--gx). */
  function paintGradientLines() {
    var lines = document.querySelectorAll(".hero__title-line--accent.is-split");

    Array.prototype.forEach.call(lines, function (line) {
      var lineBox = line.getBoundingClientRect();
      var chars = line.querySelectorAll(".char__in");

      Array.prototype.forEach.call(chars, function (inner) {
        var box = inner.getBoundingClientRect();
        inner.style.setProperty("--gw", lineBox.width + "px");
        inner.style.setProperty("--gx", (box.left - lineBox.left) + "px");
      });
    });
  }

  /* ==========================================================
     3. CURSEUR PERSONNALISÉ
     Le point suit la souris de près, l'anneau avec un retard
     (lerp plus faible) et grossit sur les éléments interactifs.
     ========================================================== */
  function initCursor() {
    if (!root.classList.contains("has-cursor")) return;

    var wrap = document.getElementById("cursor");
    var dot = document.getElementById("cursorDot");
    var ring = document.getElementById("cursorRing");
    if (!wrap || !dot || !ring) return;

    var mouseX = window.innerWidth / 2;
    var mouseY = window.innerHeight / 2;
    var dotX = mouseX, dotY = mouseY;
    var ringX = mouseX, ringY = mouseY;
    var scale = 1, scaleTarget = 1;

    var awake = false;

    window.addEventListener("pointermove", function (e) {
      mouseX = e.clientX;
      mouseY = e.clientY;

      /* Premier mouvement : on place le curseur sans transition
         puis on le rend visible. */
      if (!awake) {
        awake = true;
        dotX = ringX = mouseX;
        dotY = ringY = mouseY;
        root.classList.add("cursor-active");
      }
      wake();
    }, { passive: true });

    /* On masque le curseur quand la souris quitte la fenêtre */
    document.addEventListener("pointerleave", function () { root.classList.remove("cursor-active"); });
    document.addEventListener("pointerenter", function () { if (awake) root.classList.add("cursor-active"); });

    /* Délégation : un seul écouteur pour tous les éléments cibles */
    var GROW_SELECTOR = '[data-cursor="grow"], a, button, input, textarea, .skill-chip';

    document.addEventListener("pointerover", function (e) {
      if (e.target.closest && e.target.closest(GROW_SELECTOR)) {
        scaleTarget = 1.9;
        root.classList.add("cursor-grow");
        wake();
      }
    });

    document.addEventListener("pointerout", function (e) {
      if (e.target.closest && e.target.closest(GROW_SELECTOR)) {
        scaleTarget = 1;
        root.classList.remove("cursor-grow");
        wake();
      }
    });

    addTask(function () {
      if (!awake) return false;

      dotX = lerp(dotX, mouseX, 0.35);
      dotY = lerp(dotY, mouseY, 0.35);
      ringX = lerp(ringX, mouseX, 0.14);
      ringY = lerp(ringY, mouseY, 0.14);
      scale = lerp(scale, scaleTarget, 0.15);

      dot.style.transform = "translate3d(" + dotX + "px," + dotY + "px,0)";
      ring.style.transform = "translate3d(" + ringX + "px," + ringY + "px,0) scale(" + scale + ")";

      /* On s'arrête dès que l'anneau a rattrapé la souris */
      return Math.abs(ringX - mouseX) > 0.1 ||
             Math.abs(ringY - mouseY) > 0.1 ||
             Math.abs(scale - scaleTarget) > 0.001;
    });
  }

  /* ==========================================================
     4. PARALLAXE DE LA PHOTO
     Décalage doux selon la position de la souris dans la
     fenêtre. L'amplitude vient de data-parallax="18" (en px).
     ========================================================== */
  function initParallax() {
    if (REDUCED || !FINE_POINTER) return;

    var nodes = document.querySelectorAll("[data-parallax]");
    if (!nodes.length) return;

    var targetX = 0, targetY = 0;
    var currentX = 0, currentY = 0;

    window.addEventListener("pointermove", function (e) {
      /* -1 → 1 depuis le centre de la fenêtre */
      targetX = (e.clientX / window.innerWidth) * 2 - 1;
      targetY = (e.clientY / window.innerHeight) * 2 - 1;
      wake();
    }, { passive: true });

    addTask(function () {
      /* Sous le seuil de perception : on ne touche pas au DOM et
         on laisse la boucle s'arrêter. */
      if (Math.abs(currentX - targetX) < 0.0005 &&
          Math.abs(currentY - targetY) < 0.0005) return false;

      currentX = lerp(currentX, targetX, 0.06);
      currentY = lerp(currentY, targetY, 0.06);

      Array.prototype.forEach.call(nodes, function (node) {
        var amp = parseFloat(node.getAttribute("data-parallax")) || 16;
        var x = clamp(currentX, -1, 1) * amp;
        var y = clamp(currentY, -1, 1) * amp * 0.6;
        node.style.transform = "translate3d(" + x + "px," + y + "px,0)";
      });
      return true;
    });
  }

  /* ==========================================================
     5. ÉTAT DU HEADER AU SCROLL
     ========================================================== */
  function initHeader() {
    var header = document.getElementById("siteHeader");
    if (!header) return;

    var stuck = false;

    function update() {
      var should = window.scrollY > 24;
      if (should !== stuck) {
        stuck = should;
        header.classList.toggle("is-stuck", stuck);
      }
    }

    window.addEventListener("scroll", update, { passive: true });
    update();
  }

  /* ==========================================================
     6. DIVERS
     ========================================================== */
  function initMisc() {
    var yearEl = document.getElementById("year");
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  }

  /* Recalcul du dégradé du titre quand la mise en page bouge */
  function initResizeHandling() {
    var timer = null;

    window.addEventListener("resize", function () {
      clearTimeout(timer);
      timer = setTimeout(paintGradientLines, 150);
    }, { passive: true });

    /* Les polices web changent la largeur du titre : on remesure
       une fois qu'elles sont réellement appliquées. */
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(paintGradientLines);
    }
  }

  /* ==========================================================
     7. SCROLL REVEAL
     Chaque .reveal apparaît à l'entrée dans le viewport. Dans un
     conteneur [data-stagger], on pose un --i croissant sur les
     enfants pour décaler leur apparition en cascade.
     ========================================================== */
  function initReveal() {
    var items = document.querySelectorAll(".reveal");
    if (!items.length) return;

    /* Sans IntersectionObserver ou en mode animations réduites,
       on affiche tout immédiatement. */
    if (REDUCED || !("IntersectionObserver" in window)) {
      Array.prototype.forEach.call(items, function (el) {
        el.classList.add("is-visible", "is-settled");
      });
      return;
    }

    /* Indexation des cascades */
    var groups = document.querySelectorAll("[data-stagger]");
    Array.prototype.forEach.call(groups, function (group) {
      var kids = group.querySelectorAll(".reveal");
      Array.prototype.forEach.call(kids, function (kid, i) {
        kid.style.setProperty("--i", i);
      });
    });

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;

        var el = entry.target;
        el.classList.add("is-visible");
        observer.unobserve(el);           // une seule fois

        /* On relâche la couche GPU une fois l'animation finie */
        setTimeout(function () { el.classList.add("is-settled"); }, 1600);
      });
    }, {
      threshold: 0.12,
      rootMargin: "0px 0px -8% 0px"       // déclenche juste avant le bas
    });

    Array.prototype.forEach.call(items, function (el) { observer.observe(el); });
  }

  /* ==========================================================
     8. COMPTEURS ANIMÉS
     Le HTML contient déjà la valeur finale (« 4+ ») : si le JS
     ne s'exécute pas, le chiffre reste juste.
     ========================================================== */
  function animateCount(el) {
    var target = parseInt(el.getAttribute("data-count"), 10) || 0;
    var suffix = el.getAttribute("data-suffix") || "";
    var DURATION = 1700;
    var started = null;

    function step(now) {
      if (started === null) started = now;
      var p = Math.min(1, (now - started) / DURATION);
      var eased = 1 - Math.pow(1 - p, 4);     // easeOutQuart
      el.textContent = Math.round(target * eased) + suffix;
      if (p < 1) requestAnimationFrame(step);
    }

    el.textContent = "0" + suffix;
    requestAnimationFrame(step);
  }

  function initCounters() {
    var nums = document.querySelectorAll("[data-count]");
    if (!nums.length) return;
    if (REDUCED || !("IntersectionObserver" in window)) return;

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        animateCount(entry.target);
      });
    }, { threshold: 0.6 });

    Array.prototype.forEach.call(nums, function (el) { observer.observe(el); });
  }

  /* ==========================================================
     9. MARQUEE INFINI
     Piloté en JS plutôt qu'en @keyframes : on peut ainsi
     ralentir progressivement au survol (lerp sur la vitesse)
     au lieu de couper net l'animation.
     ========================================================== */
  function initMarquee() {
    var wrap = document.getElementById("marquee");
    var track = document.getElementById("marqueeTrack");
    if (!wrap || !track || REDUCED) return;

    var group = track.querySelector(".marquee__group");
    if (!group) return;

    var groupWidth = 0;
    var cloned = false;

    /* Le clonage force une mesure de mise en page : on le repousse
       au moment où le marquee approche, plutôt qu'au démarrage. */
    function buildClones() {
      if (cloned) return;
      groupWidth = group.offsetWidth;
      if (!groupWidth) return;
      cloned = true;

      /* On duplique le groupe jusqu'à couvrir deux fois la largeur
         visible : la boucle n'a alors jamais de trou. */
      var copies = Math.ceil((wrap.offsetWidth * 2) / groupWidth) + 1;
      for (var i = 1; i < copies; i++) {
        track.appendChild(group.cloneNode(true));
      }
    }

    var SPEED_NORMAL = 55;   // px/seconde
    var SPEED_HOVER = 12;
    var speed = SPEED_NORMAL;
    var speedTarget = SPEED_NORMAL;
    var offset = 0;
    var last = performance.now();

    wrap.addEventListener("pointerenter", function () { speedTarget = SPEED_HOVER; });
    wrap.addEventListener("pointerleave", function () { speedTarget = SPEED_NORMAL; });

    /* Le marquee ne défile que lorsqu'il est à l'écran : sinon il
       maintiendrait la boucle d'animation en vie sur toute la page,
       pour rien. */
    var onScreen = false;
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        onScreen = entries[0].isIntersecting;
        if (onScreen) { buildClones(); last = performance.now(); wake(); }
      }, { rootMargin: "120px 0px" }).observe(wrap);
    } else {
      buildClones();
      onScreen = true;
    }

    /* La largeur du groupe change si les polices ou la fenêtre
       bougent : on la remesure. */
    function remeasure() { groupWidth = group.offsetWidth || groupWidth; }
    window.addEventListener("resize", remeasure, { passive: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);

    addTask(function () {
      if (!onScreen || !groupWidth) return false;

      var now = performance.now();
      var dt = Math.min(50, now - last) / 1000;   // borne les gros écarts
      last = now;

      speed = lerp(speed, speedTarget, 0.05);
      offset -= speed * dt;
      if (offset <= -groupWidth) offset += groupWidth;

      track.style.transform = "translate3d(" + offset + "px,0,0)";
      return true;
    });
  }

  /* ==========================================================
     10. TIMELINE QUI SE REMPLIT
     Le rail dégradé est mis à l'échelle en scaleY selon la
     position du scroll ; chaque étape dépassée s'allume.
     ========================================================== */
  function initTimeline() {
    var timeline = document.getElementById("timeline");
    var fill = document.getElementById("timelineFill");
    if (!timeline || !fill) return;

    if (REDUCED) {
      fill.style.transform = "scaleY(1)";
      return;
    }

    var items = timeline.querySelectorAll(".timeline__item");
    var ticking = false;

    function update() {
      ticking = false;

      var rect = timeline.getBoundingClientRect();
      var readLine = window.innerHeight * 0.62;   // « ligne de lecture »
      var progress = clamp((readLine - rect.top) / rect.height, 0, 1);

      fill.style.transform = "scaleY(" + progress + ")";

      var reachedY = rect.top + rect.height * progress;
      Array.prototype.forEach.call(items, function (item) {
        var box = item.getBoundingClientRect();
        item.classList.toggle("is-reached", box.top <= reachedY + 8);
      });
    }

    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    update();
  }

  /* ==========================================================
     11. PIPELINE CI/CD ANIMÉ
     Le tracé se dessine via stroke-dasharray / stroke-dashoffset
     au fil du scroll, un paquet circule dessus, et chaque étape
     s'illumine quand le tracé l'atteint.
     ========================================================== */
  function initPipeline() {
    var stage = document.getElementById("pipelineStage");
    var trace = document.getElementById("pipelineTrace");
    var packet = document.getElementById("pipelinePacket");
    if (!stage || !trace) return;

    var nodes = stage.querySelectorAll(".pipe-node");
    var length = trace.getTotalLength();
    if (!length) return;

    trace.style.strokeDasharray = length;
    trace.style.strokeDashoffset = length;

    /* Animations réduites : tout est affiché, dessiné, sans scroll */
    if (REDUCED) {
      trace.style.strokeDashoffset = 0;
      Array.prototype.forEach.call(nodes, function (n) { n.classList.add("is-on"); });
      return;
    }

    /* Pour chaque étape, on cherche à quelle fraction du tracé elle
       se situe : on échantillonne la courbe et on garde le point le
       plus proche du centre du nœud.

       64 échantillons suffisent : le tracé fait ~990 px, soit une
       précision de ~15 px, très en deçà du rayon d'un nœud (26 px).
       À 300 échantillons le calcul coûtait 1 500 appels
       getPointAtLength() bloquant le démarrage de la page. */
    var thresholds = null;
    var SAMPLES = 64;

    function computeThresholds() {
      thresholds = [];
      Array.prototype.forEach.call(nodes, function (node) {
        var cx = parseFloat(node.getAttribute("data-x"));
        var cy = parseFloat(node.getAttribute("data-y"));
        var best = 0;
        var bestDist = Infinity;

        for (var i = 0; i <= SAMPLES; i++) {
          var at = (i / SAMPLES) * length;
          var p = trace.getPointAtLength(at);
          var dist = (p.x - cx) * (p.x - cx) + (p.y - cy) * (p.y - cy);
          if (dist < bestDist) {
            bestDist = dist;
            best = i / SAMPLES;
          }
        }
        thresholds.push(best);
      });
    }

    var ticking = false;

    function update() {
      ticking = false;

      var rect = stage.getBoundingClientRect();
      var vh = window.innerHeight;

      /* Le dessin commence quand le haut du bloc passe sous 80 % de
         la fenêtre et s'achève quand le bas remonte à 40 %. */
      var travelled = vh * 0.80 - rect.top;
      var distance = rect.height + vh * 0.40;
      var progress = clamp(travelled / distance, 0, 1);

      trace.style.strokeDashoffset = length * (1 - progress);

      if (packet) {
        if (progress > 0.004 && progress < 0.996) {
          var pt = trace.getPointAtLength(length * progress);
          packet.setAttribute("cx", pt.x);
          packet.setAttribute("cy", pt.y);
          packet.style.opacity = "1";
        } else {
          packet.style.opacity = "0";
        }
      }

      for (var i = 0; i < nodes.length; i++) {
        nodes[i].classList.toggle("is-on", progress >= thresholds[i] - 0.005);
      }
    }

    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    }

    /* Rien de tout cela n'est utile tant que la section est loin :
       on n'attache le scroll et on ne calcule les seuils qu'à son
       approche, pour ne pas alourdir le démarrage de la page. */
    function activate() {
      computeThresholds();
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll, { passive: true });
      update();
    }

    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        io.disconnect();
        activate();
      }, { rootMargin: "300px 0px" });
      io.observe(stage);
    } else {
      activate();
    }
  }

  /* ==========================================================
     12. CARTES PROJETS EN TILT 3D
     Rotation selon la position de la souris dans la carte, lissée
     au lerp, plus un reflet lumineux qui suit le pointeur via les
     variables CSS --mx / --my.
     ========================================================== */
  function initTilt() {
    if (REDUCED || !FINE_POINTER) return;

    var cards = document.querySelectorAll("[data-tilt]");
    if (!cards.length) return;

    var MAX_X = 9;    // degrés de rotation verticale
    var MAX_Y = 11;   // degrés de rotation horizontale

    Array.prototype.forEach.call(cards, function (card) {
      var box = null;
      var targetX = 0, targetY = 0;
      var currentX = 0, currentY = 0;
      var idle = true;

      card.addEventListener("pointerenter", function () {
        box = card.getBoundingClientRect();
        idle = false;
        wake();
      });

      card.addEventListener("pointermove", function (e) {
        if (!box) box = card.getBoundingClientRect();
        wake();

        var px = (e.clientX - box.left) / box.width;    // 0 → 1
        var py = (e.clientY - box.top) / box.height;

        targetX = (0.5 - py) * MAX_X * 2;
        targetY = (px - 0.5) * MAX_Y * 2;

        /* Position du reflet lumineux */
        card.style.setProperty("--mx", (px * 100) + "%");
        card.style.setProperty("--my", (py * 100) + "%");
      }, { passive: true });

      card.addEventListener("pointerleave", function () {
        targetX = 0;
        targetY = 0;
        box = null;
        wake();
      });

      addTask(function () {
        if (idle) return false;

        currentX = lerp(currentX, targetX, 0.12);
        currentY = lerp(currentY, targetY, 0.12);

        /* Au repos, on arrête d'écrire dans le DOM et on retire la
           transformation pour libérer la couche GPU. */
        var settled = Math.abs(currentX - targetX) < 0.02 &&
                      Math.abs(currentY - targetY) < 0.02;

        if (settled && targetX === 0 && targetY === 0) {
          idle = true;
          currentX = currentY = 0;
          card.style.transform = "";
          return false;
        }

        card.style.transform =
          "rotateX(" + currentX + "deg) rotateY(" + currentY + "deg)";
        return true;
      });
    });
  }

  /* ==========================================================
     13. MENU MOBILE
     Ouverture/fermeture avec gestion du clavier : Échap ferme,
     le focus entre dans le menu puis revient au bouton, et Tab
     reste piégé dans le menu tant qu'il est ouvert.
     ========================================================== */
  function initMobileNav() {
    var toggle = document.getElementById("navToggle");
    var nav = document.getElementById("mobileNav");
    if (!toggle || !nav) return;

    var links = nav.querySelectorAll(".mobile-nav__link");
    var isOpen = false;
    var closeTimer = null;

    /* Index pour la cascade d'apparition des liens */
    Array.prototype.forEach.call(links, function (link, i) {
      link.style.setProperty("--i", i);
    });

    function setOpen(next) {
      if (next === isOpen) return;
      isOpen = next;

      toggle.setAttribute("aria-expanded", String(isOpen));
      toggle.setAttribute("aria-label", isOpen ? "Fermer le menu" : "Ouvrir le menu");
      toggle.classList.toggle("is-open", isOpen);
      document.body.classList.toggle("menu-open", isOpen);

      clearTimeout(closeTimer);

      if (isOpen) {
        nav.hidden = false;
        /* Une frame d'écart, sinon la transition ne part pas
           depuis l'état masqué. */
        requestAnimationFrame(function () {
          nav.classList.add("is-open");
          if (links[0]) links[0].focus();
        });
      } else {
        nav.classList.remove("is-open");
        closeTimer = setTimeout(function () {
          if (!isOpen) nav.hidden = true;
        }, 450);
        toggle.focus();
      }
    }

    toggle.addEventListener("click", function () { setOpen(!isOpen); });

    /* Un clic sur un lien ferme le menu (ancre interne) */
    Array.prototype.forEach.call(links, function (link) {
      link.addEventListener("click", function () { setOpen(false); });
    });

    document.addEventListener("keydown", function (e) {
      if (!isOpen) return;

      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        return;
      }

      /* Piège à focus : Tab boucle sur les liens du menu */
      if (e.key === "Tab") {
        var first = links[0];
        var last = links[links.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });

    /* Repasser en grand écran avec le menu ouvert le laisserait
       bloqué : on le referme. */
    window.addEventListener("resize", function () {
      if (isOpen && window.innerWidth > 860) setOpen(false);
    }, { passive: true });
  }

  /* ==========================================================
     14. NAVIGATION ACTIVE AU SCROLL
     ========================================================== */
  function initActiveNav() {
    var links = document.querySelectorAll(".nav__link");
    if (!links.length) return;

    /* On ne garde que les liens pointant vers une section présente */
    var entries = [];
    Array.prototype.forEach.call(links, function (link) {
      var id = (link.getAttribute("href") || "").replace("#", "");
      var section = id && document.getElementById(id);
      if (section) entries.push({ id: id, link: link, section: section });
    });
    if (!entries.length) return;

    var currentId = null;
    var ticking = false;

    function update() {
      ticking = false;

      /* Ligne de lecture, juste sous le header fixe. */
      var line = 76 + 80;
      var found = null;

      /* On retient la DERNIÈRE section dont le haut est passé
         au-dessus de la ligne. Prendre la première section
         visible donnerait la précédente, car les sections sont
         hautes et se chevauchent dans le viewport. */
      for (var i = 0; i < entries.length; i++) {
        if (entries[i].section.getBoundingClientRect().top <= line) {
          found = entries[i].id;
        }
      }

      /* En bas de page, la dernière section est active même si
         son haut n'a jamais franchi la ligne (section courte). */
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        found = entries[entries.length - 1].id;
      }

      if (found === currentId) return;
      currentId = found;

      entries.forEach(function (entry) {
        if (entry.id === currentId) entry.link.setAttribute("aria-current", "true");
        else entry.link.removeAttribute("aria-current");
      });
    }

    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    update();
  }

  /* ==========================================================
     15. FORMULAIRE DE CONTACT
     Validation côté client, puis ouverture du client mail avec
     le message pré-rempli. Il n'y a pas de serveur : le site est
     statique, donc on passe la main à mailto:.
     ========================================================== */
  function initContactForm() {
    var form = document.getElementById("contactForm");
    var note = document.getElementById("formNote");
    if (!form || !note) return;

    var ADDRESS = "chrisdylankemdjeu@gmail.com";

    var fields = [
      {
        input: document.getElementById("name"),
        error: document.getElementById("nameError"),
        check: function (v) {
          if (!v) return "Indiquez votre nom.";
          if (v.length < 2) return "Ce nom semble trop court.";
          return "";
        }
      },
      {
        input: document.getElementById("email"),
        error: document.getElementById("emailError"),
        check: function (v) {
          if (!v) return "Indiquez votre email.";
          /* Volontairement permissif : la validation stricte d'un
             email se fait en l'envoyant, pas par une expression
             régulière. On ne bloque que les fautes évidentes. */
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) {
            return "Cet email ne semble pas valide.";
          }
          return "";
        }
      },
      {
        input: document.getElementById("message"),
        error: document.getElementById("messageError"),
        check: function (v) {
          if (!v) return "Écrivez votre message.";
          if (v.length < 10) return "Votre message est un peu court.";
          return "";
        }
      }
    ].filter(function (f) { return f.input && f.error; });

    if (!fields.length) return;

    function validate(field) {
      var message = field.check(field.input.value.trim());
      field.error.textContent = message;
      field.input.setAttribute("aria-invalid", message ? "true" : "false");
      return !message;
    }

    /* On ne valide un champ au vol qu'après une première erreur,
       pour ne pas harceler pendant la saisie initiale. */
    fields.forEach(function (field) {
      field.input.addEventListener("blur", function () {
        if (field.input.getAttribute("aria-invalid") !== null) validate(field);
      });
      field.input.addEventListener("input", function () {
        if (field.input.getAttribute("aria-invalid") === "true") validate(field);
      });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();

      var firstInvalid = null;
      fields.forEach(function (field) {
        if (!validate(field) && !firstInvalid) firstInvalid = field.input;
      });

      if (firstInvalid) {
        note.textContent = "Corrigez les champs signalés avant d'envoyer.";
        note.classList.add("contact__form-note--error");
        firstInvalid.focus();
        return;
      }

      note.classList.remove("contact__form-note--error");

      var name = fields[0].input.value.trim();
      var email = fields[1].input.value.trim();
      var body = fields[2].input.value.trim();

      var subject = "Contact portfolio — " + name;
      var content = body + "\n\n—\n" + name + "\n" + email;

      note.textContent = "Ouverture de votre messagerie…";
      window.location.href = "mailto:" + ADDRESS +
        "?subject=" + encodeURIComponent(subject) +
        "&body=" + encodeURIComponent(content);

      /* Si aucun client mail n'est configuré, rien ne se passe :
         on donne alors l'adresse en clair. */
      setTimeout(function () {
        note.textContent = "Si rien ne s'est ouvert, écrivez directement à " + ADDRESS;
      }, 2500);
    });
  }

  /* ==========================================================
     AMORÇAGE
     ========================================================== */
  function boot() {
    initMisc();
    initHeader();
    initCursor();
    initParallax();
    splitTitles();
    initResizeHandling();

    /* Étape 3 */
    initReveal();
    initCounters();
    initMarquee();
    initTimeline();

    /* Étape 4 */
    initPipeline();
    initTilt();

    /* Étape 5 */
    initMobileNav();
    initActiveNav();
    initContactForm();

    initPreloader(function reveal() {
      document.body.classList.remove("is-loading");
      document.body.classList.add("is-ready");
      /* Les lettres ont pu bouger pendant le préloader */
      paintGradientLines();
    });
  }

  /* Le script est en `defer`, le DOM est donc prêt ; on garde
     malgré tout le garde-fou pour tout ordre de chargement. */
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
