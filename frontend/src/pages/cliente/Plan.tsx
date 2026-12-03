import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { useCliente } from '../../app/RoleProvider';
import { RUTAS } from '../../config/routes';
import { TABS } from '../../config/tabs';
import { enFrase, USOS } from '../../domain/catalogo';
import { mesAnio, num, pct, pesos } from '../../domain/formato';
import { focos } from '../../domain/nino';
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

/** El Niño para una sola casa: cuánto subiría el recibo, en qué se va la energía y por dónde empezar. */
function Nino({ h, alza }: { h: HogarCliente; alza: number }) {
  const { alzaSinPlan, alzaConPlan } = h.nino;
  return (
    <Card aria-labelledby="nino">
      <div className={s.aporte}>
        <div className={s.aporteTexto}>
          <span className={s.icono}>
            <Icon name="nino" />
          </span>
          <div className={g.texto2}>
            <h2 id="nino" className="strong">
              Si la energía sube {pct(alza)} por El Niño
            </h2>
            <span>
              Tu recibo subiría cerca de <strong>{pesos(alzaSinPlan)}</strong> al mes.{' '}
              {alzaConPlan <= 0 ? (
                <>
                  Si cumples tu plan, <strong>pagarías igual o menos que hoy</strong>.
                </>
              ) : (
                <>
                  Si cumples tu plan, subiría solo <strong>{pesos(alzaConPlan)}</strong>.
                </>
              )}
            </span>
            <span className="muted">
              Donde más se te va (estimación):{' '}
              {focos(h.usos)
                .map((u) => `${enFrase(USOS[u.categoria].nombre)} ${pct(u.fraccion)}`)
                .join(' y ')}
              .
            </span>
            <span>
              Empieza por: <strong>{enFrase(h.plan[0]?.titulo ?? '')}</strong>
            </span>
          </div>
        </div>
        <span className="muted">Es una estimación, no una promesa. RITMO no vende ni contrata.</span>
      </div>
    </Card>
  );
}

function Contenido({ h, alza }: { h: HogarCliente; alza: number }) {
  if (!h.plan.length) return <SinPlan />;
  return (
    <>
      <Card tono="oscura" data-guia="ahorro-plan">
        <div className={s.hero}>
          <div className={g.pila} style={{ gap: 8 }}>
            <span className={g.claro}>
              <span className="solo-pc">Si cumples todo el plan, podrías ahorrar al mes</span>
              <span className="solo-movil">Si cumples todo, al mes</span>
            </span>
            <div className={s.heroCifras}>
              <Cifra
                valor={h.ahorro.kwhMes}
                formato={(x) => num(x, 1)}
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

      <div className={cx(s.pasos, 'solo-pc')} data-guia="pasos-plan">
        {h.plan.map((p) => (
          <PasoCard key={p.orden} p={p} />
        ))}
      </div>
      <Card className="solo-movil" data-guia="pasos-plan">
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

      <Nino h={h} alza={alza} />
    </>
  );
}

export default function Plan() {
  const cliente = useCliente();
  const r = useServicio(() => Promise.all([cliente.hogar(), cliente.contexto()]), [cliente]);
  const sub =
    r.estado === 'listo'
      ? `Hogar ${r.datos[0].id} · datos del reto hasta ${mesAnio(r.datos[0].mesReferencia.mes)}`
      : undefined;
  return (
    <Pagina titulo="Mi plan" subtitulo={sub}>
      <TabsRutas label="Mi plan" items={TABS.plan} />
      <ConDatos r={r}>{([h, c]) => <Contenido h={h} alza={c.alza} />}</ConDatos>
    </Pagina>
  );
}
