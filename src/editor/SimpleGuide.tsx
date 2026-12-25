import { useState } from 'react';
import { CATALOG } from './catalog';
import { CatalogIcon } from './CatalogIcon';
import { getPresetColor, KITCHEN_PRESETS } from './presets';
import type { MaterialId, ProjectState, RoomConfig } from './types';

export interface SimplePalette {
  id: string;
  name: string;
  material: MaterialId;
  color: string;
  countertop: string;
}

export const SIMPLE_PALETTES: SimplePalette[] = [
  { id: 'walnut', name: 'Орех', material: 'wood', color: '#72543F', countertop: '#D5CEC0' },
  { id: 'milk', name: 'Молочный', material: 'matte', color: '#E4DED2', countertop: '#C9C2B6' },
  { id: 'graphite', name: 'Графит', material: 'matte', color: '#3F4140', countertop: '#D4D0C8' },
  { id: 'oak', name: 'Дуб', material: 'veneer', color: '#A47E54', countertop: '#E0D8CA' },
  { id: 'enamel', name: 'Белая эмаль', material: 'lacquer', color: '#ECEAE4', countertop: '#B9B4AA' },
  { id: 'concrete', name: 'Бетон', material: 'concrete', color: '#87847E', countertop: '#D0CBC2' },
];

const steps = ['Размеры', 'Вариант', 'Модули', 'Материалы', 'Готово'];
const moduleKinds = ['base', 'base-double', 'base-mixed', 'drawers', 'wall', 'wall-double', 'wall-lift', 'tall', 'boiler-cabinet', 'sink', 'hob', 'oven', 'dishwasher', 'fridge', 'boiler'];
const countertops = [
  { id: 'light', name: 'Светлый камень', color: '#D5CEC0' },
  { id: 'dark', name: 'Тёмный камень', color: '#494A47' },
  { id: 'wood', name: 'Дерево', color: '#9A7550' },
];

interface SimpleGuideProps {
  project: ProjectState;
  onRoom: (patch: Partial<RoomConfig>) => void;
  onRuns: (patch: Partial<{ back: number; side: number }>) => void;
  onElectrical: (enabled: boolean) => void;
  onPreview: (id: string | null) => void;
  onPreset: (id: string) => void;
  onAdd: (kind: string) => void;
  onPalette: (palette: SimplePalette) => void;
  onCountertop: (color: string) => void;
  onSave: () => void;
  onExport: () => void;
  onAdvanced: () => void;
}

function RoomNumber({ label, value, onChange, min = 150 }: { label: string; value: number; onChange: (value: number) => void; min?: number }) {
  return (
    <label className="simple-number">
      <span>{label}</span>
      <div><input type="number" min={min} max={1200} step={10} value={value} onChange={event => onChange(Number(event.target.value))} /><small>см</small></div>
    </label>
  );
}

