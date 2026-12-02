import { useCallback, useEffect, useRef, useState } from 'react';

export type Estado<T> =
  | { estado: 'cargando'; lento: boolean }
  | { estado: 'listo'; datos: T }
  | { estado: 'error'; error: unknown };

/**
 * Llama a un servicio y expone cargando / listo / error. Si tarda más de 8 s marca `lento`
 * para mostrar «Sigue cargando» (regla del estado Cargando).
 */
export function useServicio<T>(
  fn: () => Promise<T>,
  deps: unknown[],
): Estado<T> & { reintentar: () => void } {
  const [estado, setEstado] = useState<Estado<T>>({ estado: 'cargando', lento: false });
  const [intento, setIntento] = useState(0);
  const fnRef = useRef(fn);
  fnRef.current = fn;

  useEffect(() => {
    let vivo = true;
    setEstado({ estado: 'cargando', lento: false });
    const t = setTimeout(
      () => vivo && setEstado((e) => (e.estado === 'cargando' ? { ...e, lento: true } : e)),
      8000,
    );
    fnRef
      .current()
      .then((datos) => vivo && setEstado({ estado: 'listo', datos }))
      .catch((error: unknown) => vivo && setEstado({ estado: 'error', error }))
      .finally(() => clearTimeout(t));
    return () => {
      vivo = false;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, intento]);

  const reintentar = useCallback(() => setIntento((i) => i + 1), []);
  return { ...estado, reintentar };
}
