import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/**
 * Informes a PDF con `@media print`: se monta el documento en una zona aparte, se abre el diálogo de
 * impresión del navegador («Guardar como PDF») y al cerrar se desmonta. El título sugiere el nombre del
 * archivo. Ver docs/decisiones/010.
 */
export function useImprimir() {
  const [doc, setDoc] = useState<{ titulo: string; nodo: ReactNode } | null>(null);

  useEffect(() => {
    if (!doc) return;
    const anterior = document.title;
    document.title = doc.titulo;
    document.body.classList.add('imprimiendo');
    const fin = () => setDoc(null);
    window.addEventListener('afterprint', fin, { once: true });
    const t = window.setTimeout(() => window.print(), 120);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('afterprint', fin);
      document.body.classList.remove('imprimiendo');
      document.title = anterior;
    };
  }, [doc]);

  const imprimir = useCallback((titulo: string, nodo: ReactNode) => setDoc({ titulo, nodo }), []);
  const zona = doc ? createPortal(<div className="zona-impresion">{doc.nodo}</div>, document.body) : null;
  return { imprimir, zona, imprimiendo: !!doc };
}
