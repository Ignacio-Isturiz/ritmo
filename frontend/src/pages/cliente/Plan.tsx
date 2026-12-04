import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { useCliente } from '../../app/RoleProvider';
import { RUTAS } from '../../config/routes';
import { TABS } from '../../config/tabs';
import { enFrase, USOS, USOS_CORTO } from '../../domain/catalogo';
import { capital, mesAnio, num, pct, pesos } from '../../domain/formato';
import { focos } from '../../domain/nino';
import type { CategoriaUso, HogarCliente } from '../../domain/types';
import { PasoCard, PasoFila } from '../../features/plan/Paso';
import s from '../../features/plan/plan.module.css';
import { useServicio } from '../../services/useServicio';
import { ButtonLink, Card, Cifra, cx, EmptyState, Icon, IconTile, TabsRutas } from '../../ui';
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

/**
 * «Reduce un 10 % nevera y aparatos en espera» → qué («Nevera y en espera») y cuánto («Reduce un 10 %»).
 * Si el título no tiene esa forma, va entero.
 */
function partirPaso(titulo: string): { que: string; cuanto: string | null } {
  const i = titulo.indexOf('%');
  const resto = i > 0 ? titulo.slice(i + 1).trim() : '';
  if (!resto) return { que: titulo, cuanto: null };
  const uso = (Object.keys(USOS) as CategoriaUso[]).find((c) => USOS[c].nombre.toLowerCase() === resto);
  return { que: uso ? USOS_CORTO[uso] : capital(resto), cuanto: titulo.slice(0, i + 1) };
}

/** El Niño para una sola casa: cuánto subiría el recibo, con el plan, y por dónde empezar. */
function Nino({ h, alza }: { h: HogarCliente; alza: number }) {
  const { alzaSinPlan, alzaConPlan } = h.nino;
  const primero = h.plan[0] ? partirPaso(h.plan[0].titulo) : null;
  return (
    <Card aria-labelledby="nino" className={s.nino}>
      <div className={s.ninoTitulo}>
        <IconTile name="impacto" />
        <div className={g.texto2}>
          <h2 id="nino" className="t-24">
            El Niño: energía {pct(alza).replace(' ', '\u00A0')} más cara
          </h2>
          <span className="muted">Es una estimación, no una promesa.</span>
        </div>
      </div>
      <div className={s.ninoDato}>
        <span className="muted">Tu recibo subiría</span>
        <strong className={s.ninoNaranja}>+ {pesos(alzaSinPlan)}</strong>
        <span className="muted">al mes, si sigues igual</span>
      </div>
      <div className={s.ninoDato}>
        <span className="muted">Con tu plan</span>
        {alzaConPlan <= 0 ? (
          <>
            <strong className={s.ninoVerde}>Igual o menos</strong>
            <span className="muted">que hoy</span>
          </>
        ) : (
          <>
            <strong className={s.ninoVerde}>+ {pesos(alzaConPlan)}</strong>
            <span className="muted">al mes</span>
          </>
        )}
      </div>
      {primero && (
        <div className={s.ninoDato}>
          <span className="muted">Empieza por</span>
          <strong className={s.ninoNombre}>{primero.que}</strong>
          {primero.cuanto && <span className="muted">{primero.cuanto}</span>}
        </div>
      )}
      <p className="sr-only">
        Donde más se te va (estimación):{' '}
        {focos(h.usos)
          .map((u) => `${enFrase(USOS[u.categoria].nombre)} ${pct(u.fraccion)}`)
          .join(' y ')}
        . RITMO no vende ni contrata.
      </p>
    </Card>
  );
}

function Contenido({ h, alza }: { h: HogarCliente; alza: number }) {
  if (!h.plan.length) return <SinPlan />;
  return (
    <div className={s.pantallaPlan}>
      <Card tono="oscura" data-guia="ahorro-plan">
        <div className={s.hero}>
          <div className={g.pila} style={{ gap: 8 }}>
            <span className={g.claro}>
              <span className="solo-pc">Si cumples todo el plan, podrías ahorrar al mes</span>
              <span className="solo-movil">Si cumples todo, al mes</span>
            </span>
            <div className={s.heroCifras}>
              <span className="sr-only">Aproximadamente</span>
              <Cifra
                valor={h.ahorro.kwhMes}
                formato={(x) => num(x, 1)}
                prefijo={
                  <span className={s.aprox} aria-hidden="true">
                    ≈{' '}
                  </span>
                }
                unidad="kWh"
                color="var(--lime)"
              />
              <span className={cx('t-24', s.heroPesos)}>≈ {pesos(h.ahorro.pesosMes)}</span>
              <span className={cx('solo-movil', g.claro, s.heroNota)}>Es una estimación</span>
            </div>
            <span className={cx(s.tarifa, 'solo-pc')}>
              Con la tarifa de tu último recibo: {pesos(h.tarifa)} por kWh
            </span>
          </div>
          <div className={cx(s.heroBotones, 'solo-pc')}>
            <ButtonLink to={RUTAS.cliente.simulador} variante="lime">
              Simular cuánto cumplo
            </ButtonLink>
            <ButtonLink to={RUTAS.cliente.informe} variante="ghostDark" icono="informe">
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
    </div>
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
    <Pagina
      titulo="Mi plan"
      subtitulo={sub}
      accion={
        <div className="solo-pc">
          <TabsRutas label="Mi plan" items={TABS.plan} />
        </div>
      }
    >
      <div className="solo-movil">
        <TabsRutas label="Mi plan" items={TABS.plan} />
      </div>
      <ConDatos r={r}>{([h, c]) => <Contenido h={h} alza={c.alza} />}</ConDatos>
    </Pagina>
  );
}
