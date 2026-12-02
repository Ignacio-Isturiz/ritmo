import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { CorrelationMatrix } from '../../charts/CorrelationMatrix';
import { Scatter } from '../../charts/Scatter';
import { TABS } from '../../config/tabs';
import { num, pct } from '../../domain/formato';
import type { HogarDatos, Sistema } from '../../domain/types';
import { epmService } from '../../services/epmService';
import { useServicio } from '../../services/useServicio';
import { Card, CardTitle, cx, TabsRutas } from '../../ui';
import g from '../pages.module.css';
import p from './epm.module.css';

const r2 = (x: number) => num(x, 2);

function Contenido({ hogares, s }: { hogares: HogarDatos[]; s: Sistema }) {
  const v = s.correlaciones.variables;
  const m = s.correlaciones.matriz;
  const c = (a: string, b: string) => m[v.indexOf(a)][v.indexOf(b)];
  const masMora = [...hogares].sort((a, b) => b.mora.facturasConMora - a.mora.facturasConMora)[0];
  const masConsumo = [...hogares].sort((a, b) => b.kwhDia - a.kwhDia)[0];
  const menosConsumo = [...hogares].sort((a, b) => a.kwhDia - b.kwhDia)[0];
  const mediana = (xs: number[]) => {
    const o = [...xs].sort((a, b) => a - b);
    return o.length % 2 ? o[(o.length - 1) / 2] : (o[o.length / 2 - 1] + o[o.length / 2]) / 2;
  };
  const medReactiva = mediana(hogares.map((h) => h.reactivaPorKwh ?? 0));
  const medKwh = mediana(hogares.map((h) => h.kwhDia));
  const relaciones = [
    {
      t: 'Reactiva y mora',
      v: c('Reactiva', 'Mora'),
      d: `${masMora.id} pesa mucho: ${masMora.inyecta ? 'tiene paneles y ' : ''}${masMora.mora.facturasConMora} de ${masMora.mora.facturasEtiquetadas} facturas con mora.`,
    },
    {
      t: 'Consumo y permanente',
      v: c('Consumo', 'Permanente'),
      d: 'Relación entre cuánto consume un hogar y qué parte de ese consumo es permanente.',
    },
    {
      t: 'Consumo e ICE',
      v: c('Consumo', 'ICE'),
      d: c('Consumo', 'ICE') < 0 ? 'A más consumo, menor nota.' : 'El consumo y la nota no van en contra.',
    },
  ];
  return (
    <div className={g.grid}>
      <Card className={cx(g.c7, 'solo-pc')} aria-labelledby="corr">
        <CardTitle id="corr">Correlaciones entre variables</CardTitle>
        <CorrelationMatrix variables={v} matriz={m} formato={r2} />
        <p className="muted">
          Verde: suben juntas. Naranja: una sube y la otra baja. Con {hogares.length} hogares, un solo hogar
          puede mover mucho una correlación.
        </p>
      </Card>
      {relaciones.map((x) => (
        <Card key={x.t} className="solo-movil">
          <div className={p.relacion}>
            <span className="strong">{x.t}</span>
            <span className="t-24" style={{ color: x.v < 0 ? 'var(--orange)' : 'var(--green)' }}>
              {r2(x.v)}
            </span>
          </div>
          <p className="muted">{x.d}</p>
        </Card>
      ))}
      <div className={cx(g.c5, g.pila)}>
        <Card className="solo-pc" aria-labelledby="rm">
          <CardTitle id="rm">Reactiva y probabilidad de mora</CardTitle>
          <Scatter
            alto={170}
            ejeX="Reactiva por kWh"
            ejeY="Probabilidad de mora"
            puntos={hogares.map((h) => ({
              id: h.id,
              x: h.reactivaPorKwh ?? 0,
              y: h.mora.prob,
              color: h.id === masMora.id ? '#D56B00' : '#3E6E53',
              etiqueta: h.id === masMora.id ? h.id : undefined,
            }))}
            formatoX={(x) => num(x, 2)}
            formatoY={(x) => pct(x)}
            interpretar={(pt) => {
              if (pt.id === masMora.id)
                return `El hogar que más pesa en esta correlación: ${masMora.mora.facturasConMora} de ${masMora.mora.facturasEtiquetadas} facturas con mora.`;
              const lado = pt.y >= s.mora.umbral ? 'sobre' : 'bajo';
              const cuanta = pt.x >= medReactiva ? 'más' : 'menos';
              return `Probabilidad de mora ${lado} el umbral del modelo, con ${cuanta} reactiva que la mitad de los hogares.`;
            }}
            descripcion={`Reactiva por kWh frente a probabilidad de mora. Correlación ${r2(c('Reactiva', 'Mora'))}.`}
          />
        </Card>
        <Card aria-labelledby="ci">
          <CardTitle id="ci">
            <span className="solo-pc">Consumo e ICE</span>
            <span className="sr-only">Consumo e ICE</span>
          </CardTitle>
          <Scatter
            alto={190}
            ejeX="kWh por día"
            ejeY="ICE"
            puntos={hogares.map((h) => ({
              id: h.id,
              x: h.kwhDia,
              y: h.ice,
              color: h.id === masConsumo.id || h.id === menosConsumo.id ? '#D56B00' : '#3E6E53',
              etiqueta: h.id === masConsumo.id || h.id === menosConsumo.id ? h.id : undefined,
            }))}
            formatoX={(x) => `${num(x, 1)} kWh`}
            formatoY={(x) => num(x, 1)}
            interpretar={(pt) => {
              if (pt.id === masConsumo.id) return 'El hogar que más consume por día.';
              if (pt.id === menosConsumo.id) return 'El hogar que menos consume por día.';
              return `Consume ${pt.x >= medKwh ? 'más' : 'menos'} que la mitad de los hogares y su ICE ${pt.y >= 60 ? 'está en 60 o más' : 'está por debajo de 60'}.`;
            }}
            descripcion={`kWh por día frente al ICE de cada hogar. Correlación ${r2(c('Consumo', 'ICE'))}.`}
          />
        </Card>
      </div>
    </div>
  );
}

export default function Relaciones() {
  const r = useServicio(() => Promise.all([epmService.hogares(), epmService.sistema()]), []);
  return (
    <Pagina titulo="Análisis" subtitulo="Qué variables se mueven juntas">
      <TabsRutas label="Análisis" items={TABS.analisis} />
      <ConDatos r={r}>{([hs, s]) => <Contenido hogares={hs} s={s} />}</ConDatos>
    </Pagina>
  );
}
