import * as THREE from 'three'
import { CRT_FRAGMENT_SHADER } from './crtShaders'

/** How strong the tube effect is. A playing demo gets a calmer picture, so its text stays readable */
const LOOKS = {
  blueScreen: {
    uScanDepth: 0.34, uGrille: 0.2, uChroma: 1.2, uBar: 0.055, uFlicker: 0.042,
    uGrain: 0.038, uNoise: 0.6, uVignette: 0.35, uGain: 1.22, uHalo: 0.16,
  },
  video: {
    uScanDepth: 0.12, uGrille: 0.08, uChroma: 0.35, uBar: 0.015, uFlicker: 0.008,
    uGrain: 0.03, uNoise: 0, uVignette: 0.3, uGain: 1.1, uHalo: 0.02,
  },
}

export type CrtLook = keyof typeof LOOKS

/** Softened on a small tube, or the effect swallows the text */
const SOFTENED = ['uScanDepth', 'uGrille', 'uChroma', 'uGrain', 'uNoise']

/** The CRT shader as a material: draws `map` on whatever it is put on, as if on a tube */
export function createCrtMaterial(map: THREE.Texture) {
  const uniforms: Record<string, THREE.IUniform> = {
    uTex: { value: map },
    uRes: { value: new THREE.Vector2(1, 1) },
    uTime: { value: 0 },
    uMotion: { value: 1 },
    uScan: { value: 200 },
    uTriad: { value: 3 },
    // Left flat: the mesh supplies the curve
    uCurve: { value: new THREE.Vector2() },
    uNoise: { value: 0 },
    uMono: { value: 0 },
    uSheen: { value: new THREE.Vector3(0.62, 0.76, 1) },
    uRoom: { value: new THREE.Vector3(0.014, 0.02, 0.046) },
  }
  for (const name of Object.keys(LOOKS.blueScreen)) uniforms[name] ??= { value: 0 }

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    // The shader was written for a full-screen quad. On a mesh, the mesh's own UVs say where we are,
    // and the picture fills it to the edges: no dark surround of its own, which showed in the corners
    fragmentShader: `varying vec2 vUv;\n${CRT_FRAGMENT_SHADER.replace('gl_FragCoord.xy / uRes', 'vUv').replace('col = mix(room, col, inside);', '')}`,
  })

  return {
    material,
    /** `shownWidth` is the width of the glass on the page, in CSS pixels */
    update(seconds: number, look: CrtLook, motion: number, shownWidth: number) {
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      const size = Math.min(1, shownWidth / 640)
      uniforms.uRes.value.set(shownWidth * ratio, shownWidth * ratio * 0.75)
      uniforms.uScan.value = Math.max(120, shownWidth * 0.345)
      uniforms.uTriad.value = Math.max(2, 3 * ratio)
      uniforms.uTime.value = seconds
      uniforms.uMotion.value = motion
      for (const [name, value] of Object.entries(LOOKS[look])) {
        uniforms[name].value = value * (SOFTENED.includes(name) ? size : 1) * (name === 'uNoise' ? motion : 1)
      }
    },
  }
}
