import * as THREE from 'three';
import vertexShader from '../shaders/snowfall/vertex.glsl?raw';
import fragmentShader from '../shaders/snowfall/fragment.glsl?raw';

export default class Snowfall {
  constructor(experience) {
    this.experience = experience;
    this.scene = experience.scene;
    this.time = experience.time;
    this.sizes = experience.sizes;

    this.count = 1150;
    this.bounds = new THREE.Vector3(28, 13, 28);
    this.mode = 'gentle'; // 'gentle' | 'storm'

    this.setPoints();
  }

  setPoints() {
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(this.count * 3);
    const scales = new Float32Array(this.count);
    const phases = new Float32Array(this.count);
    const speeds = new Float32Array(this.count);

    for (let i = 0; i < this.count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * this.bounds.x;
      positions[i * 3 + 1] = (Math.random() - 0.5) * this.bounds.y + 3.0;
      positions[i * 3 + 2] = (Math.random() - 0.5) * this.bounds.z;
      scales[i] = 0.55 + Math.random() * 1.45;
      phases[i] = Math.random() * Math.PI * 2;
      speeds[i] = 0.45 + Math.random() * 0.65;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
    geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geometry.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));

    this.material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: this.sizes.pixelRatio },
        uSize: { value: 42 },
        uWind: { value: 0.45 },
        uBounds: { value: this.bounds },
        uColor: { value: new THREE.Color('#EEF5FF') },
      },
    });

    this.points = new THREE.Points(geometry, this.material);
    this.points.position.set(-0.6, 2.6, -0.6);
    this.scene.add(this.points);
    this.geometry = geometry;
  }

  setMode(mode) {
    this.mode = mode;
    if (mode === 'storm') {
      this.targetWind = 1.95;
      this.targetSize = 54;
    } else {
      this.targetWind = 0.42;
      this.targetSize = 42;
    }
  }

  resize() {
    this.material.uniforms.uPixelRatio.value = this.sizes.pixelRatio;
  }

  update() {
    const dt = this.time.delta * 0.001;
    const rate = this.mode === 'storm' ? 1.85 : 1.0;
    this.material.uniforms.uTime.value += dt * rate;

    const goalWind = this.mode === 'storm' ? 1.95 : 0.42;
    const goalSize = this.mode === 'storm' ? 54 : 42;
    this.material.uniforms.uWind.value +=
      (goalWind - this.material.uniforms.uWind.value) * Math.min(1, dt * 2.5);
    this.material.uniforms.uSize.value +=
      (goalSize - this.material.uniforms.uSize.value) * Math.min(1, dt * 2.5);
  }

  destroy() {
    this.scene.remove(this.points);
    this.geometry.dispose();
    this.material.dispose();
  }
}
