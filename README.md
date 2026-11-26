# Biathlon World Cup – Calendrier

Site statique qui affiche le calendrier de la Coupe du Monde de biathlon (saison 2026-2027) :

- les étapes et, dès que l'IBU les publie, les courses avec leur heure (dans le fuseau du visiteur) ;
- pour chaque course, l'ajout à l'agenda (Google Agenda ou fichier `.ics` pour Apple / Outlook) ;
- les liens vers la start list, le live et les résultats sur biathlonworld.com ;
- un flux `/calendar.ics` auquel on peut s'abonner (`webcal://…/calendar.ics`) pour recevoir automatiquement les nouvelles courses.

Interface en français et en anglais.

## Données

L'API IBU (`biathlonresults.com/modules/sportapi`) demande désormais une authentification. Les données viennent donc de la page publique <https://www.biathlonworld.com/calendar>, qui contient les étapes de la saison et les courses de l'étape en cours.

```bash
npm run fetch-calendar   # met à jour data/calendar.json
```

Le programme détaillé d'une étape n'est publié qu'à son approche : le script **cumule** les courses (celles déjà présentes dans `data/calendar.json` sont conservées). Le workflow `.github/workflows/deploy-pages.yml` l'exécute à chaque push sur `main` et chaque jour à 5 h UTC : il commite le fichier s'il a changé, puis publie le site sur GitHub Pages (<https://blamouche.github.io/biathlon/>).

Pour changer de saison : `npm run fetch-calendar -- 2728`, puis mettre à jour la valeur par défaut dans `scripts/fetch-calendar.mjs`.

## Développement

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # export statique dans out/
```

Next.js en `output: 'export'` : le site est entièrement statique. Sur GitHub Pages, le workflow fournit `PAGES_BASE_PATH=/biathlon` ; ailleurs (Vercel, local) le site est servi à la racine.
