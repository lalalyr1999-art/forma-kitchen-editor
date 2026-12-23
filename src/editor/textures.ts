import * as THREE from 'three';

function noise(index: number) {
  const value = Math.sin(index * 91.173 + 17.31) * 43758.5453;
  return value - Math.floor(value);
}

function canvasTexture(canvas: HTMLCanvasElement) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function createFloorTexture(kind: 'wood' | 'tile' | 'stone', baseColor: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const context = canvas.getContext('2d')!;
  context.fillStyle = baseColor;
  context.fillRect(0, 0, 512, 512);

  if (kind === 'tile') {
    const size = 128;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const shade = Math.round((noise(y * 4 + x) - 0.5) * 18);
        context.fillStyle = `rgba(${shade > 0 ? 255 : 40},${shade > 0 ? 255 : 40},${shade > 0 ? 255 : 40},${Math.abs(shade) / 100})`;
        context.fillRect(x * size + 2, y * size + 2, size - 4, size - 4);
        for (let line = 0; line < 16; line++) {
          context.strokeStyle = `rgba(60,52,42,${0.025 + noise(line + x * 30 + y * 70) * 0.04})`;
          context.beginPath();
          context.moveTo(x * size + 5, y * size + 10 + line * 7);
          context.lineTo(x * size + size - 5, y * size + 5 + line * 7);
          context.stroke();
        }
      }
    }
    context.strokeStyle = 'rgba(85,78,67,.48)';
    context.lineWidth = 3;
    for (let index = 0; index <= 4; index++) {
      context.beginPath(); context.moveTo(index * size, 0); context.lineTo(index * size, 512); context.stroke();
      context.beginPath(); context.moveTo(0, index * size); context.lineTo(512, index * size); context.stroke();
    }
  } else if (kind === 'wood') {
    const plankHeight = 64;
    for (let row = 0; row < 8; row++) {
      const offset = row % 2 ? -128 : 0;
      for (let column = -1; column < 3; column++) {
        const x = column * 256 + offset;
        const shade = Math.round((noise(row * 9 + column + 3) - 0.5) * 22);
        context.fillStyle = `rgba(${shade > 0 ? 255 : 50},${shade > 0 ? 255 : 50},${shade > 0 ? 255 : 50},${Math.abs(shade) / 100})`;
        context.fillRect(x + 2, row * plankHeight + 2, 252, plankHeight - 4);
        for (let grain = 0; grain < 20; grain++) {
          const y = row * plankHeight + 5 + grain * 2.8;
          context.strokeStyle = `rgba(56,38,22,${0.04 + noise(grain + row * 20) * 0.06})`;
          context.beginPath();
          for (let px = 0; px <= 250; px += 10) {
            const py = y + Math.sin(px * 0.04 + grain) * 1.2;
            if (px === 0) context.moveTo(x + 3 + px, py);
            else context.lineTo(x + 3 + px, py);
          }
          context.stroke();
        }
      }
    }
    context.strokeStyle = 'rgba(62,44,29,.4)';
    context.lineWidth = 2;
    for (let row = 0; row <= 8; row++) {
      context.beginPath(); context.moveTo(0, row * plankHeight); context.lineTo(512, row * plankHeight); context.stroke();
    }
  } else {
    for (let index = 0; index < 1700; index++) {
      const x = noise(index * 2) * 512;
      const y = noise(index * 3) * 512;
      const alpha = 0.025 + noise(index * 5) * 0.055;
      context.fillStyle = index % 2 ? `rgba(255,255,255,${alpha})` : `rgba(55,48,40,${alpha})`;
      const size = 0.5 + noise(index * 7) * 2;
      context.fillRect(x, y, size, size);
    }
    for (let vein = 0; vein < 9; vein++) {
      context.strokeStyle = `rgba(65,57,48,${0.025 + noise(vein) * 0.04})`;
      context.lineWidth = 1 + noise(vein + 20) * 2;
      context.beginPath();
      for (let x = 0; x <= 512; x += 16) {
        const y = vein * 61 + Math.sin(x * 0.022 + vein * 1.4) * 18;
        if (x === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.stroke();
    }
  }
  return canvasTexture(canvas);
}

export function createWallTexture(kind: 'paint' | 'wallpaper', baseColor: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext('2d')!;
  context.fillStyle = baseColor;
  context.fillRect(0, 0, 256, 256);
  if (kind === 'wallpaper') {
    for (let x = 0; x < 256; x += 32) {
      context.fillStyle = 'rgba(255,255,255,.075)';
      context.fillRect(x, 0, 2, 256);
      for (let y = 0; y < 256; y += 32) {
        context.strokeStyle = 'rgba(94,77,57,.055)';
        context.beginPath();
        context.arc(x + 16, y + 16, 3, 0, Math.PI * 2);
        context.stroke();
      }
    }
  } else {
    for (let index = 0; index < 500; index++) {
      context.fillStyle = `rgba(70,60,48,${noise(index) * 0.018})`;
      context.fillRect(noise(index * 3) * 256, noise(index * 5) * 256, 1, 1);
    }
  }
  return canvasTexture(canvas);
}

export function createCountertopTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#F5F2EC';
  context.fillRect(0, 0, 512, 512);
  for (let index = 0; index < 2200; index++) {
    const alpha = 0.018 + noise(index * 5) * 0.05;
    context.fillStyle = index % 2 ? `rgba(255,255,255,${alpha})` : `rgba(61,56,50,${alpha})`;
    const size = 0.4 + noise(index * 7) * 1.7;
    context.fillRect(noise(index * 2) * 512, noise(index * 3) * 512, size, size);
  }
  for (let vein = 0; vein < 7; vein++) {
    context.strokeStyle = `rgba(83,76,68,${0.045 + noise(vein) * 0.07})`;
    context.lineWidth = 0.6 + noise(vein + 20) * 1.4;
    context.beginPath();
    for (let x = -20; x <= 532; x += 8) {
      const y = vein * 78 + Math.sin(x * 0.018 + vein * 1.2) * 24 + Math.sin(x * 0.057) * 7;
      if (x === -20) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.stroke();
  }
  return canvasTexture(canvas);
}

export function createFacadeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#E2D8C9';
  context.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 3) {
    context.strokeStyle = `rgba(63,42,25,${0.06 + noise(y) * 0.09})`;
    context.beginPath();
    for (let x = 0; x <= 256; x += 8) {
      const offset = Math.sin(x * 0.04 + y * 0.11) * 1.5;
      if (x === 0) context.moveTo(x, y + offset);
      else context.lineTo(x, y + offset);
    }
    context.stroke();
  }
  return canvasTexture(canvas);
}
