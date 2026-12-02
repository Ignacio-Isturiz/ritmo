import { ButtonLink, EmptyState } from '../ui';

export function NoEncontrada() {
  return (
    <main style={{ padding: 16, maxWidth: 560, margin: '10vh auto' }}>
      <EmptyState
        titulo="Esta página no existe"
        texto="Puede que el enlace esté incompleto. Vuelve al inicio y elige cómo quieres entrar."
        acciones={<ButtonLink to="/">Volver al inicio</ButtonLink>}
      />
    </main>
  );
}
