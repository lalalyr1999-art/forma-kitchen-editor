import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CATALOG, createObjectFromCatalog } from './catalog';
import { CatalogIcon } from './CatalogIcon';
import { createInitialProject, createObjectId, loadProjectList, persistProjectInList } from './project';
import { getPlacement, validatePlacement } from './placement';
import { useProjectHistory } from './useProjectHistory';
import { SimpleGuide } from './SimpleGuide';
import type { SimplePalette } from './SimpleGuide';
import { MobileObjectControls } from './MobileObjectControls';
import { addElectricalPlan, createPresetProject, fitObjects } from './presets';
import type { CameraMode, CatalogItem, KitchenObject, MaterialId, ObjectCategory, ProjectState, RoomConfig } from './types';
import './editor.css';

const EditorScene = lazy(() => import('./EditorScene').then(module => ({ default: module.EditorScene })));

function supportsWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

function useDocumentVisibility() {
  const [visible, setVisible] = useState(() => document.visibilityState === 'visible');
  useEffect(() => {
    const update = () => setVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);
  return visible;
}

interface NumberFieldProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
}

function NumberField({ label, value, onChange, min, max, step = 1 }: NumberFieldProps) {
  return (
    <label className="number-field">
      <span>{label}</span>
      <input type="number" value={Math.round(value * 100) / 100} min={min} max={max} step={step} onChange={event => onChange(Number(event.target.value))} />
    </label>
  );
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="color-field">
      <span>{label}</span>
      <input type="color" value={value} onChange={event => onChange(event.target.value)} />
      <code>{value.toUpperCase()}</code>
    </label>
  );
}

function ToolButton({ label, onClick, disabled = false, danger = false }: { label: string; onClick: () => void; disabled?: boolean; danger?: boolean }) {
  return <button type="button" className={`tool-button${danger ? ' is-danger' : ''}`} onClick={onClick} disabled={disabled}>{label}</button>;
}

export interface EditorAppProps {
  initialProject?: ProjectState;
  onProjectChange?: (project: ProjectState) => void;
}

