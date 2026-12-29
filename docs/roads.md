# Valley Ride

From the home tour card, choose **Ride the valley**. The separate `/ride/` page starts at the Khokana Bus Park approach. Choose a destination, hold W or ↑ to accelerate and use A/D or ←/→ to steer. S or ↓ brakes then reverses. Space stops the motorcycle. R returns to the start. On a phone hold Gas with one thumb and steer with the other. Selecting another destination stops the motorcycle in place and recalculates directions. The green line on the heading-up map and gold arrows show the suggested route.

Manual steering is the default. **Steer assist** helps follow bends while you hold Gas. Steering input overrides it. Near the stop, slow down to see the arrival message. Pick Khokana Bus Park to come back or Exit to return to the atlas. This prototype has no ambient road users, live traffic, or player accounts.

## Coverage and provenance

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The derived regional database is available in [region.json](../public/roads/region.json) under ODbL 1.0. The ride uses the existing atlas terrain grid and [rider](residents.md).

| Target | OSM reference | Distance from start | Approximate gap to mapped point |
| --- | --- | ---: | ---: |
| Khokana Bus Park | [4796457021](https://www.openstreetmap.org/node/4796457021) | 0 | 5 m |
| Khokana Dobato | [3568824293](https://www.openstreetmap.org/node/3568824293) | 656 m | 9 m |
| DishHome | [5171499026](https://www.openstreetmap.org/node/5171499026) | 804 m | 22 m |
| Bungamati | [3155824509](https://www.openstreetmap.org/node/3155824509) | 1,521 m | 19 m |
| Radio Nepal Tower | [1459806145](https://www.openstreetmap.org/node/1459806145) | 2,016 m | 85 m |
| Bhaisepati | [3432933474](https://www.openstreetmap.org/node/3432933474) | 3,262 m | 5 m |

The snapshot includes 205 connected segments totalling 5.44 km, 1,419 nearby outlines and four water polygons. The generator selects two-way approaches, favours major roads and excludes several restricted access tags. OSM endpoints link segments. Road widths, heights without levels, facades, trees, wires, the tower model and distant hills are illustrative. Elevation changes are scaled down. The road graph omits side streets. It does not verify real access, entrances, traffic regulations, speed limits or safety. Use this for play only.

## Rendering the ride

The map provides the street network, building footprints and pond boundaries. The renderer infers street-facing walls from the nearest road. `fronts.ts` builds a shared texture atlas for windows, doors, plaster, brick and shutters, then adds balcony railings, awnings and rooftop tanks. The finishes and shop locations are generated for visual variety. They are not surveyed properties.

`paving.ts` maps a seeded asphalt texture in world coordinates so adjoining road strips and junctions share a continuous pattern. The road mesh in `scene.ts` includes curbs, drains, edge wear and repairs. The minimap uses the same footprint and water rings as the ride. These visual layers do not change routing or building collisions.

For comparison, Kathmandu Flow documents its [OSM feature extraction](https://github.com/devshashwat/kathmandu-flow/blob/73548e0/docs/MAP_DETAILS.md) separately from [facades](https://github.com/devshashwat/kathmandu-flow/blob/73548e0/src/street/facades.ts) and [street shading](https://github.com/devshashwat/kathmandu-flow/blob/73548e0/src/street/finish.ts).

## Development plan

1. Keep atlas rendering, simulation and regional navigation independent. The app in `src/app` links to the second Vite entry under `ride/`. Both reuse `src/engine`, `src/world` and resident assets. The regional database is fetched only on the ride page.
2. Keep route calculations in `src/ride/network.ts`, player movement in `motion.ts`, presentation in `scene.ts` and `scenery.ts`, and input plus the HUD in `main.ts`. Test all destinations in both directions.
3. For future expansion, verify public approach coordinates for Wonderland KTM and Bhaisepati Mantri Quarter before adding stops. Check physical clearance, local road rules and landmark references before expanding the playable corridor.

## Rebuild and test

Run `npm run dev` and open `/ride/`. Run `npm run build` to build both entries, then `node tests/region.mjs` and `node tests/ride.mjs`. The second test uses Chromium. For a local ride-only HTML export, run `python3 scripts/ride_standalone.py ValleyRide.html`. The original atlas standalone export stays independent.

The checked-in JSON needs no GIS dependencies at runtime. To regenerate, use Python 3.12, NetworkX 3.7 and Shapely 2.2.0. Supply the six XML map extracts from the [OSM API](https://wiki.openstreetmap.org/wiki/API_v0.6#Retrieving_map_data_by_bounding_box:_GET_/api/0.6/map) for adjacent longitude bounds 85.294, 85.309, 85.324 and latitude bounds 27.615, 27.633, 27.647, 27.663. Name each file WEST-SOUTH.xml and run `python3 scripts/region.py path/to/extracts`. Refreshes may change the graph. Inspect the stop offsets and run the route tests before accepting changes.
