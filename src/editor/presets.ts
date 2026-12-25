import { CATALOG, createObjectFromCatalog } from './catalog';
import { findCollisions, footprint, getPlacement, validatePlacement } from './placement';
import { createInitialProject, createObjectId } from './project';
import type { KitchenLayout } from '../modules';
import type { KitchenObject, MaterialId, ProjectState, RoomConfig } from './types';

export interface KitchenPreset {
  id: string;
  name: string;
  description: string;
  layout: KitchenLayout;
  palette: string;
  feature: 'none' | 'island' | 'bar' | 'open' | 'no-wall' | 'compact' | 'appliances';
}

export const KITCHEN_PRESETS: KitchenPreset[] = [
  { id: 'walnut-l', name: 'Ореховая угловая', description: 'Тёплое дерево и два ряда шкафов', layout: 'l', palette: 'walnut', feature: 'none' },
  { id: 'milk-straight', name: 'Молочная линия', description: 'Светлый гарнитур вдоль одной стены', layout: 'straight', palette: 'milk', feature: 'none' },
  { id: 'graphite-u', name: 'Графитовая П-образная', description: 'Максимум хранения вдоль трёх стен', layout: 'u', palette: 'graphite', feature: 'none' },
  { id: 'oak-island', name: 'Дубовая с островом', description: 'Шпон и отдельный рабочий остров', layout: 'l', palette: 'oak', feature: 'island' },
  { id: 'enamel-open', name: 'Белая эмаль без верха', description: 'Лёгкая кухня без навесных шкафов', layout: 'straight', palette: 'enamel', feature: 'no-wall' },
  { id: 'concrete-open', name: 'Лофт с открытыми полками', description: 'Бетон, три стены и открытое хранение', layout: 'u', palette: 'concrete', feature: 'open' },
  { id: 'milk-island', name: 'Молочная с островом', description: 'Светлые фасады и остров по центру', layout: 'l', palette: 'milk', feature: 'island' },
  { id: 'graphite-compact', name: 'Компактный графит', description: 'Прямая кухня без мелкого декора', layout: 'straight', palette: 'graphite', feature: 'compact' },
  { id: 'oak-bar', name: 'Дубовая с баром', description: 'Три стены и отдельная барная стойка', layout: 'u', palette: 'oak', feature: 'bar' },
  { id: 'walnut-appliances', name: 'Орех с полной техникой', description: 'Посудомойка и винный шкаф в гарнитуре', layout: 'l', palette: 'walnut', feature: 'appliances' },
];

const palettes: Record<string, { material: MaterialId; color: string; countertop: string }> = {
  walnut: { material: 'wood', color: '#72543F', countertop: '#D5CEC0' },
  milk: { material: 'matte', color: '#E4DED2', countertop: '#C9C2B6' },
  graphite: { material: 'matte', color: '#3F4140', countertop: '#D4D0C8' },
  oak: { material: 'veneer', color: '#A47E54', countertop: '#E0D8CA' },
  enamel: { material: 'lacquer', color: '#ECEAE4', countertop: '#B9B4AA' },
  concrete: { material: 'concrete', color: '#87847E', countertop: '#D0CBC2' },
};

const facadeStyles: Record<string, { frontStyle: KitchenObject['frontStyle']; handleStyle: KitchenObject['handleStyle']; openingMechanism: KitchenObject['openingMechanism'] }> = {
  walnut: { frontStyle: 'flat', handleStyle: 'none', openingMechanism: 'push' },
  milk: { frontStyle: 'flat', handleStyle: 'none', openingMechanism: 'push' },
  graphite: { frontStyle: 'flat', handleStyle: 'none', openingMechanism: 'push' },
  oak: { frontStyle: 'fluted', handleStyle: 'none', openingMechanism: 'push' },
  enamel: { frontStyle: 'frame', handleStyle: 'bar', openingMechanism: 'manual' },
  concrete: { frontStyle: 'flat', handleStyle: 'none', openingMechanism: 'electric' },
};

