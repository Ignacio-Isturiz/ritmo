import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { useCliente } from '../../app/RoleProvider';
import { RUTAS } from '../../config/routes';
import { TABS } from '../../config/tabs';
import { mesAnio, num, pesos } from '../../domain/formato';
import type { HogarCliente } from '../../domain/types';
import { PasoCard, PasoFila } from '../../features/plan/Paso';
import s from '../../features/plan/plan.module.css';
import { useServicio } from '../../services/useServicio';
import { ButtonLink, Card, Cifra, cx, EmptyState, Icon, TabsRutas } from '../../ui';
import g from '../pages.module.css';

/** Estado «Sin productos recomendados»: tono positivo. */
function SinPlan() {
  return (
    <EmptyState
      variante="positivo"
      icono={<Icon name="plan" />}
      titulo="Tu ritmo va bien, no necesitas comprar nada"
      texto="Por ahora ningún producto mejora tu caso. Estas acciones sin costo te ayudan a mantener tu nota."
      acciones={<ButtonLink to={RUTAS.cliente.pistas}>Ver acciones</ButtonLink>}
    />
  );
}

function Contenido({ h }: { h: HogarCliente }) {
  if (!h.plan.length) return <SinPlan />;
  const paso2 = h.plan.find((p) => p.kwPunta !== null);
  return (
    <>
      <Card tono="oscura">
        <div className={s.hero}>
          <div className={g.pila} style={{ gap: 8 }}>
            <span className={g.claro}>
              <span className="solo-pc">Si cumples todo el plan, podrías ahorrar al mes</span>
              <span className="solo-movil">Si cumples todo, al mes</span>
            </span>
            <div className={s.heroCifras}>
              <Cifra
                valor={h.ahorro.kwhMes}
                formato={(x) => num(x)}
                prefijo="≈ "
                unidad="kWh"
                color="var(--lime)"
              />
              <span className="t-24">≈ {pesos(h.ahorro.pesosMes)}</span>
              <span className={cx('solo-movil', g.claro)}>· estimación</span>
            </div>
            <span className={cx(s.tarifa, 'solo-pc')}>
              Con la tarifa de tu último recibo: {pesos(h.tarifa)} por kWh
            </span>
          </div>
          <div className={cx(s.heroBotones, 'solo-pc')}>
            <ButtonLink to={RUTAS.cliente.simulador} variante="lime">
              Simular cuánto cumplo
            </ButtonLink>
            <ButtonLink to={RUTAS.cliente.informe} variante="ghostDark">
              Descargar informe
            </ButtonLink>
          </div>
        </div>
      </Card>

      <div className={cx(s.pasos, 'solo-pc')}>
        {h.plan.map((p) => (
          <PasoCard key={p.orden} p={p} />
        ))}
      </div>
      <Card className="solo-movil">
        <ul className={s.filas}>
          {h.plan.map((p) => (
            <PasoFila key={p.orden} p={p} />
          ))}
        </ul>
      </Card>
      <div className={cx('solo-movil', g.grid)}>
        <ButtonLink to={RUTAS.cliente.simulador} className={g.m1}>
          Simular
        </ButtonLink>
        <ButtonLink to={RUTAS.cliente.informe} variante="outline" className={g.m1}>
          Informe
        </ButtonLink>
      </div>

      <Card>
        <div className={s.aporte}>
          <div className={s.aporteTexto}>
            <span className={s.icono}>
              <Icon name="nino" />
            </span>
            <div className={g.texto2}>
              <span className="strong">Tu aporte ante El Niño</span>
              <span className="muted">
                {paso2
                  ? `Con el paso ${paso2.orden} tu hogar gasta ${num(paso2.kwPunta ?? 0, 2)} kW menos en la hora más cara. Sumado a miles de hogares, ayuda a cuidar los embalses.`
                  : 'Cada kWh que ahorras en la hora punta, sumado a miles de hogares, ayuda a cuidar los embalses.'}
              </span>
            </div>
          </div>
          <span className="muted">RITMO no vende ni contrata productos: solo recomienda.</span>
        </div>
      </Card>
    </>
  );
}

export default function Plan() {
  const cliente = useCliente();
  const r = useServicio(() => cliente.hogar(), [cliente]);
  const sub =
    r.estado === 'listo'
      ? `Hogar ${r.datos.id} · datos del reto hasta ${mesAnio(r.datos.mesReferencia.mes)}`
      : undefined;
  return (
    <Pagina titulo="Mi plan" subtitulo={sub}>
      <TabsRutas label="Mi plan" items={TABS.plan} />
      <ConDatos r={r}>{(h) => <Contenido h={h} />}</ConDatos>
    </Pagina>
  );
}
