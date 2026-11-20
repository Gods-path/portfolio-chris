# Portfolio — Chris Dylan Kemdjeu

Portfolio one-page de **Chris Dylan Kemdjeu**, Cloud Engineer / DevOps Engineer
et formateur cloud, basé à Douala, Cameroun. Fondateur de Petrus Cloud.

Site sombre haut de gamme, construit **sans aucun framework ni librairie
externe** : HTML5 sémantique, CSS3 et JavaScript vanilla uniquement.
Pas de GSAP, pas de jQuery, pas de bundler — tout le motion design est
écrit à la main.

---

## Aperçu technique

### Contraintes tenues

| Contrainte | Mise en œuvre |
|---|---|
| Zéro dépendance runtime | Aucun `<script>` externe. Seules ressources distantes : les polices Google Fonts. |
| 60 fps | **Seuls `transform` et `opacity` sont animés.** Aucune animation sur `width`, `height`, `top` ou `left`. |
| Une seule boucle d'animation | Curseur, parallaxe, marquee et tilt partagent un unique `requestAnimationFrame`. |
| Accessibilité | Contrastes AA vérifiés, focus visibles, navigation clavier, `aria-*` sur chaque section. |
| `prefers-reduced-motion` | Toutes les animations non essentielles sont neutralisées ; aucun contenu n'est masqué. |
| Dégradation sans JS | Le préloader reste masqué, les compteurs affichent leur valeur finale, tout le contenu est visible. |

### Motion design

- **Préloader** — compteur 0→100 indexé sur le vrai chargement de la page, barre en `scaleX`, puis rideau qui se lève.
- **Hero** — nom révélé lettre par lettre (masque + `translateY`), halo dégradé en dérive lente, parallaxe de la silhouette à la souris.
- **Curseur personnalisé** — point rapide + anneau en suivi retardé (lerp), qui grossit sur les éléments interactifs.
- **Scroll reveal** — `IntersectionObserver`, avec cascade sur les enfants des conteneurs `[data-stagger]`.
- **Pipeline CI/CD** — SVG dont le tracé se dessine au scroll (`stroke-dasharray`), avec un paquet qui circule et chaque étape qui s'illumine à son tour. Les seuils d'allumage sont calculés en échantillonnant la courbe avec `getPointAtLength()`, et non répartis uniformément.
- **Cartes projets** — tilt 3D suivant la souris, avec reflet lumineux. L'apparition et la rotation sont portées par deux calques distincts pour que les deux `transform` ne s'écrasent pas.
- **Timeline** — rail dégradé qui se remplit en `scaleY` au fil du scroll.
- **Marquee** — piloté en JS plutôt qu'en `@keyframes`, afin de ralentir progressivement au survol au lieu de couper net.

---

## Structure

```
.
├── index.html              # Page unique, HTML sémantique
├── css/
│   ├── style.css           # Variables, reset, typographie, grille, sections
│   └── animations.css      # Keyframes et états d'animation
├── js/
│   └── main.js             # Tout le comportement, en vanilla JS
├── assets/
│   ├── icons/              # 14 logos technos (Simple Icons, CC0)
│   ├── images/
│   └── fonts/
└── scripts/
    ├── build-sprite.mjs    # Génère le sprite SVG inline depuis assets/icons/
    └── detourage.py        # Détourage de la photo du hero
```

---

## Lancer le site en local

Le site a besoin d'un serveur HTTP : ouvrir `index.html` via `file://` casse
le chargement du sprite SVG et des polices.

```bash
python -m http.server 5500
# puis ouvrir http://127.0.0.1:5500
```

---

## Scripts

### `scripts/build-sprite.mjs`

Les logos technos sont intégrés en **sprite SVG inline** (`<symbol>` + `<use>`)
plutôt qu'en balises `<img>`, afin de pouvoir les colorer en CSS. Chaque logo
est rendu par deux `<use>` superposés : une couche grise au repos et une couche
dégradée dont l'`opacity` passe de 0 à 1 au survol.

Le script lit `assets/icons/*.svg`, construit le sprite et l'injecte dans
`index.html` entre les marqueurs `<!-- ICONS:START -->` et `<!-- ICONS:END -->`.
Il est idempotent et relançable :

```bash
node scripts/build-sprite.mjs
```

Pour ajouter un logo : télécharger le SVG depuis
[Simple Icons](https://simpleicons.org) dans `assets/icons/`, ajouter son nom
au tableau `ICONS` du script, puis relancer.

### `scripts/detourage.py`

Détourage de la photo du hero avec le modèle `u2net_human_seg`, suivi d'un
durcissement du canal alpha. **Seul le canal alpha est modifié** — aucun pixel
de couleur de la photo n'est retouché.

```bash
pip install rembg onnxruntime pillow numpy
python scripts/detourage.py source.jpg assets/images/chris-cutout.png
```

---

## Crédits

- Logos technologies — [Simple Icons](https://simpleicons.org), licence CC0
- Polices — [Space Grotesk](https://fonts.google.com/specimen/Space+Grotesk) et [Inter](https://fonts.google.com/specimen/Inter)

---

## Contact

**Chris Dylan Kemdjeu** — Douala, Cameroun
chrisdylankemdjeu@gmail.com
