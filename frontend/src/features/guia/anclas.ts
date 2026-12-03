/** Encontrar en pantalla las tarjetas que nombra la guía. */

const SELECTOR = '[data-guia], [aria-labelledby]';

function visible(el: Element): boolean {
  return el.getClientRects().length > 0;
}

function contenido(): HTMLElement {
  return document.getElementById('contenido') ?? document.body;
}

/** La primera tarjeta visible con ese ancla (`data-guia` o el id de su título). */
export function buscarAncla(ancla: string): HTMLElement | null {
  const a = CSS.escape(ancla);
  const todos = contenido().querySelectorAll<HTMLElement>(`[data-guia="${a}"], [aria-labelledby="${a}"]`);
  for (const el of todos) if (visible(el)) return el;
  return null;
}

/** Espera a que la tarjeta aparezca (la pantalla puede estar cargando datos). */
export function esperarAncla(ancla: string, ms = 5000): Promise<HTMLElement | null> {
  return new Promise((resolve) => {
    const fin = Date.now() + ms;
    const mirar = () => {
      const el = buscarAncla(ancla);
      if (el || Date.now() > fin) resolve(el);
      else window.setTimeout(mirar, 120);
    };
    mirar();
  });
}

function claveDe(el: HTMLElement): string {
  return el.dataset.guia ?? el.getAttribute('aria-labelledby') ?? '';
}

/** Título legible de una tarjeta: su encabezado visible o su etiqueta. */
export function tituloDe(el: HTMLElement): string {
  const id = el.getAttribute('aria-labelledby');
  const titulo = id ? document.getElementById(id) : null;
  const texto =
    titulo?.innerText ||
    el.getAttribute('aria-label') ||
    el.querySelector<HTMLElement>('h2, h3, [class*="label"], .strong, .muted')?.innerText ||
    '';
  return texto.replaceAll(/\s+/g, ' ').trim().slice(0, 80);
}

/**
 * La tarjeta que contiene un punto tocado. Prefiere un ancla que la guía de la pantalla conoce;
 * si no, la tarjeta (`section`) más cercana.
 */
export function tarjetaDe(
  objetivo: Element,
  conocidas: Set<string>,
): { el: HTMLElement; ancla: string | null } | null {
  const raiz = contenido();
  if (!raiz.contains(objetivo)) return null;
  let nodo: HTMLElement | null = objetivo as HTMLElement;
  let primera: HTMLElement | null = null;
  while (nodo && nodo !== raiz) {
    if (nodo.matches(SELECTOR) && conocidas.has(claveDe(nodo))) return { el: nodo, ancla: claveDe(nodo) };
    if (!primera && nodo.tagName === 'SECTION') primera = nodo;
    nodo = nodo.parentElement;
  }
  return primera ? { el: primera, ancla: null } : null;
}
