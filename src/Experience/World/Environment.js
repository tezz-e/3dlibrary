import * as THREE from 'three';
import skyVertex from '../shaders/sky/vertex.glsl?raw';
import skyFragment from '../shaders/sky/fragment.glsl?raw';

/**
 * Day-cycle lighting presets inspired by brunosimon/folio-2025 DayCycles.js & Fog.js:
 * Warm directional light balanced against cool purple/indigo shadow bounce + radial horizon sky.
 */
const MOODS = {
  dawn: {
    horizon: '#F5C3A8',
    zenith: '#4C5E96',
    glow: '#FF9E68',
    sunDir: new THREE.Vector3(-18, 9, -12),
    glowStrength: 1.0,
    starOpacity: 0.12,
    hemiSky: '#F0B69C',
    hemiGround: '#4A336E',
    hemiIntensity: 0.85,
    moonColor: '#FFC096',
    moonIntensity: 1.65,
    fillColor: '#A9B2F2',
    fillIntensity: 0.58,
    exposure: 1.06,
    lampBase: 2.2,
    hearthBase: 2.1,
    nightRatio: 0.45,
    fogNear: 20,
    fogFar: 62,
  },
  day: {
    horizon: '#C6E2F5',
    zenith: '#5D93C9',
    glow: '#FFF2DC',
    sunDir: new THREE.Vector3(-14, 18, 8),
    glowStrength: 0.85,
    starOpacity: 0.0,
    hemiSky: '#EAF5FF',
    hemiGround: '#7B8AA8',
    hemiIntensity: 1.12,
    moonColor: '#FFF3DF',
    moonIntensity: 2.0,
    fillColor: '#CFE4FA',
    fillIntensity: 0.65,
    exposure: 1.04,
    lampBase: 1.35,
    hearthBase: 1.5,
    nightRatio: 0.1,
    fogNear: 26,
    fogFar: 74,
  },
  dusk: {
    horizon: '#E29E92',
    zenith: '#213058',
    glow: '#FF8A5B',
    sunDir: new THREE.Vector3(-22, 6, -8),
    glowStrength: 1.15,
    starOpacity: 0.55,
    hemiSky: '#8E88C7',
    hemiGround: '#46294F',
    hemiIntensity: 0.78,
    moonColor: '#FFB085',
    moonIntensity: 1.45,
    fillColor: '#98A8EB',
    fillIntensity: 0.52,
    exposure: 1.1,
    lampBase: 3.4,
    hearthBase: 2.6,
    nightRatio: 0.78,
    fogNear: 18,
    fogFar: 58,
  },
  night: {
    horizon: '#142042',
    zenith: '#070B1A',
    glow: '#4B67B8',
    sunDir: new THREE.Vector3(-20, 12, -10),
    glowStrength: 0.65,
    starOpacity: 1.0,
    hemiSky: '#4A5FA8',
    hemiGround: '#241840',
    hemiIntensity: 0.56,
    moonColor: '#7EA5F0',
    moonIntensity: 1.25,
    fillColor: '#FFBA7A',
    fillIntensity: 0.34,
    exposure: 1.08,
    lampBase: 4.3,
    hearthBase: 3.2,
    nightRatio: 1.0,
    fogNear: 24,
    fogFar: 68,
  },
};

