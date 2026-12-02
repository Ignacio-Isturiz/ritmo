import { RUTAS } from '../../config/routes';
import { ButtonLink, EmptyState, Icon, Ticks } from '../../ui';

export const DIAS_MINIMOS_NOTA = 30;

/** Estado «Información insuficiente»: la nota aparece con 30 días de datos. */
export function InfoInsuficiente({ dias }: { dias: number }) {
  return (
    <EmptyState
      icono={<Icon name="consumo" />}
      titulo="Aún estamos conociendo tu ritmo"
      texto={`Tu nota aparece cuando tengamos al menos ${DIAS_MINIMOS_NOTA} días de datos. Mientras, ya puedes ver tu consumo por hora.`}
      acciones={<ButtonLink to={RUTAS.cliente.consumo}>Ver mi consumo</ButtonLink>}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', gap: 12 }}>
        <span className="strong">Días con datos</span>
        <span>
          {dias} de {DIAS_MINIMOS_NOTA}
        </span>
      </div>
      <Ticks
        valor={dias}
        max={DIAS_MINIMOS_NOTA}
        color="var(--amber)"
        label={`${dias} de ${DIAS_MINIMOS_NOTA} días con datos`}
      />
    </EmptyState>
  );
}
