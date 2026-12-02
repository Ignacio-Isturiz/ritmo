import { useSearchParams } from 'react-router-dom';
import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { useCliente } from '../../app/RoleProvider';
import { RUTAS } from '../../config/routes';
import { ChatPanel } from '../../features/chat/ChatPanel';
import { SUGERENCIAS_CLIENTE } from '../../features/chat/intents';
import { paginasInformeCliente } from '../../features/reportes/InformeCliente';
import { useImprimir } from '../../features/reportes/imprimir';
import { useServicio } from '../../services/useServicio';

export default function Chat() {
  const cliente = useCliente();
  const r = useServicio(() => Promise.all([cliente.hogar(), cliente.contexto()]), [cliente]);
  const [params] = useSearchParams();
  const { imprimir, zona } = useImprimir();
  return (
    <Pagina
      titulo="Pregúntale a Ritmo"
      tituloMovil="Ritmo"
      volver={{ to: RUTAS.cliente.inicio, texto: 'Inicio' }}
      oscura
      encabezadoPc="oculto"
    >
      <ConDatos r={r}>
        {([h, c]) => (
          <ChatPanel
            ctx={{ rol: 'cliente', hogar: h, periodo: c.periodo }}
            saludo={`Hola, hogar ${h.id}`}
            promesas={['Solo sobre tu hogar', 'Cifras desde los datos', 'Cada respuesta trae su fuente']}
            sugerencias={SUGERENCIAS_CLIENTE.slice(1, 4)}
            perfilFirma={h.perfil24}
            preguntaInicial={params.get('q')}
            bienvenida="Pregúntame por tu nota, tu consumo, tu plan o tu recibo. Respondo solo con los datos de tu hogar."
            onDescargar={(a) => {
              if (a.recurso === 'informe-cliente')
                imprimir(
                  `Informe RITMO hogar ${h.id}`,
                  paginasInformeCliente(h).map((p) => <div key={p.titulo}>{p.nodo}</div>),
                );
            }}
          />
        )}
      </ConDatos>
      {zona}
    </Pagina>
  );
}
