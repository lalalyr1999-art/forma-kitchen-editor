export type ModuleType = 'cabinet' | 'drawers' | 'open' | 'dishwasher' | 'wine' | 'oven' | 'microwave' | 'coffee' | 'fridge' | 'laundry' | 'sink';
export type ModuleSlotId = 'corner' | 'sink' | 'drawers' | 'oven' | 'right' | 'end' | 'returnDrawers' | 'returnDouble' | 'return' | 'returnEnd' | 'rightDrawers' | 'rightDouble' | 'rightEnd';
export type ModuleConfig = Record<ModuleSlotId, ModuleType>;
export type KitchenLayout = 'l' | 'straight' | 'u';

export const moduleTypeOptions: { id: ModuleType; label: string }[] = [
  { id: 'cabinet', label: 'Шкаф' },
  { id: 'drawers', label: 'Ящики' },
  { id: 'open', label: 'Открытые полки' },
  { id: 'dishwasher', label: 'Посудомойка' },
  { id: 'wine', label: 'Винный шкаф' },
  { id: 'oven', label: 'Духовка + варочная' },
  { id: 'microwave', label: 'Микроволновка' },
  { id: 'coffee', label: 'Кофе-станция' },
  { id: 'fridge', label: 'Холодильник' },
  { id: 'laundry', label: 'Стиральная машина' },
  { id: 'sink', label: 'Мойка' },
];

export const moduleSlotOptions: { id: ModuleSlotId; label: string; group: 'back' | 'left' | 'right' }[] = [
  { id: 'corner', label: 'Угловой модуль', group: 'back' },
  { id: 'sink', label: 'Модуль у мойки', group: 'back' },
  { id: 'drawers', label: 'Модуль с ящиками', group: 'back' },
  { id: 'oven', label: 'Модуль у духовки', group: 'back' },
  { id: 'right', label: 'Справа от духовки', group: 'back' },
  { id: 'end', label: 'Крайний справа', group: 'back' },
  { id: 'returnDrawers', label: 'Боковой ряд · ящики', group: 'left' },
  { id: 'returnDouble', label: 'Боковой ряд · двойной', group: 'left' },
  { id: 'return', label: 'Боковой ряд · средний', group: 'left' },
  { id: 'returnEnd', label: 'Боковой ряд · крайний', group: 'left' },
  { id: 'rightDrawers', label: 'Правый ряд · ящики', group: 'right' },
  { id: 'rightDouble', label: 'Правый ряд · двойной', group: 'right' },
  { id: 'rightEnd', label: 'Правый ряд · крайний', group: 'right' },
];

export const defaultModules: ModuleConfig = {
  corner: 'cabinet',
  sink: 'sink',
  drawers: 'drawers',
  oven: 'oven',
  right: 'cabinet',
  end: 'cabinet',
  returnDrawers: 'drawers',
  returnDouble: 'cabinet',
  return: 'cabinet',
  returnEnd: 'cabinet',
  rightDrawers: 'drawers',
  rightDouble: 'cabinet',
  rightEnd: 'cabinet',
};

export const layoutOptions: { id: KitchenLayout; label: string; shortLabel: string }[] = [
  { id: 'l', label: 'Угловая кухня', shortLabel: 'Угловая' },
  { id: 'straight', label: 'Прямая кухня', shortLabel: 'Прямая' },
  { id: 'u', label: 'П-образная кухня', shortLabel: 'П-образная' },
];