function fitRow(row: KitchenObject[], axis: 0 | 2, start: number, available: number, cross: (object: KitchenObject) => number) {
  if (!row.length) return;
  const fixed = row.filter(object => object.category !== 'furniture').reduce((sum, object) => sum + (axis === 0 ? footprint(object).width : footprint(object).depth), 0);
  const flexible = row.filter(object => object.category === 'furniture').reduce((sum, object) => sum + (axis === 0 ? footprint(object).width : footprint(object).depth), 0);
  const scale = (available - fixed) / flexible;
  if (!Number.isFinite(scale) || scale <= 0) throw new Error('Для этого гарнитура недостаточно длины стен');
  let cursor = start;
  row.forEach(object => {
    const shape = footprint(object);
    const current = axis === 0 ? shape.width : shape.depth;
    const next = object.category === 'furniture' ? current * scale : current;
    const quarterTurn = Math.abs(object.rotation % 180) === 90;
    if (axis === 0) {
      if (quarterTurn) object.size[2] = next;
      else object.size[0] = next;
    } else if (quarterTurn) object.size[0] = next;
    else object.size[2] = next;
    object.position[axis] = cursor + next / 2;
    object.position[axis === 0 ? 2 : 0] = cross(object);
    cursor += next;
  });
}

export function fitObjects(objects: KitchenObject[], room: RoomConfig, runs = { back: room.width, side: room.depth }) {
  if (runs.back > room.width || runs.side > room.depth) throw new Error('Длина гарнитура не может превышать размер комнаты');
  const width = room.width / 100;
  const depth = room.depth / 100;
  const runWidth = runs.back / 100;
  const runDepth = runs.side / 100;
  const backBaseIds = new Set(['corner-1', 'base-2', 'drawers-3', 'oven-4', 'base-5', 'base-6', 'base-7']);
  const compactDepth = depth < 2.2;
  if (compactDepth) objects.splice(0, objects.length, ...objects.filter(object => !['coffee', 'microwave', 'vase'].includes(object.kind)));
  const backBase = objects.filter(object => backBaseIds.has(object.id) || (compactDepth && ['fridge', 'tall'].includes(object.kind))).sort((a, b) => a.position[0] - b.position[0]);
  fitRow(backBase, 0, -width / 2 + 0.04, runWidth - 0.08, object => -depth / 2 + object.size[2] / 2 + 0.04);

  const backWall = objects.filter(object => object.kind === 'wall' && object.rotation === 0).sort((a, b) => a.position[0] - b.position[0]);
  fitRow(backWall, 0, -width / 2 + 0.04, runWidth - 0.08, () => -depth / 2 + 0.18 + 0.04);

  const leftBase = objects.filter(object => object.position[1] === 0 && object.rotation === -90 && ['base', 'drawers'].includes(object.kind)).sort((a, b) => a.position[2] - b.position[2]);
  fitRow(leftBase, 2, -depth / 2 + 0.69, runDepth - 0.73, object => -width / 2 + object.size[2] / 2 + 0.04);

  const rightBase = objects.filter(object => object.position[1] === 0 && object.rotation === 90 && ['base', 'drawers'].includes(object.kind)).sort((a, b) => a.position[2] - b.position[2]);
  fitRow(rightBase, 2, -depth / 2 + 0.66, runDepth - 2.06, object => width / 2 - object.size[2] / 2 - 0.04);

  const leftWall = objects.filter(object => object.kind === 'wall' && object.rotation === -90).sort((a, b) => a.position[2] - b.position[2]);
  fitRow(leftWall, 2, -depth / 2 + 0.4, runDepth - 0.44, () => -width / 2 + 0.18 + 0.04);

  const rightWall = objects.filter(object => object.kind === 'wall' && object.rotation === 90).sort((a, b) => a.position[2] - b.position[2]);
  fitRow(rightWall, 2, -depth / 2 + 0.4, runDepth - 1.75, () => width / 2 - 0.18 - 0.04);

  const oven = objects.find(object => object.id === 'oven-4');
  const hob = objects.find(object => object.id === 'hob-9');
  const hood = objects.find(object => object.kind === 'hood');
  const sink = objects.find(object => object.id === 'sink-8');
  const sinkHost = objects.find(object => object.id === 'base-2');
  if (oven && hob) hob.position = [oven.position[0], 0.95, oven.position[2]];
  if (oven && hood) hood.position = [oven.position[0], 1.05, oven.position[2]];
  if (sink && sinkHost) sink.position = [
    Math.max(-width / 2 + sink.size[0] / 2 + 0.04, Math.min(width / 2 - sink.size[0] / 2 - 0.04, sinkHost.position[0])),
    0.94,
    Math.max(-depth / 2 + sink.size[2] / 2 + 0.04, Math.min(depth / 2 - sink.size[2] / 2 - 0.04, sinkHost.position[2])),
  ];

  const fridge = objects.find(object => object.kind === 'fridge');
  const tall = objects.find(object => object.kind === 'tall');
  if (fridge && !compactDepth) fridge.position = [width / 2 - fridge.size[0] / 2 - 0.12, 0, depth / 2 - fridge.size[2] / 2 - 0.65];
  if (tall && fridge && !compactDepth) tall.position = [fridge.position[0] - fridge.size[0] / 2 - tall.size[0] / 2, 0, depth / 2 - tall.size[2] / 2 - 0.65];
  if (compactDepth) {
    const highUnits = objects.filter(object => ['tall', 'fridge'].includes(object.kind));
    backWall.forEach(wall => {
      if (findCollisions(wall, wall.position, highUnits).length) objects.splice(objects.findIndex(object => object.id === wall.id), 1);
    });
  }

  const keepInside = (object: KitchenObject) => {
    const shape = footprint(object);
    object.position[0] = Math.max(-width / 2 + shape.width / 2 + 0.04, Math.min(width / 2 - shape.width / 2 - 0.04, object.position[0]));
    object.position[2] = Math.max(-depth / 2 + shape.depth / 2 + 0.04, Math.min(depth / 2 - shape.depth / 2 - 0.04, object.position[2]));
  };
  const coffee = objects.find(object => object.kind === 'coffee');
  const microwave = objects.find(object => object.kind === 'microwave');
  const vase = objects.find(object => object.kind === 'vase');
  if (coffee && backBase.length) coffee.position = [backBase[backBase.length - 1].position[0], 0.95, backBase[backBase.length - 1].position[2]];
  if (microwave && backBase.length > 1) microwave.position = [backBase[backBase.length - 2].position[0], 0.95, backBase[backBase.length - 2].position[2]];
  if (vase) {
    const host = leftBase[leftBase.length - 1] ?? backBase[0];
    if (host) vase.position = [host.position[0], 0.95, host.position[2]];
  }
  const placeOnCountertop = (object: KitchenObject) => {
    const shape = footprint(object);
    for (let index = 0; index <= 80; index++) {
      const x = width / 2 - shape.width / 2 - 0.06 - index * (width - shape.width - 0.12) / 80;
      const desired: [number, number, number] = [x, object.position[1], -depth / 2 + shape.depth / 2 + 0.08];
      const check = getPlacement(object, desired, objects, room, false);
      if (check.valid) {
        object.position = check.position;
        return;
      }
    }
    keepInside(object);
  };
  if (sink && compactDepth) placeOnCountertop(sink);
  [coffee, microwave, vase].forEach(object => { if (object) placeOnCountertop(object); });
}