export default class Environment {
  constructor(experience) {
    this.experience = experience;
    this.scene = experience.scene;
    this.renderer = experience.renderer;
    this.time = experience.time;
    this.mood = 'dusk';

    this.scene.fog = new THREE.Fog('#E29E92', 18, 58);

    // Custom GLSL sky dome
    this.skyMaterial = new THREE.ShaderMaterial({
      vertexShader: skyVertex,
      fragmentShader: skyFragment,
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uColorHorizon: { value: new THREE.Color(MOODS.dusk.horizon) },
        uColorZenith: { value: new THREE.Color(MOODS.dusk.zenith) },
        uColorGlow: { value: new THREE.Color(MOODS.dusk.glow) },
        uSunDirection: { value: MOODS.dusk.sunDir.clone() },
        uGlowStrength: { value: MOODS.dusk.glowStrength },
        uTime: { value: 0 },
        uStarOpacity: { value: MOODS.dusk.starOpacity },
      },
    });
    this.skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(68, 28, 18),
      this.skyMaterial
    );
    this.scene.add(this.skyDome);

    this.hemiLight = new THREE.HemisphereLight('#8E88C7', '#46294F', 0.78);
    this.scene.add(this.hemiLight);

    // Warm key / cool twilight sun light slanting across the snowy valley & cabin
    this.moonLight = new THREE.DirectionalLight('#FFB085', 1.45);
    this.moonLight.position.set(-14, 10, 6);
    this.moonLight.castShadow = true;
    this.moonLight.shadow.mapSize.set(2048, 2048);
    this.moonLight.shadow.camera.near = 1;
    this.moonLight.shadow.camera.far = 42;
    this.moonLight.shadow.camera.left = -16;
    this.moonLight.shadow.camera.right = 16;
    this.moonLight.shadow.camera.top = 14;
    this.moonLight.shadow.camera.bottom = -14;
    this.moonLight.shadow.normalBias = 0.04;
    this.moonLight.shadow.radius = 2.5;
    this.scene.add(this.moonLight);

    // Cool/indigo opposite fill light for Bruno Simon-style colored shadow separation
    this.warmFill = new THREE.DirectionalLight('#98A8EB', 0.52);
    this.warmFill.position.set(10, 7, 11);
    this.scene.add(this.warmFill);

    this.target = {
      horizon: new THREE.Color(MOODS.dusk.horizon),
      zenith: new THREE.Color(MOODS.dusk.zenith),
      glow: new THREE.Color(MOODS.dusk.glow),
      sunDir: MOODS.dusk.sunDir.clone(),
      glowStrength: MOODS.dusk.glowStrength,
      starOpacity: MOODS.dusk.starOpacity,
      hemiSky: new THREE.Color(MOODS.dusk.hemiSky),
      hemiGround: new THREE.Color(MOODS.dusk.hemiGround),
      hemiIntensity: MOODS.dusk.hemiIntensity,
      moonColor: new THREE.Color(MOODS.dusk.moonColor),
      moonIntensity: MOODS.dusk.moonIntensity,
      fillColor: new THREE.Color(MOODS.dusk.fillColor),
      fillIntensity: MOODS.dusk.fillIntensity,
      exposure: MOODS.dusk.exposure,
      lampBase: MOODS.dusk.lampBase,
      hearthBase: MOODS.dusk.hearthBase,
      nightRatio: MOODS.dusk.nightRatio,
      fogNear: MOODS.dusk.fogNear,
      fogFar: MOODS.dusk.fogFar,
    };
    this.hour = 18.0;
    this.currentNightRatio = MOODS.dusk.nightRatio;
    this.currentColors = {
      horizon: new THREE.Color(MOODS.dusk.horizon),
      zenith: new THREE.Color(MOODS.dusk.zenith),
      glow: new THREE.Color(MOODS.dusk.glow),
      hemiSky: new THREE.Color(MOODS.dusk.hemiSky),
      hemiGround: new THREE.Color(MOODS.dusk.hemiGround),
      moon: new THREE.Color(MOODS.dusk.moonColor),
      fill: new THREE.Color(MOODS.dusk.fillColor),
    };
  }

  setMood(mood) {
    if (!MOODS[mood]) return;
    this.mood = mood;
    const m = MOODS[mood];
    const hourMap = { dawn: 6.5, day: 12.5, dusk: 18.0, night: 22.5 };
    this.hour = hourMap[mood] ?? 18.0;
    this.applyPresetObject(m);
  }

  applyPresetObject(m) {
    this.target.horizon.set(m.horizon);
    this.target.zenith.set(m.zenith);
    this.target.glow.set(m.glow);
    this.target.sunDir.copy(m.sunDir);
    this.target.glowStrength = m.glowStrength;
    this.target.starOpacity = m.starOpacity;
    this.target.hemiSky.set(m.hemiSky);
    this.target.hemiGround.set(m.hemiGround);
    this.target.hemiIntensity = m.hemiIntensity;
    this.target.moonColor.set(m.moonColor);
    this.target.moonIntensity = m.moonIntensity;
    this.target.fillColor.set(m.fillColor);
    this.target.fillIntensity = m.fillIntensity;
    this.target.exposure = m.exposure;
    this.target.lampBase = m.lampBase;
    this.target.hearthBase = m.hearthBase;
    this.target.nightRatio = m.nightRatio;
    this.target.fogNear = m.fogNear;
    this.target.fogFar = m.fogFar;
  }

  /**
   * Continuous 0..24h scrubbing for the interactive Liquid Day Cycle slider.
   */
  setDayHour(hour) {
    const h = ((hour % 24) + 24) % 24;
    this.hour = h;
    // Keyframes around the 24h clock
    const stops = [
      { h: 0, m: MOODS.night },
      { h: 6.5, m: MOODS.dawn },
      { h: 12.5, m: MOODS.day },
      { h: 18.0, m: MOODS.dusk },
      { h: 22.5, m: MOODS.night },
      { h: 24, m: MOODS.night },
    ];
    let a = stops[0];
    let b = stops[1];
    for (let i = 0; i < stops.length - 1; i++) {
      if (h >= stops[i].h && h <= stops[i + 1].h) {
        a = stops[i];
        b = stops[i + 1];
        break;
      }
    }
    const span = Math.max(0.001, b.h - a.h);
    const t = (h - a.h) / span;
    const lerp = (x, y) => x + (y - x) * t;
    const lerpC = (dst, c1, c2) => dst.set(c1).lerp(new THREE.Color(c2), t);

    lerpC(this.target.horizon, a.m.horizon, b.m.horizon);
    lerpC(this.target.zenith, a.m.zenith, b.m.zenith);
    lerpC(this.target.glow, a.m.glow, b.m.glow);
    this.target.sunDir.copy(a.m.sunDir).lerp(b.m.sunDir, t);
    this.target.glowStrength = lerp(a.m.glowStrength, b.m.glowStrength);
    this.target.starOpacity = lerp(a.m.starOpacity, b.m.starOpacity);
    lerpC(this.target.hemiSky, a.m.hemiSky, b.m.hemiSky);
    lerpC(this.target.hemiGround, a.m.hemiGround, b.m.hemiGround);
    this.target.hemiIntensity = lerp(a.m.hemiIntensity, b.m.hemiIntensity);
    lerpC(this.target.moonColor, a.m.moonColor, b.m.moonColor);
    this.target.moonIntensity = lerp(a.m.moonIntensity, b.m.moonIntensity);
    lerpC(this.target.fillColor, a.m.fillColor, b.m.fillColor);
    this.target.fillIntensity = lerp(a.m.fillIntensity, b.m.fillIntensity);
    this.target.exposure = lerp(a.m.exposure, b.m.exposure);
    this.target.lampBase = lerp(a.m.lampBase, b.m.lampBase);
    this.target.hearthBase = lerp(a.m.hearthBase, b.m.hearthBase);
    this.target.nightRatio = lerp(a.m.nightRatio, b.m.nightRatio);
    this.target.fogNear = lerp(a.m.fogNear, b.m.fogNear);
    this.target.fogFar = lerp(a.m.fogFar, b.m.fogFar);

    if (h >= 5 && h < 9.5) this.mood = 'dawn';
    else if (h >= 9.5 && h < 16) this.mood = 'day';
    else if (h >= 16 && h < 20) this.mood = 'dusk';
    else this.mood = 'night';
  }

  getMoodConfig() {
    return this.target;
  }

  getNightRatio() {
    return this.currentNightRatio;
  }

  update() {
    const dt = Math.min(1, this.time.delta * 0.0038);
    const t = this.target;

    this.currentColors.horizon.lerp(t.horizon, dt);
    this.currentColors.zenith.lerp(t.zenith, dt);
    this.currentColors.glow.lerp(t.glow, dt);
    this.currentColors.hemiSky.lerp(t.hemiSky, dt);
    this.currentColors.hemiGround.lerp(t.hemiGround, dt);
    this.currentColors.moon.lerp(t.moonColor, dt);
    this.currentColors.fill.lerp(t.fillColor, dt);

    // Move directional light gently along the sky arc to cast moving shadows
    this.moonLight.position.copy(this.skyMaterial.uniforms.uSunDirection.value).normalize().multiplyScalar(18);
    this.moonLight.position.y = Math.max(5.5, this.moonLight.position.y);

    this.currentNightRatio += (t.nightRatio - this.currentNightRatio) * dt;

    // Update sky shader uniforms
    const u = this.skyMaterial.uniforms;
    u.uColorHorizon.value.copy(this.currentColors.horizon);
    u.uColorZenith.value.copy(this.currentColors.zenith);
    u.uColorGlow.value.copy(this.currentColors.glow);
    u.uSunDirection.value.lerp(t.sunDir, dt);
    u.uGlowStrength.value += (t.glowStrength - u.uGlowStrength.value) * dt;
    u.uStarOpacity.value += (t.starOpacity - u.uStarOpacity.value) * dt;
    u.uTime.value = this.time.elapsed;

    // Sync clear color & atmospheric horizon fog seamlessly
    this.renderer.setClearColor(this.currentColors.horizon);
    this.scene.fog.color.copy(this.currentColors.horizon);
    this.scene.fog.near += (t.fogNear - this.scene.fog.near) * dt;
    this.scene.fog.far += (t.fogFar - this.scene.fog.far) * dt;

    // Update directional & hemisphere lighting
    this.hemiLight.color.copy(this.currentColors.hemiSky);
    this.hemiLight.groundColor.copy(this.currentColors.hemiGround);
    this.hemiLight.intensity += (t.hemiIntensity - this.hemiLight.intensity) * dt;
    this.moonLight.color.copy(this.currentColors.moon);
    this.moonLight.intensity += (t.moonIntensity - this.moonLight.intensity) * dt;
    this.warmFill.color.copy(this.currentColors.fill);
    this.warmFill.intensity += (t.fillIntensity - this.warmFill.intensity) * dt;
    this.renderer.instance.toneMappingExposure +=
      (t.exposure - this.renderer.instance.toneMappingExposure) * dt;
  }

  destroy() {
    this.skyDome.geometry.dispose();
    this.skyMaterial.dispose();
  }
}
