import { CATALOG, createObjectFromCatalog } from './catalog';
import type { KitchenLayout } from '../modules';
import type { KitchenObject, ProjectState } from './types';

const ACTIVE_KEY = 'forma-editor-active-v1';
const PROJECTS_KEY = 'forma-editor-projects-v1';

const uid = () => globalThis.crypto?.randomUUID?.() ?? `project-${Date.now()}-${Math.random().toString(16).slice(2)}`;

export function createInitialProject(layout: KitchenLayout = 'l'): ProjectState {
  let index = 0;
  const objects: KitchenObject[] = [];
  const add = (kind: string, position: [number, number, number], options: Partial<KitchenObject> = {}) => {
    const item = CATALOG.find(entry => entry.kind === kind);
    if (!item) return;
    const id = `${kind}-${++index}`;
    const object = createObjectFromCatalog(item, id, position);
    if (item.category === 'furniture') {
      object.color = '#72543F';
      object.facadeColor = '#72543F';
      object.carcassColor = '#72543F';
      object.material = 'wood';
    }
    if (item.category === 'appliance') object.material = 'metal';
    objects.push({ ...object, ...options });
  };

  const z = -1.85;
  add('corner', [-1.975, 0, z]);
  add('base', [-1.25, 0, z], { name: 'Шкаф под мойку' });
  add('drawers', [-0.65, 0, z]);
  add('oven', [0.025, 0, z]);
  add('base', [0.7, 0, z]);
  add('base', [1.3, 0, z]);
  add('base', [1.725, 0, z], { size: [0.25, 0.85, 0.62], name: 'Торцевая панель' });
  add('sink', [-1.25, 0.94, z], { hostId: 'base-2' });
  add('hob', [0.025, 0.95, z], { hostId: 'oven-4' });

  if (layout !== 'straight') {
    add('drawers', [-2.075, 0, -1.225], { rotation: -90 });
    add('base', [-2.075, 0, -0.625], { rotation: -90 });
    add('base', [-2.075, 0, 0], { rotation: -90 });
    add('base', [-2.075, 0, 0.55], { rotation: -90, size: [0.5, 0.85, 0.62] });
  }
  if (layout === 'u') {
    add('drawers', [2.075, 0, -1.225], { rotation: 90 });
    add('base', [2.075, 0, -0.625], { rotation: 90 });
    add('base', [2.075, 0, 0], { rotation: 90 });
  }

  const upper = [
    [-1.05, 0.9], [-0.2, 0.8], [0.575, 0.75], [1.25, 0.6], [1.85, 0.6],
  ] as const;
  upper.forEach(([x, width]) => add('wall', [x, 1.5, -1.985], { size: [width, 0.72, 0.36] }));
  if (layout !== 'straight') {
    add('wall', [-2.185, 1.5, -0.6], { rotation: -90, size: [0.8, 0.72, 0.36] });
    add('wall', [-2.185, 1.5, 0.15], { rotation: -90, size: [0.7, 0.72, 0.36] });
    add('wall', [-2.185, 1.5, 0.8], { rotation: -90, size: [0.6, 0.72, 0.36] });
  }
  if (layout === 'u') {
    add('wall', [2.185, 1.5, -0.6], { rotation: 90, size: [0.8, 0.72, 0.36] });
    add('wall', [2.185, 1.5, 0.15], { rotation: 90, size: [0.7, 0.72, 0.36] });
  }
  add('hood', [0.025, 1.05, -1.85]);
  add('coffee', [1.35, 0.95, -1.85]);
  add('microwave', [0.9, 0.95, -1.85]);
  add('fridge', [1.95, 0, 1.0]);
  add('tall', [1.3, 0, 1.0]);
  add('vase', [-2.04, 0.95, 0.55]);

  return {
    id: uid(),
    name: layout === 'u' ? 'П-образная кухня' : layout === 'straight' ? 'Прямая кухня' : 'Моя угловая кухня',
    layout,
    runs: { back: 480, side: 450 },
    electrical: true,
    room: {
      width: 480,
      depth: 450,
      height: 280,
      shape: 'rect',
      floorColor: '#B4A58E',
      wallColor: '#E4DDCF',
      ceilingColor: '#F3F0E9',
      floorMaterial: 'wood',
      wallMaterial: 'matte',
      floorTexture: 'wood',
      wallTexture: 'paint',
      doorX: 150,
      windowX: -120,
      doorWidth: 85,
      windowWidth: 120,
      showCeiling: false,
      generalLight: 0.8,
      underCabinetLight: true,
      pendantLight: true,
    },
    objects,
  };
}

