import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { useCliente } from '../../app/RoleProvider';
import { RUTAS } from '../../config/routes';
import { TABS } from '../../config/tabs';
import { PistaCard } from '../../features/nilm/PistaCard';
import { useServicio } from '../../services/useServicio';
import { ButtonLink, Card, CardTitle, cx, TabsRutas } from '../../ui';
import g from '../pages.module.css';

export default function ConsumoPistas() {
  const cliente = useCliente();
  const r = useServicio(() => cliente.hogar(), [cliente]);
  return (
    <Pagina titulo="Consumo" subtitulo="Pistas de uso leídas de tu medidor">
      <TabsRutas label="Consumo" items={TABS.consumo} />
      <ConDatos r={r}>
        {(h) => (
          <div className={g.grid}>
            {h.pistas.map((p) => (
              <div key={p.senal} className={g.c4} style={{ display: 'flex', flexDirection: 'column' }}>
                <PistaCard p={p} perfil24={h.perfil24} />
              </div>
            ))}
            <Card tono="oscura" className={cx(g.c4, 'solo-pc')} aria-labelledby="leer">
              <CardTitle id="leer">Cómo leer tus pistas</CardTitle>
              <p className={g.claro}>
                Son señales del medidor, hora a hora. No identifican aparatos ni marcas.
              </p>
              <p className={g.claro}>
                La forma de cada ícono es la forma de la señal. Las barras de color muestran a qué horas
                aparece. Las marcas dicen cuánta evidencia hay.
              </p>
              <div className={g.empuja}>
                <ButtonLink to={RUTAS.cliente.plan} variante="lime">
                  Ver mi plan
                </ButtonLink>
              </div>
            </Card>
            <p className={cx('solo-movil', 'muted')}>
              Pistas, no aparatos ni marcas.
              <br />
              La forma del ícono es la forma de la señal.
            </p>
          </div>
        )}
      </ConDatos>
    </Pagina>
  );
}
