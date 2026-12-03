import { useEffect } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { useRol } from '../../app/RoleProvider';
import { NAV } from '../../config/nav';
import { useGuia } from './GuiaProvider';

/**
 * La antigua pestaña «Pregúntale a Ritmo». Los enlaces que aún apuntan a ella (con ?q=) abren el
 * asistente flotante con esa pregunta y vuelven al inicio.
 */
export default function AbrirChat() {
  const guia = useGuia();
  const { rol } = useRol();
  const [params] = useSearchParams();
  const q = params.get('q');
  useEffect(() => {
    if (q) guia?.preguntar(q);
    else guia?.abrir();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <Navigate to={NAV[rol].inicio} replace />;
}
