# Glutenvrije huttentochten

Nederlandstalige gids voor huttentochten in de Alpen als je glutenvrij moet eten. Vrijwilligersproject, zonder advertenties.

## Opbouw

- `index.html` en `app.js`: de hele site, zonder buildstap. Navigatie via `#start`, `#tochten`, `#tocht-<id>`, `#kaart`, `#hut-<id>`, `#voorbereiding`, `#ervaringen`, `#over`.
- `data/hutten.json`: alle hutten met zekerheidsniveau (A, B, E, C, X), bron en coördinaten.
- `data/routes.json`: looptrajecten tussen hutten: `[van, naar, meters, meters stijgen, T3]`, berekend met BRouter.
- `data/tochten.json`: de uitgewerkte tochten.
- `data/base.json`: kaartondergrond, gemaakt met `tools/base.py` uit Natural Earth.

## Lokaal bekijken

```
python3 -m http.server
```

Open daarna http://localhost:8000.
