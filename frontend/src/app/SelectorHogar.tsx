import { idsHogares } from '../services/datos';
import { useServicio } from '../services/useServicio';
import { cx } from '../ui';
import s from './selectorHogar.module.css';

/** Lista desplegable para elegir qué hogar analizar. */
export function SelectorHogar({
  valor,
  onCambiar,
  oscuro,
}: {
  valor: string;
  onCambiar: (id: string) => void;
  oscuro?: boolean;
}) {
  const r = useServicio(idsHogares, []);
  const ids = r.estado === 'listo' ? r.datos : [valor];
  return (
    <select
      className={cx(s.select, oscuro && s.oscuro)}
      aria-label="Elegir hogar"
      value={valor}
      onChange={(e) => onCambiar(e.target.value)}
    >
      {ids.map((id) => (
        <option key={id} value={id}>
          Hogar {id}
        </option>
      ))}
    </select>
  );
}
