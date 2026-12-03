import { idsHogares } from '../services/datos';
import { useServicio } from '../services/useServicio';
import { Selector } from '../ui';

/**
 * Lista desplegable para elegir un hogar, con el estilo del sistema. Es la misma en los dos roles:
 * en Cliente cambia el hogar que se ve; en EPM abre la ficha del hogar elegido.
 */
export function SelectorHogar({
  valor,
  onCambiar,
  oscuro,
  className,
  label = 'Elegir hogar',
  placeholder,
}: {
  /** Hogar elegido; vacío si aún no hay ninguno (se muestra `placeholder`). */
  valor: string;
  onCambiar: (id: string) => void;
  oscuro?: boolean;
  className?: string;
  label?: string;
  placeholder?: string;
}) {
  const r = useServicio(idsHogares, []);
  // Mientras carga la lista, al menos el hogar elegido
  const provisional = valor ? [valor] : [];
  const ids = r.estado === 'listo' ? r.datos : provisional;
  return (
    <Selector
      label={label}
      rotuloOculto
      className={className}
      oscuro={oscuro}
      blanco={!oscuro}
      valor={valor}
      placeholder={placeholder}
      opciones={ids.map((id) => ({ valor: id, label: `Hogar ${id}` }))}
      onCambio={onCambiar}
    />
  );
}
