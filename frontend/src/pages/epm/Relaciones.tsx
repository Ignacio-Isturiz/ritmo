import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { CorrelationMatrix } from '../../charts/CorrelationMatrix';
import { Lienzo } from '../../charts/Lienzo';
import { Leyenda } from '../../charts/LineChart';
import { Scatter } from '../../charts/Scatter';
import { num, pct } from '../../domain/formato';
import type { HogarDatos, Sistema } from '../../domain/types';
import { epmService } from '../../services/epmService';
import { useServicio } from '../../services/useServicio';
import { Card, cx } from '../../ui';
import { CabezaTarjeta, TabsAnalisis } from './CabeceraAnalisis';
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
  const porProb = [...hogares].sort((a, b) => b.mora.prob - a.mora.prob);
  const masProb = porProb[0];
  const masIce = [...hogares].sort((a, b) => b.ice - a.ice)[0];
  // El que más facturas con mora tiene y las dos probabilidades más altas
  const marcadosRm = new Set([masMora.id, porProb[0].id, porProb[1].id]);
  const marcadosCi = new Set([masConsumo.id, menosConsumo.id, masIce.id]);
  return (
    <div className={p.relaciones}>
      <Card className={cx(p.analisisCard, 'solo-pc')} aria-labelledby="corr">
        <CabezaTarjeta id="corr" icono="analisis" titulo="Correlaciones entre variables" />
        <Leyenda
          items={[
            { texto: 'Verde: suben juntas', color: 'var(--green)', tipo: 'punto' },
            { texto: 'Naranja: una sube y la otra baja', color: 'var(--orange)', tipo: 'punto' },
          ]}
        />
        <CorrelationMatrix variables={v} matriz={m} formato={r2} llenar />
        <p className="muted">
          Con {hogares.length} hogares, un solo hogar puede mover mucho una correlación: sirven para ver
          tendencias, no causas.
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
      <Card className={cx(p.analisisCard, 'solo-pc')} aria-labelledby="rm">
        <CabezaTarjeta id="rm" icono="alerta" titulo="Reactiva y probabilidad de mora" />
        <Lienzo min={140} resta={0}>
          {(alto) => (
            <Scatter
              alto={alto}
              ejeX="Reactiva por kWh"
              ejeY="Probabilidad de mora"
              rotuloY="Mora"
              puntos={hogares.map((h) => ({
                id: h.id,
                x: h.reactivaPorKwh ?? 0,
                y: h.mora.prob,
                color: marcadosRm.has(h.id) ? '#D56B00' : '#3E6E53',
                etiqueta: marcadosRm.has(h.id) ? h.id : undefined,
              }))}
              formatoX={(x) => num(x, 2)}
              formatoY={(x) => pct(x)}
              interpretar={(pt) => {
                if (pt.id === masMora.id)
                  return `El hogar que más pesa en esta correlación: ${masMora.mora.facturasConMora} de ${masMora.mora.facturasEtiquetadas} facturas con mora.`;
                if (pt.id === masProb.id) return 'La probabilidad de mora más alta de los hogares.';
                if (pt.id === porProb[1].id) return 'La segunda probabilidad de mora más alta.';
                const lado = pt.y >= s.mora.umbral ? 'sobre' : 'bajo';
                const cuanta = pt.x >= medReactiva ? 'más' : 'menos';
                return `Probabilidad de mora ${lado} el umbral del modelo, con ${cuanta} reactiva que la mitad de los hogares.`;
              }}
              descripcion={`Reactiva por kWh frente a probabilidad de mora. Correlación ${r2(c('Reactiva', 'Mora'))}.`}
            />
          )}
        </Lienzo>
      </Card>
      <Card className={p.analisisCard} aria-labelledby="ci">
        <CabezaTarjeta id="ci" icono="nota" titulo="Consumo e ICE" />
        <Lienzo min={180} resta={0}>
          {(alto) => (
            <Scatter
              alto={alto}
              ejeX="kWh por día"
              ejeY="ICE"
              rotuloY="ICE"
              puntos={hogares.map((h) => ({
                id: h.id,
                x: h.kwhDia,
                y: h.ice,
                color: marcadosCi.has(h.id) ? '#D56B00' : '#3E6E53',
                etiqueta: marcadosCi.has(h.id) ? h.id : undefined,
              }))}
              formatoX={(x) => `${num(x, 1)} kWh`}
              formatoY={(x) => num(x, 1)}
              interpretar={(pt) => {
                if (pt.id === masConsumo.id) return 'El hogar que más consume por día.';
                if (pt.id === menosConsumo.id) return 'El hogar que menos consume por día.';
                if (pt.id === masIce.id) return 'El ICE más alto de los hogares.';
                return `Consume ${pt.x >= medKwh ? 'más' : 'menos'} que la mitad de los hogares y su ICE ${pt.y >= 60 ? 'está en 60 o más' : 'está por debajo de 60'}.`;
              }}
              descripcion={`kWh por día frente al ICE de cada hogar. Correlación ${r2(c('Consumo', 'ICE'))}.`}
            />
          )}
        </Lienzo>
      </Card>
    </div>
  );
}

export default function Relaciones() {
  const r = useServicio(() => Promise.all([epmService.hogares(), epmService.sistema()]), []);
  return (
    <Pagina titulo="Análisis" subtitulo="Qué variables se mueven juntas" accion={<TabsAnalisis pc />}>
      <TabsAnalisis />
      <ConDatos r={r}>{([hs, s]) => <Contenido hogares={hs} s={s} />}</ConDatos>
    </Pagina>
  );
}
