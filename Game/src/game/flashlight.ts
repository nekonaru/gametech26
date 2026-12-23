import * as THREE from 'three';

export interface FlashlightRig {
  light: THREE.SpotLight;
  cone: THREE.Mesh;
}

/**
 * Buat senter pemain: spotlight hangat yang menjangkau lorong gelap, plus
 * kerucut volumetrik palsu untuk mode Remaster.
 *
 * Bayangan hanya di Remaster supaya mode Klasik tetap ringan dan deterministik
 * untuk regresi visual, dan resolusinya 512 di perangkat sentuh karena 1024
 * terlalu mahal untuk GPU ponsel.
 *
 * Rig dikembalikan tanpa dipasang ke kamera: pemanggil yang menempatkannya.
 */
export function createFlashlight(options: { remaster: boolean; coarsePointer: boolean }): FlashlightRig {
  const light = new THREE.SpotLight(0xfff3da, 0, 26, Math.PI / 3.6, 0.42, 1.05);
  light.position.set(0.18, -0.12, 0);
  light.target.position.set(0.18, -0.12, -3);
  light.visible = false;
  light.castShadow = options.remaster;
  const shadowSize = options.remaster && !options.coarsePointer ? 1024 : 512;
  light.shadow.mapSize.set(shadowSize, shadowSize);
  light.shadow.bias = -0.0004;

  // Kerucut volumetrik palsu: shader aditif yang memudar dari sumber cahaya
  // ke ujung kerucut. Mode Klasik tidak pernah menampilkannya.
  const coneLen = 9;
  const coneGeo = new THREE.ConeGeometry(2.4, coneLen, 24, 1, true);
  coneGeo.rotateX(Math.PI / 2);
  const coneMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uLen: { value: coneLen } },
    vertexShader: `
      uniform float uLen;
      varying float vFade;
      void main() {
        vFade = clamp(position.z / uLen + 0.5, 0.0, 1.0);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying float vFade;
      void main() {
        float alpha = vFade * vFade * 0.11;
        gl_FragColor = vec4(vec3(1.0, 0.93, 0.72), alpha);
      }`
  });
  const cone = new THREE.Mesh(coneGeo, coneMat);
  cone.position.set(0.18, -0.12, -coneLen / 2);
  cone.visible = false;
  cone.renderOrder = 5;

  return { light, cone };
}
