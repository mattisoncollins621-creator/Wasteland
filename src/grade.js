// The colour filter, "Goodhaven grade" (D-058, Matt: "Should we also apply some kind of filter to the game for the
// lighting?"). It is folded into the last step of every surface's own drawing (three.js's custom tone mapping), so it
// costs no extra pass over the screen: a little less colour, an amber warmth (warmer inside), bright lamps rolling
// off softly instead of clipping, a touch more contrast and slightly faded blacks outside. The dark screen edges are
// a CSS overlay (#vignette) drawn by the browser, not the graphics chip. Switched in the menu (settings.filter).
//
// three.js gives the custom function one number of its own, the exposure uniform, so main.js uses it to say where
// the player is: 1 = outside, 2 = inside (anything between blends the two).
import * as THREE from 'three';

const GRADE = `vec3 CustomToneMapping( vec3 color ) {
  float k = clamp( toneMappingExposure - 1.0, 0.0, 1.0 );                       // 0 outside .. 1 inside
  float l = dot( color, vec3( 0.2126, 0.7152, 0.0722 ) );
  color = mix( vec3( l ), color, mix( 0.84, 0.9, k ) );                         // a little less colour
  color *= mix( vec3( 1.04, 1.0, 0.9 ), vec3( 1.08, 1.0, 0.84 ), k );          // amber, warmer inside
  vec3 x = max( color - 0.8, 0.0 );
  color = min( color, 0.8 ) + x / ( 1.0 + 5.0 * x );                            // bright lamps roll off (top 1.0)
  vec3 c = clamp( color, 0.0, 1.0 );
  color = mix( c, c * c * ( 3.0 - 2.0 * c ), 0.14 );                            // a touch more contrast
  return color + vec3( 0.010, 0.008, 0.004 ) * ( 1.0 - k );                     // slightly faded blacks outside
}`;
const HOOK = 'vec3 CustomToneMapping( vec3 color ) { return color; }';
if (!THREE.ShaderChunk.tonemapping_pars_fragment.includes(HOOK)) throw new Error('grade.js: three.js custom tone mapping hook not found');
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(HOOK, GRADE);

/** Filter on or off (changing it rebuilds every surface's drawing once, a short hitch in the menu). */
export function applyFilter(renderer, on) {
  const want = on ? THREE.CustomToneMapping : THREE.NoToneMapping;
  if (renderer.toneMapping !== want) renderer.toneMapping = want;
  document.getElementById('vignette')?.classList.toggle('hidden', !on);
}
/** Where the player is, for the filter: outside or inside. */
export function gradePlace(renderer, inside) { renderer.toneMappingExposure = inside ? 2 : 1; }
