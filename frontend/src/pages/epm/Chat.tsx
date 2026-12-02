import { useSearchParams } from 'react-router-dom';
import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { RUTAS } from '../../config/routes';
import { ChatPanel } from '../../features/chat/ChatPanel';
import { SUGERENCIAS_EPM } from '../../features/chat/intents';
import { documentoFichas, exportarPrioridades, exportarTablaIce } from '../../features/reportes/acciones';
import { useImprimir } from '../../features/reportes/imprimir';
import { epmService } from '../../services/epmService';
import { useServicio } from '../../services/useServicio';

export default function Chat() {
  const r = useServicio(() => Promise.all([epmService.hogares(), epmService.sistema()]), []);
  const [params] = useSearchParams();
  const { imprimir, zona } = useImprimir();
  return (
    <Pagina
      titulo="Pregúntale a Ritmo"
      tituloMovil="Ritmo"
      volver={{ to: RUTAS.epm.panel, texto: 'Panel' }}
      oscura
      encabezadoPc="oculto"
    >
      <ConDatos r={r}>
        {([hogares, sistema]) => (
          <ChatPanel
            ctx={{ rol: 'epm', hogares, sistema }}
            saludo="Hola, equipo EPM"
            promesas={[
              `Los ${hogares.length} hogares`,
              'Cifras desde los datos',
              'Cada respuesta trae su fuente',
            ]}
            sugerencias={SUGERENCIAS_EPM.slice(0, 3)}
            perfilFirma={sistema.perfilPromedio}
            preguntaInicial={params.get('q')}
            bienvenida="Pregúntame por rankings, riesgo de mora, el aporte ante El Niño o un hogar por su código (por ejemplo, H21)."
            onDescargar={(a) => {
              if (a.recurso === 'tabla-ice') void exportarTablaIce(hogares);
              else if (a.recurso === 'prioridades') void exportarPrioridades(hogares);
              else if (a.recurso === 'ficha' && a.hogar) {
                const h = hogares.find((x) => x.id === a.hogar);
                if (h) imprimir(`Ficha RITMO ${h.id}`, documentoFichas([h]));
              }
            }}
          />
        )}
      </ConDatos>
      {zona}
    </Pagina>
  );
}
