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

## Foto's

De foto's in `img/` komen van Unsplash (Unsplash-licentie). Per foto staan de fotograaf, de link en de plek in `data/fotos.json`; de site toont die bij elke foto en als lijst op de pagina Over. `img/<naam>.jpg` is 1800×960 voor koppen, `img/<naam>-k.jpg` 760×500 voor kaarten.

## GPX en hoogteprofielen

`python3 tools/gpx.py` haalt per verbinding uit `data/routes.json` een route op bij BRouter (profiel hiking-mountain) en maakt `gpx/<tocht>.gpx`, `gpx/etappes/<van>-<naar>.gpx` en `data/profielen.json`. De ruwe BRouter-antwoorden staan in `tools/brouter/`, zodat een tweede run niets opnieuw ophaalt. Een routeplanner kiest niet altijd het gangbare pad: controleer nieuwe etappes op een wandelkaart.

## Beschrijvingen

`data/verhalen.json` bevat per tocht een inleiding, praktische informatie, extra foto's en bronnen, en per etappe (`van-naar`, in looprichting) een beschrijving. Alles is uit online bronnen samengesteld en nog niet zelf gelopen.

## Standplaatstochten

Een tocht met `"type": "standplaats"` in `data/tochten.json` heeft één hut (`s`), losse punten onderweg (`punten`) en een lijst `dagtochten`. Elke dag heeft een route `r` over hut-id's, punt-id's of losse coördinaten `[lat, lon]`. `tools/gpx.py` haalt per dag een route op bij BRouter en schrijft `gpx/dagtochten/<id>.gpx`, `data/dagtochten.json` (afstand, stijgen, dalen, lijn voor de schets) en het profiel `dt-<id>` in `data/profielen.json`. De dagteksten staan in `data/verhalen.json` onder `etappes` met sleutel `dt-<id>`.

## Bronnen per hut

Elke hut in `data/hutten.json` heeft een lijst `b` met bronnen over glutenvrij: `s` soort (Website van de hut, Overzicht van AIC-hutten, Blog of reisgids, Toeristische informatie, Alpenvereniging, Coeliakievereniging (AIC), Boekingssysteem, Ervaringen van gebruikers, Eigen ervaring, Antwoord van de hut per e-mail), `u` link (optioneel), `w` wat er staat, `d` datum waarop het is nagekeken. De hutpagina toont ze onder "Waar komt dit vandaan?". Voeg een antwoord van een hut toe als nieuwe bron, met datum, en pas daarna zo nodig het niveau `z` aan.

## Met kinderen

Elke tocht in `data/tochten.json` heeft `kind`: `niv` (kinderen, oudere, niet, uitzoeken), `v` leeftijd vanaf, `k` label, `r` lijst met redenen, en de criteria `dag` (langste dag in uren, DIN-looptijd), `t` (zwaarste stuk op de SAC T-schaal), `kabels` (kabels of ladders op de hoofdroute) en `inkorten` (uitweg of kortere variant, of null). Het is een inschatting uit looptijden, hoogtemeters en routebeschrijvingen, niet zelf gelopen.
