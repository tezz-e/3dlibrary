import * as THREE from 'three';
import vertexShader from '../shaders/windLine/vertex.glsl?raw';
import fragmentShader from '../shaders/windLine/fragment.glsl?raw';

/**
 * Adapted directly from brunosimon/folio-2025 WindLineGeometry.js & WindLines.js:
 * Graceful CatmullRomCurve3 ribbon paths with an animated traveling dash shader.
 */
export default class WindLines {
  constructor(experience) {
    this.experience = experience;
    this.scene = experience.scene;
    this.time = experience.time;
    this.enabled = true;
    this.windMultiplier = 1.0;

    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.ribbons = [];
    this.buildRibbons();
  }

  buildRibbons() {
    const specs = [
      { pos: [-7.5, 4.2, -1.5], length: 12, amp: 0.75, speed: 0.34, offset: 0.0, rotY: 0.25 },
      { pos: [6.8, 4.8, -0.8], length: 11, amp: 0.6, speed: 0.38, offset: 0.65, rotY: 0.18 },
      { pos: [-3.0, 2.3, 8.2], length: 9.5, amp: 0.45, speed: 0.42, offset: 1.15, rotY: 0.32 },
      { pos: [2.2, 5.9, -6.5], length: 14, amp: 0.85, speed: 0.29, offset: 0.4, rotY: 0.12 },
      { pos: [-9.8, 6.4, 3.8], length: 13, amp: 0.7, speed: 0.32, offset: 1.45, rotY: 0.28 },
      { pos: [8.5, 2.8, 5.0], length: 9, amp: 0.5, speed: 0.4, offset: 0.9, rotY: 0.2 },
    ];

    specs.forEach((spec) => {
      const handles = [];
      const count = 5;
      const half = spec.length * 0.5;
      const span = spec.length / (count - 1);
      for (let i = 0; i < count; i++) {
        handles.push(
          new THREE.Vector3(
            -half + i * span,
            ((i % 2) - 0.5) * spec.amp,
            Math.sin(i * 1.4) * 0.65
          )
        );
      }
      const curve = new THREE.CatmullRomCurve3(handles);
      const geometry = new THREE.TubeGeometry(curve, 38, 0.032, 4, false);

      const material = new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uProgress: { value: spec.offset },
          uOpacity: { value: 0.55 },
          uColor: { value: new THREE.Color('#E8F3FF') },
        },
      });

      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(...spec.pos);
      mesh.rotation.y = spec.rotY;
      this.group.add(mesh);

      this.ribbons.push({
        mesh,
        material,
        geometry,
        speed: spec.speed,
        progress: spec.offset,
      });
    });
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    this.group.visible = enabled;
  }

  setWindMultiplier(mult) {
    this.windMultiplier = mult;
  }

  update() {
    if (!this.enabled) return;
    const dt = this.time.delta * 0.001;
    for (let i = 0; i < this.ribbons.length; i++) {
      const r = this.ribbons[i];
      r.progress += dt * r.speed * this.windMultiplier;
      r.material.uniforms.uTime.value = this.time.elapsed;
      r.material.uniforms.uProgress.value = r.progress;
      r.material.uniforms.uOpacity.value = Math.min(0.82, 0.42 + (this.windMultiplier - 1) * 0.25);
    }
  }

  destroy() {
    this.ribbons.forEach((r) => {
      r.geometry.dispose();
      r.material.dispose();
    });
    this.scene.remove(this.group);
  }
}
