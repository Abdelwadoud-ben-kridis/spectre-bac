# Spectre

848 exercices complets avec leurs corrigés (maths, physique, chimie, SVT) :

- 468 exercices du bac tunisien (Sciences expérimentales), de 2008 à 2026
- 380 exercices du concours de réorientation (réo), de 2005 à 2026. Sujets des universités, documents via tariqi.tn. 243 corrigés officiels, 137 corrigés de maths rédigés, non officiels

Pour l'ouvrir : télécharger le dossier, puis double-cliquer sur `index.html`. Aucune connexion n'est nécessaire, sauf pour utiliser un compte.

- `index.html`, `style.css` : la page
- `home.js` : l'accueil (carte des exercices)
- `app.js` : la page exercice
- `niveaux.js` : difficulté estimée de chaque exercice, en % (rang dans la matière, pas une donnée officielle) ; pour la réo, dans `data/reo.js`
- `compte.js`, `config.js` : comptes facultatifs (Firebase, Google ou e-mail), pour retrouver sa progression sur tous ses appareils
- `comptes/firestore.rules` : règles d'accès, chacun ne voit que sa progression
- `data/` : énoncés, corrigés, figures. Les fichiers de la réo (`reo.js`, `qR…`, `cR…`, `R…`) sont chargés à la demande
- `katex/`, `fonts/` : formules et polices
