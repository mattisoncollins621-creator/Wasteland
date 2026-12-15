# Art guide

How Wasteland's pictures, textures, buildings and people are made. The look was set on 2026-12-15 by the pub,
crate and fisherman pictures (DECISIONS.md, D-015).

## The style paragraph

Every Gemini prompt for a model starts with this, unchanged, so pieces match:

```
Stylized low-poly 3D game asset, flat muted colors, chunky simple shapes, hand-painted look, no fine detail, no text. Gritty weathered coastal post-apocalyptic world, 200 years after collapse: salt-stained wood, rusted metal, faded cheerful corporate colors (pale green and cream).
```

Then a paragraph describing the one thing, then the framing line.

- **Props and buildings:** `One object only, centered, whole object in frame. Three-quarter view from slightly above. Plain white background, soft even lighting, no shadows, no ground, no other objects.`
  Buildings should look lived in, with large simple shapes: no holes, no boarded windows, no nets or hanging signs
  (those are separate props), one clearly visible door.
- **Characters:** replace "low-poly 3D game asset" with "low-poly 3D game character", add `Realistic adult body
  proportions, not cartoon or big-headed.` and frame with `Full body, standing straight, facing the camera
  directly, A-pose with arms held out from the sides at 45 degrees, legs slightly apart, neutral expression. Plain
  white background, soft even lighting, no shadows, no ground, no other objects.` Empty hands. Then ask for
  "the same character from directly behind, same pose". Hip-length jackets sit better than long coats.
- **Textures:** `Flat seamless tileable texture, straight-on view, no perspective, no shadows, even lighting.
  Stylized hand-painted look, flat muted colors, chunky simple shapes.` + the surface + `Fills the entire square
  image edge to edge.`

## People

1. Gemini: front and back pictures (above). Save them as `art/characters/<name>/front.jpg` and `back.jpg`.
2. Meshy: make a model from the front picture (add the back picture if offered). Skip texturing and rigging;
   download the GLB. Make shapes that will ship on a paid plan (ASSETS.md).
3. `node tools/shrink.mjs <download>.glb art/characters/<name>/shape.glb 6000`
4. `sh tools/make-character.sh <name>` writes `public/assets/characters/<name>.glb`.
5. Check it: `npm run dev`, open `/preview.html?model=char&file=<name>.glb&clip=Walking_A`, or render images
   with `tools/render-preview.mjs`. Add the name to `CHARACTER_NAMES` in `src/assets.js`.

## Buildings and props

Built in code in `src/models/` from the Gemini picture, textured with Gemini textures in
`public/assets/textures/`. Preview with `/preview.html?model=<name>`. Textures repeat by real size (`tile`
in `box()`), so planks are the same width on every wall.
