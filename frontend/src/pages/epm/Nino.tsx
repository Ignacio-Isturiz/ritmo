import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { EJE_24H, Leyenda, LineChart } from '../../charts/LineChart';
import { RUTAS } from '../../config/routes';
import { TABS } from '../../config/tabs';
import { num, pct } from '../../domain/formato';
import {
  curvaConPlan,
  ENTRADA_NINO_INICIAL,
  equivalencias,
  fuentesDelAhorro,
  simularNino,
} from '../../domain/simuladorNino';
import type { HogarDatos, Sistema } from '../../domain/types';
import { aNino, energia } from '../../features/nino/nino';
import { PasosNino } from '../../features/nino/PasosNino';
import { NinoHoja } from '../../features/reportes/HojasEpm';
import { useImprimir } from '../../features/reportes/imprimir';
import { epmService } from '../../services/epmService';
import { useServicio } from '../../services/useServicio';
import { Button, ButtonLink, Card, CardTitle, Cifra, cx, Stat, TabsRutas, Ticks } from '../../ui';
import g from '../pages.module.css';
import p from './epm.module.css';

function Contenido({ hogares, sistema }: { hogares: HogarDatos[]; sistema: Sistema }) {
  const e = ENTRADA_NINO_INICIAL;
  const r = simularNino(hogares.map(aNino), e, sistema.supuestos);
  const eq = equivalencias(
    r,
    sistema.perfilPromedio[20],
    hogares.reduce((a, h) => a + h.kwhMes, 0) / hogares.length,
  );
  const fuentes = fuentesDelAhorro(
    hogares.map((h) => ({ plan: h.plan, kwhPuntaMes: h.ahorro.kwhPuntaMes, kwhMes: h.ahorro.kwhMes })),
  );
  const con = curvaConPlan(sistema.perfilPromedio, e.participacion, sistema.supuestos.reduccionPunta);
  const nCon = Math.round(r.riesgoCon * hogares.length);
  const gwh = energia(r.gwhAnio);
  const redondeo = (x: number) => num(Math.round(x / 1000) * 1000);
  return (
    <>
      <PasosNino />
      <div className={g.grid}>
        <Card tono="oscura" className={g.c4} style={{ paddingBlock: 14 }}>
          <Stat label="Menos en hora punta">
            <Cifra valor={r.mw} formato={(x) => num(x)} unidad="MW" color="var(--lime)" grandeEnMovil />
          </Stat>
          <span className={g.claro}>
            <span className="solo-pc">
              Como si {redondeo(eq.hogaresApagados)} hogares apagaran todo a las 8 p. m.
            </span>
            <span className="solo-movil">
              = {redondeo(eq.hogaresApagados)} hogares apagados a las 8 p. m.
            </span>
          </span>
          <span className={cx(g.claro, 'solo-pc')}>
            Muestra de {hogares.length} hogares: {num(r.muestraKw, 2)} kW
          </span>
        </Card>
        <Card className={cx(g.c4, g.m1)} style={{ paddingBlock: 14 }}>
          <Stat
            label={
              <>
                <span className="solo-pc">Energía ahorrada al año</span>
                <span className="solo-movil">Ahorro al año</span>
              </>
            }
          >
            <Cifra valor={gwh.valor} formato={gwh.formato} unidad={gwh.unidad} />
          </Stat>
          <span className="muted solo-pc">Lo que gastan {redondeo(eq.hogaresAnio)} hogares en un año</span>
          <span className="muted solo-pc">Muestra: {num(r.muestraMwhAnio, 1)} MWh al año</span>
        </Card>
        <Card className={cx(g.c4, g.m1)} style={{ paddingBlock: 14 }}>
          <Stat
            label={
              <>
                <span className="solo-pc">Clientes en riesgo por alza</span>
                <span className="solo-movil">En riesgo</span>
              </>
            }
          >
            <Cifra
              valor={r.riesgoCon * 100}
              formato={(x) => `${num(x)} %`}
              unidad={<span className="solo-movil">con plan</span>}
              color="var(--orange)"
            />
          </Stat>
          <span className="muted solo-pc">
            Con el plan. Sin plan serían {pct(r.riesgoSin)} ({r.enRiesgoSin} de {hogares.length}), con un alza
            de {pct(e.alza)}.
          </span>
          <span className="solo-pc">
            <Ticks
              valor={nCon}
              max={hogares.length}
              total={hogares.length}
              color="var(--orange)"
              label={`${nCon} de ${hogares.length} hogares en riesgo con el plan`}
            />
          </span>
        </Card>
        <Card className={cx(g.c8, 'solo-pc')} aria-labelledby="punta">
          <CardTitle id="punta">La hora punta, con y sin plan</CardTitle>
          <Leyenda
            items={[
              { texto: 'Sin plan', color: '#5B615C', tipo: 'discontinua' },
              { texto: `Con plan · ${pct(e.participacion)} participa`, color: '#007934' },
            ]}
          />
          <LineChart
            alto={115}
            eje={EJE_24H}
            banda={{ desde: 18, hasta: 21 }}
            min={0}
            series={[
              { id: 'sin', valores: sistema.perfilPromedio, color: '#5B615C', discontinua: true, grosor: 2 },
              { id: 'con', valores: con, color: '#007934' },
            ]}
            descripcion={`Curva promedio de 24 horas. Con el plan, la punta de 6 a 10 p. m. baja ${pct(e.participacion * sistema.supuestos.reduccionPunta)} y ese consumo se usa antes de las 6 p. m.`}
          />
        </Card>
        <Card className={cx(g.c4, 'solo-pc')} aria-labelledby="sale">
          <CardTitle id="sale">De dónde sale</CardTitle>
          <ul className={p.fuentes}>
            {[
              {
                t: 'Usar la alta potencia antes de 6 p. m.',
                v: fuentes.potenciaEnPunta,
                d: 'de la reducción en punta',
              },
              { t: 'Desconectar lo que queda en espera', v: fuentes.esperaAnual, d: 'del ahorro anual' },
              { t: 'Eficiencia energética', v: fuentes.eficienciaAnual, d: 'del ahorro anual' },
            ].map((x) => (
              <li key={x.t}>
                <span className="strong">{x.t}</span>
                <span className={p.fuentesPct}>{pct(x.v)}</span>
                <span
                  style={{
                    gridColumn: '1 / -1',
                    display: 'flex',
                    gap: 10,
                    alignItems: 'center',
                    flexWrap: 'wrap',
                  }}
                >
                  <Ticks valor={x.v * 100} color="var(--green)" />
                  <span className="muted">{x.d}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="muted">
            {pct(e.participacion)} participa · {pct(sistema.supuestos.reduccionPunta)} menos en punta · 1
            millón de hogares
          </p>
          <ButtonLink to={RUTAS.epm.ninoSimulador} variante="outline" bloque pequeno>
            Cambiar supuestos
          </ButtonLink>
        </Card>
      </div>
    </>
  );
}

export default function Nino() {
  const r = useServicio(() => Promise.all([epmService.hogares(), epmService.sistema()]), []);
  const { imprimir, zona } = useImprimir();
  const descargar = () => {
    if (r.estado !== 'listo') return;
    const [hs, sis] = r.datos;
    const e = ENTRADA_NINO_INICIAL;
    const res = simularNino(hs.map(aNino), e, sis.supuestos);
    const eq = equivalencias(res, sis.perfilPromedio[20], hs.reduce((a, h) => a + h.kwhMes, 0) / hs.length);
    imprimir('Aporte RITMO ante El Niño', <NinoHoja r={res} e={e} sistema={sis} equivalencias={eq} />);
  };
  return (
    <Pagina
      titulo="Impacto ante El Niño"
      tituloMovil="El Niño"
      subtitulo="MW evitados en punta, GWh ahorrados y clientes en riesgo por alza"
      accion={
        <Button variante="outline" onClick={descargar} disabled={r.estado !== 'listo'}>
          Descargar informe El Niño
        </Button>
      }
    >
      <TabsRutas label="El Niño" items={TABS.nino} />
      <ConDatos r={r}>{([hs, sis]) => <Contenido hogares={hs} sistema={sis} />}</ConDatos>
      {zona}
    </Pagina>
  );
}
