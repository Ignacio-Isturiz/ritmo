import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { RUTAS } from '../../config/routes';
import { SEGMENTOS } from '../../domain/catalogo';
import { hora, num, pct } from '../../domain/formato';
import { prioridades } from '../../domain/prioridad';
import type { Alerta, HogarDatos, Sistema } from '../../domain/types';
import { aCasa, BarrioCard } from '../../features/barrio/BarrioCard';
import { UsosCard } from '../../features/nilm/UsosCard';
import { epmService } from '../../services/epmService';
import { useServicio } from '../../services/useServicio';
import { ButtonLink, Card, CardHead, CardTitle, Cifra, cx, Stat, TextLink } from '../../ui';
import g from '../pages.module.css';
import p from './epm.module.css';

const TONO: Record<Alerta['tono'], string> = {
  alto: 'var(--orange)',
  medio: 'var(--amber)',
  neutro: 'var(--gray)',
};

function Alertas({ alertas }: { alertas: Alerta[] }) {
  return (
    <Card aria-labelledby="alertas" className={p.alertasCard}>
      <CardHead>
        <CardTitle id="alertas">Alertas</CardTitle>
        <TextLink to={RUTAS.epm.prioridades}>Ver todas</TextLink>
      </CardHead>
      <ul className={p.alertas}>
        {alertas.map((a, i) => (
          <li key={i} style={{ borderColor: TONO[a.tono] }}>
            {a.hogar && (
              <Link to={RUTAS.epm.hogar(a.hogar)} state={{ desde: 'panel' }} className="strong">
                {a.hogar}
              </Link>
            )}{' '}
            {a.texto}
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** Panel: cifras arriba, las casas al centro y, a la derecha, la ficha del hogar elegido y su NILM. */
function Contenido({ hogares, sistema }: { hogares: HogarDatos[]; sistema: Sistema }) {
  const primero = prioridades(hogares)[0]?.hogar ?? hogares[0];
  const [sel, setSel] = useState<string>(primero.id);
  const h = hogares.find((x) => x.id === sel)!;
  const casas = useMemo(() => hogares.map(aCasa), [hogares]);
  const nino = sistema.nino.escenarios.find((e) => e.central)!;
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
      <div className={p.kpis} data-guia="kpis">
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
            label="Ahorro ante El Niño"
            nota={<span className="solo-pc">Al mes, si las {hogares.length} casas cumplen</span>}
          >
            <Cifra valor={nino.ahorroKwhMes} formato={(x) => num(x)} unidad="kWh" color="var(--lime)" />
          </Stat>
        </Card>
      </div>

      <div className={p.cuerpo}>
        <div className={p.barrio} data-guia="barrio">
          <BarrioCard
            casas={casas}
            perfilPromedio={sistema.perfilPromedio}
            seleccion={sel}
            onSeleccion={setSel}
            hogares={hogares}
          />
        </div>
        <div className={p.lateral}>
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

          <UsosCard
            h={h}
            cabeza={
              <div className={cx(p.fichaSel, 'solo-pc')}>
                <div className={p.fichaFila}>
                  <span className={p.estrella} aria-hidden="true">
                    ★
                  </span>
                  <span className={p.fichaTexto}>
                    <span className="muted" id="sel">
                      Hogar seleccionado
                    </span>
                    <span className={p.fichaId} aria-live="polite">
                      {h.id} <span className={p.fichaSeg}>{SEGMENTOS[h.segmento].nombre}</span>
                    </span>
                  </span>
                  <ButtonLink to={abrirFicha} state={{ desde: 'panel' }} pequeno>
                    Abrir ficha ›
                  </ButtonLink>
                </div>
                <div className={p.cajas}>
                  {[
                    ['ICE', num(h.ice, 1)],
                    ['kWh/mes', num(h.kwhMes)],
                    ['Prob. de mora', pct(h.mora.prob)],
                    ['Productos', h.productos.length],
                  ].map(([nombre, valor]) => (
                    <div key={nombre} className={p.caja}>
                      <span className="muted">{nombre}</span>
                      <span className="strong">{valor}</span>
                    </div>
                  ))}
                </div>
              </div>
            }
          />
          <Alertas alertas={sistema.alertas} />
        </div>
      </div>
    </div>
  );
}

export default function Panel() {
  const r = useServicio(() => Promise.all([epmService.hogares(), epmService.sistema()]), []);
  return (
    <Pagina titulo="Panel general" tituloMovil="Panel" encabezadoPc="oculto">
      <ConDatos r={r} forma="escena">
        {([hogares, sistema]) => <Contenido hogares={hogares} sistema={sistema} />}
      </ConDatos>
    </Pagina>
  );
}
