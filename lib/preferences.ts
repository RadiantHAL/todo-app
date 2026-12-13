export type DefaultFilter = "all" | "pending" | "completed";
export type DefaultSort = "newest" | "priority" | "dueDate";
export type DefaultPriority = "low" | "medium" | "high";

export interface TodoPreferences {
  defaultPriority: DefaultPriority;
  defaultFilter: DefaultFilter;
  defaultSort: DefaultSort;
}

export const PREFERENCES_STORAGE_KEY = "workspace-todo-preferences";

export const DEFAULT_TODO_PREFERENCES: TodoPreferences = {
  defaultPriority: "medium",
  defaultFilter: "all",
  defaultSort: "newest",
};

export const PREFERENCES_CHANGE_EVENT = "workspace-preferences-change";

let cachedPrefsRaw: string | null | undefined;
let cachedPrefsValue: TodoPreferences = DEFAULT_TODO_PREFERENCES;

export function loadTodoPreferences(): TodoPreferences {
  if (typeof window === "undefined") return DEFAULT_TODO_PREFERENCES;
  try {
    const raw = localStorage.getItem(PREFERENCES_STORAGE_KEY);
    if (raw === cachedPrefsRaw) return cachedPrefsValue;
    cachedPrefsRaw = raw;
    cachedPrefsValue = raw
      ? { ...DEFAULT_TODO_PREFERENCES, ...JSON.parse(raw) }
      : DEFAULT_TODO_PREFERENCES;
    return cachedPrefsValue;
  } catch {
    return DEFAULT_TODO_PREFERENCES;
  }
}

export function getServerTodoPreferences(): TodoPreferences {
  return DEFAULT_TODO_PREFERENCES;
}

export function saveTodoPreferences(next: TodoPreferences) {
  if (typeof window === "undefined") return;
  localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent(PREFERENCES_CHANGE_EVENT));
}

export function subscribeToTodoPreferences(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => onChange();
  window.addEventListener(PREFERENCES_CHANGE_EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(PREFERENCES_CHANGE_EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}
