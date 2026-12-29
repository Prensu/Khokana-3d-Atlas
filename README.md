# Khokana Village Atlas

Explore the historic centre of **Khokana, Lalitpur, Nepal** in a WebGL 2 browser. The atlas covers Shikali and a 1 km square centred on 27.63578° N, 85.29810° E.

![The temple, mustard oil workshop and Dey Pukhu](docs/overview.jpg)

[Street review](https://www.khokana.live/?view=streets) · [Map coverage, data credits and motorcycle access plan](docs/map-coverage.md)

## Ubuntu quick start

The ZIP includes a complete viewer. On Ubuntu 22.04 or newer, install Python 3 and unzip if needed. Run the following from the folder containing the downloaded ZIP.

```bash
sudo apt update
sudo apt install -y python3 unzip
unzip Khokana-Atlas.zip
cd khokana
python3 -m http.server 4198 --bind 127.0.0.1
```

Visit [the local atlas](http://127.0.0.1:4198/Khokana-Atlas.html) in recent Chrome, Chromium or Firefox with WebGL 2 and hardware acceleration enabled. Stop the server with Ctrl+C.

If you downloaded only **Khokana-Atlas.html**, run the same server command from the directory containing that file. The 3D scene and tours work without internet access. Satellite comparison requests Esri imagery over the internet. The viewer also contains links to external sources.

## Village residents

[Meet the neighbours](https://khokana.live/?view=residents) · [Character credits, animation and build instructions](docs/residents.md)

## Around Rudrayanee Temple

[Thalachhi Marg](https://www.khokana.live/?view=lane) · [Pond junction](https://www.khokana.live/?view=corner) · [Dey Pukhu bank](https://www.khokana.live/?view=pond) · [Before and after](docs/streets.md)

The street views are interpretive. The project uses the supplied OSM footprints, original geometry and procedural textures. No Google photographs, tiles or extracted textures are distributed.

## Controls

| Tool | How to use it |
| --- | --- |
| 3D View | Drag to orbit, scroll to zoom and right-drag to pan. On touch screens, pinch to zoom and use two fingers to pan. |
| Walk | Drag to look around. Use WASD or the on-screen arrows. Left and right arrow keys turn. Hold either Shift key to run or press Space to jump. On touch devices, toggle Run and tap Jump. Esc returns to 3D. Select a tour stop before entering Walk to begin there. |
| Guided tour | Choose **Start tour** for all eight stops or **8 stops** for the shorter **Temple to oil fields** and **Ponds and spouts** routes. Select a map label to go straight to a stop. |
| Time and weather | Select the time at top right. Use the slider or play the cycle. Select clear, rain or fog. |
| Street views | Open the stops menu for Rudrayani entrance, Rudrayani gajur, [Across the square](https://www.khokana.live/?view=square), [Rudrayani chaitya](https://www.khokana.live/?view=chaitya), Thalachhi Marg, Pond junction, Dey Pukhu bank or Neighbours in the square. Enter Walk to explore from there. Retired view links open the overview. |
| Satellite | Drag the divider horizontally. Both sides share a north-up Web Mercator view. Drag the map to move it and use the wheel or + and − to zoom. |
| Right toolbar | Face north, zoom, reset, hide labels or start automatic orbit. The small map indicates the view centre, heading and direction to Shikali. |
| Information | Open the information icon beside Khokana for sources, controls and the original processed map data download. |

## Ubuntu development setup

Use Python 3.10 or newer and Node.js 22.12+ or 24 LTS with npm. Ubuntu's packaged Node version may be older. Install [Node.js LTS](https://nodejs.org/en/download) first if necessary. If you already use nvm, run `nvm install 24` and `nvm use 24`.

From the extracted project directory, run the following.

```bash
sudo apt install -y python3-venv
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r requirements.txt
node --version
npm ci
npm run data
npm run dev -- --host 127.0.0.1
```

Open the URL printed by Vite, normally [localhost on port 5173](http://127.0.0.1:5173). The prepared map and terrain are included, so regeneration is optional. Activate the Python environment in each new terminal before running the data or test commands.

### Production and verification

```bash
npm run build
npm run preview -- --host 127.0.0.1
```

Stop preview with Ctrl+C. To create a portable single HTML viewer, run `npm run standalone`. To deploy a normal web build, serve the contents of the generated dist directory at the site root.

```bash
npx playwright install --with-deps chromium
npm test
TEST_IMAGERY=1 node tests/smoke.mjs
npm run standalone
node tests/standalone.mjs
```

The default suite builds the application, checks the original snapshot and the supplementary coverage layer, checks elevation and landmark coordinates, and exercises the viewer with the satellite network deliberately unavailable. The imagery test requires internet access. The standalone check serves only the HTML and verifies that 3D and Walk make no other requests. Set `CHROMIUM_PATH` to select a compatible browser executable if needed. Set `SCREENSHOTS=docs` for captures.

## Geography and interpretation

The Python build extracts the JSON embedded in the supplied [Khokana.html](source/Khokana.html) and keeps the accompanying [village.py](source/village.py) unchanged. The original processor is also used for optional local OSM API map JSON imports through `python3 scripts/prepare.py --osm /path/to/map.json`. Use the same Khokana bounds for imports. Run `npm run data` to restore the snapshot with the coverage layer. The snapshot tests intentionally flag any change.

| Layer | Basis and limitations |
| --- | --- |
| Buildings | All 930 original footprints and way IDs plus 84 inferred outlines from Microsoft. The original file estimates 913 heights and derives 17 from floor counts. Only 17 roof shapes are tagged. Newar-style treatments and roof forms for untagged buildings are procedural. Complex footprints may use flat caps. |
| Streets and water | All 71 road/path records, 18 area records and four landmark records remain in the data. Widths, stone paving, pond edging, water levels, trees and street furniture are reconstructed. Pond labels use the interiors of the mapped polygons. |
| Rudrayani Temple | The shrine is centred on OSM node 4344434602. The three roofs, projecting lattice gallery, carved entrance and five-part crown follow the supplied photographs. See the [entrance](https://khokana.live/?view=rudrayani-entrance) and [gajur](https://khokana.live/?view=rudrayani-gajur). Proportions, orientation and relief details are visual estimates. |
| Gallery and shelter | The timber gallery uses the site of way 359250126. Two open brick shelters face the lane, one at the former workshop exhibit and one in front of Dey Pukhu. Their placement and the chaitya details interpret local feedback and the supplied street views. Walk uses the modelled extents. The OSM comparison layer remains unchanged. |
| Museum and Shikali | The museum is a pre-earthquake interpretation about 50 m north of the temple. Shikali is a separate 150 m exploration area northwest of the village. Use the tour to travel between them. See [site references](docs/stories.md). |
| Mills and agriculture | One timber press exhibit west of the square illustrates mustard oil production. Its location is inferred. The field stop lies in a mapped farmland polygon. Crop colours, planting patterns and property boundaries outside mapped plots are illustrative. |
| Terrain | The included Terrarium tile supplies elevation at approximately 34 m spacing. Heights are interpolated, relative to the centre and levelled near the main square and ponds. The approaches to the square have an estimated shallow grade that blends into the DEM. The distant skyline is artistic. |
| Activity | Fictional residents use scripted conversations, seated loops and clearance-checked walks. Motor traffic follows OSM polylines. Junctions and small props have simplified collision handling. Walk blocks buildings, ponds and the temple core, with no indoor navigation. Time, lighting and weather are simulated. |
| Satellite | The divider compares the combined plan geometry with imagery, with no 3D perspective on either side. Imagery acquisition dates may vary and positional discrepancies can occur. The imagery is fetched on demand and excluded from the archive. |

![Street view of the projected lattice and tiered roofs](docs/walk.jpg)

## Project layout

- [Valley Ride](docs/roads.md) runs as a separate game at `/ride/`. The atlas and the game share geometry, terrain and resident models.

- [Street façades](src/world/frontages.ts) assigns estimated floor counts, materials and frontage edges to local way IDs. The edge indices refer to the current ring order. Check these after a fresh OSM import.
- [Paving generator](scripts/paving.py) draws the 72 m central surface, with road wear, apron stones and contact shade. Run `python3 scripts/paving.py` after changing street geometry or building placement. The two WebP textures are checked in. Adjust the shelter and shrine masks with changes to [the layout](src/world/layout.ts).
- [Tree geometry](src/world/trees.ts) batches two variants and three detail levels. Narrow screens use the smaller apron texture, shorter detail ranges, a smaller shadow map and a lower pixel ratio under load.
- [Python preprocessing](scripts/prepare.py) extracts local metre coordinates, decodes terrain and draws the seeded ground texture. The local convention is east and north. Three.js uses east for X, height for Y and south for Z.
- [React interface](src/app/main.tsx) contains controls and routes. [Tour data](src/world/data.ts) contains interpretive text, viewpoints and terrain sampling.
- [Scene engine](src/engine/engine.ts) manages lighting, cameras, walking and map labels.
- [Buildings](src/engine/mesh.ts), [textures](src/engine/materials.ts), [landmarks](src/landmarks/heritage.ts), [terrain](src/world/land.ts) and [moving actors](src/simulation/life.ts) build the scene.
- [Satellite comparison](src/app/Satellite.tsx) projects both layers in the same coordinate system.
- [Single-file exporter](scripts/standalone.py) embeds the production code, data, graphics, fonts and dependency notices.

## Credits and references

- Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The processed database is included as [village.json](public/village.json).
- [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) via [Tilezen](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). Global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey. [Source elevation tile](https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/3018/1720.png).
- [World Imagery](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer) © Esri, Maxar, Earthstar Geographics and the GIS User Community. Review the provider's terms before public deployment.
- [Khokana local history and traditions](https://en.wikipedia.org/wiki/Khokana) and [Rudrayani Temple photograph](https://commons.wikimedia.org/wiki/File:Khokana-Rudrayani-Tempel-06-2014-gje.jpg). The photograph is a modelling reference. The scene uses original procedural geometry and textures.
- Visual reference supplied for the project, [Naksa · Patan](https://naksa.therashverse.com/patan). The atlas uses its own graphics.

## Listen to Khokana

[Festival introduction](https://khokana.live/?story=temple) · [Dey Pukhu](https://khokana.live/?story=pond) · [Seed to oil](https://khokana.live/?story=oil) · [Bijuli Ghar](https://khokana.live/?story=light) · [Shikali](https://khokana.live/?story=shikali)

Near the mill, turn on **Sound** for the simulated oil press and its caption. Tap a name in the mill or electricity story to hear a short summary and read along. The AI narrator works independently of the Sound switch. [Sources, fieldwork and testing](docs/stories.md)
