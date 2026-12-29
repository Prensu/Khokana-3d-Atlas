# Listening to Khokana

Near the mill, choose **Sound** to hear the simulated oil press with captions. Web Audio adjusts its volume with distance from the mill, using your position in Walk or the orbit target in 3D. Leaving the area or switching to Satellite turns it off.

Tap a name to play or pause the story, or use the audio controls to skip back. The text stays visible during playback. Each MP3 uses Molly, an ElevenLabs AI narrator, with [Eleven v4](https://elevenlabs.io/docs/overview/models). The atlas hosts these files directly. Ambient sounds fade down while the narrator speaks. These summaries paraphrase published interviews in the third person. No speaker was recorded or impersonated for the atlas.

## Evidence for the tour

The tour text supplied for this revision describes the fallen roofs at Dey Pukhu as local legend. The Rajkulo account describes the pond network generally. A direct connection to Kha Pukhu has not been verified. The mill site is estimated.

- [UNESCO record 844](https://whc.unesco.org/en/tentativelists/844/) gives the submission date of 23 May 1996 and connects the vernacular settlement, drainage and chowks to mustard oil production. Tentative listing is a proposal stage.
- [Village account of Sikhali Jatra](https://en.wikipedia.org/wiki/Khokana#Sikhali_Jatra) and [a captioned record of masked dance in Khokana](https://commons.wikimedia.org/wiki/File:Shikali_masked_dancer.jpg) support the brief festival introduction. Spellings vary. No festival imagery or music is included.
- [Onlinekhabar, 24 February 2020](https://english.onlinekhabar.com/khokana-hasnt-stopped-producing-mustard-oil-but-the-mode-of-production-has-changed.html) records Bhim Lal Maharjan's recollection of taking a kharpan to Patan and describes hand presses and changes in seed sourcing.
- [Onlinekhabar, 29 January 2017](https://english.onlinekhabar.com/khokana-oil-capital-kathmandu.html) describes the wood-fired roaster, paired beams, wheel and peena at Gabu Jyaasha and reports Kanchha Maharjan's observations about oil quality.
- [Onlinekhabar, 10 August 2021](https://english.onlinekhabar.com/bijuli-ghar-the-story-of-nepals-first-house-with-electricity.html) reports that Bijuli Ghar was the first house in Nepal to get electricity, before the Pharping plant was inaugurated on 22 May 1911. The tour text follows this article.
- [Mechanical expeller](https://commons.wikimedia.org/wiki/File:Khokana-60-Oelmuehle-2014-gje.jpg) and [work area](https://commons.wikimedia.org/wiki/File:Khokana-62-Oelmuehle-2014-gje.jpg) in 2014. These are visual references only. The equipment arrangement, dimensions and workshop site are illustrative. The combined model does not identify a particular operating mill.

## Fieldwork still needed

1. Ask the mill cooperative which building and equipment may be shown. Record the entrance coordinates, footprint, beam lengths, work heights, wheel diameter, hearth and oil collection point. Confirm the local sequence with an operator, then update the site in src/world/layout.ts, model in src/landmarks/heritage.ts and camera targets in src/engine/engine.ts together.
2. Seek a review by Shikali Jatra custodians before modelling routes, masks, ritual music or timings. Ask which parts may be mapped or replayed publicly and who should review the final version. Public photographs cannot supply that guidance.
3. For each interview recording obtain publication and translation permission, speaker credit preferences and an approved transcript with cue times. Published articles do not grant recording rights.
4. The [village](https://commons.wikimedia.org/wiki/Category:Khokana) and [temple](https://commons.wikimedia.org/wiki/Category:Rudrayani_Temple_(Khokana)) photo collections do not establish a complete measured capture of either object. With permission, photograph the chaitya in overlapping rings at several heights. For the carved window cover the full façade and both oblique angles, then capture close detail across the lattice. Aim for 75–85% overlap in diffuse light. Include a measured reference, avoid faces and private interiors, reconstruct separately and check dimensions before substituting scans for the existing models.

## Verification

After npm run build, serve dist on port 4197 and run node tests/stories.mjs. The test opens the mill at phone width, plays all three story files, checks playback time and checks the press caption and the removal of the Sound control outside the mill. For desktop and 390 × 844 captures of home, the ponds, the museum by day and night, and Shikali, run `node tests/captures.mjs` against the same server. Set `SCREENSHOTS` to choose the output folder. Device pronunciation and speaker quality still need a listening review on target phones.

## Pronunciation review

The scripts retain the spellings from the selected Molly sample for [Khokana](https://en.wikipedia.org/wiki/Khokana) (खोकना) and [Maharjan](https://en.wikipedia.org/wiki/Maharjan) (महर्जन). Pukhu and Shikali appear only in the written tour. Confirm the local pronunciation of all four names with a speaker of Nepal Bhasa before expanding the audio.

## Bijuli Ghar

The museum is shown at an **approximate** site on [way 359250129](https://www.openstreetmap.org/way/359250129), about 46 m north of Rudrayani, following the requested northern location. The [supplied Google Maps pin](https://maps.google.com/?q=27.6356995,85.2984419) lies east of the temple. Neither establishes the historic footprint. The [Dialogue Earth photo essay](https://dialogue.earth/en/energy/the-forgotten-tale-of-nepals-first-hydro-project/) and Onlinekhabar photographs above show the frontage, sign, and windows. The pre-earthquake dimensions, exposed brick, poles, roof, and bulb are interpretive. The first-electricity statement follows Onlinekhabar. The three-year light is a local account supplied by the project owner. No published source was found for it, so the text attributes it to locals. The Rising Nepal reports about one and a half months of supply. [Old Photos of Nepal](https://oldphotosofnepal.com/post/43) could not be retrieved for comparison. Google Maps blocked access to its photos at both locations.

## Shikali

The supplied [temple pin](https://maps.google.com/?q=27.6435357,85.2855023) places Shikali northwest of the village. The two roof tiers and three finials follow [the Wikimedia Commons photograph](https://commons.wikimedia.org/wiki/File:Sikali_temple,_Khokana,_Lalitpur.jpg). The open field, low rise, pavilion, trees and paddies are illustrative. [Terrarium elevation data](https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/3018/1720.png) provides the broader relief. The dance ground is left clear.

The later close-ups and field views supplied by the site owner guide the brick sanctuary, two guardian lions, bells, garlands and roof ribbon. The plan in `grounds` estimates distances in metres from those photographs. The small shrine and low hall stand to the right as seen from the front. The falcha sits about 56 m west and 10 m south of the temple, to the left of the worn path when facing the shelter from the southeast. The pond within the fenced grove has an estimated 4.46 m water radius. Its steps and water level are interpretive. Neither distances nor orientation are surveyed.

Bilinear interpolation of the terrain tile gives approximately 1,295 m at Shikali and 1,342 m at the village origin. The surrounding samples 100 m north, west, east and south are about 1,270–1,281 m. The field is locally elevated. The model levels the dance ground and adds the bank behind the grove from the photographs.

For a clear museum view, the atlas omits five nearby building footprints (452527051, 452527052, 452527053, 452533031 and 452533032) from the rendered village, minimap and walking obstacles. The original map dataset is unchanged.
