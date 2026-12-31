export interface MathEditorHandle {
  id: string;
  insert: (latex: string, selectionMode?: 'placeholder' | 'after' | 'before' | 'item') => void;
  insertTemplate: (latex: string) => void;
  backspace: () => void;
  clear: () => void;
  focus: () => void;
  getLatex: () => string;
  setLatex: (latex: string) => void;
  /** Runs a MathLive command; false when no editor or the command did not apply. */
  press: (command: string) => boolean;
}

let active: MathEditorHandle | null = null;
const editors = new Map<string, MathEditorHandle>();

export function registerMathEditor(handle: MathEditorHandle): () => void {
  editors.set(handle.id, handle);
  if (!active) active = handle;
  return () => {
    editors.delete(handle.id);
    if (active?.id === handle.id) active = editors.size ? [...editors.values()][editors.size - 1] : null;
  };
}

export function activateMathEditor(handle: MathEditorHandle) {
  active = handle;
}

export function getActiveMathEditor(): MathEditorHandle | null {
  return active;
}
