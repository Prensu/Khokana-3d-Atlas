# Khokana residents

[Neighbours in the square](https://khokana.live/?view=residents) · [Thalachhi doorsteps](https://khokana.live/?view=doorsteps) · [Walkers on the lane](https://khokana.live/?view=lane)

The characters in [residents.glb](../public/residents.glb) are fictional. Their clothes, proportions, gestures and activity are interpretations for the atlas. The outfits and Dhaka pattern would benefit from review by Khokana residents. No photographs of identifiable people, Street View textures or third-party motion clips are used.

## Sources for each character

All seven models use the [MakeHuman HM08 base mesh][base] and [macrodetail targets][targets] for anatomical portions of the head and hands. The MakeHuman project explicitly releases these assets under [CC0 1.0][terms], which allows adaptation, public web use and redistribution. The original OBJ and target headers also identify the license. For full terms see [CC0][cc]. The [clothes and accessories](../scripts/people/build.py), [skeleton, skinning and motion](../scripts/people/rig.py) were authored for this atlas. No external character service or licensed animation pack is needed.

The mix column gives the contribution of the older adult shape to each head and pair of hands. These are modelling parameters, not measured ages or demographic estimates. The target filenames are upstream MakeHuman names. No target is specific to Khokana.

| GLB mesh | Outfit | MakeHuman targets | Older shape | Height scale |
| --- | --- | --- | ---: | ---: |
| Daura | Daura suruwal, waistcoat, Dhaka topi | [Male young][my], [male old][mo] | 49% | 1.010 |
| Haku | Black haku patasi with red edging, white waist wrap and red blouse | [Female young][fy], [female old][fo] | 74% | 0.902 |
| Kurta | Teal kurta suruwal and gold scarf | [Female young][fy], [female old][fo] | 5% | 0.928 |
| Sari | Red sari with gold edging and a plum blouse | [Female young][fy], [female old][fo] | 42% | 0.957 |
| Jacket | Blue zip jacket and dark trousers | [Male young][my] | 0% | 1.046 |
| Elder | Brown jacket, grey hair and loose trousers | [Male old][mo] | 100% | 0.980 |
| Rider | Helmet, riding jacket and jeans | [Male young][my], [male old][mo] | 18% | 1.000 |

[base]: https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/3dobjs/base.obj
[targets]: https://github.com/makehumancommunity/makehuman/tree/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/targets/macrodetails
[terms]: https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/LICENSE.md#c-the-license-for-the-bundled-assets
[cc]: https://creativecommons.org/publicdomain/zero/1.0/
[my]: https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/targets/macrodetails/asian-male-young.target
[mo]: https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/targets/macrodetails/asian-male-old.target
[fy]: https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/targets/macrodetails/asian-female-young.target
[fo]: https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/targets/macrodetails/asian-female-old.target

## Rebuild and check

The GLB is checked in. A normal Vite build needs no Python asset dependencies. To change the models, run from the repository root with Python 3.11 or newer and a network connection on the first run.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install numpy==2.3.5 scipy==1.17.0 fast-simplification==0.2.0
.venv/bin/python scripts/people/build.py
node tests/residents.mjs
npm test
```

The generator caches five files from the pinned MakeHuman commit under `.village-cache/human`. Set `MH_CACHE` to change that location. [First prototype](first-resident.jpg) · [Initial gait study](first-resident.gif)

## Motion and limits

- The seven skins use one joint layout, one material and shared animation clips. Each visible person has an independent pose. The render pool caps active rigs, including riders, at nine below 760 px on load and 17 otherwise. Beyond 24 metres pose updates drop to about ten per second. The camera hides characters beyond 85 or 110 metres respectively.
- The walking clip advances one cycle per 1.16 metres scaled by the character's height. The leg solver places the ankle over the stance interval. In the village, steep slopes, tight turns and blends can still produce small slips. Ground shadows are soft contact patches. The static sun shadow map stays cached.
- [Routes](../src/paths.ts) follow mapped street edges or hand-placed paths across Chwe Lachi. The walking corridors are sampled for building, pond and monument clearance. People yield to one another. Pairs take turns gesturing and the doorsteps use a seated loop that includes standing and sitting back down. These are scripted activities. Conversations have no audio or lip sync. Vehicle visibility is suppressed at conflicts and can change abruptly. Small props, clothes, the player camera and vehicles do not have full physics colliders.
- After changing the village data, check the door bays on way 1248231446, routes near Dey Pukhu and both group positions. Tests check the GLB, foot placement, renderer pool and three minutes of simulated pedestrian clearance. Test frame rates on real target devices separately.

## Rollback

The previous production code is tagged [before-rigged-residents-6a13a32](https://github.com/Prensu/Khokana-3d-Atlas/tree/before-rigged-residents-6a13a32). In the Vercel project, restore [the previous production deployment](https://vercel.com/prensus-projects/khokana-3d-atlas/A181Wfo9XepW4ozqhXRG1uWHh9Nd) with Instant Rollback. To keep later deployments consistent, revert the resident integration commit on Main.
