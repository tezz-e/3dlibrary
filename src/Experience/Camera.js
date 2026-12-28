import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const PRESETS = {
  // Wide scenic 3/4 view framing the low-poly alpine valley, pond, lanterns & warm cabin
  // shifted right so the sleek left UI panel never hides the cozy reading room.
  home: {
    position: new THREE.Vector3(10.8, 6.2, 11.4),
    target: new THREE.Vector3(-2.45, 1.55, 0.25),
  },
  book: {
    position: new THREE.Vector3(3.6, 2.75, 4.35),
    target: new THREE.Vector3(-0.75, 1.25, 0.35),
  },
  shelf: {
    position: new THREE.Vector3(2.9, 3.05, 5.85),
    target: new THREE.Vector3(-1.25, 2.05, -2.35),
  },
  borrowed: {
    position: new THREE.Vector3(5.6, 3.6, 5.2),
    target: new THREE.Vector3(0.4, 1.15, 0.1),
  },
  // Panoramic orbit framing cabin + pond + snowy mountains + lantern trail
  explore: {
    position: new THREE.Vector3(11.6, 6.8, 12.2),
    target: new THREE.Vector3(-0.6, 1.45, 0.45),
  },
};

export default class Camera {
  constructor(experience) {
    this.experience = experience;
    this.sizes = experience.sizes;
    this.scene = experience.scene;
    this.canvas = experience.canvas;

    this.currentPreset = 'home';
    this.freeExplore = false;
    this.isTransitioning = false;
    this.goalPosition = PRESETS.home.position.clone();
    this.goalTarget = PRESETS.home.target.clone();

    this.setInstance();
    this.setControls();
  }

  setInstance() {
    this.instance = new THREE.PerspectiveCamera(
      36,
      this.sizes.width / this.sizes.height,
      0.1,
      140
    );
    this.instance.position.copy(PRESETS.home.position);
    this.scene.add(this.instance);
  }

  setControls() {
    this.controls = new OrbitControls(this.instance, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;
    this.controls.minDistance = 3.2;
    this.controls.maxDistance = 26.0;
    this.controls.minPolarAngle = 0.28;
    this.controls.maxPolarAngle = Math.PI * 0.475;
    this.controls.target.copy(PRESETS.home.target);

    this.controls.addEventListener('start', () => {
      this.isTransitioning = false;
    });
  }

  setPreset(name, instant = false) {
    const isNarrow = this.sizes.width < 920;
    const presetKey = this.freeExplore ? 'explore' : PRESETS[name] ? name : 'home';
    this.currentPreset = presetKey;
    const preset = PRESETS[presetKey];

    this.goalPosition.copy(preset.position);
    this.goalTarget.copy(preset.target);

    if (isNarrow && !this.freeExplore) {
      this.goalTarget.x = -0.2;
      this.goalPosition.multiplyScalar(1.06);
    }

    if (instant) {
      this.instance.position.copy(this.goalPosition);
      this.controls.target.copy(this.goalTarget);
      this.isTransitioning = false;
    } else {
      this.isTransitioning = true;
    }
  }

  setFreeExplore(enabled) {
    this.freeExplore = enabled;
    if (enabled) {
      this.setPreset('explore');
    } else {
      this.setPreset(this.currentPreset === 'explore' ? 'home' : this.currentPreset);
    }
  }

  resize() {
    this.instance.aspect = this.sizes.width / this.sizes.height;
    this.instance.updateProjectionMatrix();
  }

  update() {
    if (this.isTransitioning) {
      const alpha = 1 - Math.exp(-this.experience.time.delta * 0.0046);
      this.instance.position.lerp(this.goalPosition, alpha);
      this.controls.target.lerp(this.goalTarget, alpha);

      if (
        this.instance.position.distanceTo(this.goalPosition) < 0.025 &&
        this.controls.target.distanceTo(this.goalTarget) < 0.025
      ) {
        this.instance.position.copy(this.goalPosition);
        this.controls.target.copy(this.goalTarget);
        this.isTransitioning = false;
      }
    }
    this.controls.update();
  }

  destroy() {
    this.controls.dispose();
  }
}
