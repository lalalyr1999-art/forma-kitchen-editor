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
}

const categories: { id: ObjectCategory; label: string }[] = [
  { id: 'furniture', label: 'Мебель' },
  { id: 'appliance', label: 'Техника' },
  { id: 'structure', label: 'Конструкции' },
  { id: 'decor', label: 'Декор' },
];

export function MobileObjectControls({ selected, addOpen, onAddOpen, onUpdate, onRemove, onClose, onAdd }: MobileObjectControlsProps) {
  const [panel, setPanel] = useState<'actions' | 'resize'>('actions');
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

  return (
    <section className="mobile-sheet" aria-label={`Действия: ${selected.name}`}>
      <div className="mobile-sheet-heading">
        <div><strong>{selected.name}</strong><small>{Math.round(selected.size[0] * 100)} × {Math.round(selected.size[2] * 100)} × {Math.round(selected.size[1] * 100)} см</small></div>
        <button type="button" onClick={onClose}>Закрыть</button>
      </div>
      {panel === 'actions' ? (
        <div className="mobile-object-actions">
          <button type="button" onClick={() => onUpdate(selected.id, { rotation: (selected.rotation + 90) % 360 })}>Повернуть</button>
          <button type="button" onClick={() => onUpdate(selected.id, { open: !selected.open })}>{selected.open ? 'Закрыть' : 'Открыть'}</button>
          <button type="button" onClick={() => setPanel('resize')}>Размеры</button>
          <button type="button" onClick={() => onAddOpen(true)}>Добавить</button>
          <button type="button" className="is-danger" onClick={() => onRemove(selected.id)}>Удалить</button>
        </div>
      ) : (
        <div className="mobile-resize">
          <label><span>Ширина, см</span><input type="number" inputMode="decimal" min={5} max={400} value={Math.round(selected.size[0] * 100)} onChange={event => onUpdate(selected.id, { size: [Number(event.target.value) / 100, selected.size[1], selected.size[2]] })} /></label>
          <label><span>Глубина, см</span><input type="number" inputMode="decimal" min={5} max={200} value={Math.round(selected.size[2] * 100)} onChange={event => onUpdate(selected.id, { size: [selected.size[0], selected.size[1], Number(event.target.value) / 100] })} /></label>
          <label><span>Высота, см</span><input type="number" inputMode="decimal" min={1} max={400} value={Math.round(selected.size[1] * 100)} onChange={event => onUpdate(selected.id, { size: [selected.size[0], Number(event.target.value) / 100, selected.size[2]] })} /></label>
          <button type="button" className="mobile-resize-done" onClick={() => setPanel('actions')}>Готово</button>
        </div>
      )}
    </section>
  );
}
