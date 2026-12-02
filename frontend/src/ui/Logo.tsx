import Horizontal from '../assets/logo/ritmo-horizontal.svg?react';
import HorizontalOscuro from '../assets/logo/ritmo-horizontal-sobre-oscuro.svg?react';
import SimboloVerde from '../assets/logo/ritmo-simbolo-verde.svg?react';

/** Logo de RITMO (sin logos de EPM). */
export function Logo({ sobreOscuro = false, alto = 36 }: { sobreOscuro?: boolean; alto?: number }) {
  const L = sobreOscuro ? HorizontalOscuro : Horizontal;
  return <L height={alto} width={(alto * 230) / 64} role="img" aria-label="ritmo" />;
}

export function Simbolo({ size = 40 }: { size?: number }) {
  return <SimboloVerde width={size} height={size} aria-hidden="true" focusable="false" />;
}
