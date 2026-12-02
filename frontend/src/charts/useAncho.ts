import { useLayoutEffect, useRef, useState } from 'react';

/** Mide el ancho del contenedor para dibujar el SVG en píxeles reales (el texto no se deforma). */
export function useAncho<T extends HTMLElement>(inicial = 600) {
  const ref = useRef<T>(null);
  const [ancho, setAncho] = useState(inicial);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const medir = () => setAncho(Math.max(120, Math.round(el.getBoundingClientRect().width)) || inicial);
    medir();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, [inicial]);
  return [ref, ancho] as const;
}
