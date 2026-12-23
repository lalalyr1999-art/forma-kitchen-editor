import { useEffect, useState } from 'react';
import { CATALOG } from './catalog';
import { CatalogIcon } from './CatalogIcon';
import type { KitchenObject, ObjectCategory } from './types';

interface MobileObjectControlsProps {
  selected: KitchenObject | null;
  addOpen: boolean;
  onAddOpen: (open: boolean) => void;
  onUpdate: (id: string, patch: Partial<KitchenObject>) => void;
  onRemove: (id: string) => void;
  onClose: () => void;
  onAdd: (kind: string) => void;
  onReplace: (kind: string) => void;
}

const categories: { id: ObjectCategory; label: string }[] = [
  { id: 'furniture', label: 'Мебель' },
  { id: 'appliance', label: 'Техника' },
  { id: 'structure', label: 'Конструкции' },
  { id: 'decor', label: 'Декор' },
];
const colors = ['#E4DED2', '#72543F', '#3F4140', '#A47E54', '#ECEAE4', '#87847E', '#9A4E43', '#52645A'];

type Panel = 'actions' | 'resize' | 'color' | 'replace';

export function MobileObjectControls({ selected, addOpen, onAddOpen, onUpdate, onRemove, onClose, onAdd, onReplace }: MobileObjectControlsProps) {
  const [panel, setPanel] = useState<Panel>('actions');
  const [category, setCategory] = useState<ObjectCategory>('furniture');

  useEffect(() => {
    setPanel('actions');
  }, [selected?.id]);

  if (addOpen) {
    return (
      <section className="mobile-sheet mobile-add-sheet" aria-label="Добавить модуль">
        <div className="mobile-sheet-heading">
          <div><strong>Добавить на кухню</strong><small>Выберите модуль — он появится в свободном месте</small></div>
          <button type="button" onClick={() => onAddOpen(false)}>Закрыть</button>
        </div>
        <div className="mobile-add-tabs">
          {categories.map(item => <button key={item.id} type="button" className={category === item.id ? 'is-active' : ''} onClick={() => setCategory(item.id)}>{item.label}</button>)}
        </div>
        <div className="mobile-add-list">
          {CATALOG.filter(item => item.category === category).map(item => (
            <button key={item.kind} type="button" onClick={() => { onAdd(item.kind); onAddOpen(false); }}>
              <CatalogIcon kind={item.kind} />
              <span><strong>{item.name}</strong><small>{Math.round(item.size[0] * 100)} × {Math.round(item.size[2] * 100)} × {Math.round(item.size[1] * 100)} см</small></span>
            </button>
          ))}
        </div>
      </section>
    );
  }

  if (!selected) {
    return <button type="button" className="mobile-quick-add" onClick={() => onAddOpen(true)}>Добавить модуль</button>;
  }

  const replacements = CATALOG.filter(item => item.category === selected.category && item.kind !== selected.kind);

  return (
    <section className="mobile-sheet" aria-label={`Действия: ${selected.name}`}>
      <div className="mobile-sheet-heading">
        <div><strong>{selected.name}</strong><small>{Math.round(selected.size[0] * 100)} × {Math.round(selected.size[2] * 100)} × {Math.round(selected.size[1] * 100)} см</small></div>
        <button type="button" onClick={onClose}>Закрыть</button>
      </div>
      {panel === 'actions' && (
        <div className="mobile-object-actions">
          <button type="button" onClick={() => onUpdate(selected.id, { rotation: (selected.rotation + 90) % 360 })}>Повернуть</button>
          <button type="button" onClick={() => onUpdate(selected.id, { open: !selected.open })}>{selected.open ? 'Закрыть' : 'Открыть'}</button>
          <button type="button" onClick={() => setPanel('resize')}>Размеры</button>
          <button type="button" onClick={() => setPanel('color')}>Цвет</button>
          <button type="button" onClick={() => setPanel('replace')}>Заменить</button>
          <button type="button" onClick={() => onAddOpen(true)}>Добавить</button>
          <button type="button" className="is-danger" onClick={() => onRemove(selected.id)}>Удалить</button>
        </div>
      )}
      {panel === 'resize' && (
        <div className="mobile-resize">
          <label><span>Ширина, см</span><input type="number" inputMode="decimal" min={5} max={400} value={Math.round(selected.size[0] * 100)} onChange={event => onUpdate(selected.id, { size: [Number(event.target.value) / 100, selected.size[1], selected.size[2]] })} /></label>
          <label><span>Глубина, см</span><input type="number" inputMode="decimal" min={5} max={200} value={Math.round(selected.size[2] * 100)} onChange={event => onUpdate(selected.id, { size: [selected.size[0], selected.size[1], Number(event.target.value) / 100] })} /></label>
          <label><span>Высота, см</span><input type="number" inputMode="decimal" min={1} max={400} value={Math.round(selected.size[1] * 100)} onChange={event => onUpdate(selected.id, { size: [selected.size[0], Number(event.target.value) / 100, selected.size[2]] })} /></label>
          <label><span>X, см</span><input type="number" inputMode="decimal" value={Math.round(selected.position[0] * 100)} onChange={event => onUpdate(selected.id, { position: [Number(event.target.value) / 100, selected.position[1], selected.position[2]] })} /></label>
          <label><span>Y от пола, см</span><input type="number" inputMode="decimal" min={0} value={Math.round(selected.position[1] * 100)} onChange={event => onUpdate(selected.id, { position: [selected.position[0], Number(event.target.value) / 100, selected.position[2]] })} /></label>
          <label><span>Z, см</span><input type="number" inputMode="decimal" value={Math.round(selected.position[2] * 100)} onChange={event => onUpdate(selected.id, { position: [selected.position[0], selected.position[1], Number(event.target.value) / 100] })} /></label>
          <button type="button" className="mobile-resize-done" onClick={() => setPanel('actions')}>Готово</button>
        </div>
      )}
      {panel === 'color' && (
        <div className="mobile-color-panel">
          <div className="mobile-color-swatches">
            {colors.map(color => <button key={color} type="button" className={selected.facadeColor.toUpperCase() === color ? 'is-selected' : ''} style={{ backgroundColor: color }} aria-label={`Цвет ${color}`} onClick={() => onUpdate(selected.id, { color, facadeColor: color, carcassColor: color })} />)}
          </div>
          <label><span>Точный цвет этого объекта</span><input type="color" value={selected.facadeColor} onChange={event => onUpdate(selected.id, { color: event.target.value, facadeColor: event.target.value, carcassColor: event.target.value })} /></label>
          <label><span>Тип открывания</span><select className="mobile-opening-select" value={selected.openingMechanism ?? 'manual'} onChange={event => onUpdate(selected.id, { openingMechanism: event.target.value as KitchenObject['openingMechanism'] })}><option value="manual">Обычное</option><option value="push">Push-to-open</option><option value="electric">Электропривод</option></select></label>
          <button type="button" className="mobile-resize-done" onClick={() => setPanel('actions')}>Готово</button>
        </div>
      )}
      {panel === 'replace' && (
        <div className="mobile-replace-panel">
          <p>Новый модуль встанет на место «{selected.name}». Размеры и цвет сохранятся.</p>
          <div className="mobile-add-list">
            {replacements.map(item => (
              <button key={item.kind} type="button" onClick={() => { onReplace(item.kind); setPanel('actions'); }}>
                <CatalogIcon kind={item.kind} />
                <span><strong>{item.name}</strong><small>{item.description}</small></span>
              </button>
            ))}
          </div>
          <button type="button" className="mobile-resize-done" onClick={() => setPanel('actions')}>Отмена</button>
        </div>
      )}
    </section>
  );
}
