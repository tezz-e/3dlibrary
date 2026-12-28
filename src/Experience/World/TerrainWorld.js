import * as THREE from 'three';

function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Deterministic alpine valley heightfield:
 * - Flat cozy terrace beneath the library cabin (r < 6.4)
 * - Shallow basin for the frozen pond on the front-left
 * - Rolling snowy hills and faceted low-poly mountain ring around the valley
 */
export function sampleTerrainHeight(x, z) {
  const distFromCenter = Math.hypot(x, z);

  // Subtle rolling snow hills
  const hills =
    Math.sin(x * 0.11 + 0.6) * Math.cos(z * 0.11 - 0.4) * 1.35 +
    Math.sin(x * 0.24 - z * 0.18) * 0.42 +
    Math.cos(x * 0.07 + z * 0.09) * 0.8;

  // Perimeter mountain ring rising smoothly beyond radius 15
  const mountainT = Math.max(0, (distFromCenter - 14.5) / 26);
  const mountainRidge =
    mountainT * mountainT * 18.0 *
    (0.72 + 0.45 * Math.sin(Math.atan2(z, x) * 5.0 + 1.1) + 0.25 * Math.cos(Math.atan2(z, x) * 9.0));

  // Keep front-right camera corridor slightly lower so the cabin stays cleanly framed
  const cameraCorridor = Math.exp(-((x - 9.0) ** 2 + (z - 10.0) ** 2) / 140);
  let h = hills * 0.72 + mountainRidge * (1 - cameraCorridor * 0.65) - 0.22;

  // Frozen pond basin near front-left (-6.5, 6.2)
  const pondDist = Math.hypot((x + 6.4) * 0.85, (z - 6.1) * 1.05);
  const pondMask = Math.max(0, 1 - pondDist / 4.4);
  const pondSmooth = pondMask * pondMask * (3 - 2 * pondMask);
  h = h * (1 - pondSmooth) + (-0.95) * pondSmooth;

  // Flat cabin terrace around (0, 0) so the timber chalet deck seats seamlessly
  const terraceBlend = Math.max(0, Math.min(1, (distFromCenter - 5.2) / 3.4));
  const terraceSmooth = terraceBlend * terraceBlend * (3 - 2 * terraceBlend);
  h = h * terraceSmooth + (-0.28) * (1 - terraceSmooth);

  return h;
}

export default class TerrainWorld {
  constructor(experience) {
    this.experience = experience;
    this.scene = experience.scene;
    this.time = experience.time;

    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.trees = [];
    this.lanternBulbs = [];
    this.lanternLights = [];

    this.buildTerrain();
    this.buildFrozenPond();
    this.buildSteppingPathAndLanterns();
    this.buildPineForest();
    this.buildBouldersFenceAndSnowman();
  }

