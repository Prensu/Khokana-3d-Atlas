# Listening to Khokana

Choose **Sound** to hear the bell near Rudrayani Temple or the press at the model workshop. The sounds are original Web Audio simulations with captions. Volume follows the camera's ground position in Walk and the point being explored in orbit mode. Switching to Satellite turns sound off.

The mill and electricity stories have expandable interview summaries. **Read aloud** uses the device's speech synthesizer if available. The text stays visible while it plays. These summaries paraphrase published interviews in the third person. No speaker was recorded or impersonated for the atlas.

## Evidence for the tour

- [UNESCO record 844](https://whc.unesco.org/en/tentativelists/844/) gives the submission date of 23 May 1996 and connects the vernacular settlement, drainage and chowks to mustard oil production. Tentative listing is a proposal stage.
- [Village account of Sikhali Jatra](https://en.wikipedia.org/wiki/Khokana#Sikhali_Jatra) and [a captioned record of masked dance in Khokana](https://commons.wikimedia.org/wiki/File:Shikali_masked_dancer.jpg) support the brief festival introduction. Spellings vary. No festival imagery or music is included.
- [Onlinekhabar, 24 February 2020](https://english.onlinekhabar.com/khokana-hasnt-stopped-producing-mustard-oil-but-the-mode-of-production-has-changed.html) records Bhim Lal Maharjan's recollection of taking a kharpan to Patan and describes hand presses and changes in seed sourcing.
- [Onlinekhabar, 29 January 2017](https://english.onlinekhabar.com/khokana-oil-capital-kathmandu.html) describes the wood-fired roaster, paired beams, wheel and peena at Gabu Jyaasha and reports Kanchha Maharjan's observations about oil quality.
- [Onlinekhabar, 10 August 2021](https://english.onlinekhabar.com/bijuli-ghar-the-story-of-nepals-first-house-with-electricity.html) reports the family history of Bijuli Ghar. National priority has not been independently established. Khaa Pukhu is a viewpoint looking towards the village. It is not a map pin for the house.
- [Mechanical expeller](https://commons.wikimedia.org/wiki/File:Khokana-60-Oelmuehle-2014-gje.jpg) and [work area](https://commons.wikimedia.org/wiki/File:Khokana-62-Oelmuehle-2014-gje.jpg) in 2014. These are visual references only. The equipment arrangement, dimensions and workshop site are illustrative. The combined model does not identify a particular operating mill.

## Fieldwork still needed

1. Ask the mill cooperative which building and equipment may be shown. Record the entrance coordinates, footprint, beam lengths, work heights, wheel diameter, hearth and oil collection point. Confirm the local sequence with an operator, then update the site in src/layout.ts, model in src/heritage.ts and camera targets in src/engine.ts together.
2. Seek a review by Sikali Jatra custodians before modelling routes, masks, ritual music or timings. Ask which parts may be mapped or replayed publicly and who should review the final version. Public photographs cannot supply that guidance.
3. For each interview recording obtain publication and translation permission, speaker credit preferences and an approved transcript with cue times. Published articles do not grant recording rights.
4. The [village](https://commons.wikimedia.org/wiki/Category:Khokana) and [temple](https://commons.wikimedia.org/wiki/Category:Rudrayani_Temple_(Khokana)) photo collections do not establish a complete measured capture of either object. With permission, photograph the chaitya in overlapping rings at several heights. For the carved window cover the full façade and both oblique angles, then capture close detail across the lattice. Aim for 75–85% overlap in diffuse light. Include a measured reference, avoid faces and private interiors, reconstruct separately and check dimensions before substituting scans for the existing models.

## Verification

After npm run build, serve dist on port 4197 and run node tests/stories.mjs. The test uses browser audio synthesis for ambient sounds and a mock speech queue to check the narration text and stop control. Device pronunciation and speaker quality need a listening review on target phones.
