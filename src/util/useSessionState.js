import { useState } from 'react';

function readSessionValue(key, fallback) {
  try {
    const saved = window.sessionStorage.getItem(key);
    return saved === null ? fallback : JSON.parse(saved);
  } catch {
    return fallback;
  }
}

export default function useSessionState(key, fallback) {
  const [selection, setSelection] = useState(() => ({ key, value: readSessionValue(key, fallback) }));
  const value = selection.key === key ? selection.value : readSessionValue(key, fallback);

  const update = (next) => {
    setSelection({ key, value: next });
    try {
      window.sessionStorage.setItem(key, JSON.stringify(next));
    } catch {
      // Keep the current selection usable when browser storage is unavailable.
    }
  };
  return [value, update];
}
