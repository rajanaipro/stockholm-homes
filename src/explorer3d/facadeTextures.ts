import type { Map as MapLibreMap } from 'maplibre-gl';
import type { SeasonMode, Suburb3DBuilding } from './flybyTypes';
import { getStockholmFacadeColor } from './flybyUtils';

interface FacadeStyleSpec {
  id: string;
  baseHex: string;
  windowTone: string;
  warmLitRatio: number;
  isChurch?: boolean;
}

const FACADE_SPECS: FacadeStyleSpec[] = [
  { id: 'facade-ochre', baseHex: '#D8A86E', windowTone: '#2E3F4F', warmLitRatio: 0.2 },
  { id: 'facade-terracotta', baseHex: '#C97F5E', windowTone: '#2B3A48', warmLitRatio: 0.25 },
  { id: 'facade-cream', baseHex: '#E5DAC5', windowTone: '#324557', warmLitRatio: 0.2 },
  { id: 'facade-brick', baseHex: '#BA6D54', windowTone: '#293542', warmLitRatio: 0.3 },
  { id: 'facade-yellow', baseHex: '#DFC37E', windowTone: '#2F4152', warmLitRatio: 0.22 },
  { id: 'facade-stone', baseHex: '#C8C1B6', windowTone: '#344759', warmLitRatio: 0.2 },
  { id: 'facade-church', baseHex: '#D9CEBA', windowTone: '#3A4652', warmLitRatio: 0.45, isChurch: true },
];

export function getFacadePatternId(building: Suburb3DBuilding, index: number): string {
  if (building.b === 'church' || building.b === 'cathedral') {
    return 'facade-church';
  }
  const color = getStockholmFacadeColor(building, index).toUpperCase();
  // Map explicit or palette color to closest Stockholm architectural texture
  if (color === '#C97F5E' || color === '#BC6649' || color === '#CF7E4B') return 'facade-terracotta';
  if (color === '#BA6D54' || color === '#A84E3F' || color === '#7D352B' || color === '#A95542') return 'facade-brick';
  if (color === '#E5DAC5' || color === '#EDE4CE' || color === '#F1EFEA' || color === '#ECE8DF') return 'facade-cream';
  if (color === '#DFC37E' || color === '#E2BD6B' || color === '#EDE0A8') return 'facade-yellow';
  if (color === '#C8C1B6' || color === '#B4B7BA' || color === '#D2D4D6' || color === '#DCD3C2') return 'facade-stone';
  const hash = Math.abs(
    building.id.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), index + 7)
  );
  return FACADE_SPECS[hash % 6].id;
}

function drawFacadeTexture(spec: FacadeStyleSpec, season: SeasonMode): ImageData | null {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Base plaster / brick wall
  ctx.fillStyle = spec.baseHex;
  ctx.fillRect(0, 0, size, size);

  // Subtle vertical & horizontal stone/plaster grain
  for (let y = 0; y < size; y += 8) {
    ctx.fillStyle = y % 16 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(0, y, size, 1);
  }

  // 4 floors × 4 window bays per 128px tile
  const cols = 4;
  const rows = 4;
  const cellW = size / cols;
  const cellH = size / rows;
  const winW = spec.isChurch ? 12 : 14;
  const winH = spec.isChurch ? 20 : 18;
  const litChance = season === 'winter' ? spec.warmLitRatio + 0.28 : spec.warmLitRatio * 0.4;

  for (let r = 0; r < rows; r++) {
    // Horizontal floor cornice band
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(0, r * cellH, size, 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.09)';
    ctx.fillRect(0, r * cellH + 2, size, 1);

    for (let c = 0; c < cols; c++) {
      const wx = Math.round(c * cellW + (cellW - winW) / 2);
      const wy = Math.round(r * cellH + (cellH - winH) / 2 + 1);

      // Window frame recess
      ctx.fillStyle = 'rgba(20, 24, 30, 0.25)';
      ctx.fillRect(wx - 1, wy - 1, winW + 2, winH + 2);

      // Glass pane (warm interior glow or Nordic sky reflection)
      const seed = ((r * 7 + c * 13 + spec.id.length * 5) % 10) / 10;
      if (seed < litChance) {
        ctx.fillStyle = '#E8C57B';
      } else {
        const grad = ctx.createLinearGradient(wx, wy, wx, wy + winH);
        grad.addColorStop(0, '#506B82');
        grad.addColorStop(1, spec.windowTone);
        ctx.fillStyle = grad;
      }
      ctx.fillRect(wx, wy, winW, winH);

      // Crisp Swedish white window mullion cross + sill
      ctx.fillStyle = 'rgba(248, 246, 240, 0.55)';
      ctx.fillRect(wx + Math.floor(winW / 2), wy, 1, winH);
      ctx.fillRect(wx, wy + Math.floor(winH / 2), winW, 1);
      ctx.fillStyle = 'rgba(245, 242, 235, 0.65)';
      ctx.fillRect(wx - 1, wy + winH, winW + 2, 2);
    }
  }

  return ctx.getImageData(0, 0, size, size);
}

export function registerStockholmFacadeTextures(map: MapLibreMap, season: SeasonMode): void {
  for (const spec of FACADE_SPECS) {
    const img = drawFacadeTexture(spec, season);
    if (!img) continue;
    if (map.hasImage(spec.id)) {
      map.updateImage(spec.id, img);
    } else {
      map.addImage(spec.id, img, { pixelRatio: 2 });
    }
  }
}
