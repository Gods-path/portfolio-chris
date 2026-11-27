/* ============================================================
   PORTFOLIO — Chris Dylan Kemdjeu
   main.js — JavaScript vanilla, zéro dépendance

   SOMMAIRE
     0. Utilitaires
     1. Bande de fuseaux horaires
     2. Pipeline dessiné à l'entrée de sa section
     3. Bascule FR / EN
     4. Lien de section actif
     5. Formulaire de contact
     6. Divers
   ============================================================ */

(function () {
  "use strict";

  var root = document.documentElement;
  var REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ==========================================================
     0. UTILITAIRES
     ========================================================== */
  function clamp(v, min, max) { return v < min ? min : v > max ? max : v; }
  function pct(hours) { return (hours / 24) * 100; }

  /* ==========================================================
     1. BANDE DE FUSEAUX HORAIRES

     Douala est en UTC+1 toute l'année : le Cameroun ne pratique
     pas l'heure d'été. Les décalages ci-dessous sont ceux de
     l'heure d'hiver pour l'Europe et les États-Unis.

     San Francisco (UTC−8) n'est pas listée : le recouvrement y
     est nul en horaires standards. L'afficher à « 0 h »
     reviendrait à s'auto-éliminer, et prétendre à un décalage
     serait un engagement que Chris n'a pas pris.
     ========================================================== */
  var DOUALA_OFFSET = 1;
  var WORK_START = 9;          // journée locale de référence
  var WORK_END = 18;

  /* Les lignes de la bande sont écrites dans le HTML (voir
     index.html) : les générer ici provoquait un décalage de mise
     en page au chargement, et la bande disparaissait sans JS.
     Il ne reste donc ici que le repère temps réel. */

  /* Repère « maintenant » : montre d'un coup d'œil si Chris est
     dans ses heures de travail au moment de la visite. */
  function placeNow() {
    var now = new Date();
    var utcHours = now.getUTCHours() + now.getUTCMinutes() / 60;

    var tracks = document.querySelectorAll(".row__track");
    Array.prototype.forEach.call(tracks, function (track) {
      var line = track.querySelector(".nowline");
      if (!line) {
        line = document.createElement("div");
        line.className = "nowline";
        track.appendChild(line);
      }
      line.style.left = pct(utcHours) + "%";
    });

    /* Heure à Douala, indépendante du fuseau du visiteur */
    var local = new Date(now.getTime() + DOUALA_OFFSET * 3600000);
    var label = document.getElementById("localNow");
    if (label) {
      label.textContent =
        String(local.getUTCHours()).padStart(2, "0") + ":" +
        String(local.getUTCMinutes()).padStart(2, "0");
    }
  }

  /* ==========================================================
     1 bis. DÉCOUPAGE DU NOM EN LETTRES
     Pour la séquence d'entrée. Le texte reste écrit en clair
     dans le HTML : sans JavaScript, le nom s'affiche normalement.
     ========================================================== */
  function splitName() {
    var lines = document.querySelectorAll("[data-split]");
    var index = 0;   // cascade continue d'une ligne à l'autre

    Array.prototype.forEach.call(lines, function (line) {
      var text = line.textContent.trim();
      var frag = document.createDocumentFragment();

      /* Array.from découpe correctement les caractères accentués */
      Array.from(text).forEach(function (ch) {
        var outer = document.createElement("span");
        outer.style.setProperty("--i", index++);

        if (ch === " ") {
          outer.className = "char char--space";
          outer.innerHTML = "&nbsp;";
          frag.appendChild(outer);
          return;
        }

        outer.className = "char";
        var inner = document.createElement("span");
        inner.className = "char__in";
        inner.textContent = ch;
        outer.appendChild(inner);
        frag.appendChild(outer);
      });

      line.textContent = "";
      line.appendChild(frag);
    });
  }

  /* ==========================================================
     2. PIPELINE
     Le tracé se dessine une fois, quand la section entre dans
     le viewport. Pas de calcul au démarrage : la mesure de la
     courbe est différée jusque-là.
     ========================================================== */
  function initPipeline() {
    var stage = document.getElementById("pipeStage");
    var trace = document.getElementById("pipeTrace");
    if (!stage || !trace) return;

    var nodes = stage.querySelectorAll(".node");
    var length = trace.getTotalLength();
    if (!length) return;

    trace.style.strokeDasharray = length;
    trace.style.strokeDashoffset = REDUCED ? 0 : length;

    if (REDUCED) {
      Array.prototype.forEach.call(nodes, function (n) { n.classList.add("is-on"); });
      return;
    }

    function draw() {
      trace.style.strokeDashoffset = 0;

      /* Chaque étape s'allume quand le tracé l'atteint. On
         échantillonne la courbe pour connaître la fraction où
         se situe chaque nœud — les nœuds ne sont pas
         équidistants le long d'une courbe. */
      var SAMPLES = 64;
      var DURATION = 1800;

      Array.prototype.forEach.call(nodes, function (node) {
        var cx = parseFloat(node.getAttribute("data-x"));
        var cy = parseFloat(node.getAttribute("data-y"));
        var best = 0;
        var bestDist = Infinity;

        for (var i = 0; i <= SAMPLES; i++) {
          var at = (i / SAMPLES) * length;
          var p = trace.getPointAtLength(at);
          var d = (p.x - cx) * (p.x - cx) + (p.y - cy) * (p.y - cy);
          if (d < bestDist) { bestDist = d; best = i / SAMPLES; }
        }

        setTimeout(function () { node.classList.add("is-on"); }, best * DURATION);
      });
    }

    if (!("IntersectionObserver" in window)) { draw(); return; }

    var io = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      draw();
    }, { rootMargin: "0px 0px -15% 0px" });

    io.observe(stage);
  }

  /* ==========================================================
     3. BASCULE FR / EN

     L'anglais est la version écrite dans le HTML : c'est la
     langue du public visé, celle que les moteurs indexent, et
     celle qui s'affiche sans JavaScript. Le français est une
     surcouche appliquée ici.
     ========================================================== */
  var FR = {
    "skip": "Aller au contenu",
    "role": "Ingénieur Cloud & DevOps",
    "status": "Ouvert aux missions en remote",
    "facts.based": "Basé à",
    "facts.email": "Email",
    "facts.phone": "Téléphone",
    "cv": "Télécharger le CV",
    "nav.work": "Ce que je fais tourner",
    "nav.experience": "Où je l'ai fait",
    "nav.stack": "Stack",
    "nav.shipping": "Comment je déploie",
    "nav.credentials": "Diplômes & certifications",

    "lede": "Je construis et j'exploite des infrastructures cloud. " +
            "Depuis 2019, pour des entreprises de Houston, au Texas — " +
            "<b>depuis Douala, au Cameroun</b>.",

    "band.title": "Heures de travail",
    "band.now": "Il est à Douala",
    "band.shared": "en commun",
    "band.note": "Douala vit en <b>UTC+1 toute l'année</b> — pas de " +
                 "changement d'heure. La même horloge que Berlin en " +
                 "hiver, une heure d'avance sur Londres.",

    "work.title": "Ce que je fais tourner",
    "work.lms": "Une plateforme de formation que je conçois et déploie : " +
                "diffusion des cours, authentification et gestion des " +
                "comptes, en production.",
    "work.valon": "Un hébergeur qui déployait à la main. J'ai cartographié " +
                  "leur processus, construit un pipeline GitLab CI déclenché " +
                  "à chaque push, et standardisé les livraisons pour qu'elles " +
                  "se répètent à l'identique d'un environnement à l'autre.",
    "work.robotics": "Un programme de code et de robotique que je pilote, " +
                     "déployé dans deux lycées : NAL Bilingual College (Bangé) " +
                     "et Lendi Secondary School.",
    "work.tag1": "Pédagogie",
    "work.tag2": "Robotique",

    "exp.title": "Où je l'ai fait",
    "exp.petrus": "Cloud, logiciel, conseil et formation technique. " +
                  "Je définis la stratégie et pilote la livraison, de " +
                  "l'ingénierie à l'exploitation.",
    "exp.jfn": "<b>Plus de 200 personnes formées</b> au cloud et au DevOps " +
               "depuis 2021 : labs pratiques, projets réels, et " +
               "accompagnement vers des métiers du cloud.",
    "exp.ekteck": "<b>Plus de 50 services en production.</b> Pipelines " +
                  "Jenkins, Docker, Kubernetes, Ansible et Terraform — en " +
                  "remote depuis Douala pour une équipe à Houston, tous les " +
                  "jours, pendant cinq ans.",
    "exp.del": "Plateformes LMS, gestion des accès, et l'infrastructure " +
               "derrière leurs programmes de formation.",

    "stack.title": "Stack",
    "stack.iac": "Infrastructure as code",
    "stack.containers": "Conteneurs & outils",

    "ship.title": "Comment je déploie",
    "ship.lede": "Le pipeline que je construis et automatise, de bout en bout.",

    "cred.title": "Diplômes & certifications",
    "cred.certs": "Certifications",
    "cred.edu": "Formation",
    "cred.degree": "Licence, Administration Réseaux & Systèmes",
    "cred.lang": "Langues",
    "cred.fr": "Français — langue maternelle",
    "cred.en": "Anglais — courant",
    "cred.intl": "International",
    "cred.wro": "Porter la candidature du Cameroun comme futur pays organisateur.",

    "contact.title": "Me contacter",
    "contact.lede": "Un poste, une mission, ou une formation pour votre équipe.",
    "form.name": "Votre nom",
    "form.email": "Votre email",
    "form.msg": "Message",
    "form.send": "Envoyer le message",

    "foot": "Codé à la main à Douala. Sans framework."
  };

  /* On mémorise l'anglais d'origine au premier passage, pour
     pouvoir revenir en arrière sans recharger la page. */
  var EN = {};
  var enCaptured = false;

  function captureEnglish() {
    if (enCaptured) return;
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      EN[el.getAttribute("data-i18n")] = el.textContent;
    });
    document.querySelectorAll("[data-i18n-html]").forEach(function (el) {
      EN[el.getAttribute("data-i18n-html")] = el.innerHTML;
    });
    enCaptured = true;
  }

  function applyLang(lang) {
    captureEnglish();
    var dict = lang === "fr" ? FR : EN;

    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var v = dict[el.getAttribute("data-i18n")];
      if (v !== undefined) el.textContent = v;
    });
    document.querySelectorAll("[data-i18n-html]").forEach(function (el) {
      var v = dict[el.getAttribute("data-i18n-html")];
      if (v !== undefined) el.innerHTML = v;
    });

    root.lang = lang;

    document.querySelectorAll(".lang__btn").forEach(function (btn) {
      var on = btn.getAttribute("data-lang") === lang;
      btn.classList.toggle("is-on", on);
      btn.setAttribute("aria-pressed", String(on));
    });

    try { localStorage.setItem("lang", lang); } catch (e) { /* mode privé */ }
  }

  function initLang() {
    var saved = null;
    try { saved = localStorage.getItem("lang"); } catch (e) { /* ignoré */ }

    /* Pas de préférence enregistrée : on suit la langue du
       navigateur, sans jamais quitter l'anglais par défaut. */
    if (!saved && (navigator.language || "").toLowerCase().indexOf("fr") === 0) {
      saved = "fr";
    }
    if (saved === "fr") applyLang("fr");

    document.querySelectorAll(".lang__btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyLang(btn.getAttribute("data-lang"));
      });
    });
  }

  /* ==========================================================
     4. LIEN DE SECTION ACTIF
     On retient la DERNIÈRE section dont le haut est passé la
     ligne de lecture : prendre la première visible désignerait
     la précédente, les sections étant plus hautes que l'écran.
     ========================================================== */
  function initActiveNav() {
    var links = document.querySelectorAll(".rail__nav a");
    if (!links.length) return;

    var entries = [];
    Array.prototype.forEach.call(links, function (link) {
      var id = (link.getAttribute("href") || "").replace("#", "");
      var section = id && document.getElementById(id);
      if (section) entries.push({ id: id, link: link, section: section });
    });
    if (!entries.length) return;

    var current = null;
    var ticking = false;

    function update() {
      ticking = false;
      var line = 140;
      var found = null;

      for (var i = 0; i < entries.length; i++) {
        if (entries[i].section.getBoundingClientRect().top <= line) {
          found = entries[i].id;
        }
      }
      if (window.innerHeight + window.scrollY >= root.scrollHeight - 4) {
        found = entries[entries.length - 1].id;
      }
      if (found === current) return;
      current = found;

      entries.forEach(function (e) {
        if (e.id === current) e.link.setAttribute("aria-current", "true");
        else e.link.removeAttribute("aria-current");
      });
    }

    window.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    }, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    update();
  }

  /* ==========================================================
     5. FORMULAIRE DE CONTACT
     Le site est statique : après validation, on passe la main
     au client mail avec le message pré-rempli.
     ========================================================== */
  var MSG = {
    en: {
      name: "Enter your name.", short: "That name looks too short.",
      email: "Enter your email.", bad: "That email doesn't look valid.",
      msg: "Write your message.", brief: "Your message is a little short.",
      fix: "Fix the highlighted fields before sending.",
      open: "Opening your email client…",
      fallback: "If nothing opened, write to "
    },
    fr: {
      name: "Indiquez votre nom.", short: "Ce nom semble trop court.",
      email: "Indiquez votre email.", bad: "Cet email ne semble pas valide.",
      msg: "Écrivez votre message.", brief: "Votre message est un peu court.",
      fix: "Corrigez les champs signalés avant d'envoyer.",
      open: "Ouverture de votre messagerie…",
      fallback: "Si rien ne s'est ouvert, écrivez à "
    }
  };

  function initForm() {
    var form = document.getElementById("contactForm");
    var note = document.getElementById("formNote");
    if (!form || !note) return;

    var ADDRESS = "chrisdylankemdjeu@gmail.com";
    var t = function () { return MSG[root.lang === "fr" ? "fr" : "en"]; };

    var fields = [
      {
        input: document.getElementById("name"),
        err: document.getElementById("nameErr"),
        check: function (v) {
          if (!v) return t().name;
          if (v.length < 2) return t().short;
          return "";
        }
      },
      {
        input: document.getElementById("email"),
        err: document.getElementById("emailErr"),
        check: function (v) {
          if (!v) return t().email;
          /* Volontairement permissif : on ne bloque que les
             fautes évidentes, la vraie validation d'un email
             se fait en lui écrivant. */
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return t().bad;
          return "";
        }
      },
      {
        input: document.getElementById("message"),
        err: document.getElementById("msgErr"),
        check: function (v) {
          if (!v) return t().msg;
          if (v.length < 10) return t().brief;
          return "";
        }
      }
    ].filter(function (f) { return f.input && f.err; });

    if (!fields.length) return;

    function validate(f) {
      var m = f.check(f.input.value.trim());
      f.err.textContent = m;
      f.input.setAttribute("aria-invalid", m ? "true" : "false");
      return !m;
    }

    /* On ne revalide en direct qu'après une première erreur,
       pour ne pas harceler pendant la saisie initiale. */
    fields.forEach(function (f) {
      f.input.addEventListener("blur", function () {
        if (f.input.getAttribute("aria-invalid") !== null) validate(f);
      });
      f.input.addEventListener("input", function () {
        if (f.input.getAttribute("aria-invalid") === "true") validate(f);
      });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();

      var firstBad = null;
      fields.forEach(function (f) {
        if (!validate(f) && !firstBad) firstBad = f.input;
      });

      if (firstBad) {
        note.textContent = t().fix;
        note.classList.add("form__note--err");
        firstBad.focus();
        return;
      }

      note.classList.remove("form__note--err");

      var name = fields[0].input.value.trim();
      var email = fields[1].input.value.trim();
      var body = fields[2].input.value.trim();

      note.textContent = t().open;
      window.location.href = "mailto:" + ADDRESS +
        "?subject=" + encodeURIComponent("Portfolio — " + name) +
        "&body=" + encodeURIComponent(body + "\n\n—\n" + name + "\n" + email);

      setTimeout(function () {
        note.textContent = t().fallback + ADDRESS;
      }, 2500);
    });
  }

  /* ==========================================================
     6. DIVERS
     ========================================================== */
  function initMisc() {
    var y = document.getElementById("year");
    if (y) y.textContent = String(new Date().getFullYear());
  }

  /* ==========================================================
     AMORÇAGE
     ========================================================== */
  function boot() {
    initMisc();
    splitName();
    placeNow();
    setInterval(placeNow, 30000);

    initLang();
    initActiveNav();
    initPipeline();
    initForm();

    /* Deux frames avant de lancer l'unique séquence d'entrée :
       sans ce délai, la transition partirait de son état final. */
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        document.body.classList.add("is-ready");
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
