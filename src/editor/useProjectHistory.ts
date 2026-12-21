import { useCallback, useEffect, useState } from 'react';
import { loadActiveProject, persistActiveProject } from './project';
import type { ProjectState } from './types';

export function useProjectHistory(initialProject?: ProjectState) {
  const [project, setProject] = useState<ProjectState>(() => initialProject ?? loadActiveProject());
  const [past, setPast] = useState<ProjectState[]>([]);
  const [future, setFuture] = useState<ProjectState[]>([]);

  useEffect(() => persistActiveProject(project), [project]);

  const commit = useCallback((update: ProjectState | ((current: ProjectState) => ProjectState)) => {
    setProject(current => {
      setPast(items => [...items.slice(-39), structuredClone(current)]);
      setFuture([]);
      return typeof update === 'function' ? update(current) : update;
    });
  }, []);

  const undo = useCallback(() => {
    if (!past.length) return;
    const previous = past[past.length - 1];
    setPast(items => items.slice(0, -1));
    setFuture(items => [structuredClone(project), ...items]);
    setProject(previous);
  }, [past, project]);

  const redo = useCallback(() => {
    if (!future.length) return;
    const next = future[0];
    setFuture(items => items.slice(1));
    setPast(items => [...items, structuredClone(project)]);
    setProject(next);
  }, [future, project]);

  return { project, commit, undo, redo, canUndo: past.length > 0, canRedo: future.length > 0 };
}