export default function EditorApp({ initialProject, onProjectChange }: EditorAppProps) {
  const { project, commit, undo, redo, canUndo, canRedo } = useProjectHistory(initialProject);
  useEffect(() => {
    onProjectChange?.(structuredClone(project));
  }, [project, onProjectChange]);
  const isVisible = useDocumentVisibility();
  const [webgl] = useState(supportsWebGL);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [category, setCategory] = useState<ObjectCategory>('furniture');
  const [cameraMode, setCameraMode] = useState<CameraMode>('orbit');
  const [verticalDrag, setVerticalDrag] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [snap, setSnap] = useState(false);
  const [collisionCheck, setCollisionCheck] = useState(true);
  const [sceneReady, setSceneReady] = useState(false);
  const [notice, setNotice] = useState('Выберите объект в сцене или добавьте новый из каталога');
  const [preview, setPreview] = useState<{ object: KitchenObject; valid: boolean; message: string } | null>(null);
  const [replacingId, setReplacingId] = useState<string | null>(null);
  const [swapFirstId, setSwapFirstId] = useState<string | null>(null);
  const [projects, setProjects] = useState<ProjectState[]>(loadProjectList);
  const [rightTab, setRightTab] = useState<'object' | 'room'>('object');
  const [simpleMode, setSimpleMode] = useState(true);
  const [mobileAddOpen, setMobileAddOpen] = useState(false);
  const [presetPreview, setPresetPreview] = useState<ProjectState | null>(null);
  const selected = useMemo(() => project.objects.filter(object => selectedIds.includes(object.id)), [project.objects, selectedIds]);
  const selectedOne = selected.length === 1 ? selected[0] : null;
  const selectedHost = selectedOne?.hostId ? project.objects.find(object => object.id === selectedOne.hostId) : null;
  const exportScene = useRef<(() => string | null) | null>(null);
  const registerExporter = useCallback((exporter: (() => string | null) | null) => {
    exportScene.current = exporter;
  }, []);
  const handleReady = useCallback(() => setSceneReady(true), []);
  const changeCameraMode = useCallback((mode: CameraMode) => {
    if (mode !== 'walk' && document.pointerLockElement) document.exitPointerLock();
    setCameraMode(mode);
  }, []);

  const updateObject = useCallback((id: string, patch: Partial<KitchenObject>) => {
    commit(current => ({ ...current, objects: current.objects.map(object => object.id === id ? { ...object, ...patch } : object) }));
  }, [commit]);

  const moveObjects = useCallback((updates: { id: string; position: [number, number, number] }[]) => {
    commit(current => {
      const positions = new Map(updates.map(update => [update.id, update.position]));
      return {
        ...current,
        objects: current.objects.map(object => {
          if (positions.has(object.id)) return { ...object, position: positions.get(object.id)! };
          if (object.hostId && positions.has(object.hostId)) {
            const host = positions.get(object.hostId)!;
            return { ...object, position: [host[0], object.position[1], host[2]] };
          }
          return object;
        }),
      };
    });
  }, [commit]);

  const adjustHeight = useCallback((delta: number) => {
    const moving = selected.filter(object => !object.locked);
    if (!moving.length) return;
    const updates = moving.map(object => {
      const nextY = Math.max(0, Math.min(project.room.height / 100 - object.size[1], object.position[1] + delta));
      const desired: [number, number, number] = [object.position[0], nextY, object.position[2]];
      const check = getPlacement(object, desired, project.objects, project.room, snap, selectedIds);
      return { id: object.id, position: check.position, valid: check.valid, message: check.message };
    });
    if (updates.every(update => update.valid)) {
      moveObjects(updates.map(update => ({ id: update.id, position: update.position })));
      setNotice(`Высота: ${Math.round(updates[0].position[1] * 100)} см`);
    } else {
      setNotice(updates.find(update => !update.valid)?.message ?? 'Изменение высоты невозможно');
    }
  }, [moveObjects, project.objects, project.room, selected, selectedIds, snap]);

  const updateRoom = useCallback((patch: Partial<RoomConfig>) => {
    setPresetPreview(null);
    commit(current => {
      const room = { ...current.room, ...patch };
      if (!current.presetId) return { ...current, room };
      const objects = current.objects.map(object => ({ ...object, position: [...object.position] as [number, number, number], size: [...object.size] as [number, number, number] }));
      try {
        fitObjects(objects, room, current.runs);
        if (current.electrical !== false) addElectricalPlan(objects, room);
        return { ...current, room, objects };
      } catch (error) {
        setNotice(error instanceof Error ? error.message : 'Гарнитур не помещается в новые размеры');
        return current;
      }
    });
  }, [commit]);

  const updateRuns = useCallback((patch: Partial<{ back: number; side: number }>) => {
    setPresetPreview(null);
    commit(current => {
      const runs = { ...(current.runs ?? { back: current.room.width, side: current.room.depth }), ...patch };
      const objects = current.objects.map(object => ({ ...object, position: [...object.position] as [number, number, number], size: [...object.size] as [number, number, number] }));
      try {
        fitObjects(objects, current.room, runs);
        if (current.electrical !== false) addElectricalPlan(objects, current.room);
        return { ...current, runs, objects };
      } catch (error) {
        setNotice(error instanceof Error ? error.message : 'Гарнитур не помещается на выбранной длине стены');
        return current;
      }
    });
  }, [commit]);

  const updateElectrical = useCallback((enabled: boolean) => {
    commit(current => {
      const objects = current.objects.map(object => ({ ...object, position: [...object.position] as [number, number, number], size: [...object.size] as [number, number, number] }));
      if (enabled) addElectricalPlan(objects, current.room);
      return { ...current, electrical: enabled, objects: enabled ? objects : objects.filter(object => !object.autoSocket) };
    });
    setNotice(enabled ? 'Розетки спланированы рядом с техникой' : 'Автоматические розетки скрыты из проекта');
  }, [commit]);

  const removeObjects = useCallback((ids: string[]) => {
    if (!ids.length) return;
    const removed = new Set(ids);
    project.objects.forEach(object => { if (object.hostId && removed.has(object.hostId)) removed.add(object.id); });
    commit(current => ({ ...current, objects: current.objects.filter(object => !removed.has(object.id)) }));
    setSelectedIds([]);
    setReplacingId(null);
    setSwapFirstId(null);
    setPreview(null);
    setNotice('Объект удалён. Действие можно отменить');
  }, [commit, project.objects]);

  const performSwap = useCallback((firstId: string, secondId: string) => {
    const first = project.objects.find(object => object.id === firstId);
    const second = project.objects.find(object => object.id === secondId);
    if (!first || !second) return;
    if (first.locked || second.locked) {
      setNotice('Сначала разблокируйте оба объекта');
      return;
    }
    const ignoreIds = [firstId, secondId, ...project.objects.filter(object => object.hostId === firstId || object.hostId === secondId).map(object => object.id)];
    const firstCheck = validatePlacement(first, second.position, project.objects, project.room, ignoreIds);
    const secondCheck = validatePlacement(second, first.position, project.objects, project.room, ignoreIds);
    if (!firstCheck.valid || !secondCheck.valid) {
      setNotice(`Обмен невозможен: ${!firstCheck.valid ? firstCheck.message : secondCheck.message}`);
      setSwapFirstId(null);
      return;
    }
    commit(current => ({
      ...current,
      objects: current.objects.map(object => {
        if (object.id === firstId) return { ...object, position: second.position };
        if (object.id === secondId) return { ...object, position: first.position };
        if (object.hostId === firstId) return { ...object, position: [second.position[0], object.position[1], second.position[2]] };
        if (object.hostId === secondId) return { ...object, position: [first.position[0], object.position[1], first.position[2]] };
        return object;
      }),
    }));
    setSwapFirstId(null);
    setSelectedIds([firstId, secondId]);
    setNotice(`«${first.name}» и «${second.name}» поменялись местами`);
  }, [commit, project.objects, project.room]);

  const selectObject = useCallback((object: KitchenObject, additive: boolean) => {
    if (swapFirstId && swapFirstId !== object.id) {
      performSwap(swapFirstId, object.id);
      return;
    }
    setSelectedIds(current => additive
      ? current.includes(object.id) ? current.filter(id => id !== object.id) : [...current, object.id]
      : [object.id]);
    setReplacingId(null);
  }, [swapFirstId, performSwap]);

  const getFreePosition = useCallback((item: CatalogItem): [number, number, number] => {
    const candidate = createObjectFromCatalog(item, 'candidate', [0, item.defaultY, 0]);
    for (let ring = 0; ring < 8; ring++) {
      for (let index = 0; index < 12; index++) {
        const angle = index / 12 * Math.PI * 2;
        const desired: [number, number, number] = [Math.cos(angle) * ring * 0.45, item.defaultY, Math.sin(angle) * ring * 0.45];
        const check = getPlacement(candidate, desired, project.objects, project.room, true);
        if (check.valid) return check.position;
      }
    }
    return [0, item.defaultY, 0];
  }, [project.objects, project.room]);

  const addObject = useCallback((kind: string, desired?: [number, number, number]) => {
    const item = CATALOG.find(entry => entry.kind === kind);
    if (!item) return;
    if (item.builtIn && selectedOne && selectedOne.category === 'furniture' && (kind === 'oven' || kind === 'dishwasher')) {
      const replacement = { ...createObjectFromCatalog(item, selectedOne.id, selectedOne.position), rotation: selectedOne.rotation };
      commit(current => ({ ...current, objects: current.objects.map(object => object.id === selectedOne.id ? replacement : object) }));
      setNotice(`«${selectedOne.name}» заменён на «${item.name}»`);
      return;
    }
    const id = createObjectId(kind);
    const position = desired ?? (item.builtIn && selectedOne
      ? [selectedOne.position[0], item.defaultY, selectedOne.position[2]] as [number, number, number]
      : getFreePosition(item));
    const object = createObjectFromCatalog(item, id, position);
    if (item.builtIn && selectedOne) object.hostId = selectedOne.id;
    const check = validatePlacement(object, position, project.objects, project.room);
    if (!check.valid && !object.hostId) {
      setNotice(`Нельзя добавить: ${check.message}`);
      return;
    }
    commit(current => ({ ...current, objects: [...current.objects, object] }));
    setSelectedIds([id]);
    setNotice(`Добавлено: ${item.name}`);
  }, [commit, getFreePosition, project.objects, project.room, selectedOne]);

  const duplicateSelected = useCallback(() => {
    if (!selectedOne) return;
    const item = CATALOG.find(entry => entry.kind === selectedOne.kind);
    if (!item) return;
    const id = createObjectId(selectedOne.kind);
    const desired: [number, number, number] = [selectedOne.position[0] + 0.25, selectedOne.position[1], selectedOne.position[2]];
    const object = { ...selectedOne, id, position: desired, locked: false };
    const placement = getPlacement(object, desired, project.objects, project.room, true);
    if (placement.valid) {
      object.position = placement.position;
    } else {
      object.position = getFreePosition(item);
      const fallback = validatePlacement(object, object.position, project.objects, project.room);
      if (!fallback.valid) {
        setNotice(`Нельзя продублировать: ${fallback.message}`);
        return;
      }
    }
    commit(current => ({ ...current, objects: [...current.objects, object] }));
    setSelectedIds([id]);
    setNotice('Создана копия объекта');
  }, [commit, project.objects, project.room, selectedOne]);

  const previewReplacement = useCallback((item: CatalogItem) => {
    if (!replacingId) return;
    const current = project.objects.find(object => object.id === replacingId);
    if (!current) return;
    const object = { ...createObjectFromCatalog(item, current.id, current.position), rotation: current.rotation };
    const check = validatePlacement(object, object.position, project.objects, project.room, [current.id]);
    setPreview({ object, valid: check.valid, message: check.valid ? `Заменить на «${item.name}»?` : check.message });
  }, [project.objects, project.room, replacingId]);

  const applyReplacement = useCallback((item: CatalogItem) => {
    if (!replacingId) return;
    const current = project.objects.find(object => object.id === replacingId);
    if (!current) return;
    const object = { ...createObjectFromCatalog(item, current.id, current.position), rotation: current.rotation };
    const check = validatePlacement(object, object.position, project.objects, project.room, [current.id]);
    if (!check.valid) {
      setNotice(`Замена невозможна: ${check.message}`);
      return;
    }
    commit(state => ({ ...state, objects: state.objects.map(existing => existing.id === current.id ? object : existing) }));
    setReplacingId(null);
    setPreview(null);
    setSelectedIds([current.id]);
    setNotice(`Объект заменён на «${item.name}»`);
  }, [commit, project.objects, project.room, replacingId]);

  const replaceSelected = useCallback((kind: string) => {
    if (!selectedOne) return;
    const item = CATALOG.find(entry => entry.kind === kind);
    if (!item) return;
    const object = {
      ...createObjectFromCatalog(item, selectedOne.id, selectedOne.position),
      size: selectedOne.size,
      rotation: selectedOne.rotation,
      color: selectedOne.color,
      carcassColor: selectedOne.carcassColor,
      facadeColor: selectedOne.facadeColor,
      countertopColor: selectedOne.countertopColor,
      handleColor: selectedOne.handleColor,
      material: selectedOne.material,
      open: selectedOne.open,
      frontStyle: selectedOne.frontStyle,
      handleStyle: selectedOne.handleStyle,
      openingMechanism: selectedOne.openingMechanism,
      hostId: selectedOne.hostId,
    };
    const check = validatePlacement(object, object.position, project.objects, project.room, [selectedOne.id]);
    if (!check.valid) {
      setNotice(`Замена невозможна: ${check.message}`);
      return;
    }
    commit(current => ({ ...current, objects: current.objects.map(existing => existing.id === selectedOne.id ? object : existing) }));
    setNotice(`Объект заменён на «${item.name}»`);
  }, [commit, project.objects, project.room, selectedOne]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if ((event.ctrlKey || event.metaKey) && event.code === 'KeyZ') {
        event.preventDefault();
        if (event.shiftKey) redo(); else undo();
        return;
      }
      if ((event.ctrlKey || event.metaKey) && event.code === 'KeyY') {
        event.preventDefault();
        redo();
        return;
      }
      if (event.key === 'Escape') {
        if (document.pointerLockElement) document.exitPointerLock();
        setReplacingId(null);
        setSwapFirstId(null);
        setPreview(null);
        return;
      }
      if ((event.key === 'PageUp' || event.key === 'PageDown') && selectedIds.length) {
        event.preventDefault();
        adjustHeight(event.key === 'PageUp' ? 0.05 : -0.05);
        return;
      }
      if ((event.key === 'Delete' || event.key === 'Backspace') && selectedIds.length) {
        event.preventDefault();
        removeObjects(selectedIds);
        return;
      }
      if (!selectedIds.length || !event.key.startsWith('Arrow')) return;
      event.preventDefault();
      const step = event.shiftKey ? 0.1 : 0.05;
      const dx = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0;
      const dz = event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0;
      const moving = selected.filter(object => !object.locked);
      const updates = moving.map(object => {
        const desired: [number, number, number] = [object.position[0] + dx, object.position[1], object.position[2] + dz];
        const check = getPlacement(object, desired, project.objects, project.room, event.altKey ? false : snap, selectedIds);
        return { id: object.id, position: check.position, valid: check.valid, message: check.message };
      });
      if (updates.every(update => update.valid)) moveObjects(updates.map(update => ({ id: update.id, position: update.position })));
      else setNotice(updates.find(update => !update.valid)?.message ?? 'Перемещение невозможно');
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [selected, selectedIds, project.objects, project.room, snap, moveObjects, removeObjects, undo, redo, adjustHeight]);

  const saveNamed = () => {
    setProjects(persistProjectInList(project));
    setNotice(`Проект «${project.name}» сохранён локально`);
  };

  const exportImage = () => {
    const canvas = document.querySelector('canvas');
    if (!canvas) return;
    const link = document.createElement('a');
    link.href = exportScene.current?.() ?? canvas.toDataURL('image/png');
    link.download = `${project.name.replace(/[\\/:*?"<>|]/g, '-') || 'kitchen'}.png`;
    link.click();
    setNotice('HD-изображение кухни сохранено');
  };

  const previewPreset = useCallback((id: string | null) => {
    if (!id) {
      setPresetPreview(null);
      setNotice('Предпросмотр закрыт. Текущий проект не изменён');
      return;
    }
    try {
      setPresetPreview(createPresetProject(id, project.room, project.runs));
      setSelectedIds([]);
      setNotice('Это предпросмотр. Можно посмотреть другие варианты или выбрать эту кухню');
    } catch (error) {
      setPresetPreview(null);
      setNotice(error instanceof Error ? error.message : 'Этот вариант не помещается в комнату');
    }
  }, [project.room, project.runs]);

  const startSimplePreset = useCallback((id: string) => {
    try {
      commit(current => presetPreview?.presetId === id ? presetPreview : createPresetProject(id, current.room, current.runs));
      setPresetPreview(null);
      setSelectedIds([]);
      setNotice('Готовая кухня подстроена под комнату. Каждый элемент можно изменить');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Этот гарнитур не помещается в комнату');
    }
  }, [commit, presetPreview]);

  const applyPalette = useCallback((palette: SimplePalette) => {
    commit(current => ({
      ...current,
      objects: current.objects.map(object => object.category === 'furniture' ? {
        ...object,
        material: palette.material,
        color: palette.color,
        carcassColor: palette.color,
        facadeColor: palette.color,
        countertopColor: palette.countertop,
      } : object),
    }));
    setNotice(`Применена палитра «${palette.name}»`);
  }, [commit]);

  const applyCountertop = useCallback((color: string) => {
    commit(current => ({
      ...current,
      objects: current.objects.map(object => object.category === 'furniture' ? { ...object, countertopColor: color } : object),
    }));
    setNotice('Цвет столешницы изменён');
  }, [commit]);

  const specification = useMemo(() => {
    const groups = new Map<string, { name: string; count: number; size: [number, number, number] }>();
    project.objects.forEach(object => {
      const key = `${object.kind}-${object.size.join('x')}`;
      const group = groups.get(key) ?? { name: object.name, count: 0, size: object.size };
      group.count += 1;
      groups.set(key, group);
    });
    return [...groups.values()];
  }, [project.objects]);

  return (
    <div className={`editor-page${simpleMode ? ' is-simple' : ''}`}>
      <header className="editor-header">
        <div className="editor-brand"><strong>ФОРМА</strong><span>редактор кухни</span></div>
        <div className="history-controls">
          <button type="button" onClick={undo} disabled={!canUndo} title="Отменить">Отмена</button>
          <button type="button" onClick={redo} disabled={!canRedo} title="Повторить">Повтор</button>
          {!simpleMode && <>
            <button type="button" className={snap ? 'is-active' : ''} onClick={() => setSnap(value => !value)}>Привязка {snap ? 'вкл.' : 'выкл.'}</button>
            <button type="button" className={collisionCheck ? 'is-active' : ''} onClick={() => setCollisionCheck(value => !value)}>Пересечения {collisionCheck ? 'вкл.' : 'выкл.'}</button>
          </>}
        </div>
        <div className="project-controls">
          <button type="button" className="editor-mode-button" onClick={() => { setPresetPreview(null); setSimpleMode(value => !value); }}>{simpleMode ? 'Полный редактор' : 'Простой режим'}</button>
          {!simpleMode && <>
            <input aria-label="Название проекта" value={project.name} onChange={event => commit(current => ({ ...current, name: event.target.value }))} />
            <button type="button" onClick={saveNamed}>Сохранить</button>
          </>}
          <select aria-label="Загрузить проект" value="" onChange={event => {
            const saved = projects.find(item => item.id === event.target.value);
            if (saved) {
              commit(structuredClone(saved));
              setPresetPreview(null);
              setSelectedIds([]);
              setNotice(`Загружен проект «${saved.name}»`);
            }
          }}>
            <option value="">Загрузить…</option>
            {projects.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
          <select aria-label="Новый проект" value="" onChange={event => {
            if (!event.target.value) return;
            commit(createInitialProject(event.target.value as 'l' | 'straight' | 'u'));
            setPresetPreview(null);
            setSelectedIds([]);
            setNotice('Создан новый редактируемый проект');
          }}>
            <option value="">Новый проект…</option>
            <option value="l">Угловая</option>
            <option value="straight">Прямая</option>
            <option value="u">П-образная</option>
          </select>
        </div>
      </header>

      <div className="editor-workspace">
        <aside className="catalog-panel">
          {simpleMode ? (
            <SimpleGuide
              project={project}
              onRoom={updateRoom}
              onRuns={updateRuns}
              onElectrical={updateElectrical}
              onPreview={previewPreset}
              onPreset={startSimplePreset}
              onAdd={addObject}
              onPalette={applyPalette}
              onCountertop={applyCountertop}
              onSave={saveNamed}
              onExport={exportImage}
              onAdvanced={() => setSimpleMode(false)}
            />
          ) : <>
            <div className="panel-heading"><span>Каталог</span><small>{CATALOG.length} элементов</small></div>
            <div className="catalog-tabs">
              {([['furniture', 'Мебель'], ['appliance', 'Техника'], ['structure', 'Конструкции'], ['decor', 'Декор']] as const).map(([id, label]) => (
                <button key={id} type="button" className={category === id ? 'is-active' : ''} onClick={() => setCategory(id)}>{label}</button>
              ))}
            </div>
            {replacingId && <div className="replace-banner">Выберите замену. Наведите на вариант для предпросмотра.<button type="button" onClick={() => { setReplacingId(null); setPreview(null); }}>Отмена</button></div>}
            <div className="catalog-list">
              {CATALOG.filter(item => item.category === category).map(item => (
                <button
                  type="button"
                  className="catalog-item"
                  key={item.kind}
                  draggable
                  onDragStart={event => event.dataTransfer.setData('application/x-forma-kitchen', item.kind)}
                  onClick={() => replacingId ? applyReplacement(item) : addObject(item.kind)}
                  onMouseEnter={() => replacingId && previewReplacement(item)}
                  onMouseLeave={() => setPreview(null)}
                >
                  <span className="catalog-item-icon" aria-hidden="true"><CatalogIcon kind={item.kind} /></span>
                  <span><strong>{item.name}</strong><small>{item.description}</small><em>{Math.round(item.size[0] * 100)} × {Math.round(item.size[2] * 100)} × {Math.round(item.size[1] * 100)} см</em></span>
                </button>
              ))}
            </div>
            <p className="catalog-help">Перетащите элемент в сцену или нажмите на него. Встраиваемая техника использует выбранный шкаф как основу. Колонны и выступы редактируются так же, как мебель.</p>
          </>}
        </aside>

        <main className="scene-panel">
          <div className="scene-toolbar">
            <div className="camera-tabs">
              {([['orbit', '3D'], ['top', '2D план'], ['design', 'Проектирование'], ['walk', 'Прогулка']] as const).filter(([mode]) => !simpleMode || mode !== 'walk').map(([mode, label]) => (
                <button key={mode} type="button" className={cameraMode === mode ? 'is-active' : ''} onClick={() => changeCameraMode(mode)}>{label}</button>
              ))}
            </div>
            <div className="scene-actions">
              <button type="button" onClick={() => setResetKey(key => key + 1)}>Сбросить камеру</button>
              {!simpleMode && <button type="button" onClick={exportImage}>Скачать HD PNG</button>}
            </div>
          </div>
          <div
            className="scene-dropzone"
            onDragOver={event => event.preventDefault()}
            onDrop={event => {
              event.preventDefault();
              const kind = event.dataTransfer.getData('application/x-forma-kitchen');
              const rect = event.currentTarget.getBoundingClientRect();
              const x = (event.clientX - rect.left) / rect.width * project.room.width / 100 - project.room.width / 200;
              const z = (event.clientY - rect.top) / rect.height * project.room.depth / 100 - project.room.depth / 200;
              addObject(kind, [x, CATALOG.find(item => item.kind === kind)?.defaultY ?? 0, z]);
            }}
          >
            {webgl ? (
              <Suspense fallback={null}>
                <EditorScene
                  project={presetPreview ?? project}
                  selectedIds={selectedIds}
                  snap={snap}
                  collisionCheck={collisionCheck}
                  verticalDrag={verticalDrag}
                  cameraMode={cameraMode}
                  resetKey={resetKey}
                  isVisible={isVisible}
                  readOnly={Boolean(presetPreview)}
                  preview={preview}
                  onSelect={presetPreview ? () => setNotice('Сначала выберите этот вариант или откройте другой предпросмотр') : selectObject}
                  onMoveObjects={moveObjects}
                  onReady={handleReady}
                  onRegisterExport={registerExporter}
                />
              </Suspense>
            ) : <div className="webgl-fallback">Для редактора требуется WebGL. Каталог и спецификация доступны в другом браузере.</div>}
            {!sceneReady && webgl && <div className="editor-loading">Загружаем редактор…</div>}
            {!simpleMode && <div className={`vertical-hint${cameraMode === 'design' ? ' design-hint' : ''}`}>{cameraMode === 'design' ? 'Схема сверху · все размеры в сантиметрах' : 'Alt + перетаскивание — изменить высоту'}</div>}
            <div className="scene-help">{presetPreview ? 'Предпросмотр: выберите эту кухню на панели слева или посмотрите другую' : 'Нажмите на объект для настройки · перемещение — мышью или долгим нажатием'}</div>
            {!presetPreview && <MobileObjectControls
              selected={selectedOne}
              addOpen={mobileAddOpen}
              onAddOpen={setMobileAddOpen}
              onUpdate={updateObject}
              onRemove={id => removeObjects([id])}
              onClose={() => setSelectedIds([])}
              onAdd={addObject}
              onReplace={replaceSelected}
            />}
          </div>
          <div className="editor-notice" role="status">{notice}</div>
        </main>

        <aside className="parameters-panel">
          <div className="parameters-tabs">
            <button type="button" className={rightTab === 'object' ? 'is-active' : ''} onClick={() => setRightTab('object')}>Объект</button>
            <button type="button" className={rightTab === 'room' ? 'is-active' : ''} onClick={() => setRightTab('room')}>Помещение</button>
          </div>
          {rightTab === 'room' ? (
            <div className="room-parameters">
              <NumberField label="Длина, см" value={project.room.width} min={100} max={1200} onChange={value => updateRoom({ width: value })} />
              <NumberField label="Ширина, см" value={project.room.depth} min={70} max={1000} onChange={value => updateRoom({ depth: value })} />
              <NumberField label="Высота потолка, см" value={project.room.height} min={200} max={500} onChange={value => updateRoom({ height: value })} />
              <label className="select-field"><span>Форма помещения</span><select value={project.room.shape} onChange={event => updateRoom({ shape: event.target.value as RoomConfig['shape'] })}><option value="rect">Прямоугольная</option><option value="l">Две стены + боковая</option></select></label>
              <ColorField label="Пол" value={project.room.floorColor} onChange={value => updateRoom({ floorColor: value })} />
              <ColorField label="Стены" value={project.room.wallColor} onChange={value => updateRoom({ wallColor: value })} />
              <ColorField label="Потолок" value={project.room.ceilingColor} onChange={value => updateRoom({ ceilingColor: value })} />
              <label className="select-field"><span>Материал пола</span><select value={project.room.floorMaterial} onChange={event => updateRoom({ floorMaterial: event.target.value as MaterialId })}><option value="wood">Дерево</option><option value="stone">Камень</option><option value="matte">Матовый</option><option value="gloss">Глянец</option></select></label>
              <label className="select-field"><span>Текстура пола</span><select value={project.room.floorTexture} onChange={event => updateRoom({ floorTexture: event.target.value as RoomConfig['floorTexture'] })}><option value="wood">Деревянные доски</option><option value="tile">Кафель</option><option value="stone">Натуральный камень</option></select></label>
              <label className="select-field"><span>Текстура стен</span><select value={project.room.wallTexture} onChange={event => updateRoom({ wallTexture: event.target.value as RoomConfig['wallTexture'] })}><option value="paint">Краска</option><option value="wallpaper">Обои</option></select></label>
              <label className="select-field"><span>Материал стен</span><select value={project.room.wallMaterial} onChange={event => updateRoom({ wallMaterial: event.target.value as MaterialId })}><option value="matte">Матовый</option><option value="gloss">Глянец</option><option value="stone">Камень</option><option value="wood">Дерево</option></select></label>
              <label className="check-field"><input type="checkbox" checked={project.room.showCeiling} onChange={event => updateRoom({ showCeiling: event.target.checked })} />Показать потолок</label>
              <NumberField label="Общий свет" value={project.room.generalLight} min={0.2} max={1.5} step={0.05} onChange={value => updateRoom({ generalLight: value })} />
              <label className="check-field"><input type="checkbox" checked={project.room.underCabinetLight} onChange={event => updateRoom({ underCabinetLight: event.target.checked })} />Подсветка шкафов</label>
              <label className="check-field"><input type="checkbox" checked={project.room.pendantLight} onChange={event => updateRoom({ pendantLight: event.target.checked })} />Подвесные светильники</label>
            </div>
          ) : selectedOne ? (
            <div className="object-parameters">
              <label className="name-field"><span>Название</span><input value={selectedOne.name} onChange={event => updateObject(selectedOne.id, { name: event.target.value })} /></label>
              <p className="object-meta">{selectedOne.category === 'furniture' ? 'Мебель' : selectedOne.category === 'appliance' ? 'Техника' : selectedOne.category === 'structure' ? 'Конструкция' : 'Декор'} · {selectedOne.kind}{selectedHost ? ` · внутри: ${selectedHost.name}` : ''}</p>
              <div className="object-tools">
                <ToolButton label="Переместить" onClick={() => setNotice('Перетащите объект мышью или используйте стрелки. Зелёный цвет — можно, красный — нельзя')} />
                <ToolButton label={verticalDrag ? 'Горизонтально' : 'По высоте'} onClick={() => {
                  setVerticalDrag(value => !value);
                  setNotice(verticalDrag ? 'Горизонтальное перемещение. Alt + перетаскивание — высота' : 'Перетащите объект вверх или вниз. Alt + перетаскивание тоже меняет высоту');
                }} />
                <ToolButton label="Повернуть" onClick={() => updateObject(selectedOne.id, { rotation: (selectedOne.rotation + 90) % 360 })} />
                <ToolButton label="Выше" onClick={() => adjustHeight(0.05)} />
                <ToolButton label="Ниже" onClick={() => adjustHeight(-0.05)} />
                <ToolButton label="Заменить" onClick={() => { setReplacingId(selectedOne.id); setNotice('Выберите замену в каталоге слева'); }} />
                <ToolButton label="Дублировать" onClick={duplicateSelected} />
                <ToolButton label="Поменять местами" onClick={() => { setSwapFirstId(selectedOne.id); setNotice('Теперь выберите второй объект для обмена позициями'); }} />
                <ToolButton label="Удалить" danger onClick={() => removeObjects([selectedOne.id])} />
              </div>
              <details className="parameter-section" open>
                <summary>Размеры и координаты</summary>
                <div className="field-grid">
                  <NumberField label="Ширина, см" value={selectedOne.size[0] * 100} min={5} max={400} onChange={value => updateObject(selectedOne.id, { size: [value / 100, selectedOne.size[1], selectedOne.size[2]] })} />
                  <NumberField label="Высота, см" value={selectedOne.size[1] * 100} min={1} max={400} onChange={value => updateObject(selectedOne.id, { size: [selectedOne.size[0], value / 100, selectedOne.size[2]] })} />
                  <NumberField label="Глубина, см" value={selectedOne.size[2] * 100} min={5} max={200} onChange={value => updateObject(selectedOne.id, { size: [selectedOne.size[0], selectedOne.size[1], value / 100] })} />
                  <NumberField label="X, см" value={selectedOne.position[0] * 100} min={-600} max={600} onChange={value => moveObjects([{ id: selectedOne.id, position: [value / 100, selectedOne.position[1], selectedOne.position[2]] }])} />
                  <NumberField label="Y, см" value={selectedOne.position[1] * 100} min={0} max={400} onChange={value => moveObjects([{ id: selectedOne.id, position: [selectedOne.position[0], value / 100, selectedOne.position[2]] }])} />
                  <NumberField label="Z, см" value={selectedOne.position[2] * 100} min={-600} max={600} onChange={value => moveObjects([{ id: selectedOne.id, position: [selectedOne.position[0], selectedOne.position[1], value / 100] }])} />
                  <NumberField label="Поворот, °" value={selectedOne.rotation} min={-360} max={360} step={15} onChange={value => updateObject(selectedOne.id, { rotation: value })} />
                </div>
              </details>
              <details className="parameter-section" open>
                <summary>Материалы и состояние</summary>
                <label className="select-field"><span>Материал</span><select value={selectedOne.material} onChange={event => updateObject(selectedOne.id, { material: event.target.value as MaterialId })}><option value="wood">Дерево</option><option value="veneer">Шпон</option><option value="laminate">Ламинат / ЛДСП</option><option value="matte">Матовый МДФ</option><option value="gloss">Глянец</option><option value="lacquer">Эмаль</option><option value="acrylic">Акрил</option><option value="stone">Камень</option><option value="ceramic">Керамика</option><option value="concrete">Бетон</option><option value="metal">Металл</option><option value="glass">Стекло</option></select></label>
                <label className="select-field"><span>Тип фасада</span><select value={selectedOne.frontStyle ?? 'flat'} onChange={event => updateObject(selectedOne.id, { frontStyle: event.target.value as KitchenObject['frontStyle'] })}><option value="flat">Гладкий</option><option value="frame">Рамочный</option><option value="fluted">Реечный</option></select></label>
                <label className="select-field"><span>Ручки</span><select value={selectedOne.handleStyle ?? 'bar'} onChange={event => updateObject(selectedOne.id, { handleStyle: event.target.value as KitchenObject['handleStyle'] })}><option value="bar">Обычная ручка</option><option value="edge">Профильная</option><option value="none">Без ручки</option></select></label>
                <label className="select-field"><span>Тип открывания</span><select value={selectedOne.openingMechanism ?? 'manual'} onChange={event => updateObject(selectedOne.id, { openingMechanism: event.target.value as KitchenObject['openingMechanism'] })}><option value="manual">Обычное</option><option value="push">Push-to-open</option><option value="electric">Электропривод</option></select></label>
                <ColorField label="Основной цвет" value={selectedOne.color} onChange={value => updateObject(selectedOne.id, { color: value })} />
                <ColorField label="Корпус" value={selectedOne.carcassColor} onChange={value => updateObject(selectedOne.id, { carcassColor: value })} />
                <ColorField label="Фасады" value={selectedOne.facadeColor} onChange={value => updateObject(selectedOne.id, { facadeColor: value })} />
                <ColorField label="Столешница" value={selectedOne.countertopColor} onChange={value => updateObject(selectedOne.id, { countertopColor: value })} />
                <ColorField label="Ручки" value={selectedOne.handleColor} onChange={value => updateObject(selectedOne.id, { handleColor: value })} />
                <label className="check-field"><input type="checkbox" checked={selectedOne.open} onChange={event => updateObject(selectedOne.id, { open: event.target.checked })} />Дверцы / ящики открыты</label>
                <label className="check-field"><input type="checkbox" checked={selectedOne.locked} onChange={event => updateObject(selectedOne.id, { locked: event.target.checked })} />Заблокировать объект</label>
                <label className="check-field"><input type="checkbox" checked={selectedOne.hidden} onChange={event => updateObject(selectedOne.id, { hidden: event.target.checked })} />Скрыть объект</label>
              </details>
            </div>
          ) : (
            <div className="empty-parameters">
              <h2>{selected.length ? `Выбрано: ${selected.length}` : 'Объект не выбран'}</h2>
              <p>{selected.length ? 'Для точной настройки выберите один объект. Для перемещения группы используйте Shift + клик и стрелки или перетаскивание.' : 'Нажмите на объект в сцене или в списке ниже. Shift + клик выделяет несколько объектов.'}</p>
            </div>
          )}

          <details className="objects-list" open>
            <summary>Объекты проекта · {project.objects.length}</summary>
            <div className="objects-list-items">
              {project.objects.map(object => (
                <div key={object.id} className={`object-row${selectedIds.includes(object.id) ? ' is-selected' : ''}`}>
                  <button type="button" className="object-row-select" onClick={() => selectObject(object, false)}>
                    <strong>{object.name}</strong>
                    <small>{Math.round(object.size[0] * 100)} × {Math.round(object.size[2] * 100)} × {Math.round(object.size[1] * 100)} см</small>
                  </button>
                  <button type="button" title={object.hidden ? 'Показать' : 'Скрыть'} onClick={() => updateObject(object.id, { hidden: !object.hidden })}>{object.hidden ? 'Показ.' : 'Скрыть'}</button>
                  <button type="button" title={object.locked ? 'Разблокировать' : 'Заблокировать'} onClick={() => updateObject(object.id, { locked: !object.locked })}>{object.locked ? 'Блок.' : 'Своб.'}</button>
                  <button type="button" title="Удалить объект" onClick={() => removeObjects([object.id])}>Удал.</button>
                </div>
              ))}
            </div>
          </details>

          <details className="specification">
            <summary>Спецификация</summary>
            <div className="specification-table">
              {specification.map((group, index) => (
                <div key={index}><span>{group.name}<small>{group.size.map(value => Math.round(value * 100)).join(' × ')} см</small></span><strong>{group.count} шт.</strong></div>
              ))}
              <div className="spec-total"><span>Всего элементов</span><strong>{project.objects.length}</strong></div>
            </div>
          </details>
        </aside>
      </div>
    </div>
  );
}
