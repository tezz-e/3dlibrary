import * as THREE from 'three';
import { BOOKS, SHELF_BAYS, getBayForCategory } from '../../data/books.js';
import {
  createBookCoverTexture,
  createBookSpineTexture,
  createNoiseTexture,
  createPlasterWallTexture,
  createRugTexture,
  createShelfPlaqueTexture,
  createWoodFloorTexture,
} from '../Utils/ProceduralTextures.js';
import windowFrostVertex from '../shaders/windowFrost/vertex.glsl?raw';
import windowFrostFragment from '../shaders/windowFrost/fragment.glsl?raw';
import CoffeeSteam from './CoffeeSteam.js';

function createRoundedBox(w, h, d, color, roughness = 0.65, metalness = 0.05) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    flatShading: true,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export default class LibraryRoom {
  constructor(experience) {
    this.experience = experience;
    this.scene = experience.scene;
    this.time = experience.time;
    this.environment = experience.world ? experience.world.environment : null;

    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.noiseTexture = createNoiseTexture(128);
    this.interactiveObjects = [];
    this.bookMeshes = new Map(); // bookId -> entry with status visualizers
    this.bayPlaques = new Map(); // category -> { mesh, glowMat }
    this.highlightedIds = null; // Set<bookId> | null
    this.hoveredBookId = null;
    this.borrowedBookIds = new Set();
    this.lampOn = true;
    this.selectedBookId = BOOKS[0].id;
    this.borrowedCount = 3;
    this.emberMeshes = [];
    this.candleFlame = null;
    this.spineTextures = [];
    this.plaqueTextures = [];

    this.buildBaseAndWalls();
    this.buildExteriorSnowScene();
    this.buildBookshelf();
    this.buildHearth();
    this.buildFestiveProps();
    this.buildReadingDesk();
    this.buildReadingCorner();
    this.buildLightingDetails();
    this.buildSteam();
    this.setSelectedBook(BOOKS[0]);
  }

  buildBaseAndWalls() {
    const floorTex = createWoodFloorTexture();
    const wallTex = createPlasterWallTexture('#EDE1D3');
    const rugTex = createRugTexture();

    // Beveled diorama wooden plinth
    const plinth = createRoundedBox(7.2, 0.34, 7.2, '#4A3122', 0.72, 0.04);
    plinth.position.set(0, -0.17, 0);
    this.group.add(plinth);

    const plinthTrim = createRoundedBox(7.32, 0.08, 7.32, '#342217', 0.75, 0.05);
    plinthTrim.position.set(0, -0.32, 0);
    this.group.add(plinthTrim);

    // Oak plank floor
    const floorGeo = new THREE.PlaneGeometry(7.0, 7.0);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.76,
      metalness: 0.04,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI * 0.5;
    floor.position.set(0, 0.002, 0);
    floor.receiveShadow = true;
    this.group.add(floor);

    // Woven wool rug under desk & armchair
    const rugGeo = new THREE.BoxGeometry(4.25, 0.024, 3.2);
    const rugMat = new THREE.MeshStandardMaterial({
      map: rugTex,
      roughness: 0.96,
      metalness: 0.0,
    });
    const rug = new THREE.Mesh(rugGeo, rugMat);
    rug.position.set(0.35, 0.012, 0.55);
    rug.receiveShadow = true;
    this.group.add(rug);

    // Back wall (Z = -3.38)
    const wallMat = new THREE.MeshStandardMaterial({
      map: wallTex,
      roughness: 0.92,
      metalness: 0.0,
    });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(7.0, 4.4, 0.26), wallMat);
    backWall.position.set(0, 2.2, -3.38);
    backWall.receiveShadow = true;
    backWall.castShadow = true;
    this.group.add(backWall);

    // Left wall (X = -3.38) built around a clear window opening (z: -1.35..1.35, y: 0.95..3.45)
    // Use aspect-matched plaster material so horizontal header/sill strips never stretch.
    const wallMatClean = new THREE.MeshStandardMaterial({
      color: '#EAE0D2',
      roughness: 0.92,
      metalness: 0.0,
    });
    const lwBottom = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.95, 7.0), wallMatClean);
    lwBottom.position.set(-3.38, 0.475, 0);
    lwBottom.receiveShadow = true;
    lwBottom.castShadow = true;
    this.group.add(lwBottom);

    const lwTop = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.95, 7.0), wallMatClean);
    lwTop.position.set(-3.38, 3.925, 0);
    lwTop.receiveShadow = true;
    lwTop.castShadow = true;
    this.group.add(lwTop);

    const lwBack = new THREE.Mesh(new THREE.BoxGeometry(0.26, 2.5, 2.15), wallMatClean);
    lwBack.position.set(-3.38, 2.2, -2.425);
    lwBack.receiveShadow = true;
    lwBack.castShadow = true;
    this.group.add(lwBack);

    const lwFront = new THREE.Mesh(new THREE.BoxGeometry(0.26, 2.5, 2.15), wallMatClean);
    lwFront.position.set(-3.38, 2.2, 2.425);
    lwFront.receiveShadow = true;
    lwFront.castShadow = true;
    this.group.add(lwFront);

    // Crown molding & dark walnut baseboards
    const crownBack = createRoundedBox(7.06, 0.14, 0.34, '#3B281E', 0.65);
    crownBack.position.set(0, 4.42, -3.38);
    this.group.add(crownBack);

    const crownLeft = createRoundedBox(0.34, 0.14, 7.06, '#3B281E', 0.65);
    crownLeft.position.set(-3.38, 4.42, 0);
    this.group.add(crownLeft);

    const baseBack = createRoundedBox(6.8, 0.18, 0.08, '#4E3424', 0.72);
    baseBack.position.set(0, 0.09, -3.22);
    this.group.add(baseBack);

    const baseLeft = createRoundedBox(0.08, 0.18, 6.8, '#4E3424', 0.72);
    baseLeft.position.set(-3.22, 0.09, 0);
    this.group.add(baseLeft);

    // Window frame, deep sill, mullions & custom GLSL frost glass
    const sill = createRoundedBox(0.46, 0.1, 2.94, '#593B28', 0.62);
    sill.position.set(-3.28, 0.94, 0);
    this.group.add(sill);

    const frameTop = createRoundedBox(0.32, 0.12, 2.86, '#4B3122', 0.65);
    frameTop.position.set(-3.38, 3.45, 0);
    this.group.add(frameTop);

    [-1.35, 1.35].forEach((zPos) => {
      const jamb = createRoundedBox(0.32, 2.52, 0.12, '#4B3122', 0.65);
      jamb.position.set(-3.38, 2.2, zPos);
      this.group.add(jamb);
    });

    // Cross mullions
    const mullionV = createRoundedBox(0.08, 2.48, 0.07, '#4B3122', 0.65);
    mullionV.position.set(-3.4, 2.2, 0);
    this.group.add(mullionV);

    const mullionH1 = createRoundedBox(0.08, 0.06, 2.66, '#4B3122', 0.65);
    mullionH1.position.set(-3.4, 2.55, 0);
    this.group.add(mullionH1);

    const mullionH2 = createRoundedBox(0.08, 0.06, 2.66, '#4B3122', 0.65);
    mullionH2.position.set(-3.4, 1.72, 0);
    this.group.add(mullionH2);

    // Frosted window pane using our custom GLSL shader
    this.frostMaterial = new THREE.ShaderMaterial({
      vertexShader: windowFrostVertex,
      fragmentShader: windowFrostFragment,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uNoiseTexture: { value: this.noiseTexture },
        uTime: { value: 0 },
        uFrostColor: { value: new THREE.Color('#DCEBFF') },
        uTintColor: { value: new THREE.Color('#4B72A3') },
      },
    });
    const glassPane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.68, 2.48),
      this.frostMaterial
    );
    glassPane.rotation.y = Math.PI * 0.5;
    glassPane.position.set(-3.42, 2.2, 0);
    this.group.add(glassPane);

    // Small snow drift resting on the outer window sill
    const sillSnow = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 12, 8),
      new THREE.MeshStandardMaterial({ color: '#F0F5FA', roughness: 0.9 })
    );
    sillSnow.scale.set(0.7, 0.28, 7.6);
    sillSnow.position.set(-3.55, 1.01, 0);
    this.group.add(sillSnow);

    // Small potted winter rosemary/pine on the inside window sill
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.1, 0.2, 14),
      new THREE.MeshStandardMaterial({ color: '#B86A4B', roughness: 0.78 })
    );
    pot.position.set(-3.2, 1.09, 0.9);
    pot.castShadow = true;
    this.group.add(pot);

    const plantMat = new THREE.MeshStandardMaterial({ color: '#315C46', roughness: 0.85 });
    const plantTop = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.36, 7), plantMat);
    plantTop.position.set(-3.2, 1.32, 0.9);
    plantTop.castShadow = true;
    this.group.add(plantTop);

    const plantCap = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.22, 7),
      new THREE.MeshStandardMaterial({ color: '#3C6E54', roughness: 0.85 })
    );
    plantCap.position.set(-3.2, 1.48, 0.9);
    this.group.add(plantCap);

    // Warm string-light dots draped along the upper window frame
    const fairyMat = new THREE.MeshBasicMaterial({ color: '#FFE1A3' });
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      const z = -1.25 + t * 2.5;
      const sag = Math.sin(t * Math.PI) * 0.14;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), fairyMat);
      bulb.position.set(-3.22, 3.36 - sag, z);
      this.group.add(bulb);
    }
  }

  buildExteriorSnowScene() {
    // Low-poly chalet roof snow caps, exterior stone chimney, foundation drifts & porch steps.
    // The full surrounding valley, pines, pond & mountains live in TerrainWorld.js.
    const snowMat = new THREE.MeshStandardMaterial({
      color: '#F4F7FC',
      roughness: 0.9,
      flatShading: true,
    });
    const stoneMat = new THREE.MeshStandardMaterial({
      color: '#6E7480',
      roughness: 0.88,
      flatShading: true,
    });
    const timberMat = new THREE.MeshStandardMaterial({
      color: '#4E3322',
      roughness: 0.78,
      flatShading: true,
    });

    // Snow-laden pitched eaves crowning the cutaway walls
    const backEave = new THREE.Mesh(new THREE.BoxGeometry(7.55, 0.24, 0.72), snowMat);
    backEave.position.set(0, 4.58, -3.44);
    backEave.rotation.x = -0.18;
    backEave.castShadow = true;
    backEave.receiveShadow = true;
    this.group.add(backEave);

    const leftEave = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.24, 7.55), snowMat);
    leftEave.position.set(-3.44, 4.58, 0);
    leftEave.rotation.z = 0.18;
    leftEave.castShadow = true;
    leftEave.receiveShadow = true;
    this.group.add(leftEave);

    // Exterior timber log siding accents (POLYSCAN3D low-poly cabin feel)
    [
      [-3.52, -3.52],
      [3.52, -3.52],
      [-3.52, 3.52],
    ].forEach(([cx, cz]) => {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.26, 4.55, 0.26), timberMat);
      beam.position.set(cx, 2.27, cz);
      beam.castShadow = true;
      this.group.add(beam);
    });

    // Subtle horizontal wooden log trim bands along back & left exterior walls
    const logTrimMat = new THREE.MeshStandardMaterial({
      color: '#6B462D',
      roughness: 0.85,
      flatShading: true,
    });
    for (let i = 0; i < 6; i++) {
      const ly = 0.45 + i * 0.68;
      const backLog = new THREE.Mesh(new THREE.BoxGeometry(7.24, 0.14, 0.08), logTrimMat);
      backLog.position.set(0, ly, -3.54);
      this.group.add(backLog);

      const leftLog = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 7.24), logTrimMat);
      leftLog.position.set(-3.54, ly, 0);
      this.group.add(leftLog);
    }

    // Exterior warm fairy lights strung beneath the snow-laden roof eaves
    const eaveBulbMat = new THREE.MeshBasicMaterial({ color: '#FFE099' });
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      const bx = -3.1 + t * 6.2;
      const bulbB = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), eaveBulbMat);
      bulbB.position.set(bx, 4.32 - Math.sin(t * Math.PI) * 0.12, -3.22);
      this.group.add(bulbB);

      const bz = -3.0 + t * 6.0;
      const bulbL = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), eaveBulbMat);
      bulbL.position.set(-3.22, 4.32 - Math.sin(t * Math.PI) * 0.12, bz);
      this.group.add(bulbL);
    }

    // Exterior stone chimney rising behind the fireplace hearth
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.18, 5.4, 0.92), stoneMat);
    chimney.position.set(2.05, 2.7, -3.86);
    chimney.castShadow = true;
    chimney.receiveShadow = true;
    this.group.add(chimney);

    const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.22, 1.12), stoneMat);
    chimneyCap.position.set(2.05, 5.48, -3.86);
    chimneyCap.castShadow = true;
    this.group.add(chimneyCap);

    const chimneySnow = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.14, 1.02), snowMat);
    chimneySnow.position.set(2.05, 5.65, -3.86);
    this.group.add(chimneySnow);

    this.chimneySmokeOrigin = new THREE.Vector3(2.05, 5.72, -3.86);

    // Front wooden porch steps descending onto the snowy stepping path
    const step1 = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.16, 0.56), timberMat);
    step1.position.set(-0.35, -0.09, 3.82);
    step1.castShadow = true;
    step1.receiveShadow = true;
    this.group.add(step1);

    // Low-poly snow drifts tucked organically around the cabin foundation
    const drifts = [
      { x: -3.72, z: -2.3, s: [0.95, 0.42, 1.65] },
      { x: -3.78, z: 2.2, s: [1.05, 0.46, 1.55] },
      { x: -2.1, z: -3.85, s: [1.8, 0.48, 0.95] },
      { x: 0.75, z: -3.9, s: [1.5, 0.44, 0.9] },
      { x: 3.4, z: -3.65, s: [1.1, 0.42, 1.1] },
      { x: 3.72, z: -1.4, s: [0.9, 0.36, 1.4] },
      { x: 2.8, z: 3.65, s: [1.1, 0.34, 0.72] },
      { x: -2.65, z: 3.68, s: [1.2, 0.36, 0.76] },
    ];
    drifts.forEach((d) => {
      const drift = new THREE.Mesh(new THREE.IcosahedronGeometry(0.65, 1), snowMat);
      drift.position.set(d.x, -0.18, d.z);
      drift.scale.set(...d.s);
      drift.receiveShadow = true;
      this.group.add(drift);
    });
  }

  buildBookshelf() {
    const shelfGroup = new THREE.Group();
    shelfGroup.position.set(-0.95, 0, -2.96);
    this.group.add(shelfGroup);

    const oak = '#6C472E';
    const darkOak = '#4D311E';

    // Outer bookcase shell (width 3.6, height 3.55, depth 0.56)
    const backPanel = createRoundedBox(3.56, 3.5, 0.06, darkOak, 0.78);
    backPanel.position.set(0, 1.75, -0.24);
    shelfGroup.add(backPanel);

    [-1.78, 1.78].forEach((x) => {
      const side = createRoundedBox(0.12, 3.55, 0.56, oak, 0.68);
      side.position.set(x, 1.775, 0);
      shelfGroup.add(side);
    });

    const topCap = createRoundedBox(3.84, 0.14, 0.68, '#4E3220', 0.62);
    topCap.position.set(0, 3.58, 0.04);
    shelfGroup.add(topCap);

    const kickPlate = createRoundedBox(3.64, 0.22, 0.54, '#3D2618', 0.72);
    kickPlate.position.set(0, 0.11, 0);
    shelfGroup.add(kickPlate);

    // 4 shelf boards + warm recessed LED strips + fascia bay plaques
    const rowY = [0.26, 1.06, 1.86, 2.66];
    const glowMat = new THREE.MeshBasicMaterial({
      color: '#FFCE8F',
      transparent: true,
      opacity: 0.72,
    });

    rowY.forEach((y) => {
      const board = createRoundedBox(3.5, 0.08, 0.56, oak, 0.66);
      board.position.set(0, y, 0.01);
      shelfGroup.add(board);

      const strip = new THREE.Mesh(new THREE.BoxGeometry(3.26, 0.025, 0.04), glowMat);
      strip.position.set(0, y + 0.74, -0.14);
      shelfGroup.add(strip);
    });

    // Center vertical divider separating left column (col 0) & right column (col 1)
    const divider = createRoundedBox(0.09, 3.22, 0.52, oak, 0.68);
    divider.position.set(0, 1.86, 0.0);
    shelfGroup.add(divider);

    // Mount brass-framed category plaques onto every physical shelf bay fascia (rows 1, 2, 3)
    SHELF_BAYS.forEach((bay) => {
      const bayX = bay.col === 0 ? -0.9 : 0.9;
      const plaqueY = rowY[bay.row] - 0.005;
      const plaqueTex = createShelfPlaqueTexture(bay.code, bay.short, bay.color);
      this.plaqueTextures.push(plaqueTex);
      const plaqueMat = new THREE.MeshBasicMaterial({ map: plaqueTex });
      const plaque = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.18, 0.025), [
        new THREE.MeshStandardMaterial({ color: '#B8924E', roughness: 0.35, metalness: 0.7 }),
        new THREE.MeshStandardMaterial({ color: '#B8924E', roughness: 0.35, metalness: 0.7 }),
        new THREE.MeshStandardMaterial({ color: '#B8924E', roughness: 0.35, metalness: 0.7 }),
        new THREE.MeshStandardMaterial({ color: '#B8924E', roughness: 0.35, metalness: 0.7 }),
        plaqueMat,
        new THREE.MeshStandardMaterial({ color: '#1B1613' }),
      ]);
      plaque.position.set(bayX, plaqueY, 0.305);
      plaque.userData = {
        type: 'bay',
        category: bay.id,
        label: bay.shelfLocation,
        hint: 'Click to filter this shelf bay',
      };
      shelfGroup.add(plaque);
      this.interactiveObjects.push(plaque);

      // Subtle glowing underline under active/hovered bay plaque
      const bayGlowMat = new THREE.MeshBasicMaterial({
        color: bay.color,
        transparent: true,
        opacity: 0.35,
      });
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.022, 0.03), bayGlowMat);
      bar.position.set(bayX, rowY[bay.row] + 0.045, 0.28);
      shelfGroup.add(bar);
      this.bayPlaques.set(bay.id, { plaque, glowMat: bayGlowMat, color: bay.color });
    });

    // Bottom row (row 0): Clear physical Returns Crate & Reading Archive plaques
    [
      { col: 0, code: 'R1', short: 'RETURNS / HOLDS', color: '#D97E2E' },
      { col: 1, code: 'R2', short: 'ARCHIVE / FOLIOS', color: '#5E6B7A' },
    ].forEach((b) => {
      const bx = b.col === 0 ? -0.9 : 0.9;
      const tex = createShelfPlaqueTexture(b.code, b.short, b.color);
      this.plaqueTextures.push(tex);
      const plaque = new THREE.Mesh(
        new THREE.PlaneGeometry(1.18, 0.17),
        new THREE.MeshBasicMaterial({ map: tex })
      );
      plaque.position.set(bx, rowY[0] - 0.005, 0.315);
      shelfGroup.add(plaque);
    });

    // Decorative wooden holds crate in R1 (bottom-left)
    const crateMat = new THREE.MeshStandardMaterial({ color: '#8A5D3B', roughness: 0.78, flatShading: true });
    const crate = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.34, 0.42), crateMat);
    crate.position.set(-0.9, rowY[0] + 0.21, 0.06);
    crate.castShadow = true;
    shelfGroup.add(crate);

    // Subtle archive folios stacked flat in R2 (bottom-right)
    ['#3D4E5E', '#6B4837', '#2E5448'].forEach((col, i) => {
      const folio = createRoundedBox(0.95, 0.09, 0.38, col, 0.72);
      folio.position.set(0.9 + (i % 2 === 0 ? -0.05 : 0.05), rowY[0] + 0.085 + i * 0.095, 0.04);
      folio.rotation.y = (i - 1) * 0.07;
      shelfGroup.add(folio);
    });

    // Populate EVERY catalog book strictly inside its matching category bay with readable spines + status markers!
    const fillerPalette = ['#534337', '#3D4C46', '#694F3E', '#444C5C'];
    SHELF_BAYS.forEach((bay) => {
      const shelfSurfaceY = rowY[bay.row] + 0.04;
      const bayBooks = BOOKS.filter((b) => b.category === bay.id);
      const startX = bay.col === 0 ? -1.52 : 0.24;
      let cursorX = startX;

      bayBooks.forEach((bookData, idx) => {
        const w = 0.21;
        const h = 0.56 + ((idx + bay.row) % 2) * 0.055;
        const d = 0.34;

        const spineTex = createBookSpineTexture(bookData, bay.color);
        this.spineTextures.push(spineTex);

        const bodyMat = new THREE.MeshStandardMaterial({
          color: bookData.spineColor,
          roughness: 0.58,
          metalness: 0.06,
          flatShading: true,
        });
        const pageMat = new THREE.MeshStandardMaterial({ color: '#F0E6D5', roughness: 0.85 });
        const spineMat = new THREE.MeshStandardMaterial({
          map: spineTex,
          roughness: 0.45,
          metalness: 0.08,
        });

        const bookMesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [
          bodyMat, // +X
          bodyMat, // -X
          pageMat, // +Y
          pageMat, // -Y
          spineMat, // +Z (facing the user with crisp readable title!)
          bodyMat, // -Z
        ]);
        bookMesh.castShadow = true;
        bookMesh.receiveShadow = true;

        const baseX = cursorX + w * 0.5;
        const baseZ = 0.08;
        bookMesh.position.set(baseX, shelfSurfaceY + h * 0.5, baseZ);

        // Status Beacon LED on top-front edge (Green=Available, Amber=Waitlist, Hidden/Dim when Borrowed)
        const beaconMat = new THREE.MeshBasicMaterial({ color: '#22E58B' });
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), beaconMat);
        beacon.position.set(0, h * 0.5 + 0.015, d * 0.5 - 0.03);
        bookMesh.add(beacon);

        // Saved-to-Bookshelf silk ribbon draped over the front top of the spine
        const ribbonMat = new THREE.MeshStandardMaterial({
          color: '#FF7700',
          emissive: new THREE.Color('#FF7700'),
          emissiveIntensity: 0.25,
          roughness: 0.5,
        });
        const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.24, 0.018), ribbonMat);
        ribbon.position.set(w * 0.24, h * 0.38, d * 0.5 + 0.012);
        ribbon.visible = false;
        bookMesh.add(ribbon);

        // Amber "HOLD" clip tag for unavailable/waitlist books
        const holdTag = new THREE.Mesh(
          new THREE.BoxGeometry(w * 0.72, 0.065, 0.025),
          new THREE.MeshBasicMaterial({ color: '#FF9B26' })
        );
        holdTag.position.set(0, -h * 0.38, d * 0.5 + 0.02);
        holdTag.visible = false;
        bookMesh.add(holdTag);

        // Subtle recessed ghost spacer marking an empty slot when you borrowed this book to the desk
        const ghostMat = new THREE.MeshBasicMaterial({
          color: '#FFB066',
          wireframe: true,
          transparent: true,
          opacity: 0.65,
        });
        const ghostSlot = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, h * 0.96, d * 0.9), ghostMat);
        ghostSlot.position.set(baseX, shelfSurfaceY + h * 0.5, baseZ);
        ghostSlot.visible = false;
        shelfGroup.add(ghostSlot);

        // Selected book halo ring dot
        const indicator = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.04, 0),
          new THREE.MeshBasicMaterial({ color: '#FFF4CE' })
        );
        indicator.position.set(0, h * 0.5 + 0.1, d * 0.5);
        indicator.visible = false;
        bookMesh.add(indicator);

        bookMesh.userData = {
          type: 'book',
          bookId: bookData.id,
          title: bookData.title,
          author: bookData.author,
          category: bookData.category,
          bayCode: bay.code,
          statusLabel: 'Available on shelf',
        };

        shelfGroup.add(bookMesh);
        this.interactiveObjects.push(bookMesh);
        this.bookMeshes.set(bookData.id, {
          mesh: bookMesh,
          bodyMat,
          spineMat,
          baseZ,
          targetZ: baseZ,
          data: bookData,
          beacon,
          beaconMat,
          ribbon,
          ribbonMat,
          holdTag,
          ghostSlot,
          indicator,
          status: 'available',
        });
        cursorX += w + 0.055;
      });

      // Add 2-3 calm muted filler volumes to round out each bay nicely
      const remaining = (bay.col === 0 ? -0.14 : 1.62) - cursorX;
      const fillerCount = Math.max(0, Math.floor(remaining / 0.14));
      for (let f = 0; f < Math.min(3, fillerCount); f++) {
        const fw = 0.095;
        const fh = 0.44 + (f % 2) * 0.06;
        const filler = createRoundedBox(
          fw,
          fh,
          0.26,
          fillerPalette[(f + bay.row + bay.col) % fillerPalette.length],
          0.84,
          0.02
        );
        filler.position.set(cursorX + fw * 0.5 + 0.08, shelfSurfaceY + fh * 0.5, -0.02);
        if (f === fillerCount - 1) filler.rotation.z = -0.14;
        shelfGroup.add(filler);
        cursorX += fw + 0.04;
      }
    });

    // Small ceramic vase on top of bookcase for warmth
    const vase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.14, 0.32, 12),
      new THREE.MeshStandardMaterial({ color: '#EAE0D2', roughness: 0.42, flatShading: true })
    );
    vase.position.set(-1.35, 3.81, 0.02);
    shelfGroup.add(vase);
  }

  buildHearth() {
    const hearth = new THREE.Group();
    hearth.position.set(2.05, 0, -2.92);
    this.group.add(hearth);

    const plasterMat = '#DFD2C3';
    const stoneMat = '#5C5048';

    // Mantel surround
    const leftPillar = createRoundedBox(0.32, 1.5, 0.62, plasterMat, 0.85);
    leftPillar.position.set(-0.76, 0.75, 0);
    hearth.add(leftPillar);

    const rightPillar = createRoundedBox(0.32, 1.5, 0.62, plasterMat, 0.85);
    rightPillar.position.set(0.76, 0.75, 0);
    hearth.add(rightPillar);

    const header = createRoundedBox(1.84, 0.36, 0.64, plasterMat, 0.85);
    header.position.set(0, 1.48, 0);
    hearth.add(header);

    const mantelShelf = createRoundedBox(2.02, 0.12, 0.74, '#593B28', 0.62);
    mantelShelf.position.set(0, 1.72, 0.03);
    hearth.add(mantelShelf);

    const baseSlab = createRoundedBox(2.02, 0.12, 0.86, stoneMat, 0.88);
    baseSlab.position.set(0, 0.06, 0.08);
    hearth.add(baseSlab);

    const backBox = createRoundedBox(1.24, 1.24, 0.12, '#2B221D', 0.95);
    backBox.position.set(0, 0.72, -0.22);
    hearth.add(backBox);

    // Birch logs & glowing animated embers
    const logMat = new THREE.MeshStandardMaterial({ color: '#4E3524', roughness: 0.92 });
    const log1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.68, 8), logMat);
    log1.rotation.z = Math.PI * 0.5;
    log1.rotation.y = 0.25;
    log1.position.set(-0.04, 0.22, -0.02);
    hearth.add(log1);

    const log2 = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.62, 8), logMat);
    log2.rotation.z = Math.PI * 0.5;
    log2.rotation.y = -0.35;
    log2.position.set(0.04, 0.29, 0.04);
    hearth.add(log2);

    const emberColors = ['#FF8B3D', '#FFB648', '#FF632B'];
    for (let i = 0; i < 6; i++) {
      const ember = new THREE.Mesh(
        new THREE.ConeGeometry(0.09 - i * 0.008, 0.26 + (i % 3) * 0.08, 6),
        new THREE.MeshBasicMaterial({ color: emberColors[i % emberColors.length] })
      );
      ember.position.set((i - 2.5) * 0.095, 0.36 + (i % 2) * 0.05, -0.02 + (i % 2) * 0.06);
      hearth.add(ember);
      this.emberMeshes.push({ mesh: ember, phase: i * 1.15, baseScale: 1.0 });
    }

    // Framed snowy pine print hung cleanly above the mantel
    const frame = createRoundedBox(1.1, 1.32, 0.06, '#4B3122', 0.65);
    frame.position.set(0, 2.66, -0.25);
    hearth.add(frame);

    const canvasArt = document.createElement('canvas');
    canvasArt.width = 256;
    canvasArt.height = 300;
    const ctx = canvasArt.getContext('2d');
    const sky = ctx.createLinearGradient(0, 0, 0, 300);
    sky.addColorStop(0, '#1D334A');
    sky.addColorStop(0.65, '#3D6282');
    sky.addColorStop(1, '#E6D6C2');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 256, 300);
    ctx.fillStyle = '#FFF5E1';
    ctx.beginPath();
    ctx.arc(178, 86, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#EFF3F8';
    ctx.beginPath();
    ctx.moveTo(0, 232);
    ctx.quadraticCurveTo(128, 198, 256, 240);
    ctx.lineTo(256, 300);
    ctx.lineTo(0, 300);
    ctx.fill();
    ctx.fillStyle = '#233D38';
    ctx.beginPath();
    ctx.moveTo(46, 242);
    ctx.lineTo(82, 132);
    ctx.lineTo(118, 242);
    ctx.fill();
    const artTex = new THREE.CanvasTexture(canvasArt);
    artTex.colorSpace = THREE.SRGBColorSpace;
    const painting = new THREE.Mesh(
      new THREE.PlaneGeometry(0.94, 1.16),
      new THREE.MeshBasicMaterial({ map: artTex })
    );
    painting.position.set(0, 2.66, -0.215);
    hearth.add(painting);
  }

  /**
   * Festive low-poly props inspired by BitGem, L3X, ruslans3d & ksmfff Sketchfab references:
   * decorated Christmas tree with baubles & star, wrapped gifts, mantel garland, stockings & firewood.
   */
  buildFestiveProps() {
    // 1. Decorated indoor Christmas tree tucked by the window/bookshelf corner
    const treeGroup = new THREE.Group();
    treeGroup.position.set(-2.55, 0, -1.85);
    this.group.add(treeGroup);

    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.18, 0.34, 7),
      new THREE.MeshStandardMaterial({ color: '#7B3E2E', roughness: 0.78, flatShading: true })
    );
    pot.position.y = 0.17;
    pot.castShadow = true;
    treeGroup.add(pot);

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.1, 0.35, 6),
      new THREE.MeshStandardMaterial({ color: '#4B3121', roughness: 0.9, flatShading: true })
    );
    trunk.position.y = 0.42;
    treeGroup.add(trunk);

    const pineA = new THREE.MeshStandardMaterial({ color: '#215442', roughness: 0.85, flatShading: true });
    const pineB = new THREE.MeshStandardMaterial({ color: '#2C6A52', roughness: 0.85, flatShading: true });

    [
      { y: 0.88, r: 0.7, h: 0.96, mat: pineA },
      { y: 1.44, r: 0.56, h: 0.84, mat: pineB },
      { y: 1.94, r: 0.4, h: 0.74, mat: pineA },
      { y: 2.34, r: 0.24, h: 0.56, mat: pineB },
    ].forEach((tier) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(tier.r, tier.h, 7), tier.mat);
      cone.position.y = tier.y;
      cone.castShadow = true;
      cone.receiveShadow = true;
      treeGroup.add(cone);
    });

    // Warm star topper
    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14, 0),
      new THREE.MeshBasicMaterial({ color: '#FFE28A' })
    );
    star.position.y = 2.68;
    star.scale.set(1, 1.15, 0.45);
    treeGroup.add(star);
    this.treeStar = star;

    // Hand-painted style low-poly baubles + tiny warm fairy lights
    const baubleColors = ['#D64B3A', '#F4C15D', '#F8F2E7', '#D64B3A', '#FFD97D'];
    for (let i = 0; i < 14; i++) {
      const angle = i * 2.15;
      const tier = i % 3;
      const radius = [0.56, 0.42, 0.26][tier];
      const by = [0.82, 1.38, 1.88][tier] + ((i % 2) * 0.1 - 0.05);
      const bauble = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.052, 0),
        new THREE.MeshStandardMaterial({
          color: baubleColors[i % baubleColors.length],
          emissive: new THREE.Color(i % 3 === 1 ? '#FFB84D' : '#000000'),
          emissiveIntensity: i % 3 === 1 ? 0.45 : 0,
          roughness: 0.35,
          metalness: 0.3,
          flatShading: true,
        })
      );
      bauble.position.set(Math.cos(angle) * radius, by, Math.sin(angle) * radius);
      treeGroup.add(bauble);
    }

    // Small warm tree glow light
    const treeLight = new THREE.PointLight('#FFD07A', 1.4, 4.2, 2);
    treeLight.position.set(0.15, 1.65, 0.35);
    treeGroup.add(treeLight);

    // 2. Wrapped low-poly gifts tucked beneath the Christmas tree
    const gifts = [
      { x: 0.44, z: 0.28, w: 0.32, h: 0.24, d: 0.28, box: '#C94B3B', rib: '#F6DFB0', rot: 0.32 },
      { x: -0.32, z: 0.46, w: 0.28, h: 0.2, d: 0.26, box: '#2F6E5A', rib: '#F4ECE0', rot: -0.4 },
      { x: 0.14, z: 0.56, w: 0.22, h: 0.18, d: 0.22, box: '#E2A84B', rib: '#7B3429', rot: 0.15 },
    ];
    gifts.forEach((g) => {
      const box = createRoundedBox(g.w, g.h, g.d, g.box, 0.65);
      box.position.set(g.x, g.h * 0.5, g.z);
      box.rotation.y = g.rot;
      const r1 = new THREE.Mesh(
        new THREE.BoxGeometry(g.w + 0.015, g.h + 0.012, 0.045),
        new THREE.MeshStandardMaterial({ color: g.rib, roughness: 0.5, flatShading: true })
      );
      const r2 = new THREE.Mesh(
        new THREE.BoxGeometry(0.045, g.h + 0.012, g.d + 0.015),
        new THREE.MeshStandardMaterial({ color: g.rib, roughness: 0.5, flatShading: true })
      );
      box.add(r1, r2);
      treeGroup.add(box);
    });

    // 3. Fireplace mantel pine garland, red berries & 3 stockings
    const garlandGroup = new THREE.Group();
    garlandGroup.position.set(2.05, 1.79, -2.55);
    this.group.add(garlandGroup);

    for (let i = 0; i < 7; i++) {
      const gx = -0.78 + i * 0.26;
      const sag = Math.sin((i / 6) * Math.PI) * 0.06;
      const sprig = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.11, 0),
        i % 2 === 0 ? pineA : pineB
      );
      sprig.position.set(gx, -sag, 0);
      sprig.scale.set(1.3, 0.72, 0.8);
      garlandGroup.add(sprig);

      if (i % 2 === 1) {
        const berry = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.036, 0),
          new THREE.MeshBasicMaterial({ color: '#E04D3B' })
        );
        berry.position.set(gx, -sag - 0.02, 0.08);
        garlandGroup.add(berry);
      }
    }

    // 3 hanging knit stockings along the mantel front
    const stockingColors = ['#C4493A', '#F3EBDE', '#2E6655'];
    [-0.46, 0, 0.46].forEach((sx, idx) => {
      const stocking = new THREE.Group();
      stocking.position.set(sx, -0.26, 0.05);
      stocking.rotation.z = (idx - 1) * 0.06;
      const leg = createRoundedBox(0.13, 0.28, 0.07, stockingColors[idx], 0.9);
      const foot = createRoundedBox(0.18, 0.1, 0.07, stockingColors[idx], 0.9);
      foot.position.set(0.04, -0.14, 0);
      const cuff = createRoundedBox(0.15, 0.07, 0.08, '#FBF7F1', 0.94);
      cuff.position.set(0, 0.14, 0);
      stocking.add(leg, foot, cuff);
      garlandGroup.add(stocking);
    });

    // 4. Stacked firewood crate beside the right edge of the hearth
    const logRack = new THREE.Group();
    logRack.position.set(3.02, 0, -2.65);
    this.group.add(logRack);
    const logMat = new THREE.MeshStandardMaterial({ color: '#5A3A24', roughness: 0.92, flatShading: true });
    const cutMat = new THREE.MeshStandardMaterial({ color: '#CFA97E', roughness: 0.85, flatShading: true });
    const logPositions = [
      [-0.12, 0.1],
      [0.08, 0.1],
      [-0.02, 0.26],
      [0.14, 0.26],
      [-0.14, 0.25],
    ];
    logPositions.forEach(([lx, ly]) => {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.088, 0.42, 6), [logMat, cutMat, cutMat]);
      log.rotation.x = Math.PI * 0.5;
      log.position.set(lx, ly, 0);
      log.castShadow = true;
      logRack.add(log);
    });

    // 5. Simple wreath hung beside the window on the left wall
    const wreath = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.075, 6, 10),
      pineA
    );
    wreath.rotation.y = Math.PI * 0.5;
    wreath.position.set(-3.21, 2.35, -1.95);
    this.group.add(wreath);
    const bow = createRoundedBox(0.06, 0.12, 0.16, '#C94B3B', 0.8);
    bow.position.set(-3.16, 2.13, -1.95);
    this.group.add(bow);
  }

  buildReadingDesk() {
    const desk = new THREE.Group();
    desk.position.set(-0.25, 0, 0.45);
    this.group.add(desk);

    const walnut = '#5A3A27';
    const topY = 0.96;

    // Beveled walnut tabletop
    const top = createRoundedBox(2.42, 0.09, 1.24, walnut, 0.56, 0.06);
    top.position.set(0, topY - 0.045, 0);
    desk.add(top);

    const apron = createRoundedBox(2.14, 0.14, 0.96, '#432A1C', 0.65);
    apron.position.set(0, topY - 0.15, 0);
    desk.add(apron);

    // Tapered desk legs anchored squarely on y = 0
    const legGeo = new THREE.CylinderGeometry(0.055, 0.036, topY - 0.08, 10);
    const legMat = new THREE.MeshStandardMaterial({ color: '#432A1C', roughness: 0.68 });
    [
      [-1.04, -0.46],
      [1.04, -0.46],
      [-1.04, 0.46],
      [1.04, 0.46],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, legMat);
      leg.position.set(lx, (topY - 0.08) * 0.5, lz);
      leg.castShadow = true;
      leg.receiveShadow = true;
      desk.add(leg);
    });

    // Brass bookstand displaying the currently selected book
    const standGroup = new THREE.Group();
    standGroup.position.set(-0.56, topY, -0.06);
    standGroup.rotation.y = 0.42;
    desk.add(standGroup);

    const standBase = createRoundedBox(0.46, 0.03, 0.3, '#3D2719', 0.55);
    standBase.position.y = 0.015;
    standGroup.add(standBase);

    const standBack = createRoundedBox(0.38, 0.48, 0.025, '#3D2719', 0.55);
    standBack.position.set(0, 0.24, -0.08);
    standBack.rotation.x = -0.34;
    standGroup.add(standBack);

    // Dynamic featured book resting on the stand
    const bookGeo = new THREE.BoxGeometry(0.42, 0.58, 0.07);
    this.coverMaterial = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      roughness: 0.52,
      metalness: 0.04,
    });
    const pageMat = new THREE.MeshStandardMaterial({ color: '#F5EDE0', roughness: 0.85 });
    const spineMat = new THREE.MeshStandardMaterial({ color: '#2B4558', roughness: 0.62 });
    this.featuredBookMesh = new THREE.Mesh(bookGeo, [
      pageMat, // +X
      spineMat, // -X
      pageMat, // +Y
      pageMat, // -Y
      this.coverMaterial, // +Z (front cover!)
      spineMat, // -Z
    ]);
    this.featuredBookMesh.position.set(0, 0.31, -0.02);
    this.featuredBookMesh.rotation.x = -0.34;
    this.featuredBookMesh.castShadow = true;
    standGroup.add(this.featuredBookMesh);
    this.featuredSpineMat = spineMat;

    // Ceramic coffee mug + saucer + espresso (clickable for steam burst!)
    const mugGroup = new THREE.Group();
    mugGroup.position.set(0.62, topY, 0.22);
    desk.add(mugGroup);

    const ceramicMat = new THREE.MeshStandardMaterial({
      color: '#F3EAE0',
      roughness: 0.28,
      metalness: 0.05,
    });
    const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.025, 20), ceramicMat);
    saucer.position.y = 0.0125;
    saucer.receiveShadow = true;
    mugGroup.add(saucer);

    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.09, 0.22, 20), ceramicMat);
    mug.position.y = 0.13;
    mug.castShadow = true;
    mugGroup.add(mug);

    const handle = new THREE.Mesh(
      new THREE.TorusGeometry(0.062, 0.018, 10, 20, Math.PI * 1.15),
      ceramicMat
    );
    handle.position.set(0.105, 0.13, 0);
    handle.rotation.z = -Math.PI * 0.55;
    mugGroup.add(handle);

    const espresso = new THREE.Mesh(
      new THREE.CircleGeometry(0.092, 18),
      new THREE.MeshStandardMaterial({ color: '#331E12', roughness: 0.12, metalness: 0.1 })
    );
    espresso.rotation.x = -Math.PI * 0.5;
    espresso.position.y = 0.232;
    mugGroup.add(espresso);

    mug.userData = {
      type: 'mug',
      label: 'Hot pour-over',
      hint: 'Click for a fresh swirl of steam',
    };
    this.interactiveObjects.push(mug);

    // Save exact world position for steam plume
    this.mugSteamOrigin = new THREE.Vector3(0.62 - 0.25, topY + 0.235, 0.22 + 0.45);

    // Brass banker's lamp (clickable to toggle warm lamp glow!)
    const lampGroup = new THREE.Group();
    lampGroup.position.set(0.76, topY, -0.28);
    lampGroup.rotation.y = -0.35;
    desk.add(lampGroup);

    const brassMat = new THREE.MeshStandardMaterial({
      color: '#C79B4F',
      roughness: 0.28,
      metalness: 0.78,
    });
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.05, 20), brassMat);
    lampBase.position.y = 0.025;
    lampGroup.add(lampBase);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.54, 12), brassMat);
    stem.position.y = 0.3;
    lampGroup.add(stem);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.22), brassMat);
    arm.position.set(0, 0.56, 0.09);
    lampGroup.add(arm);

    this.lampShadeMat = new THREE.MeshStandardMaterial({
      color: '#2E7D60',
      emissive: new THREE.Color('#FFBE6B'),
      emissiveIntensity: 0.55,
      roughness: 0.22,
      metalness: 0.1,
    });
    const shade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.16, 0.34, 16, 1, false, 0, Math.PI),
      this.lampShadeMat
    );
    shade.rotation.z = Math.PI * 0.5;
    shade.rotation.x = Math.PI * 0.18;
    shade.position.set(0, 0.53, 0.18);
    shade.castShadow = true;
    lampGroup.add(shade);

    shade.userData = {
      type: 'lamp',
      label: 'Brass reading lamp',
      hint: 'Click to toggle desk light',
    };
    this.interactiveObjects.push(shade);

    // Open reading journal & brass pen
    const journal = new THREE.Group();
    journal.position.set(0.06, topY, 0.28);
    journal.rotation.y = -0.14;
    desk.add(journal);

    const cover = createRoundedBox(0.56, 0.025, 0.38, '#4E3122', 0.72);
    cover.position.y = 0.0125;
    journal.add(cover);

    const pages = createRoundedBox(0.52, 0.028, 0.34, '#FAF3E6', 0.88);
    pages.position.y = 0.032;
    journal.add(pages);

    const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 8), brassMat);
    pen.rotation.z = Math.PI * 0.5;
    pen.rotation.y = 0.32;
    pen.position.set(0.08, 0.055, 0.04);
    journal.add(pen);

    // Dynamic stack of borrowed books on left corner of desk
    this.deskStackGroup = new THREE.Group();
    this.deskStackGroup.position.set(-0.88, topY, 0.36);
    desk.add(this.deskStackGroup);
    this.rebuildDeskStack(this.borrowedCount);
  }

  rebuildDeskStack(count) {
    this.borrowedCount = count;
    while (this.deskStackGroup.children.length > 0) {
      const child = this.deskStackGroup.children[0];
      const idx = this.interactiveObjects.indexOf(child);
      if (idx !== -1) this.interactiveObjects.splice(idx, 1);
      child.geometry.dispose();
      child.material.dispose();
      this.deskStackGroup.remove(child);
    }

    const borrowedList = Array.from(this.borrowedBookIds)
      .map((id) => BOOKS.find((b) => b.id === id))
      .filter(Boolean);
    const visibleCount = Math.min(5, Math.max(0, count));
    const fallbackPalette = ['#2B4558', '#8C4D3B', '#365C4B', '#6E5B4C', '#5B677B'];

    for (let i = 0; i < visibleCount; i++) {
      const h = 0.072;
      const bData = borrowedList[i];
      const color = bData ? bData.spineColor : fallbackPalette[i % fallbackPalette.length];
      const b = createRoundedBox(0.4, h, 0.52, color, 0.62);
      b.position.y = i * h + h * 0.5;
      b.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.07 * (i + 1);
      b.userData = {
        type: 'deskStack',
        label: `Borrowed (${count})`,
        hint: 'Click to open Borrowed',
      };
      this.deskStackGroup.add(b);
      this.interactiveObjects.push(b);
    }
  }

  buildReadingCorner() {
    // Cozy pine-velvet armchair on the right
    const chair = new THREE.Group();
    chair.position.set(2.1, 0, 1.05);
    chair.rotation.y = -0.82;
    this.group.add(chair);

    const velvet = '#2E594C';
    const seat = createRoundedBox(1.18, 0.28, 1.05, velvet, 0.9);
    seat.position.y = 0.42;
    chair.add(seat);

    const back = createRoundedBox(1.18, 0.86, 0.28, velvet, 0.9);
    back.position.set(0, 0.88, -0.4);
    back.rotation.x = -0.1;
    chair.add(back);

    [-0.56, 0.56].forEach((x) => {
      const arm = createRoundedBox(0.22, 0.44, 0.92, velvet, 0.9);
      arm.position.set(x, 0.66, -0.02);
      chair.add(arm);
    });

    // Warm knitted throw draped across right armrest
    const throwBlanket = createRoundedBox(0.34, 0.42, 0.5, '#D98C5F', 0.96);
    throwBlanket.position.set(0.54, 0.74, 0.14);
    throwBlanket.rotation.z = -0.12;
    chair.add(throwBlanket);

    // Cream pillow
    const pillow = createRoundedBox(0.52, 0.4, 0.14, '#F5EBDC', 0.94);
    pillow.position.set(-0.08, 0.76, -0.2);
    pillow.rotation.x = -0.24;
    pillow.rotation.z = 0.08;
    chair.add(pillow);

    // Wooden chair feet
    [
      [-0.45, -0.38],
      [0.45, -0.38],
      [-0.45, 0.38],
      [0.45, 0.38],
    ].forEach(([fx, fz]) => {
      const foot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.032, 0.28, 8),
        new THREE.MeshStandardMaterial({ color: '#4B3122', roughness: 0.7 })
      );
      foot.position.set(fx, 0.14, fz);
      chair.add(foot);
    });

    // Small round oak side table + warm candle
    const table = new THREE.Group();
    table.position.set(1.52, 0, -0.35);
    this.group.add(table);

    const tTop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.38, 0.06, 22),
      new THREE.MeshStandardMaterial({ color: '#613E29', roughness: 0.62 })
    );
    tTop.position.y = 0.62;
    tTop.castShadow = true;
    table.add(tTop);

    const tStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.06, 0.6, 12),
      new THREE.MeshStandardMaterial({ color: '#452B1C', roughness: 0.7 })
    );
    tStem.position.y = 0.31;
    table.add(tStem);

    const candle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.068, 0.18, 12),
      new THREE.MeshStandardMaterial({ color: '#F6EEDF', roughness: 0.72 })
    );
    candle.position.set(0.06, 0.74, 0.04);
    table.add(candle);

    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.025, 0.08, 8),
      new THREE.MeshBasicMaterial({ color: '#FFD27A' })
    );
    flame.position.set(0.06, 0.87, 0.04);
    table.add(flame);
    this.candleFlame = flame;

    // Clickable Fireside Reading Basket symbolizing "My Bookshelf" (Saved Reading List)
    const basket = createRoundedBox(0.54, 0.34, 0.44, '#B58352', 0.86);
    basket.position.set(2.55, 0.17, 2.05);
    basket.rotation.y = -0.3;
    basket.userData = {
      type: 'savedBasket',
      label: 'Bookshelf',
      hint: 'Click to open Bookshelf',
    };
    this.group.add(basket);
    this.interactiveObjects.push(basket);

    // Small books tucked upright inside the caddy
    ['#C95B2B', '#245B4D', '#3C6E91'].forEach((c, idx) => {
      const bk = createRoundedBox(0.09, 0.32, 0.28, c, 0.68);
      bk.position.set(2.42 + idx * 0.12, 0.38, 2.02);
      bk.rotation.z = (idx - 1) * 0.14;
      bk.userData = basket.userData;
      this.group.add(bk);
      this.interactiveObjects.push(bk);
    });
  }

  buildLightingDetails() {
    // Desk banker lamp warm point light
    this.deskLight = new THREE.PointLight('#FFC97A', 3.1, 6.2, 1.8);
    this.deskLight.position.set(0.45, 1.48, 0.38);
    this.deskLight.castShadow = false;
    this.group.add(this.deskLight);

    // Fireplace warm flickering light
    this.hearthLight = new THREE.PointLight('#FF8D47', 2.3, 6.5, 1.7);
    this.hearthLight.position.set(2.05, 0.62, -2.55);
    this.group.add(this.hearthLight);

    // Soft warm glow grazing the bookshelf wall
    this.shelfLight = new THREE.PointLight('#FFD39C', 1.4, 5.2, 1.9);
    this.shelfLight.position.set(-0.95, 2.25, -2.25);
    this.group.add(this.shelfLight);
  }

  buildSteam() {
    this.steam = new CoffeeSteam(this.experience, this.noiseTexture, this.mugSteamOrigin);
    this.group.add(this.steam.group);

    // Reuse the custom coffeeSteam GLSL shader scaled up for gentle alpine chimney smoke
    this.chimneySmoke = new CoffeeSteam(
      this.experience,
      this.noiseTexture,
      this.chimneySmokeOrigin || new THREE.Vector3(2.05, 5.72, -3.86)
    );
    this.chimneySmoke.group.scale.set(2.9, 3.2, 2.9);
    this.chimneySmoke.material.uniforms.uColor.value.set('#EBF0F7');
    this.group.add(this.chimneySmoke.group);
  }

  setSelectedBook(book) {
    if (!book) return;
    this.selectedBookId = book.id;
    const prevMap = this.coverMaterial.map;
    const nextTex = createBookCoverTexture(book);
    this.coverMaterial.map = nextTex;
    this.coverMaterial.needsUpdate = true;
    if (prevMap) prevMap.dispose();
    this.featuredSpineMat.color.set(book.spineColor || '#2B4558');

    // Highlight selected book subtly on the shelf
    this.bookMeshes.forEach((entry, id) => {
      entry.indicator.visible = id === book.id;
    });
  }

  toggleLamp() {
    this.lampOn = !this.lampOn;
    this.lampShadeMat.emissiveIntensity = this.lampOn ? 0.55 : 0.0;
    return this.lampOn;
  }

  triggerSteamBurst() {
    this.steam.triggerBurst();
  }

  setHoveredBook(bookId) {
    this.hoveredBookId = bookId;
    this.updateBookTargetZ();
  }

  setHighlightedBooks(idSet, activeCategory = 'All') {
    this.highlightedIds = idSet;
    this.bayPlaques.forEach((entry, cat) => {
      entry.glowMat.opacity =
        activeCategory === 'All' ? 0.32 : cat === activeCategory ? 1.0 : 0.1;
    });
    this.updateBookTargetZ();
  }

  syncBookStatuses(statusMap, borrowedIds) {
    this.borrowedBookIds = new Set(borrowedIds || []);
    this.bookMeshes.forEach((entry, id) => {
      const info = statusMap[id];
      if (!info) return;

      entry.status = info.isBorrowed
        ? 'borrowed'
        : info.availableCopies > 0
        ? 'available'
        : 'waitlist';

      // Borrowed books physically leave the shelf -> dashed ghost slot + amber desk stack!
      const isOutOnDesk = info.isBorrowed;
      entry.mesh.visible = !isOutOnDesk;
      entry.ghostSlot.visible = isOutOnDesk;

      // Beacon dot color communicates instant availability
      if (info.availableCopies > 0) {
        entry.beaconMat.color.set('#22E58B'); // emerald = available
        entry.beacon.visible = true;
        entry.holdTag.visible = false;
        entry.mesh.rotation.z = 0;
      } else {
        entry.beaconMat.color.set('#FF9B26'); // amber = waitlist
        entry.beacon.visible = true;
        entry.holdTag.visible = !isOutOnDesk;
        entry.mesh.rotation.z = -0.09;
      }

      // Silk bookmark ribbon shows saved reading-list state directly on the spine
      if (info.savedStatus) {
        entry.ribbon.visible = true;
        const rColor =
          info.savedStatus === 'reading'
            ? '#FF7700'
            : info.savedStatus === 'finished'
            ? '#22E58B'
            : '#E6C36B';
        entry.ribbonMat.color.set(rColor);
        entry.ribbonMat.emissive.set(rColor);
      } else {
        entry.ribbon.visible = false;
      }

      // Friendly hover tooltip status string
      const bay = getBayForCategory(entry.data.category);
      const parts = [bay.shelfLocation];
      if (info.isBorrowed) parts.push('Borrowed');
      else if (info.availableCopies > 0) parts.push(`${info.availableCopies} available`);
      else parts.push('Waitlist');
      if (info.savedStatus === 'reading') parts.push('Reading');
      else if (info.savedStatus === 'want') parts.push('Bookshelf');
      else if (info.savedStatus === 'finished') parts.push('Finished');
      entry.mesh.userData.statusLabel = parts.join(' · ');
    });
    this.rebuildDeskStack(this.borrowedBookIds.size);
    this.updateBookTargetZ();
  }

  updateBookTargetZ() {
    this.bookMeshes.forEach((entry, id) => {
      const isMatch = this.highlightedIds ? this.highlightedIds.has(id) : false;
      const isHovered = this.hoveredBookId === id;
      const isSelected = this.selectedBookId === id;
      let offset = 0;
      if (isHovered) offset = 0.24;
      else if (isMatch) offset = 0.16;
      else if (isSelected) offset = 0.09;
      entry.targetZ = entry.baseZ + offset;
    });
  }

  getZoneAnchors() {
    return [
      { id: 'shelf', label: 'Library', sub: '6 categories', pos: new THREE.Vector3(-0.95, 3.85, -2.75), view: 'shelf' },
      { id: 'borrowed', label: 'Borrowed', sub: `${this.borrowedBookIds.size}`, pos: new THREE.Vector3(-1.13, 1.52, 0.8), view: 'borrowed' },
      { id: 'saved', label: 'Bookshelf', sub: 'Reading list', pos: new THREE.Vector3(2.55, 0.95, 2.05), view: 'shelf' },
    ];
  }

  update(moodConfig) {
    const dt = Math.min(1, this.time.delta * 0.008);
    const t = this.time.elapsed;

    // Smooth book hover slide-out
    this.bookMeshes.forEach((entry) => {
      entry.mesh.position.z += (entry.targetZ - entry.mesh.position.z) * dt;
    });

    // Update coffee steam, chimney smoke & window frost shaders
    this.steam.update();
    if (this.chimneySmoke) this.chimneySmoke.update();
    this.frostMaterial.uniforms.uTime.value = t;

    // Gentle breathing pulse on selected book indicator crystal & tree star
    this.bookMeshes.forEach((entry) => {
      if (entry.indicator.visible) {
        entry.indicator.rotation.y = t * 1.8;
      }
    });
    if (this.treeStar) {
      this.treeStar.rotation.y = t * 0.7;
    }

    // Cozy fireplace ember dance & flickering light
    this.emberMeshes.forEach((e) => {
      const flicker = 0.86 + Math.sin(t * 7.2 + e.phase) * 0.18 + Math.cos(t * 11.4 + e.phase) * 0.08;
      e.mesh.scale.y = flicker;
    });
    if (this.candleFlame) {
      this.candleFlame.scale.setScalar(0.9 + Math.sin(t * 8.5) * 0.14);
    }

    const lampBase = moodConfig ? moodConfig.lampBase : 3.1;
    const hearthBase = moodConfig ? moodConfig.hearthBase : 2.3;
    this.deskLight.intensity +=
      ((this.lampOn ? lampBase : 0) - this.deskLight.intensity) * dt;
    this.hearthLight.intensity =
      hearthBase + Math.sin(t * 5.2) * 0.35 + Math.cos(t * 8.7) * 0.18;
  }

  destroy() {
    this.steam.destroy();
    if (this.chimneySmoke) this.chimneySmoke.destroy();
    this.frostMaterial.dispose();
    this.noiseTexture.dispose();
    if (this.coverMaterial.map) this.coverMaterial.map.dispose();
    this.spineTextures.forEach((t) => t.dispose());
    this.plaqueTextures.forEach((t) => t.dispose());
  }
}
