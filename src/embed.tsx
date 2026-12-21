import { createRoot } from 'react-dom/client';
import EditorApp from './editor/EditorApp';
import './editor/editor.css';
import type { ProjectState } from './editor/types';

export interface KitchenEditorMountOptions {
  project?: ProjectState;
  onChange?: (project: ProjectState) => void;
}

export interface KitchenEditorInstance {
  unmount: () => void;
  getProject: () => ProjectState | undefined;
}

// Единая точка подключения для мебельных сайтов: проект и callback передаёт хост, unmount освобождает ресурсы.
export function mountKitchenEditor(target: HTMLElement | string, options: KitchenEditorMountOptions = {}): KitchenEditorInstance {
  const container = typeof target === 'string' ? document.getElementById(target) : target;
  if (!container) throw new Error(`Контейнер для редактора кухни не найден: ${String(target)}`);
  const root = createRoot(container);
  let currentProject = options.project;
  root.render(
    <EditorApp
      initialProject={options.project}
      onProjectChange={project => {
        currentProject = project;
        options.onChange?.(project);
      }}
    />,
  );
  return {
    unmount: () => root.unmount(),
    getProject: () => currentProject ? structuredClone(currentProject) : undefined,
  };
}
