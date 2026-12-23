// Character-specific skin shading in bind coordinates, so pores and freckles
// travel with the skinned mesh rather than sliding when the actor moves.
const presets = {
  lizzie: { neutralFrom: [1.393, 1.462], shoulders: [1.23, 1.34], zOffset: 2.2, seed: 2.38, freckles: 0.21, pink: 0.8 },
  polly:  { neutralFrom: [1.294, 1.355], shoulders: [1.18, 1.29], zOffset: 0,   seed: 9.16, freckles: 0.30, pink: 1.0 },
};
export const skinCommon = /* glsl */ `
varying vec3 vBodySkinRest;
uniform vec2 skinNeutralFrom;
uniform vec2 skinShoulders;
uniform float skinZOffset;
uniform float skinSeed;
uniform float skinFreckles;
uniform float skinPink;

float skinHash(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}
float skinNoise(vec3 p) {
  vec3 c = floor(p), f = fract(p);
  f = f*f*(3.0-2.0*f);
  return mix(
    mix(mix(skinHash(c),skinHash(c+vec3(1,0,0)),f.x),
        mix(skinHash(c+vec3(0,1,0)),skinHash(c+vec3(1,1,0)),f.x),f.y),
    mix(mix(skinHash(c+vec3(0,0,1)),skinHash(c+vec3(1,0,1)),f.x),
        mix(skinHash(c+vec3(0,1,1)),skinHash(c+vec3(1,1,1)),f.x),f.y),f.z);
}
// Jittered compact spots. Zero at each cell edge keeps the field continuous.
float skinSpot(vec3 q, float radius, float density) {
  vec3 c = floor(q);
  vec3 center = 0.34 + 0.32*vec3(skinHash(c),skinHash(c+17.1),skinHash(c+31.7));
  float d = length(fract(q) - center);
  return (1.0-smoothstep(radius*0.26, radius, d))
       * step(1.0-density, skinHash(c+61.0));
}
vec3 skinRelief(vec3 n, vec3 eye, float height, float strength) {
  vec3 sx = dFdx(eye), sy = dFdy(eye);
  vec3 rx = cross(sy,n), ry = cross(n,sx);
  float det = dot(sx,rx);
  float safeDet = max(abs(det),1e-10);
  vec3 grad = (dFdx(height)*rx + dFdy(height)*ry) * sign(det) / safeDet;
  return normalize(n - grad * min(strength,0.12/max(length(grad),0.0001)));
}
`;
export const skinColor = /* glsl */ `
vec3 skinP = vBodySkinRest + vec3(0,0,skinZOffset);
float skinMask = 1.0 - smoothstep(skinNeutralFrom.x,skinNeutralFrom.y,skinP.y);
float skinPixel = max(length(dFdx(skinP)),length(dFdy(skinP)));
float skinCoarse = skinNoise(skinP * vec3(17,21,16) + skinSeed)-0.5;
float skinFine = skinNoise(skinP * vec3(79,98,80) + 2.0 * skinSeed)-0.5;
float skinGrain = skinNoise(skinP * vec3(890,790,910) + 3.0 * skinSeed)-0.5;
float skinPoreFade = 1.0-smoothstep(0.00048,0.0017,skinPixel);
float skinSpotFade = 1.0-smoothstep(0.0010,0.0040,skinPixel);
float skinLineFade = 1.0-smoothstep(0.0018,0.006,skinPixel);
float skinTop = smoothstep(skinShoulders.x, skinShoulders.x+0.052, skinP.y)
                *(1.0-smoothstep(skinShoulders.y-0.022,skinShoulders.y+0.015,skinP.y));
float skinShoulder = skinTop * smoothstep(0.048,0.160,abs(skinP.x));
float skinPore = skinSpot(skinP*vec3(677,610,720)+skinSeed,0.28,0.87);
float skinMarks = skinSpot(skinP*vec3(168,155,172)+3.0*skinSeed,0.255,skinFreckles)
                 * skinSpotFade * (0.27+0.73*skinShoulder);
float skinFlush = skinPink * (0.22+skinShoulder*0.65+0.55*skinCoarse);
float skinTone = 0.110*skinCoarse + 0.057*skinFine*skinLineFade
                + (0.047*skinGrain-0.040*skinPore)*skinPoreFade;
float skinCool = (skinNoise(skinP*vec3(29,15,29)+4.0*skinSeed)-0.5)*(1.0-skinShoulder);
vec3 skinTint = vec3(skinTone) + vec3(0.046,-0.040,-0.039)*skinFlush
                 + vec3(-0.027,0.012,0.046)*skinCool
                 - vec3(0.13,0.24,0.28)*skinMarks;
// Take the hard baked bands down on Polly’s throat without painting out
// the jaw transition or natural neck shadow.
if (skinZOffset < 1.0) {
  float skinThroat = smoothstep(1.285,1.308,skinP.y)*(1.0-smoothstep(1.335,1.353,skinP.y));
  float skinThroatT = smoothstep(1.295,1.35,skinP.y);
  vec3 skinThroatTone = mix(vec3(0.512,0.271,0.192),vec3(0.430,0.225,0.160),skinThroatT);
  diffuseColor.rgb = mix(diffuseColor.rgb,skinThroatTone,0.55*skinThroat);
} else {
  float skinCollar = smoothstep(1.345,1.421,skinP.y)*(1.0-smoothstep(1.437,1.467,skinP.y));
  skinTint += vec3(-0.027,0.036,0.055)*skinCollar;
}
diffuseColor.rgb *= 1.0 + skinMask*skinTint;
`;
export const skinRough = /* glsl */ `
roughnessFactor = clamp(roughnessFactor + skinMask*(0.036 + 0.079*skinCoarse
                    + 0.052*skinFine*skinLineFade + 0.068*skinPore*skinPoreFade), 0.05, 1.0);
`;
export const skinNormal = /* glsl */ `
float skinHeight = skinMask * (-skinPore*0.000025*skinPoreFade
                 + skinGrain*0.000014*skinPoreFade + skinFine*0.000042*skinLineFade);
normal = skinRelief(normal, -vViewPosition, skinHeight, skinMask);
`;
export function applyBodySkin(mat, id) {
  const p = presets[id];
  if (!p || mat.userData.limehouseBodySkin) return;
  mat.userData.limehouseBodySkin = id;
  const previous = mat.onBeforeCompile.bind(mat);
  const oldKey = mat.customProgramCacheKey();
  // Only the intended PBR skin materials get a separate program. Same shaders
  // are shared between the two actors wherever their base defines agree.
  mat.customProgramCacheKey = () => oldKey + '|limehouse-body-skin-1';
  mat.onBeforeCompile = (shader, renderer) => {
    previous(shader,renderer);
    Object.assign(shader.uniforms, {
      skinNeutralFrom:{value:p.neutralFrom}, skinShoulders:{value:p.shoulders},
      skinZOffset:{value:p.zOffset}, skinSeed:{value:p.seed},
      skinFreckles:{value:p.freckles}, skinPink:{value:p.pink},
    });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec3 vBodySkinRest;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvBodySkinRest = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>','#include <common>\n'+skinCommon)
      .replace('#include <color_fragment>','#include <color_fragment>\n'+skinColor)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+skinRough)
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+skinNormal);
  };
  mat.needsUpdate = true;
}
