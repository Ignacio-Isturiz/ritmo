/** Hogar que se está viendo en el rol Cliente. Se recuerda en el navegador (demo sin inicio de sesión). */
import { useCallback, useState } from 'react';
import { HOGAR_DEMO } from '../config/routes';

const CLAVE = 'ritmo.hogar';

function leer(): string {
  try {
    const v = localStorage.getItem(CLAVE);
    return v && /^H\d{2}$/.test(v) ? v : HOGAR_DEMO;
  } catch {
    return HOGAR_DEMO;
  }
}

export function useHogarElegido(): [string, (id: string) => void] {
  const [id, setId] = useState(leer);
  const elegir = useCallback((nuevo: string) => {
    setId(nuevo);
    try {
      localStorage.setItem(CLAVE, nuevo);
    } catch {
      // Sin almacenamiento (modo privado): la elección dura mientras la app esté abierta.
    }
  }, []);
  return [id, elegir];
}