  buildTerrain() {
    const size = 112;
    const segments = 58;
    const geo = new THREE.PlaneGeometry(size, size, segments, segments);
    geo.rotateX(-Math.PI * 0.5);

    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, sampleTerrainHeight(x, z));
    }
    geo.computeVertexNormals();

    // Color facets with crisp low-poly snow highlights, cool drift shadows & slate cliffs
    const norms = geo.attributes.normal;
    const colors = new Float32Array(pos.count * 3);
    const cSnow = new THREE.Color('#F2F6FC');
    const cDrift = new THREE.Color('#C8D9EE');
    const cRock = new THREE.Color('#5A687D');
    const cShore = new THREE.Color('#A9C2D8');
    const temp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const ny = norms.getY(i);
      const x = pos.getX(i);
      const z = pos.getZ(i);

      // Base snow tint with subtle cool drifts
      const driftNoise = (Math.sin(x * 0.32 + z * 0.25) + 1) * 0.5;
      temp.copy(cSnow).lerp(cDrift, driftNoise * 0.38);

      // Pond shore tint
      if (y < -0.35) {
        temp.lerp(cShore, Math.min(1, (-0.35 - y) * 1.4));
      }

      // Exposed rock on steeper low-poly mountain faces
      if (ny < 0.78 && y > 1.8) {
        const rockMix = Math.min(1, (0.78 - ny) * 3.8);
        temp.lerp(cRock, rockMix);
      }

      colors[i * 3] = temp.r;
      colors[i * 3 + 1] = temp.g;
      colors[i * 3 + 2] = temp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      flatShading: true,
      roughness: 0.9,
      metalness: 0.02,
    });

    this.terrainMesh = new THREE.Mesh(geo, mat);
    this.terrainMesh.receiveShadow = true;
    this.group.add(this.terrainMesh);
  }

  buildFrozenPond() {
    // Low-poly glossy frozen ice sheet nestled inside the pond depression
    const pondGeo = new THREE.CylinderGeometry(4.15, 4.15, 0.14, 18);
    pondGeo.scale(1.18, 1, 0.95);
    const pondMat = new THREE.MeshStandardMaterial({
      color: '#88C4DC',
      emissive: new THREE.Color('#1B4861'),
      emissiveIntensity: 0.22,
      roughness: 0.14,
      metalness: 0.28,
      flatShading: true,
    });
    const pond = new THREE.Mesh(pondGeo, pondMat);
    pond.position.set(-6.4, -0.52, 6.1);
    pond.receiveShadow = true;
    this.group.add(pond);

    // Subtle crisp snow-ice shimmer patches on top of the frozen pond
    const patchMat = new THREE.MeshStandardMaterial({
      color: '#E7F3FA',
      roughness: 0.75,
      flatShading: true,
    });
    [
      { x: -5.2, z: 5.5, r: 0.95, s: 1.4 },
      { x: -7.8, z: 6.9, r: 0.75, s: 1.1 },
    ].forEach((p) => {
      const patch = new THREE.Mesh(new THREE.CylinderGeometry(p.r, p.r * 1.15, 0.04, 7), patchMat);
      patch.scale.set(p.s, 1, 0.75);
      patch.position.set(p.x, -0.44, p.z);
      this.group.add(patch);
    });
  }

  buildSteppingPathAndLanterns() {
    const woodMat = new THREE.MeshStandardMaterial({
      color: '#6B472E',
      roughness: 0.82,
      flatShading: true,
    });
    const stoneMat = new THREE.MeshStandardMaterial({
      color: '#86909E',
      roughness: 0.86,
      flatShading: true,
    });

    // Timber planks leading off the cabin porch toward the valley path
    for (let i = 0; i < 4; i++) {
      const z = 3.9 + i * 0.52;
      const x = -0.35 + i * 0.2;
      const y = sampleTerrainHeight(x, z) + 0.05;
      const plank = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.09, 0.34), woodMat);
      plank.position.set(x, y, z);
      plank.rotation.y = 0.22;
      plank.receiveShadow = true;
      plank.castShadow = true;
      this.group.add(plank);
    }

    // Curved stepping stones arcing toward the pond and trailhead
    const stones = [
      [0.6, 6.2, 0.42],
      [0.2, 7.1, 0.38],
      [-0.65, 7.75, 0.45],
      [-1.7, 7.95, 0.4],
      [-2.8, 7.6, 0.44],
      [1.7, 5.5, 0.36],
      [2.85, 5.1, 0.42],
      [4.1, 5.05, 0.38],
    ];
    stones.forEach(([x, z, r], i) => {
      const y = sampleTerrainHeight(x, z) + 0.03;
      const stone = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.12, 0.1, 6), stoneMat);
      stone.position.set(x, y, z);
      stone.rotation.y = i * 0.9;
      stone.receiveShadow = true;
      this.group.add(stone);
    });

    // Bruno Simon PoleLights-inspired warm low-poly lanterns along the snowy path
    const poleMat = new THREE.MeshStandardMaterial({
      color: '#2B2B30',
      roughness: 0.65,
      metalness: 0.5,
      flatShading: true,
    });
    const lanternPositions = [
      [1.45, 4.3],
      [-1.65, 4.5],
      [-2.55, 8.2],
      [4.75, 4.4],
      [4.65, -2.1],
    ];

    lanternPositions.forEach(([x, z], idx) => {
      const y = sampleTerrainHeight(x, z);
      const pole = new THREE.Group();
      pole.position.set(x, y, z);

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 0.16, 6), poleMat);
      base.position.y = 0.08;
      pole.add(base);

      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 2.05, 6), poleMat);
      post.position.y = 1.05;
      post.castShadow = true;
      pole.add(post);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.055, 0.055), poleMat);
      arm.position.set(0.18, 2.02, 0);
      pole.add(arm);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.18, 5), poleMat);
      cap.position.set(0.35, 1.98, 0);
      pole.add(cap);

      const bulbMat = new THREE.MeshBasicMaterial({ color: '#FFD280' });
      const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), bulbMat);
      bulb.position.set(0.35, 1.82, 0);
      pole.add(bulb);
      this.lanternBulbs.push(bulbMat);

      // Soft warm pool of light on the snow from key path lanterns
      if (idx < 3) {
        const light = new THREE.PointLight('#FFBA66', 2.2, 7.5, 1.7);
        light.position.set(0.35, 1.72, 0);
        pole.add(light);
        this.lanternLights.push(light);
      }

      this.group.add(pole);
    });
  }

  buildPineForest() {
    const rand = seededRandom(314);
    const trunkMat = new THREE.MeshStandardMaterial({
      color: '#4B3221',
      roughness: 0.9,
      flatShading: true,
    });
    const pineDark = new THREE.MeshStandardMaterial({
      color: '#21453B',
      roughness: 0.86,
      flatShading: true,
    });
    const pineMid = new THREE.MeshStandardMaterial({
      color: '#2B5748',
      roughness: 0.86,
      flatShading: true,
    });
    const snowCapMat = new THREE.MeshStandardMaterial({
      color: '#F2F6FC',
      roughness: 0.88,
      flatShading: true,
    });

    const treeSpots = [];
    // Curated hero pines right outside the cabin window & around the pond
    const hero = [
      [-5.6, -1.3, 1.25],
      [-6.5, 0.4, 1.48],
      [-5.4, 2.0, 1.1],
      [6.4, -3.5, 1.35],
      [7.2, -0.4, 1.12],
      [6.0, 2.5, 0.98],
      [-9.8, 3.8, 1.32],
      [-8.5, -4.6, 1.42],
      [-3.5, -6.4, 1.55],
      [1.2, -7.2, 1.38],
      [4.8, -6.6, 1.25],
    ];
    hero.forEach((h) => treeSpots.push(h));

    // Organic ring of low-poly pines across the snowy slopes
    for (let i = 0; i < 42; i++) {
      const angle = rand() * Math.PI * 2;
      const dist = 9.5 + rand() * 19.5;
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist;

      // Leave clear view cone toward the cabin front-right and keep trees out of the pond
      const inPond = Math.hypot(x + 6.4, z - 6.1) < 5.0;
      const inCameraCorridor = x > 1.5 && z > 2.5 && dist < 18.0;
      const inPath = Math.abs(x) < 2.6 && z > 3.0 && z < 9.0;
      if (inPond || inCameraCorridor || inPath) continue;

      treeSpots.push([x, z, 0.85 + rand() * 0.95]);
    }

    treeSpots.forEach(([x, z, s], idx) => {
      const y = sampleTerrainHeight(x, z);
      const tree = new THREE.Group();
      tree.position.set(x, y - 0.08, z);
      tree.scale.setScalar(s);
      tree.rotation.y = rand() * Math.PI * 2;

      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.85, 5), trunkMat);
      trunk.position.y = 0.42;
      trunk.castShadow = true;
      tree.add(trunk);

      const pMat = idx % 2 === 0 ? pineDark : pineMid;
      const tiers = [
        { y: 1.15, r: 1.05, h: 1.55 },
        { y: 2.02, r: 0.82, h: 1.38 },
        { y: 2.78, r: 0.56, h: 1.15 },
      ];
      tiers.forEach((t) => {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 5), pMat);
        cone.position.y = t.y;
        cone.castShadow = true;
        cone.receiveShadow = true;
        tree.add(cone);

        const cap = new THREE.Mesh(
          new THREE.ConeGeometry(t.r * 0.68, t.h * 0.42, 5),
          snowCapMat
        );
        cap.position.y = t.y + t.h * 0.31;
        tree.add(cap);
      });

      this.group.add(tree);
      this.trees.push({
        group: tree,
        phase: rand() * Math.PI * 2,
        amp: 0.015 + rand() * 0.018,
      });
    });
  }

  buildBouldersFenceAndSnowman() {
    const rockMat = new THREE.MeshStandardMaterial({
      color: '#697485',
      roughness: 0.88,
      flatShading: true,
    });
    const snowMat = new THREE.MeshStandardMaterial({
      color: '#F4F7FC',
      roughness: 0.9,
      flatShading: true,
    });
    const woodMat = new THREE.MeshStandardMaterial({
      color: '#62422B',
      roughness: 0.86,
      flatShading: true,
    });

    // Faceted low-poly snow-dusted boulders around the pond & terrace edge
    const boulders = [
      [-3.1, 4.9, 0.62],
      [-9.8, 6.2, 0.82],
      [-6.8, 9.6, 0.72],
      [5.4, 0.8, 0.55],
      [4.5, -4.8, 0.9],
      [-1.5, -4.9, 0.76],
    ];
    boulders.forEach(([x, z, s], i) => {
      const y = sampleTerrainHeight(x, z);
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rockMat);
      rock.position.set(x, y + s * 0.28, z);
      rock.scale.set(1.2, 0.72, 1.0);
      rock.rotation.set(i * 0.4, i * 1.1, 0);
      rock.castShadow = true;
      rock.receiveShadow = true;
      this.group.add(rock);

      const cap = new THREE.Mesh(new THREE.DodecahedronGeometry(s * 0.78, 0), snowMat);
      cap.position.set(x, y + s * 0.58, z);
      cap.scale.set(1.0, 0.35, 0.88);
      this.group.add(cap);
    });

    // Short rustic timber fence bordering the cabin's right snowy overlook
    const fencePosts = [
      [4.2, 3.2],
      [5.1, 2.3],
      [5.6, 1.2],
    ];
    fencePosts.forEach(([x, z]) => {
      const y = sampleTerrainHeight(x, z);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.82, 0.14), woodMat);
      post.position.set(x, y + 0.36, z);
      post.castShadow = true;
      this.group.add(post);
    });
    for (let i = 0; i < fencePosts.length - 1; i++) {
      const [x1, z1] = fencePosts[i];
      const [x2, z2] = fencePosts[i + 1];
      const mx = (x1 + x2) * 0.5;
      const mz = (z1 + z2) * 0.5;
      const my = sampleTerrainHeight(mx, mz);
      const len = Math.hypot(x2 - x1, z2 - z1);
      const angle = Math.atan2(x2 - x1, z2 - z1);
      [0.32, 0.62].forEach((h) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, len), woodMat);
        rail.position.set(mx, my + h, mz);
        rail.rotation.y = angle;
        this.group.add(rail);
      });
    }

    // Charming low-poly snowman waving near the frozen pond
    const smX = -2.2;
    const smZ = 6.2;
    const smY = sampleTerrainHeight(smX, smZ);
    const snowman = new THREE.Group();
    snowman.position.set(smX, smY, smZ);
    snowman.rotation.y = 0.7;

    const b1 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.36, 1), snowMat);
    b1.position.y = 0.28;
    b1.castShadow = true;
    snowman.add(b1);

    const b2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 1), snowMat);
    b2.position.y = 0.74;
    b2.castShadow = true;
    snowman.add(b2);

    const b3 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.19, 1), snowMat);
    b3.position.y = 1.09;
    b3.castShadow = true;
    snowman.add(b3);

    const scarf = new THREE.Mesh(
      new THREE.TorusGeometry(0.2, 0.055, 6, 10),
      new THREE.MeshStandardMaterial({ color: '#B85D32', flatShading: true })
    );
    scarf.rotation.x = Math.PI * 0.5;
    scarf.position.y = 0.94;
    snowman.add(scarf);

    const nose = new THREE.Mesh(
      new THREE.ConeGeometry(0.04, 0.22, 5),
      new THREE.MeshStandardMaterial({ color: '#FF7B29', flatShading: true })
    );
    nose.rotation.x = Math.PI * 0.5;
    nose.position.set(0, 1.09, 0.24);
    snowman.add(nose);

    this.group.add(snowman);
  }

  update(windFactor = 1.0, nightRatio = 1.0) {
    const t = this.time.elapsed;
    // Gentle breeze sway across the low-poly forest
    for (let i = 0; i < this.trees.length; i++) {
      const tr = this.trees[i];
      tr.group.rotation.z = Math.sin(t * 1.15 * windFactor + tr.phase) * tr.amp * windFactor;
      tr.group.rotation.x = Math.cos(t * 0.85 * windFactor + tr.phase) * tr.amp * 0.65 * windFactor;
    }

    // Lantern glow ramps warmly toward dusk/night
    for (let i = 0; i < this.lanternLights.length; i++) {
      this.lanternLights[i].intensity = 0.4 + nightRatio * 2.5;
    }
    const bulbColor = nightRatio > 0.35 ? '#FFD280' : '#F4E3C1';
    for (let i = 0; i < this.lanternBulbs.length; i++) {
      this.lanternBulbs[i].color.set(bulbColor);
    }
  }
}
