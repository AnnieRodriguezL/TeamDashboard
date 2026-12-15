import { useEffect, useState } from "react";

/** Estado que se recuerda en este navegador. */
export function useStoredState(key: string, initial: string): [string, (value: string) => void] {
  const [value, setValue] = useState(initial);

  // Se lee después de montar para que el primer render coincida con el del servidor.
  useEffect(() => {
    try {
      setValue(localStorage.getItem(key) ?? initial);
    } catch {
      // almacenamiento bloqueado: se usa el valor inicial
    }
  }, [key, initial]);

  const store = (next: string) => {
    setValue(next);
    try {
      localStorage.setItem(key, next);
    } catch {
      // no se recuerda, pero la app sigue funcionando
    }
  };
  return [value, store];
}