function addFreeObject(objects: KitchenObject[], room: RoomConfig, kind: string, desired: [number, number, number]) {
  const item = CATALOG.find(entry => entry.kind === kind);
  if (!item) return;
  const object = createObjectFromCatalog(item, createObjectId(kind), desired);
  for (let ring = 0; ring < 10; ring++) {
    for (let index = 0; index < 16; index++) {
      const angle = index / 16 * Math.PI * 2;
      const position: [number, number, number] = [desired[0] + Math.cos(angle) * ring * 0.35, desired[1], desired[2] + Math.sin(angle) * ring * 0.35];
      const check = getPlacement(object, position, objects, room, true);
      if (check.valid) {
        object.position = check.position;
        objects.push(object);
        return;
      }
    }
  }
  throw new Error(`Для «${item.name}» не хватает свободного места`);
}

function replaceKind(objects: KitchenObject[], id: string, kind: string) {
  const item = CATALOG.find(entry => entry.kind === kind);
  const index = objects.findIndex(object => object.id === id);
  if (!item || index < 0) return;
  const current = objects[index];
  objects[index] = {
    ...createObjectFromCatalog(item, current.id, current.position),
    rotation: current.rotation,
    material: current.material,
    color: current.color,
    carcassColor: current.carcassColor,
    facadeColor: current.facadeColor,
  };
}

export function getPresetColor(id: string) {
  const preset = KITCHEN_PRESETS.find(item => item.id === id);
  return palettes[preset?.palette ?? 'walnut'].color;
}

