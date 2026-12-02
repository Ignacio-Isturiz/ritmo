import type { ReactNode } from 'react';
import { HogarNoEncontrado } from '../services/datos';
import type { Estado } from '../services/useServicio';
import { Button, ButtonLink, EmptyState, Skeleton } from '../ui';
import { Simbolo } from '../ui/Logo';
import { useRol } from './RoleProvider';
import { NAV } from '../config/nav';

/** Esqueleto con la forma real de una pantalla de tarjetas: nunca una pantalla en blanco. */
export function EsqueletoPagina({
  lento,
  forma = 'tarjetas',
}: {
  lento?: boolean;
  forma?: 'tarjetas' | 'tabla' | 'escena';
}) {
  return (
    <div aria-busy="true" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <p className="sr-only" role="status">
        Leyendo el ritmo…
      </p>
      {lento && (
        <p className="muted" role="status">
          Sigue cargando. Gracias por la paciencia.
        </p>
      )}
      {forma === 'escena' && (
        <div
          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}
        >
          <Skeleton tarjeta alto={300} />
          <Skeleton tarjeta alto={300} />
          <Skeleton tarjeta alto={300} />
        </div>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 16 }}>
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} tarjeta alto={120} />
        ))}
      </div>
      {forma === 'tabla' ? (
        <div
          style={{
            background: 'var(--white)',
            borderRadius: 20,
            padding: 20,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          {Array.from({ length: 7 }, (_, i) => (
            <Skeleton key={i} alto={32} />
          ))}
        </div>
      ) : (
        <Skeleton tarjeta alto={260} />
      )}
    </div>
  );
}

export function ErrorCarga({ error, reintentar }: { error: unknown; reintentar: () => void }) {
  const { rol } = useRol();
  if (error instanceof HogarNoEncontrado) {
    return (
      <EmptyState
        titulo={`No encontramos «${error.id}»`}
        texto="Revisa el código. Los hogares van de H01 a H22."
        acciones={<ButtonLink to={NAV[rol].inicio}>Volver al inicio</ButtonLink>}
      />
    );
  }
  return (
    <EmptyState
      variante="error"
      icono={<span aria-hidden="true">!</span>}
      titulo="No pudimos cargar los datos"
      texto="Algo falló de nuestro lado, no del tuyo. Tus datos están bien. Intenta de nuevo en unos segundos."
      acciones={
        <>
          <Button onClick={reintentar}>Reintentar</Button>
          <ButtonLink variante="outline" to={NAV[rol].inicio}>
            Volver al inicio
          </ButtonLink>
        </>
      }
    />
  );
}

/** Pinta el estado de un servicio: esqueleto, error o el contenido. */
export function ConDatos<T>({
  r,
  forma,
  children,
}: {
  r: Estado<T> & { reintentar: () => void };
  forma?: 'tarjetas' | 'tabla' | 'escena';
  children: (d: T) => ReactNode;
}) {
  if (r.estado === 'cargando') return <EsqueletoPagina lento={r.lento} forma={forma} />;
  if (r.estado === 'error') return <ErrorCarga error={r.error} reintentar={r.reintentar} />;
  return <>{children(r.datos)}</>;
}

/** Estado «Chat sin respuesta» / ícono de Ritmo para estados. */
export function IconoRitmo() {
  return <Simbolo size={28} />;
}
