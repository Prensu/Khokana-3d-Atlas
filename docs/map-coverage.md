# Completing the village and preparing motorcycle routes

Open [Street review](https://www.khokana.live/?view=streets). Zoom in and move the divider across a block to check purple inferred footprints against satellite imagery. Teal marks sections with estimated clearance for one motorcycle in the model. White streets may be pedestrian paths, too narrow, unclassified or simply unreviewed. The colours provide no real-world traffic advice.

## Why this approach

[Yatra's credits](https://yatrakathmandu.com/credits.html) identify OSM, elevation and Google Open Buildings height data. Its private implementation is unverified. Kathmandu Flow [fits paving and footprints](https://github.com/devshashwat/kathmandu-flow/blob/HEAD/src/street/streetFit.ts) and [groups geometry into visible blocks](https://github.com/devshashwat/kathmandu-flow/blob/HEAD/src/street/blocks.ts). Khokana already batches houses into 105 m neighbourhoods. Here the priority is preserving surveyed outlines, the temple square and custom landmarks. A street that fails the clearance test is split at that point. No existing walls are moved to admit vehicles.

## First pass

- Keep the 930 supplied footprints. Overlay 84 candidates from Microsoft. They are roof estimates that may omit attached houses or include an old structure. Local IDs start at 8 trillion. Heights of one to three storeys are illustrative. No new religious structures are inferred.
- Require confidence of at least 0.90, compact shapes of 24–260 square metres, separation from buildings, streets and water, and exclusion zones around the centre and tour sites. Coverage is deliberately conservative.
- For 393 estimated buildings outside the central 85 m, choose a likely front by testing wall midpoints against nearby lanes. Discard approaches crossing other houses or meeting the wall at a shallow angle. Add street-facing trim and avoid placing a doorway on every wall. Door positions remain estimates.
- Retain the 71 original polylines and attach OSM way IDs, highway types and motor eligibility. Exclude footways, steps, pedestrian streets, tracks and paths. Defer conditional or one-way movement until directional routing exists. The review includes service roads at 3 m. Ambient traffic stays on roads at least 4 m wide.
- Sample the drawn centreline every 0.5 m or less. Check a 1.35 m radius for motorcycle review and 3.2 m for two-way ambient traffic, with extra exclusions around water and Rudrayani. Test buildings, poles, custom monuments and map limits. Keep sections over 5 m for review and over 30 m for ambient traffic. The current 4,647 m total across 47 review sections measures length, not connectivity.

## Remaining work in order

1. Survey the outer streets first, starting east near Kha Pukhu. Record road and building IDs, actual entrance sides, narrowest usable widths, gates, steps, surface, access restrictions and photos with permission. Validate purple outlines and document removals before expanding the footprint layer. Use local references for temples, shrines and falchas.
2. For each verified street, build continuous pavement edges, retaining walls and corner joins from measured widths. Check camera and wheel clearance through the complete turn. Use OSM shared nodes and level tags for routing, with separate walking and riding edges. Reject disconnected destinations.
3. Pilot the mill to Kha Pukhu, using approved stopping points away from the water. Test the route in both permitted directions, including dismounts, pedestrians, slopes and slower mobile frames. Add the ride controller once a complete section passes.
4. Extend towards Shikali in contiguous surveyed blocks. Expand the terrain, land texture, buildings, walk bounds and street graph together. Retain the current separate destination until the whole corridor is validated.

## Reproduction

The checked-in overlay allows `npm run data` to rebuild the site without network access. For source refresh, install Pillow and Shapely 2.x and run:

```sh
python scripts/coverage.py map.json buildings.csv.gz
npm run data
npm test
```

- [OSM map request](https://api.openstreetmap.org/api/0.6/map.json?bbox=85.2929,27.6312,85.3032,27.6404) © OpenStreetMap contributors, ODbL 1.0. A changed road sequence stops the import for manual review.
- [Microsoft Global ML Building Footprints](https://github.com/microsoft/GlobalMLBuildingFootprints), Nepal quadkey 123131223, February 2026 release, [CDLA Permissive 2.0](../public/CDLA-Permissive-2.0.txt). [Download the tile](https://minedbuildings.z5.web.core.windows.net/global-buildings/2026-02-03/global-buildings.geojsonl/RegionName=Nepal/quadkey=123131223/part-00064-4feead82-d499-422b-94cb-c036c212127a.c000.csv.gz). SHA-256 `d66348955976e79fc57ed7726e8910ac88088159528a8d5c921a6d6feb3bfcb2`.
