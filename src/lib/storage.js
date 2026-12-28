"use client";

import { useEffect, useState } from "react";

export function loadFromStorage(key, fallback) {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function saveToStorage(key, value) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(initialValue);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setValue(loadFromStorage(key, initialValue));
    setLoaded(true);
  }, [key]);

  useEffect(() => {
    if (loaded) {
      saveToStorage(key, value);
    }
  }, [key, value, loaded]);

  return [value, setValue, loaded];
}
