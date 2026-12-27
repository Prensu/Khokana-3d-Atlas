# Rudrayanee Temple streets

These are renders of the atlas at matching camera positions, with the same afternoon clock setting. The left images use the scene from [the previous deployment](https://github.com/Prensu/Khokana-3d-Atlas/tree/before-rudrayanee-streets-e27c4fb) with the comparison cameras added. The right images use the updated scene. The camera bearings approximate the supplied street photographs. The photos themselves are absent from the project.

| Before | Updated |
| --- | --- |
| ![Previous lane](lane-before.webp) | [![Thalachhi Marg](lane-after.webp)](https://www.khokana.live/?view=lane) |
| ![Previous junction](corner-before.webp) | [![Pond junction](corner-after.webp)](https://www.khokana.live/?view=corner) |
| ![Previous shelter](shelter-before.webp) | [![Pond shelter](shelter-after.webp)](https://www.khokana.live/?view=pond) |

[![Dey Pukhu bank](pond.webp)](https://www.khokana.live/?view=pond)

## Interpretation and limits

- **Thalachhi Marg.** The approach has a brick wearing course, pale dust in the centre, raised shop thresholds, drainage channels and a stone surround at the chaitya. The OSM road widths provide the starting point. The mouth widens towards the junction. Bends have short rounded transitions. Widths between kerbs, gradients, stone sizes and drain runs are estimates.
- **House fronts.** The red timber-fronted house, pale shop, green and salmon plaster and exposed brick are visual interpretations on mapped plots. The 15 building treatments use three or four storeys where heights were inferred. Floor spacing, hidden façades, several rooflines, stair enclosures and tanks are estimates. Shop lettering follows the visible name. Sign graphics and shutters are original.
- **Pond and trees.** The low wall, capped posts and rails follow the mapped pond edge. The canopy is modelled as locally plausible broadleaf growth, with sparse planting in the square. Species and planting positions have not been surveyed.
- **Temple.** The temple uses the supplied street and close-up photographs. The gold crown and descending strip follow the bright metalwork views. The lower valance and timber gallery follow the entrance view. The entrance faces the open square in the model. Relief carving is simplified and no interior or deity is reconstructed. The chaitya remains a separate structure. The model shows the temple without temporary restoration scaffolding. Street markers and wiring are illustrative. The Dhungedhara faces the pond falcha across the lane, with a gap between its back wall and the corner shop. Traffic and people are animated approximations.
- **Lighting.** The time control changes simulated sun direction and intensity. Paving contact shading stays at the foot of structures. The lighting does not recreate the exact weather or exposure of June 2024.

## Restore the previous scene

The Git tag `before-rudrayanee-streets-e27c4fb` points to the previous live source. The [previous Vercel deployment](https://vercel.com/prensus-projects/khokana-3d-atlas/9L7YWR8RHFePbXELrAawMXd9Jbm3) can be promoted again from the project dashboard if still retained. To keep subsequent Git history, revert the streets commit on Main and push the revert to trigger a production build.
