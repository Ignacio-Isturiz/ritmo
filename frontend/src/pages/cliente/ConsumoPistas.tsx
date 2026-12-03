import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { useCliente } from '../../app/RoleProvider';
import { RUTAS } from '../../config/routes';
import { TABS } from '../../config/tabs';
import { PistaCard } from '../../features/nilm/PistaCard';
import { useServicio } from '../../services/useServicio';
import { ButtonLink, cx, TabsRutas } from '../../ui';
import nilm from '../../features/nilm/nilm.module.css';
import g from '../pages.module.css';

/**
 * Las 6 pistas del notebook. «Cómo leer tus pistas» va en el subtítulo: con 6 pistas no cabe una tarjeta
 * aparte sin pasar de 900 px de alto.
 */
export default function ConsumoPistas() {
  const cliente = useCliente();
  const r = useServicio(() => cliente.hogar(), [cliente]);
  return (
    <Pagina
      titulo="Consumo"
      subtitulo="Señales del medidor, hora a hora: no identifican aparatos ni marcas"
      accion={
        <div className={cx(g.fila, 'solo-pc')}>
          <TabsRutas label="Consumo" items={TABS.consumo} />
          <ButtonLink to={RUTAS.cliente.plan} variante="lime">
            Ver mi plan
          </ButtonLink>
        </div>
      }
    >
      <div className="solo-movil">
        <TabsRutas label="Consumo" items={TABS.consumo} />
      </div>
      <p className="sr-only">
        La forma del ícono es la forma de la señal y las marcas dicen cuánta evidencia hay.
      </p>
      <ConDatos r={r}>
        {(h) => (
          <>
            <div className={cx(nilm.pistas, h.pistas.length === 6 && nilm.pistasAlto)} data-guia="pistas">
              {h.pistas.map((p) => (
                <PistaCard key={p.senal} p={p} perfil24={h.perfil24} />
              ))}
            </div>
            <p className={cx('solo-movil', 'muted')}>
              Pistas, no aparatos ni marcas.
              <br />
              La forma del ícono es la forma de la señal.
            </p>
          </>
        )}
      </ConDatos>
    </Pagina>
  );
}