export function SimpleGuide({ project, onRoom, onRuns, onElectrical, onPreview, onPreset, onAdd, onPalette, onCountertop, onSave, onExport, onAdvanced }: SimpleGuideProps) {
  const [step, setStep] = useState(0);
  const [selectedPreset, setSelectedPreset] = useState<string | null>(null);
  const [palette, setPalette] = useState<string | null>(null);
  const [countertop, setCountertop] = useState<string | null>(null);
  const modules = CATALOG.filter(item => moduleKinds.includes(item.kind));

  return (
    <div className="simple-guide">
      <div className="simple-heading">
        <strong>Создадим вашу кухню</strong>
        <span>По шагам, без сложных настроек</span>
      </div>
      <nav className="simple-steps" aria-label="Шаги создания кухни">
        {steps.map((name, index) => (
          <button key={name} type="button" className={step === index ? 'is-active' : step > index ? 'is-done' : ''} onClick={() => { setStep(index); if (index !== 1) { setSelectedPreset(null); onPreview(null); } }} aria-current={step === index ? 'step' : undefined}>
            <span>{index + 1}</span>{name}
          </button>
        ))}
      </nav>

      <div className="simple-content">
        {step === 0 && (
          <section>
            <h2>Какая у вас комната?</h2>
            <p>Можно указать примерные размеры и изменить их позже.</p>
            <RoomNumber label="Длина" value={project.room.width} onChange={value => onRoom({ width: value })} min={100} />
            <RoomNumber label="Ширина" value={project.room.depth} onChange={value => onRoom({ depth: value })} min={70} />
            <RoomNumber label="Высота потолка" value={project.room.height} onChange={value => onRoom({ height: value })} />
            <RoomNumber label={project.layout === 'straight' ? 'Длина кухни' : 'Основная стена'} value={project.runs?.back ?? project.room.width} onChange={value => onRuns({ back: value })} min={60} />
            {project.layout !== 'straight' && <RoomNumber label="Боковая стена" value={project.runs?.side ?? project.room.depth} onChange={value => onRuns({ side: value })} min={50} />}
            <label className="simple-electric"><input type="checkbox" checked={project.electrical !== false} onChange={event => onElectrical(event.target.checked)} /><span><strong>Спланировать розетки</strong><small>Для плиты, вытяжки, микроволновки и другой техники</small></span></label>
            <button type="button" className="simple-primary" onClick={() => setStep(1)}>Выбрать готовую кухню</button>
          </section>
        )}

        {step === 1 && (
          <section>
            <h2>Выберите готовую кухню</h2>
            <p>Она подстроится под размеры комнаты. Оставьте как есть или поменяйте только нужные элементы.</p>
            <div className="simple-layouts simple-presets">
              {KITCHEN_PRESETS.map(preset => (
                <button key={preset.id} type="button" className={selectedPreset === preset.id ? 'is-selected' : ''} onClick={() => { setSelectedPreset(preset.id); onPreview(preset.id); }}>
                  <span className={`layout-symbol layout-${preset.layout}`} aria-hidden="true"><i /><i /><i /></span>
                  <strong>{preset.name}</strong>
                  <small>{preset.description}</small>
                  <span className="preset-color" style={{ backgroundColor: getPresetColor(preset.id) }} aria-hidden="true" />
                </button>
              ))}
            </div>
            {selectedPreset && <div className="simple-preview-action">
              <small>{KITCHEN_PRESETS.find(preset => preset.id === selectedPreset)?.name} — сейчас только предпросмотр</small>
              <button type="button" className="simple-primary" onClick={() => { onPreset(selectedPreset); setStep(2); }}>Выбрать эту кухню</button>
            </div>}
          </section>
        )}

        {step === 2 && (
          <section>
            <h2>Добавьте то, что нужно</h2>
            <p>Нажмите на модуль — он появится в свободном месте. Перетаскивайте его прямо на кухне.</p>
            <div className="simple-modules">
              {modules.map(item => (
                <button key={item.kind} type="button" onClick={() => onAdd(item.kind)}>
                  <CatalogIcon kind={item.kind} />
                  <span><strong>{item.name}</strong><small>{Math.round(item.size[0] * 100)} × {Math.round(item.size[2] * 100)} см</small></span>
                  <b aria-hidden="true">+</b>
                </button>
              ))}
            </div>
            <button type="button" className="simple-primary" onClick={() => setStep(3)}>Перейти к материалам</button>
          </section>
        )}

        {step === 3 && (
          <section>
            <h2>Выберите внешний вид</h2>
            <p>Цвет применится ко всей мебели сразу. Отдельные шкафы можно изменить в полном редакторе.</p>
            <div className="simple-palettes">
              {SIMPLE_PALETTES.map(item => (
                <button key={item.id} type="button" className={palette === item.id ? 'is-selected' : ''} onClick={() => { setPalette(item.id); onPalette(item); }}>
                  <span style={{ backgroundColor: item.color }} aria-hidden="true" />
                  <strong>{item.name}</strong>
                </button>
              ))}
            </div>
            <h3>Столешница</h3>
            <div className="simple-countertops">
              {countertops.map(item => (
                <button key={item.id} type="button" className={countertop === item.id ? 'is-selected' : ''} onClick={() => { setCountertop(item.id); onCountertop(item.color); }}>
                  <span style={{ backgroundColor: item.color }} aria-hidden="true" />{item.name}
                </button>
              ))}
            </div>
            <button type="button" className="simple-primary" onClick={() => setStep(4)}>Посмотреть результат</button>
          </section>
        )}

        {step === 4 && (
          <section>
            <h2>Ваша кухня готова</h2>
            <p>{project.room.width} × {project.room.depth} см · {project.objects.length} элементов · {project.objects.filter(object => object.autoSocket).length} розеток. Проект сохраняется автоматически в этом браузере.</p>
            <div className="simple-finish-actions">
              <button type="button" className="simple-primary" onClick={onExport}>Скачать HD PNG</button>
              <button type="button" onClick={onSave}>Сохранить в список проектов</button>
              <button type="button" onClick={onAdvanced}>Настроить каждую деталь</button>
            </div>
            <div className="simple-tip">Можно вращать кухню мышью, двигать шкафы и открывать их. Нажмите на шкаф, чтобы увидеть действия.</div>
          </section>
        )}
      </div>

      {step > 0 && <button type="button" className="simple-back" onClick={() => { setStep(current => current - 1); setSelectedPreset(null); onPreview(null); }}>← Назад</button>}
    </div>
  );
}