export function loadActiveProject(): ProjectState {
  try {
    const raw = localStorage.getItem(ACTIVE_KEY);
    if (raw) {
      const project = JSON.parse(raw) as ProjectState;
      return {
        ...project,
        room: {
          ...project.room,
          floorTexture: project.room.floorTexture ?? 'wood',
          wallTexture: project.room.wallTexture ?? 'paint',
        },
        objects: project.objects.map(object => {
          if (object.id === 'corner-1' && object.position[0] === -2.075) return { ...object, position: [-1.975, object.position[1], object.position[2]] };
          if ((object.id === 'base-2' || object.id === 'sink-8') && object.position[0] === -1.3) return { ...object, position: [-1.25, object.position[1], object.position[2]] };
          if (object.id === 'hood-22' && object.position[1] === 1.45) return { ...object, position: [object.position[0], 1.05, object.position[2]] };
          if ((object.id === 'wall-19' || object.id === 'wall-23') && object.position[2] === -0.5) return { ...object, position: [object.position[0], object.position[1], -0.6] };
          if ((object.id === 'wall-20' || object.id === 'wall-24') && object.position[2] === 0.25) return { ...object, position: [object.position[0], object.position[1], 0.15] };
          if (object.id === 'wall-21' && object.position[2] === 0.85) return { ...object, position: [object.position[0], object.position[1], 0.8] };
          if (object.kind === 'drawers' && object.position[0] === -0.45) return { ...object, position: [-0.65, object.position[1], object.position[2]] };
          if ((object.kind === 'oven' || object.kind === 'hob' || object.kind === 'hood') && object.position[0] === 0.325) return { ...object, position: [0.025, object.position[1], object.position[2]] };
          if (object.id === 'base-5' && object.position[0] === 1) return { ...object, position: [0.7, object.position[1], object.position[2]] };
          if (object.id === 'base-6' && object.position[0] === 1.725) return { ...object, position: [1.3, object.position[1], object.position[2]] };
          if (object.id === 'base-7' && object.position[0] === 2.275) return { ...object, position: [1.725, object.position[1], object.position[2]] };
          if (object.kind === 'drawers' && object.position[2] === -1.075) return { ...object, position: [object.position[0], object.position[1], -1.225] };
          if (object.kind === 'base' && object.position[2] === -0.2) return { ...object, position: [object.position[0], object.position[1], -0.625] };
          if (object.kind === 'base' && object.position[2] === 0.6) return { ...object, position: [object.position[0], object.position[1], 0] };
          if (object.kind === 'base' && object.position[2] === 1.225) return { ...object, position: [object.position[0], object.position[1], 0.55] };
          if (object.kind === 'wall' && object.position[2] === 0.2) return { ...object, position: [object.position[0], object.position[1], 0.15] };
          if (object.kind === 'wall' && object.position[2] === 0.95) return { ...object, position: [object.position[0], object.position[1], 0.8] };
          if (object.kind === 'coffee' && object.position[0] === 1.65) return { ...object, position: [1.35, object.position[1], object.position[2]] };
          if (object.kind === 'microwave' && object.position[0] === 1.15) return { ...object, position: [0.9, object.position[1], object.position[2]] };
          if (object.kind === 'tall' && object.position[0] === 1.1) return { ...object, position: [1.3, object.position[1], object.position[2]] };
          if (object.kind === 'vase' && object.position[2] === 0.77) return { ...object, position: [object.position[0], object.position[1], 0.55] };
          if (['base', 'drawers', 'wall'].includes(object.kind) && object.position[0] < 0 && object.rotation === 90) return { ...object, rotation: -90 };
          if (['base', 'drawers', 'wall'].includes(object.kind) && object.position[0] > 0 && object.rotation === -90) return { ...object, rotation: 90 };
          return object;
        }),
      };
    }
  } catch {
    // A malformed saved project falls back to the editable starter kitchen.
  }
  return createInitialProject();
}

export function loadProjectList(): ProjectState[] {
  try {
    const raw = localStorage.getItem(PROJECTS_KEY);
    return raw ? JSON.parse(raw) as ProjectState[] : [];
  } catch {
    return [];
  }
}

export function persistActiveProject(project: ProjectState) {
  try { localStorage.setItem(ACTIVE_KEY, JSON.stringify(project)); } catch { /* Storage may be unavailable. */ }
}

export function persistProjectInList(project: ProjectState) {
  const projects = loadProjectList();
  const index = projects.findIndex(item => item.id === project.id);
  if (index >= 0) projects[index] = project;
  else projects.push(project);
  try { localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects)); } catch { /* Storage may be unavailable. */ }
  return projects;
}

export function createObjectId(kind: string) {
  return `${kind}-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`;
}
