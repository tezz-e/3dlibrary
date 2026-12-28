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
 * Generates a tileable smooth noise texture for the coffee steam & frost shaders
 * (echoing Bruno Simon's texture-based Perlin noise optimization).
 */
export function createNoiseTexture(size = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const gridSize = 8;
  const rand = seededRandom(42);
  const grid = Array.from({ length: gridSize }, () =>
    Array.from({ length: gridSize }, () => rand())
  );

  const smoothstep = (t) => t * t * (3 - 2 * t);
  const sampleGrid = (gx, gy, scale) => {
    const x0 = ((Math.floor(gx) % scale) + scale) % scale;
    const y0 = ((Math.floor(gy) % scale) + scale) % scale;
    const x1 = (x0 + 1) % scale;
    const y1 = (y0 + 1) % scale;
    const fx = smoothstep(gx - Math.floor(gx));
    const fy = smoothstep(gy - Math.floor(gy));
    const v00 = grid[y0 % gridSize][x0 % gridSize];
    const v10 = grid[y0 % gridSize][x1 % gridSize];
    const v01 = grid[y1 % gridSize][x0 % gridSize];
    const v11 = grid[y1 % gridSize][x1 % gridSize];
    const a = v00 + (v10 - v00) * fx;
    const b = v01 + (v11 - v01) * fx;
    return a + (b - a) * fy;
  };

  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const n1 = sampleGrid(u * 4, v * 4, 4) * 0.55;
      const n2 = sampleGrid(u * 8, v * 8, 8) * 0.30;
      const n3 = sampleGrid(u * 16, v * 16, 16) * 0.15;
      const val = Math.floor(Math.max(0, Math.min(1, n1 + n2 + n3)) * 255);
      const idx = (y * size + x) * 4;
      img.data[idx] = val;
      img.data[idx + 1] = val;
      img.data[idx + 2] = val;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Warm oak plank floor with baked-style corner AO darkening.
 */
export function createWoodFloorTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rand = seededRandom(101);

  ctx.fillStyle = '#8C623E';
  ctx.fillRect(0, 0, size, size);

  const planks = 8;
  const plankH = size / planks;
  for (let i = 0; i < planks; i++) {
    const y = i * plankH;
    const toneShift = (rand() - 0.5) * 26;
    const r = Math.min(255, Math.max(0, Math.round(142 + toneShift)));
    const g = Math.min(255, Math.max(0, Math.round(98 + toneShift * 0.72)));
    const b = Math.min(255, Math.max(0, Math.round(62 + toneShift * 0.48)));
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(0, y, size, plankH);

    // Subtle wood grain strokes
    for (let s = 0; s < 26; s++) {
      const gy = y + rand() * plankH;
      ctx.strokeStyle =
        rand() > 0.5 ? 'rgba(62, 37, 20, 0.14)' : 'rgba(205, 160, 114, 0.10)';
      ctx.lineWidth = 0.8 + rand() * 1.4;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(
        size * 0.33,
        gy + (rand() - 0.5) * 5,
        size * 0.66,
        gy + (rand() - 0.5) * 5,
        size,
        gy
      );
      ctx.stroke();
    }

    // Plank seam
    ctx.fillStyle = 'rgba(46, 26, 14, 0.38)';
    ctx.fillRect(0, y, size, 2);

    // Staggered vertical plank joint
    const jointX = ((i * 173 + 90) % (size - 80)) + 40;
    ctx.fillRect(jointX, y, 2, plankH);
  }

  // Soft baked ambient-occlusion vignette along the back & left wall edges
  const gradBack = ctx.createLinearGradient(0, 0, 0, size * 0.35);
  gradBack.addColorStop(0, 'rgba(30, 18, 12, 0.36)');
  gradBack.addColorStop(1, 'rgba(30, 18, 12, 0)');
  ctx.fillStyle = gradBack;
  ctx.fillRect(0, 0, size, size * 0.35);

  const gradLeft = ctx.createLinearGradient(0, 0, size * 0.3, 0);
  gradLeft.addColorStop(0, 'rgba(30, 18, 12, 0.28)');
  gradLeft.addColorStop(1, 'rgba(30, 18, 12, 0)');
  ctx.fillStyle = gradLeft;
  ctx.fillRect(0, 0, size * 0.3, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Woven cream, pine, and terracotta wool rug texture.
 */
export function createRugTexture() {
  const w = 512;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const rand = seededRandom(77);

  ctx.fillStyle = '#EFE5D5';
  ctx.fillRect(0, 0, w, h);

  // Subtle woven noise
  for (let y = 0; y < h; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(130, 108, 84, 0.08)' : 'rgba(255,250,242,0.12)';
    ctx.fillRect(0, y, w, 1.5);
  }
  for (let x = 0; x < w; x += 6) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(110, 88, 66, 0.05)' : 'rgba(255,255,255,0.06)';
    ctx.fillRect(x, 0, 2, h);
  }

  // Outer pine border
  ctx.strokeStyle = '#31594D';
  ctx.lineWidth = 14;
  ctx.strokeRect(22, 22, w - 44, h - 44);

  // Inner caramel pinstripe
  ctx.strokeStyle = '#C26E3E';
  ctx.lineWidth = 5;
  ctx.strokeRect(42, 42, w - 84, h - 84);

  // Geometric winter diamond motif
  ctx.strokeStyle = 'rgba(49, 89, 77, 0.45)';
  ctx.lineWidth = 3;
  const cx = w / 2;
  const cy = h / 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 82);
  ctx.lineTo(cx + 115, cy);
  ctx.lineTo(cx, cy + 82);
  ctx.lineTo(cx - 115, cy);
  ctx.closePath();
  ctx.stroke();

  ctx.fillStyle = 'rgba(194, 110, 62, 0.25)';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 42);
  ctx.lineTo(cx + 60, cy);
  ctx.lineTo(cx, cy + 42);
  ctx.lineTo(cx - 60, cy);
  ctx.closePath();
  ctx.fill();

  // Horizontal stripe ends
  [74, h - 82].forEach((y) => {
    ctx.fillStyle = '#C26E3E';
    ctx.fillRect(58, y, w - 116, 8);
    ctx.fillStyle = '#31594D';
    ctx.fillRect(58, y + 12, w - 116, 4);
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Soft warm plaster wall texture with subtle baked vertical AO gradient.
 */
export function createPlasterWallTexture(baseHex = '#E9DDD0') {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rand = seededRandom(202);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 900; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 8 + rand() * 34;
    ctx.fillStyle =
      rand() > 0.5 ? 'rgba(255, 250, 240, 0.045)' : 'rgba(110, 86, 68, 0.035)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Baked soft baseboard AO
  const gradBottom = ctx.createLinearGradient(0, size * 0.72, 0, size);
  gradBottom.addColorStop(0, 'rgba(38, 25, 18, 0)');
  gradBottom.addColorStop(1, 'rgba(38, 25, 18, 0.25)');
  ctx.fillStyle = gradBottom;
  ctx.fillRect(0, size * 0.72, size, size * 0.28);

  const gradTop = ctx.createLinearGradient(0, 0, 0, size * 0.22);
  gradTop.addColorStop(0, 'rgba(38, 25, 18, 0.14)');
  gradTop.addColorStop(1, 'rgba(38, 25, 18, 0)');
  ctx.fillStyle = gradTop;
  ctx.fillRect(0, 0, size, size * 0.22);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Dynamically paints a tactile hardcover book cover texture for the 3D desk stand.
 */
export function createBookCoverTexture(book) {
  const w = 384;
  const h = 540;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const bg = book?.spineColor || '#2B4558';
  const accent = book?.accentColor || '#F1E6D2';

  // Cloth cover background
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle linen texture
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1);
  for (let x = 0; x < w; x += 4) ctx.fillRect(x, 0, 1, h);

  // Spine crease highlight
  const crease = ctx.createLinearGradient(0, 0, 34, 0);
  crease.addColorStop(0, 'rgba(0,0,0,0.34)');
  crease.addColorStop(0.6, 'rgba(255,255,255,0.09)');
  crease.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = crease;
  ctx.fillRect(0, 0, 34, h);

  // Border frame
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(32, 30, w - 58, h - 60);
  ctx.globalAlpha = 1;

  // Geometric pattern motif in the center-lower area
  ctx.save();
  ctx.strokeStyle = accent;
  ctx.fillStyle = accent;
  const mx = w / 2 + 4;
  const my = h * 0.64;

  if (book?.coverPattern === 'peaks') {
    ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.moveTo(mx - 105, my + 70);
    ctx.lineTo(mx - 35, my - 35);
    ctx.lineTo(mx + 20, my + 30);
    ctx.lineTo(mx + 62, my - 15);
    ctx.lineTo(mx + 110, my + 70);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(mx + 42, my - 58, 22, 0, Math.PI * 2);
    ctx.fill();
  } else if (book?.coverPattern === 'arch') {
    ctx.globalAlpha = 0.22;
    ctx.beginPath();
    ctx.arc(mx, my + 12, 74, Math.PI, 0);
    ctx.lineTo(mx + 74, my + 82);
    ctx.lineTo(mx - 74, my + 82);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 0.78;
    ctx.lineWidth = 3;
    ctx.strokeRect(mx - 40, my - 20, 80, 102);
  } else if (book?.coverPattern === 'flakes') {
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.75;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(mx, my + 6);
      ctx.lineTo(mx + Math.cos(a) * 66, my + 6 + Math.sin(a) * 66);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(mx, my + 6, 16, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 2.5;
    for (let r = 24; r <= 78; r += 24) {
      ctx.beginPath();
      ctx.arc(mx, my + 8, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(mx, my + 8, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Category label
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.78;
  ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText((book?.category || 'Library Edition').toUpperCase(), w / 2 + 4, 82);

  // Title (wrapped cleanly)
  ctx.globalAlpha = 1;
  ctx.font = '600 34px Georgia, serif';
  const words = (book?.title || 'Beyond the Bookshelf').split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > w - 102 && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);

  let ty = 148;
  lines.slice(0, 3).forEach((l) => {
    ctx.fillText(l, w / 2 + 4, ty);
    ty += 42;
  });

  // Author
  ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
  ctx.globalAlpha = 0.9;
  ctx.fillText(book?.author || 'Curated Pick', w / 2 + 4, h - 62);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Brass-framed category bay plaque mounted on the 3D bookcase fascia boards.
 * Makes it immediately obvious which shelf belongs to which category from across the room.
 */
export function createShelfPlaqueTexture(code, label, accentColor = '#C4643E') {
  const w = 512;
  const h = 84;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Deep espresso enamel plaque base
  ctx.fillStyle = '#1B1613';
  ctx.fillRect(0, 0, w, h);

  // Subtle brass outer trim
  ctx.strokeStyle = '#C9A462';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  // Color-coded category swatch block on left
  ctx.fillStyle = accentColor;
  ctx.fillRect(10, 10, 86, h - 20);

  // Bay code inside swatch (e.g. A1, B2)
  ctx.fillStyle = '#FFFDF9';
  ctx.font = '700 34px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(code, 53, h * 0.5 + 2);

  // Crisp readable category name
  ctx.fillStyle = '#FAF3E6';
  ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, 118, h * 0.5 + 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Crisp readable vertical spine texture for every catalog book in the 3D oak bookcase.
 */
export function createBookSpineTexture(book, bayColor = '#D6A667') {
  const w = 128;
  const h = 440;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = book.spineColor || '#2B4558';
  ctx.fillRect(0, 0, w, h);

  // Subtle cloth grain edges for spine roundness
  const edge = ctx.createLinearGradient(0, 0, w, 0);
  edge.addColorStop(0, 'rgba(0,0,0,0.28)');
  edge.addColorStop(0.18, 'rgba(255,255,255,0.08)');
  edge.addColorStop(0.82, 'rgba(255,255,255,0.04)');
  edge.addColorStop(1, 'rgba(0,0,0,0.32)');
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, w, h);

  // Category color cap band at top
  ctx.fillStyle = bayColor;
  ctx.fillRect(0, 18, w, 24);

  // Gold foil rules
  ctx.fillStyle = book.accentColor || '#F1E6D2';
  ctx.fillRect(16, 56, w - 32, 5);
  ctx.fillRect(16, h - 78, w - 32, 5);

  // Vertical title lettering
  ctx.save();
  ctx.translate(w * 0.5, h * 0.47);
  ctx.rotate(-Math.PI * 0.5);
  ctx.fillStyle = book.accentColor || '#FAF1E4';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const shortTitle =
    book.title.length > 21 ? `${book.title.slice(0, 20).trim()}â€¦` : book.title;
  ctx.font = '700 24px Georgia, serif';
  ctx.fillText(shortTitle, 0, 0);
  ctx.restore();

  // Author surname monogram at bottom
  const parts = (book.author || '').split(' ');
  const last = (parts[parts.length - 1] || '').toUpperCase().slice(0, 6);
  ctx.fillStyle = book.accentColor || '#F1E6D2';
  ctx.globalAlpha = 0.85;
  ctx.font = '700 18px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(last, w * 0.5, h - 42);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
