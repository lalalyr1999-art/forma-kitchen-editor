export type FacadeId = 'walnut' | 'milk' | 'graphite' | 'oak' | 'sage' | 'taupe';
export type CountertopId = 'light-stone' | 'dark-stone' | 'wood' | 'travertine';

export interface MaterialOption<T extends string> {
  id: T;
  label: string;
  color: string;
}

export const facadeOptions: MaterialOption<FacadeId>[] = [
  { id: 'walnut', label: 'Орех', color: '#72543F' },
  { id: 'milk', label: 'Молочный', color: '#DCD6CA' },
  { id: 'graphite', label: 'Графит', color: '#303231' },
  { id: 'oak', label: 'Светлый дуб', color: '#B69770' },
  { id: 'sage', label: 'Шалфей', color: '#7B8373' },
  { id: 'taupe', label: 'Тауп', color: '#827870' },
];

export const countertopOptions: MaterialOption<CountertopId>[] = [
  { id: 'light-stone', label: 'Светлый камень', color: '#D5CEC0' },
  { id: 'dark-stone', label: 'Тёмный камень', color: '#3C3B38' },
  { id: 'wood', label: 'Дерево', color: '#946B47' },
  { id: 'travertine', label: 'Травертин', color: '#B7A58C' },
];

export const facadeColors: Record<FacadeId, string> = Object.fromEntries(
  facadeOptions.map(option => [option.id, option.color]),
) as Record<FacadeId, string>;

export const countertopColors: Record<CountertopId, string> = Object.fromEntries(
  countertopOptions.map(option => [option.id, option.color]),
) as Record<CountertopId, string>;
