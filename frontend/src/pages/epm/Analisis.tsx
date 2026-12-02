import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { Bars } from '../../charts/Bars';
import { Heatmap } from '../../charts/Heatmap';
import { EJE_24H, EJE_24H_CORTO, Leyenda, LineChart } from '../../charts/LineChart';
import { TABS } from '../../config/tabs';
import { SEGMENTOS } from '../../domain/catalogo';
import { capital, DIAS, hora, mesAnio, mesInicial, num } from '../../domain/formato';
import type { Sistema } from '../../domain/types';
import { epmService } from '../../services/epmService';
import { useServicio } from '../../services/useServicio';
import { Card, CardTitle, cx, TabsRutas } from '../../ui';
import g from '../pages.module.css';

function colorMes(m: { mes: string; completo: boolean }, pico: string): string {
  if (m.mes === pico) return 'var(--orange)';
  return m.completo ? 'var(--bar)' : '#B9C7B5';
}

type Mes = Sistema['mesesPromedio'][number];

function lecturaMes(m: Mes, pico: Mes, prom: number): string {
  if (!m.completo) return 'Mes incompleto: el dato no se compara con los demás.';
  if (m.mes === pico.mes) return 'El mes de mayor consumo del periodo.';
  const d = m.kwh / prom - 1;
  if (Math.abs(d) < 0.05) return 'Cerca del promedio de los meses completos.';
  return `${num(Math.abs(d) * 100)} % ${d > 0 ? 'por encima' : 'por debajo'} del promedio de los meses completos.`;
}

function Contenido({ s }: { s: Sistema }) {
  const segs = s.segmentos.filter((x) => x.n > 0);
  const meses = s.mesesPromedio;
  const completos = meses.filter((m) => m.completo);
  const pico = completos.reduce((a, m) => (m.kwh > a.kwh ? m : a), completos[0]);
  const prom = completos.reduce((a, m) => a + m.kwh, 0) / (completos.length || 1);
  const incompletos = meses.filter((m) => !m.completo);
  const h8 = 20;
  return (
    <div className={g.grid}>
      <Card className={cx(g.c7, g.estrechoIgual)} aria-labelledby="curvas">
        <CardTitle id="curvas">
          <span className="solo-pc">Curvas por segmento</span>
          <span className="solo-movil">Consumo por hora de cada segmento</span>
        </CardTitle>
        <div className="solo-pc">
          <Leyenda
            items={segs.map((x) => ({
              texto: `${SEGMENTOS[x.id].nombre} · ${x.n}`,
              color: SEGMENTOS[x.id].color,
            }))}
          />
        </div>
        <LineChart
          alto={190}
          eje={EJE_24H}
          series={segs.map((x) => ({
            id: x.id,
            nombre: SEGMENTOS[x.id].nombre,
            valores: x.perfil24,
            color: SEGMENTOS[x.id].color,
            grosor: 2.5,
          }))}
          etiquetaX={hora}
          descripcion={`Consumo promedio por hora de cada segmento: ${segs.map((x) => SEGMENTOS[x.id].nombre + ', pico a las ' + hora(x.perfil24.indexOf(Math.max(...x.perfil24)))).join('; ')}.`}
        />
        <div className="solo-movil">
          <Leyenda
            items={segs.map((x) => ({ texto: SEGMENTOS[x.id].nombre, color: SEGMENTOS[x.id].color }))}
          />
        </div>
      </Card>
      <Card className={cx(g.c5, g.estrechoIgual, 'solo-pc')} aria-labelledby="semana">
        <CardTitle id="semana">Entre semana y fin de semana</CardTitle>
        <Leyenda
          items={[
            { texto: 'Lunes a viernes', color: '#007934' },
            { texto: 'Sábado y domingo', color: '#D56B00', tipo: 'discontinua' },
          ]}
        />
        <LineChart
          alto={190}
          eje={EJE_24H_CORTO}
          series={[
            {
              id: 'fin',
              nombre: 'Sábado y domingo',
              valores: s.perfilFinde,
              color: '#D56B00',
              discontinua: true,
            },
            { id: 'lab', nombre: 'Lunes a viernes', valores: s.perfilLaborable, color: '#007934' },
          ]}
          etiquetaX={hora}
          descripcion={`Lunes a viernes frente a fin de semana. A las 8 p. m.: ${num(s.perfilLaborable[h8], 2)} frente a ${num(s.perfilFinde[h8], 2)} kWh.`}
        />
      </Card>
      <Card className="solo-movil" aria-labelledby="finde">
        <CardTitle id="finde">Fin de semana</CardTitle>
        <p className="muted">
          {Math.abs(s.perfilFinde[h8] - s.perfilLaborable[h8]) < 0.03
            ? 'La punta es casi igual'
            : 'La punta cambia'}
          : {num(s.perfilFinde[h8], 2)} frente a {num(s.perfilLaborable[h8], 2)} kWh a las 8 p. m.
        </p>
      </Card>
      <Card className={cx(g.c7, g.estrechoIgual, 'solo-pc')} aria-labelledby="calor">
        <CardTitle id="calor">Mapa de calor hora y día</CardTitle>
        <Heatmap
          matriz={s.calor}
          filas={DIAS}
          etiquetaHora={hora}
          descripcion="Consumo promedio por hora y día de la semana de los hogares."
        />
      </Card>
      <Card className={cx(g.c5, g.estrechoIgual, 'solo-pc')} aria-labelledby="mes">
        <CardTitle id="mes">Mes a mes, promedio por hogar</CardTitle>
        <Bars
          alto={150}
          separacion={6}
          valores={meses.map((m) => m.kwh)}
          etiquetas={meses.map((m) => mesInicial(m.mes))}
          colores={(i) => colorMes(meses[i], pico.mes)}
          lectura={(i) => ({
            titulo: capital(mesAnio(meses[i].mes)),
            filas: [
              {
                nombre: 'Promedio por hogar',
                valor: `${num(meses[i].kwh)} kWh`,
                color: colorMes(meses[i], pico.mes),
              },
            ],
            texto: lecturaMes(meses[i], pico, prom),
          })}
          descripcion={`Consumo promedio por hogar, ${meses.map((m) => mesAnio(m.mes) + ' ' + num(m.kwh) + ' kWh').join(', ')}.`}
        />
        <p className="muted">
          Pico en {mesAnio(pico.mes)}: {num(pico.kwh)} kWh.{' '}
          {incompletos.length
            ? `${incompletos.map((m) => capital(mesAnio(m.mes))).join(' y ')} están incompletos.`
            : ''}
        </p>
      </Card>
    </div>
  );
}

export default function Analisis() {
  const r = useServicio(() => epmService.sistema(), []);
  const sub =
    r.estado === 'listo'
      ? `${r.datos.hogares} hogares · datos del reto de ${mesAnio(r.datos.periodo.desde.slice(0, 7))} a ${mesAnio(r.datos.periodo.hasta.slice(0, 7))}`
      : undefined;
  return (
    <Pagina titulo="Análisis" subtitulo={sub}>
      <TabsRutas label="Análisis" items={TABS.analisis} />
      <ConDatos r={r}>{(s) => <Contenido s={s} />}</ConDatos>
    </Pagina>
  );
}
