export type ObjectCategory = 'furniture' | 'appliance' | 'decor' | 'structure';
export type MaterialId = 'wood' | 'matte' | 'gloss' | 'stone' | 'metal' | 'glass' | 'laminate' | 'lacquer' | 'acrylic' | 'veneer' | 'concrete' | 'ceramic';
export type CameraMode = 'orbit' | 'top' | 'walk' | 'design';

export interface KitchenObject {
  id: string;
  kind: string;
  name: string;
  category: ObjectCategory;
  position: [number, number, number];
  size: [number, number, number];
  rotation: number;
  color: string;
  carcassColor: string;
  facadeColor: string;
  countertopColor: string;
  handleColor: string;
  material: MaterialId;
  open: boolean;
  locked: boolean;
  hidden: boolean;
  hostId?: string;
  frontStyle?: 'flat' | 'frame' | 'fluted';
  handleStyle?: 'bar' | 'edge' | 'none';
  openingMechanism?: 'manual' | 'push' | 'electric';
  autoSocket?: boolean;
  powerFor?: string;
}

export interface RoomConfig {
  width: number;
  depth: number;
  height: number;
  shape: 'rect' | 'l';
  floorColor: string;
  wallColor: string;
  ceilingColor: string;
  floorMaterial: MaterialId;
  wallMaterial: MaterialId;
  floorTexture: 'wood' | 'tile' | 'stone';
  wallTexture: 'paint' | 'wallpaper';
  doorX: number;
  windowX: number;
  doorWidth: number;
  windowWidth: number;
  showCeiling: boolean;
  generalLight: number;
  underCabinetLight: boolean;
  pendantLight: boolean;
}

export interface ProjectState {
  id: string;
  name: string;
  room: RoomConfig;
  objects: KitchenObject[];
  layout?: 'l' | 'straight' | 'u';
  runs?: { back: number; side: number };
  presetId?: string;
  electrical?: boolean;
}

export interface CatalogItem {
  kind: string;
  name: string;
  category: ObjectCategory;
  size: [number, number, number];
  defaultY: number;
  color?: string;
  material?: MaterialId;
  supportsOpen?: boolean;
  builtIn?: boolean;
  wallMounted?: boolean;
  description: string;
}

export interface AlignmentGuide {
  axis: 'x' | 'y' | 'z';
  value: number;
}

export interface Placement {
  position: [number, number, number];
  valid: boolean;
  message: string;
  guides?: AlignmentGuide[];
}
