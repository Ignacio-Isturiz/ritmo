import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { useCliente } from '../../app/RoleProvider';
import { Bars } from '../../charts/Bars';
import { Heatmap } from '../../charts/Heatmap';
import { EJE_24H, Leyenda, LineChart } from '../../charts/LineChart';
import { TABS } from '../../config/tabs';
import { capital, DIAS, mesAnio, mesInicial, mesNombre, num, pct, pctSigno } from '../../domain/formato';
import type { HogarCliente, Sistema } from '../../domain/types';
import {
  frenteAlMesAnterior,
  mesesHastaReferencia,
  momentoMaximo,
  promedioDiaMes,
} from '../../features/hogar/consumo';
import { TarjetaRitmo } from '../../features/hogar/Ritmo';
import { useServicio } from '../../services/useServicio';
import { Card, CardHead, CardTitle, Cifra, cx, Stat, TabsRutas } from '../../ui';
import g from '../pages.module.css';

function Contenido({ h, ritmos }: { h: HogarCliente; ritmos: Sistema['ritmos'] }) {
  const ref = h.mesReferencia;
  const meses = mesesHastaReferencia(h);
  const dif = h.similares.difPct;
  const leyenda = (
    <Leyenda
      items={[
        { texto: 'Tu hogar', color: 'var(--green)' },
        { texto: 'Hogares similares', color: 'var(--gray)', tipo: 'discontinua' },
      ]}
    />
  );
  return (
    <div className={g.grid}>
      <Card className={cx(g.c3, g.m1, 'solo-pc')} data-guia="consumo-cifras">
        <Stat label={capital(mesAnio(ref.mes))} nota={frenteAlMesAnterior(h)}>
          <Cifra valor={ref.kwh} formato={(x) => num(x)} unidad="kWh" />
        </Stat>
      </Card>
      <Card className={cx(g.c3, 'solo-pc')}>
        <Stat label="Promedio por día" nota={`Máximo: ${momentoMaximo(h)}`}>
          <Cifra valor={promedioDiaMes(h)} formato={(x) => num(x, 1)} unidad="kWh" />
        </Stat>
      </Card>
      <Card className={cx(g.c3, 'solo-pc')} data-guia="similares">
        <Stat label="Frente a similares" nota={`${h.similares.n} hogares anónimos con tu ritmo`}>
          <Cifra
            valor={dif * 100}
            formato={(x) => pctSigno(x / 100)}
            color={dif > 0 ? 'var(--orange)' : 'var(--green)'}
          />
        </Stat>
      </Card>
      {h.aviso ? (
        <Card tono="durazno" className={cx(g.c3, g.mo3)} aria-label="Aviso">
          <span className="strong" style={{ color: 'var(--orange-ink)' }}>
            Aviso
          </span>
          <h2>{h.aviso.dias} días casi en cero</h2>
          <p className="muted">Tu medidor marcó casi nada esos días. ¿Estuviste fuera?</p>
        </Card>
      ) : (
        <Card className={cx(g.c3, 'solo-pc')}>
          <Stat label="En hora punta" nota="De 6 a 9 p. m., la hora más cara">
            <Cifra valor={h.pctPunta * 100} formato={(x) => `${num(x)} %`} color="var(--orange)" />
          </Stat>
        </Card>
      )}

      <Card className={cx(g.c6, g.mo1)} aria-labelledby="cuando">
        <CardHead>
          <CardTitle id="cuando">
            <span className="solo-pc">Cuándo usas la energía</span>
            <span className="solo-movil">Por hora, {mesNombre(ref.mes)}</span>
          </CardTitle>
          <span className="solo-movil muted">{pctSigno(dif)} vs. similares</span>
        </CardHead>
        <div className="solo-pc">{leyenda}</div>
        <LineChart
          alto={150}
          eje={EJE_24H}
          series={[
            { id: 'sim', valores: h.similares.perfil24, color: '#5B615C', discontinua: true, grosor: 2 },
            { id: 'tu', valores: h.perfil24, color: '#007934' },
          ]}
          descripcion={`Consumo por hora de tu hogar frente a ${h.similares.n} hogares similares. Tu pico es a las ${h.perfil24.indexOf(Math.max(...h.perfil24))} horas.`}
        />
        <div className="solo-movil">{leyenda}</div>
      </Card>

      <Card className={cx(g.c6, 'solo-pc')} aria-labelledby="semana">
        <CardTitle id="semana">Tu semana típica</CardTitle>
        <Heatmap
          matriz={h.perfilSemana}
          filas={DIAS}
          descripcion={`Consumo por hora y día de la semana. El máximo: ${momentoMaximo(h)}.`}
        />
        <p className="muted">Más naranja, más consumo.</p>
      </Card>

      <TarjetaRitmo ritmo={h.ritmo} curvas={ritmos} vista="cliente" className={cx(g.c12, g.mo3)} />

      <Card className={cx(g.c12, 'solo-pc')} aria-labelledby="mes">
        <CardTitle id="mes">Mes a mes</CardTitle>
        <Bars
          alto={96}
          valores={meses.map((m) => m.kwh)}
          etiquetas={meses.map((m) => mesInicial(m.mes))}
          colores={(i) => (i === meses.length - 1 ? 'var(--lime)' : 'var(--bar)')}
          rotulo={(i) => (i === meses.length - 1 ? num(meses[i].kwh) : null)}
          descripcion={`Consumo de ${mesAnio(meses[0].mes)} a ${mesAnio(ref.mes)}: ${meses.map((m) => mesNombre(m.mes) + ' ' + num(m.kwh) + ' kWh').join(', ')}.`}
        />
      </Card>

      {/* Celular: las mismas cifras en pares */}
      <Card className={cx(g.m1, 'solo-movil', g.mo2)}>
        <Stat label={capital(mesNombre(ref.mes))}>
          <Cifra valor={ref.kwh} formato={(x) => num(x)} unidad="kWh" />
        </Stat>
      </Card>
      <Card className={cx(g.m1, 'solo-movil', g.mo2)}>
        <Stat label="Por día">
          <Cifra valor={promedioDiaMes(h)} formato={(x) => num(x, 1)} unidad="kWh" />
        </Stat>
      </Card>
      <Card className={cx(g.m1, 'solo-movil', g.mo2)}>
        <Stat label="En punta">
          <Cifra valor={h.pctPunta * 100} formato={(x) => `${num(x)} %`} color="var(--orange)" />
        </Stat>
      </Card>
      <Card className={cx(g.m1, 'solo-movil', g.mo2)}>
        <Stat
          label={`vs. ${mesNombre(h.meses[h.meses.findIndex((m) => m.mes === ref.mes) - 1]?.mes ?? ref.mes)}`}
        >
          <Cifra valor={(ref.difPctAnterior ?? 0) * 100} formato={(x) => pctSigno(x / 100)} />
        </Stat>
      </Card>
      <p className="sr-only">{`En hora punta usas el ${pct(h.pctPunta)} de tu energía.`}</p>
    </div>
  );
}

export default function ConsumoCuando() {
  const cliente = useCliente();
  const r = useServicio(() => Promise.all([cliente.hogar(), cliente.contexto()]), [cliente]);
  const sub =
    r.estado === 'listo'
      ? `Hogar ${r.datos[0].id} · datos del reto hasta ${mesAnio(r.datos[0].mesReferencia.mes)}`
      : undefined;
  return (
    <Pagina titulo="Consumo" subtitulo={sub}>
      <TabsRutas label="Consumo" items={TABS.consumo} />
      <ConDatos r={r}>{([h, c]) => <Contenido h={h} ritmos={c.ritmos} />}</ConDatos>
    </Pagina>
  );
}
