import * as THREE from 'three';
import vertexShader from '../shaders/coffeeSteam/vertex.glsl?raw';
import fragmentShader from '../shaders/coffeeSteam/fragment.glsl?raw';

export default class CoffeeSteam {
  constructor(experience, noiseTexture, originPosition) {
    this.experience = experience;
    this.time = experience.time;
    this.burst = 0;

    // Two gentle overlapping steam ribbons so the plume reads richly from any orbit angle.
    const geometry = new THREE.PlaneGeometry(0.32, 0.92, 16, 48);
    geometry.translate(0, 0.46, 0);

    this.material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uPerlinTexture: { value: noiseTexture },
        uColor: { value: new THREE.Color('#FFF6EC') },
        uBurst: { value: 0 },
      },
    });

    this.group = new THREE.Group();
    this.group.position.copy(originPosition);

    this.ribbonA = new THREE.Mesh(geometry, this.material);
    this.ribbonB = new THREE.Mesh(geometry, this.material);
    this.ribbonB.rotation.y = Math.PI * 0.5;
    this.ribbonB.scale.set(0.85, 0.92, 0.85);
    this.group.add(this.ribbonA, this.ribbonB);

    this.geometry = geometry;
  }

  triggerBurst() {
    this.burst = 1.0;
  }

  update() {
    const dt = this.time.delta * 0.001;
    this.burst = Math.max(0, this.burst - dt * 0.55);
    this.material.uniforms.uTime.value = this.time.elapsed;
    this.material.uniforms.uBurst.value = this.burst;
  }

  destroy() {
    this.geometry.dispose();
    this.material.dispose();
  }
}
