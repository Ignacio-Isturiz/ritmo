import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { RUTAS } from '../../config/routes';
import { SEGMENTOS } from '../../domain/catalogo';
import { hora, mesAnio, num, pct } from '../../domain/formato';
import { prioridades } from '../../domain/prioridad';
import { ENTRADA_NINO_INICIAL, hogarNino, modeloNino, simularNino } from '../../domain/simuladorNino';
import type { Alerta, HogarDatos, Sistema } from '../../domain/types';
import { aCasa, BarrioCard } from '../../features/barrio/BarrioCard';
import { epmService } from '../../services/epmService';
import { useServicio } from '../../services/useServicio';
import { Button, ButtonLink, Card, CardHead, CardTitle, Cifra, cx, Stat, TextLink } from '../../ui';
import g from '../pages.module.css';
import p from './epm.module.css';

const TONO: Record<Alerta['tono'], string> = {
  alto: 'var(--orange)',
  medio: 'var(--amber)',
  neutro: 'var(--gray)',
};

/** «Ir a hogar»: la única acción arriba a la derecha. */
function IrAHogar({ hogares }: { hogares: HogarDatos[] }) {
  const [codigo, setCodigo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const ir = () => {
    const id = codigo
      .trim()
      .toUpperCase()
      .replace(/^H?(\d{1,2})$/, (_, n: string) => `H${n.padStart(2, '0')}`);
    if (!id) return;
    if (hogares.some((h) => h.id === id)) navigate(RUTAS.epm.hogar(id), { state: { desde: 'panel' } });
    else setError(`No encontramos «${codigo.trim()}»`);
  };
  return (
    <form
      className={p.irHogar}
      onSubmit={(e) => {
        e.preventDefault();
        ir();
      }}
    >
      <label htmlFor="ir-hogar" className="muted">
        Ir a hogar
      </label>
      <input
        id="ir-hogar"
        value={codigo}
        placeholder="H21"
        autoComplete="off"
        aria-describedby={error ? 'ir-error' : undefined}
        aria-invalid={!!error}
        onChange={(e) => {
          setCodigo(e.target.value);
          setError(null);
        }}
      />
      <Button type="submit" pequeno>
        Abrir
      </Button>
      {error && (
        <span id="ir-error" role="alert" className={p.irError}>
          {error}
        </span>
      )}
    </form>
  );
}

function Contenido({ hogares, sistema }: { hogares: HogarDatos[]; sistema: Sistema }) {
  const primero = prioridades(hogares)[0]?.hogar ?? hogares[0];
  const [sel, setSel] = useState<string>(primero.id);
  const h = hogares.find((x) => x.id === sel)!;
  const casas = useMemo(() => hogares.map(aCasa), [hogares]);
  const medio = sistema.nino.escenarios.find((e) => e.escenario === 'medio')!;
  const nino = simularNino(
    hogares.map((x) => hogarNino(x, sistema.mora.umbral)),
    modeloNino(medio, hogares.length),
    ENTRADA_NINO_INICIAL,
  );
  const consumo = hogares.reduce((a, x) => a + x.kwhMes, 0) / hogares.length;
  const ice = hogares.reduce((a, x) => a + x.ice, 0) / hogares.length;
  const sobre60 = hogares.filter((x) => x.ice >= 60).length;
  const alto = hogares.filter((x) => x.mora.nivel === 'alto').length;
  const medios = hogares.filter((x) => x.mora.nivel === 'medio').length;
  const pico = sistema.perfilPromedio.indexOf(Math.max(...sistema.perfilPromedio));
  const segs = sistema.segmentos.filter((s) => s.n > 0).length;
  const abrirFicha = { pathname: RUTAS.epm.hogar(h.id) };

  return (
    <div className={p.panel}>
      <div className={p.kpis}>
        <Card className={g.m1}>
          <Stat label="Hogares" nota={<span className="solo-pc">{segs} segmentos</span>}>
            <Cifra valor={hogares.length} formato={(x) => num(x)} />
          </Stat>
        </Card>
        <Card className="solo-pc">
          <Stat label="Consumo promedio" nota={`Punta: ${hora(pico)}`}>
            <Cifra valor={consumo} formato={(x) => num(x)} unidad="kWh/mes" />
          </Stat>
        </Card>
        <Card className={g.m1}>
          <Stat
            label="ICE promedio"
            nota={<span className="solo-pc">{`${sobre60} de ${hogares.length} sobre 60`}</span>}
          >
            <Cifra valor={ice} formato={(x) => num(x)} unidad={<span className="solo-pc">/100</span>} />
          </Stat>
        </Card>
        <Card className={g.m1}>
          <Stat
            label="Riesgo de mora"
            nota={<span className="solo-pc">{`${alto} alto · ${medios} medio`}</span>}
          >
            <Cifra valor={alto + medios} formato={(x) => num(x)} unidad="hogares" color="var(--orange)" />
          </Stat>
        </Card>
        <Card tono="oscura" className={g.m1}>
          <Stat
            label="Aporte en punta"
            nota={<span className="solo-pc">Escalado a 1 millón de hogares</span>}
          >
            <Cifra valor={nino.mw} formato={(x) => num(x)} unidad="MW" color="var(--lime)" />
          </Stat>
        </Card>
      </div>

      <div className={p.cuerpo}>
        <div className={p.barrio}>
          <BarrioCard
            casas={casas}
            perfilPromedio={sistema.perfilPromedio}
            seleccion={sel}
            onSeleccion={setSel}
            hogares={hogares}
          />
        </div>
        <div className={p.lateral}>
          <Card aria-labelledby="sel" className="solo-pc">
            <CardHead>
              <span className="muted" id="sel">
                Hogar seleccionado
              </span>
              <span className="strong">{SEGMENTOS[h.segmento].nombre}</span>
            </CardHead>
            <span className="t-56" aria-live="polite">
              {h.id}
            </span>
            <div className={p.cajas}>
              <div className={p.caja}>
                <span className="muted">ICE</span>
                <span className="t-24">{h.ice}</span>
              </div>
              <div className={p.caja}>
                <span className="muted">kWh/mes</span>
                <span className="t-24">{num(h.kwhMes)}</span>
              </div>
              <div className={p.caja}>
                <span className="muted">Prob. de mora</span>
                <span className="t-24">{pct(h.mora.prob)}</span>
              </div>
              <div className={p.caja}>
                <span className="muted">Productos</span>
                <span className="t-24">{h.productos.length}</span>
              </div>
            </div>
            <ButtonLink to={abrirFicha} state={{ desde: 'panel' }} bloque>
              Abrir ficha
            </ButtonLink>
          </Card>
          <Card className="solo-movil">
            <Link
              to={abrirFicha}
              state={{ desde: 'panel' }}
              className={g.entre}
              style={{ textDecoration: 'none' }}
            >
              <span className={g.texto2}>
                <span className="t-24">
                  {h.id} · ICE {h.ice}
                </span>
                <span className="muted">
                  {SEGMENTOS[h.segmento].nombre} · mora {pct(h.mora.prob)}
                </span>
              </span>
              <span className="strong" style={{ color: 'var(--green)' }}>
                Abrir ›
              </span>
            </Link>
          </Card>

          <Card aria-labelledby="alertas">
            <CardHead>
              <CardTitle id="alertas">
                <span className="solo-pc">Alertas</span>
                <span className="sr-only solo-movil">Alerta</span>
              </CardTitle>
              <span className="solo-pc">
                <TextLink to={RUTAS.epm.prioridades}>Ver todas</TextLink>
              </span>
            </CardHead>
            <ul className={p.alertas}>
              {sistema.alertas.map((a, i) => (
                <li key={i} style={{ borderColor: TONO[a.tono] }} className={cx(i > 0 && 'solo-pc')}>
                  {a.hogar ? (
                    <Link to={RUTAS.epm.hogar(a.hogar)} state={{ desde: 'panel' }} className="strong">
                      {a.hogar}
                    </Link>
                  ) : null}{' '}
                  {a.texto
                    .split(/(\d{1,3} hogares)/)
                    .map((t, j) => (j % 2 ? <strong key={j}>{t}</strong> : t))}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function Panel() {
  const r = useServicio(() => Promise.all([epmService.hogares(), epmService.sistema()]), []);
  const sub =
    r.estado === 'listo'
      ? `${r.datos[0].length} hogares · datos del reto de ${mesAnio(r.datos[1].periodo.desde.slice(0, 7))} a ${mesAnio(r.datos[1].periodo.hasta.slice(0, 7))}`
      : undefined;
  return (
    <Pagina
      titulo="Panel general"
      tituloMovil="Panel"
      subtitulo={sub}
      accion={r.estado === 'listo' ? <IrAHogar hogares={r.datos[0]} /> : undefined}
    >
      <ConDatos r={r} forma="escena">
        {([hogares, sistema]) => <Contenido hogares={hogares} sistema={sistema} />}
      </ConDatos>
    </Pagina>
  );
}