export function addElectricalPlan(objects: KitchenObject[], room: RoomConfig) {
  const item = CATALOG.find(entry => entry.kind === 'socket');
  if (!item) return;
  objects.splice(0, objects.length, ...objects.filter(object => !object.autoSocket));
  const hasOven = objects.some(object => object.kind === 'oven');
  const sources = objects.filter(object => ['oven', 'hob', 'induction-large', 'microwave', 'coffee', 'dishwasher', 'hood', 'hood-hidden', 'fridge', 'fridge-built', 'fridge-small', 'wine', 'washer', 'boiler'].includes(object.kind) && (object.kind !== 'hob' || !hasOven));
  sources.forEach(source => {
    const isFridge = source.kind.startsWith('fridge');
    const isHood = source.kind.startsWith('hood');
    const isCountertop = source.kind === 'microwave' || source.kind === 'coffee';
    const y = isFridge ? 0.35 : isHood ? 1.43 : isCountertop ? 1.15 : 0.65;
    const z = isFridge ? source.position[2] - source.size[2] / 2 - 0.02 : -room.depth / 200 + item.size[2] / 2 + 0.025;
    const offset = source.size[0] / 2 + 0.14;
    for (let attempt = 0; attempt < 8; attempt++) {
      const direction = attempt % 2 === 0 ? 1 : -1;
      const x = source.position[0] + direction * (offset + Math.floor(attempt / 2) * 0.12);
      const socket = createObjectFromCatalog(item, createObjectId(`socket-${source.kind}`), [x, y, z]);
      socket.name = `Розетка · ${source.name}`;
      socket.hostId = source.id;
      socket.autoSocket = true;
      socket.powerFor = source.kind;
      socket.color = '#E4DED2';
      socket.facadeColor = '#E4DED2';
      const check = getPlacement(socket, socket.position, objects, room, false, [], false);
      if (check.valid) {
        socket.position = check.position;
        objects.push(socket);
        break;
      }
    }
  });
}

export function createPresetProject(id: string, room: RoomConfig, runs = { back: room.width, side: room.depth }): ProjectState {
  const preset = KITCHEN_PRESETS.find(item => item.id === id);
  if (!preset) throw new Error('Готовый вариант не найден');
  const project = createInitialProject(preset.layout);
  project.name = preset.name;
  project.room = { ...room };
  project.presetId = preset.id;
  project.layout = preset.layout;
  project.runs = { ...runs };
  let objects = project.objects.map(object => ({ ...object, position: [...object.position] as [number, number, number], size: [...object.size] as [number, number, number] }));

  if (preset.feature === 'compact') objects = objects.filter(object => !['coffee', 'microwave', 'vase'].includes(object.kind));
  if (preset.feature === 'no-wall' || preset.feature === 'open') objects = objects.filter(object => object.kind !== 'wall');
  if (preset.feature === 'appliances') {
    replaceKind(objects, 'base-5', 'dishwasher');
    replaceKind(objects, 'base-6', 'wine');
  }

  fitObjects(objects, project.room, project.runs);
  if (preset.feature === 'open') addFreeObject(objects, project.room, 'open', [-project.room.width / 200 + 0.6, 1.25, -project.room.depth / 200 + 0.35]);
  if (preset.feature === 'island') addFreeObject(objects, project.room, 'island', [0, 0, 0.25]);
  if (preset.feature === 'bar') addFreeObject(objects, project.room, 'bar', [0, 0, 0.35]);
  if (project.electrical !== false) addElectricalPlan(objects, project.room);

  const palette = palettes[preset.palette];
  objects.forEach(object => {
    if (object.category !== 'furniture') return;
    object.material = palette.material;
    object.color = palette.color;
    object.carcassColor = palette.color;
    object.facadeColor = palette.color;
    object.countertopColor = palette.countertop;
    object.frontStyle = facadeStyles[preset.palette].frontStyle;
    object.handleStyle = facadeStyles[preset.palette].handleStyle;
    object.openingMechanism = facadeStyles[preset.palette].openingMechanism;
  });

  const errors: string[] = [];
  objects.forEach(object => {
    const result = validatePlacement(object, object.position, objects, project.room, [], !object.autoSocket);
    if (!result.valid) errors.push(`${object.name}: ${result.message}`);
  });
  if (errors.length) throw new Error(errors[0]);
  return { ...project, objects };
}
