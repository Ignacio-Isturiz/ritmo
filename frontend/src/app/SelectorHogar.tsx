import { idsHogares } from '../services/datos';
import { useServicio } from '../services/useServicio';
import { Selector } from '../ui';

/** Lista desplegable para elegir qué hogar analizar, con el estilo del sistema. */
export function SelectorHogar({
  valor,
  onCambiar,
  oscuro,
  className,
}: {
  valor: string;
  onCambiar: (id: string) => void;
  oscuro?: boolean;
  className?: string;
}) {
  const r = useServicio(idsHogares, []);
  const ids = r.estado === 'listo' ? r.datos : [valor];
  return (
    <Selector
      label="Elegir hogar"
      rotuloOculto
      className={className}
      oscuro={oscuro}
      blanco={!oscuro}
      valor={valor}
      opciones={ids.map((id) => ({ valor: id, label: `Hogar ${id}` }))}
      onCambio={onCambiar}
    />
  );
}
