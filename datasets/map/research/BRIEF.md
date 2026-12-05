# Landmark research for the BARMM map (travel.betterbarmm.com/map)

The map shows real places drawn from geodata. For each landmark we need three things: its exact position, a short dated history, and (for buildings only) a shape description so it can be modelled.

## What exists already
- `~/Documents/GitHub/betterbarmm.ph/datasets/places/places.json` (`items[]`): 131 places with slug, name, area, municipality, summary, detail, sources, images (with captions; the image URLs can be downloaded and looked at with Read). Read your places here first. READ ONLY: change nothing in that repo.
- `~/Documents/GitHub/betterbarmm.ph/datasets/lgu/histories.json`, `datasets/travel/towns.json`: municipality histories with sources.

## Output: one JSON file at the path you are given, a list of
{
 "slug": "quirino-bridge",            // the places.json slug when the place is there, else a new kebab-case slug
 "name": "Quirino Bridge", "area": "cotabato-city", "municipality": "Cotabato City",
 "lat": 7.22734, "lon": 124.25508,    // the middle of the thing itself
 "precision": "exact" | "near" | "area",   // exact = on the building/summit; near = within ~300 m; area = only the barangay or larger is known
 "coordSource": "https://...",
 "line": "One sentence, at most 22 words: what it is.",
 "history": [ { "year": "1950", "text": "Plain sentence, at most 30 words.", "source": "https://..." } ],   // 2 to 6 entries, oldest first, only what the source says. "year" may be "1870s", "14th century", "2017"
 "conflicts": "where good sources disagree, say how; else empty",
 "photos": ["urls you looked at"],
 "model": null or "for buildings: footprint shape and size in metres, number of floors, main volumes and where they sit, which compass side the entrance faces and how you know, roof shape, colours as hex for walls/roof/trim, domes and minarets (count, position, rough height)"
}

## Rules
- Accuracy first. Every history entry needs a source page you actually opened and that states the fact, not a search snippet. If you cannot source a fact, leave it out. A place with one sourced entry is better than one with four guesses. If sources disagree on a date, choose the stronger one (law, government agency, heritage body, academic, newspaper, then Wikipedia, then blogs) and note it in `conflicts`.
- Wording: simple everyday words, neutral tone, figures as numbers. Say "municipality", never "town". Violent or disputed events: state the fact and the source, no adjectives, no names of private people.
- Positions: OpenStreetMap (Nominatim or the object's page), Wikidata, Wikipedia or a heritage register. Cross-check with a second source where you can. Never invent decimals.
- For requests to outside sites use a generic User-Agent and never any personal email or name. Nominatim: at most 1 request a second. If a site refuses automated fetches, leave it and use another source. WebSearch has a shared budget: prefer Wikipedia, Wikidata and OSM via curl, then search for what is missing.
- Save the JSON as you go (valid after each place), so nothing is lost. Final message: the file path, how many places, and what you could not settle. Nothing else.
