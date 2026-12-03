import { useState } from 'react';
import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { useCliente } from '../../app/RoleProvider';
import { Bars } from '../../charts/Bars';
import { colorCalor, Heatmap } from '../../charts/Heatmap';
import { EJE_24H, Leyenda, LineChart } from '../../charts/LineChart';
import { Lienzo } from '../../charts/Lienzo';
import { TABS } from '../../config/tabs';
import {
  capital,
  DIAS,
  hora,
  mesAnio,
  mesInicial,
  mesNombre,
  num,
  pct,
  pctSigno,
} from '../../domain/formato';
import type { HogarCliente, Sistema } from '../../domain/types';
import {
  frenteAlMesAnterior,
  mesesHastaReferencia,
  momentoMaximo,
  promedioDiaMes,
} from '../../features/hogar/consumo';
import { TarjetaRitmo } from '../../features/hogar/Ritmo';
import { useServicio } from '../../services/useServicio';
import { Card, CardHead, CardTitle, Cifra, cx, Segmented, Stat, TabsRutas } from '../../ui';
import g from '../pages.module.css';
import s from './consumo.module.css';

type Vista = 'dia' | 'semana' | 'meses';

const VISTAS: { valor: Vista; label: string }[] = [
  { valor: 'dia', label: 'Un día' },
  { valor: 'semana', label: 'Tu semana' },
  { valor: 'meses', label: 'Mes a mes' },
];

const PISTA = 'Pasa el cursor (o toca) la gráfica para leer cada punto.';

function comparaSimilares(dif: number, n: number) {
  if (Math.abs(dif) < 0.05) return <>Gastas casi lo mismo que {n} hogares parecidos al tuyo.</>;
  return (
    <>
      Gastas <strong className={dif > 0 ? s.alto : s.bajo}>{pct(Math.abs(dif))}</strong>{' '}
      {dif > 0 ? 'más' : 'menos'} que {n} hogares parecidos al tuyo.
    </>
  );
}

/** Un día típico, hora a hora, frente a hogares similares. */
function VistaDia({ h }: { h: HogarCliente }) {
  const pico = h.perfil24.indexOf(Math.max(...h.perfil24));
  return (
    <>
      <p className={s.lectura}>
        Tu hora de más consumo es <strong>{hora(pico)}</strong>{' '}
        {comparaSimilares(h.similares.difPct, h.similares.n)}
      </p>
      <Leyenda
        items={[
          { texto: 'Tu hogar', color: 'var(--green)' },
          { texto: 'Hogares similares', color: 'var(--gray)', tipo: 'discontinua' },
          { texto: 'Hora punta (6 a 9 p. m.)', color: '#FFE6CC', tipo: 'cuadro' },
        ]}
      />
      <Lienzo>
        {(alto) => (
          <LineChart
            alto={alto}
            eje={EJE_24H}
            banda={{ desde: 18, hasta: 20, color: '#FFE6CC' }}
            series={[
              {
                id: 'sim',
                nombre: 'Hogares similares',
                valores: h.similares.perfil24,
                color: '#5B615C',
                discontinua: true,
                grosor: 2,
              },
              { id: 'tu', nombre: 'Tu hogar', valores: h.perfil24, color: '#007934' },
            ]}
            etiquetaX={hora}
            interpretar={(i) => {
              const d = h.perfil24[i] / (h.similares.perfil24[i] || 1) - 1;
              if (Math.abs(d) < 0.05) return 'A esta hora gastas casi lo mismo que hogares similares.';
              return `A esta hora gastas ${pct(Math.abs(d))} ${d > 0 ? 'más' : 'menos'} que hogares similares.`;
            }}
            descripcion={`Consumo por hora de tu hogar frente a ${h.similares.n} hogares similares. Tu pico es a las ${hora(pico)}.`}
          />
        )}
      </Lienzo>
    </>
  );
}

/** La semana: un cuadro por hora y día. */
function VistaSemana({ h }: { h: HogarCliente }) {
  return (
    <>
      <p className={s.lectura}>
        Cada cuadro es una hora de un día. Tu momento de más consumo: <strong>{momentoMaximo(h)}</strong>.
      </p>
      <div className={s.escala} aria-hidden="true">
        <span>Poco</span>
        {[0, 0.25, 0.5, 0.75, 1].map((t) => (
          <i key={t} style={{ background: colorCalor(t) }} />
        ))}
        <span>Mucho</span>
      </div>
      <Heatmap
        matriz={h.perfilSemana}
        filas={DIAS}
        etiquetaHora={hora}
        descripcion={`Consumo por hora y día de la semana. El máximo: ${momentoMaximo(h)}.`}
      />
    </>
  );
}

/** Los meses hasta el de referencia. */
function VistaMeses({ h }: { h: HogarCliente }) {
  const meses = mesesHastaReferencia(h);
  const prom = meses.reduce((a, m) => a + m.kwh, 0) / (meses.length || 1);
  const alto = meses.reduce((a, m) => (m.kwh > a.kwh ? m : a), meses[0]);
  const ultimo = meses.length - 1;
  return (
    <>
      <p className={s.lectura}>
        En {mesNombre(h.mesReferencia.mes)} usaste <strong>{num(h.mesReferencia.kwh)} kWh</strong>
        {frenteAlMesAnterior(h) ? `, ${frenteAlMesAnterior(h)}` : ''}. Tu mes más alto fue{' '}
        {mesNombre(alto.mes)} ({num(alto.kwh)} kWh).
      </p>
      <Leyenda
        items={[
          { texto: capital(mesNombre(h.mesReferencia.mes)), color: 'var(--lime)', tipo: 'cuadro' },
          { texto: 'Meses anteriores', color: 'var(--bar)', tipo: 'cuadro' },
        ]}
      />
      <Lienzo>
        {(alto) => (
          <Bars
            alto={alto}
            valores={meses.map((m) => m.kwh)}
            etiquetas={meses.map((m) => mesInicial(m.mes))}
            colores={(i) => (i === ultimo ? 'var(--lime)' : 'var(--bar)')}
            rotulo={(i) => (i === ultimo ? num(meses[i].kwh) : null)}
            lectura={(i) => {
              const d = meses[i].kwh / (prom || 1) - 1;
              const lado = d > 0 ? 'por encima' : 'por debajo';
              return {
                titulo: capital(mesAnio(meses[i].mes)),
                filas: [{ nombre: 'Consumo', valor: `${num(meses[i].kwh)} kWh`, color: '#007934' }],
                texto:
                  Math.abs(d) < 0.05
                    ? 'Un mes normal para tu hogar.'
                    : `${pct(Math.abs(d))} ${lado} de tu promedio (${num(prom)} kWh).`,
              };
            }}
            descripcion={`Consumo de ${mesAnio(meses[0].mes)} a ${mesAnio(h.mesReferencia.mes)}: ${meses.map((m) => mesNombre(m.mes) + ' ' + num(m.kwh) + ' kWh').join(', ')}.`}
          />
        )}
      </Lienzo>
    </>
  );
}

function CuandoCard({ h, className }: { h: HogarCliente; className?: string }) {
  const [vista, setVista] = useState<Vista>('dia');
  return (
    <Card className={cx(s.cuando, className)} aria-labelledby="cuando">
      <CardHead>
        <CardTitle id="cuando">Cuándo usas la energía</CardTitle>
        <Segmented label="Ver el consumo por" opciones={VISTAS} valor={vista} onCambio={setVista} />
      </CardHead>
      {vista === 'dia' && <VistaDia h={h} />}
      {vista === 'semana' && <VistaSemana h={h} />}
      {vista === 'meses' && <VistaMeses h={h} />}
      <p className={cx(s.pista, 'solo-pc')}>{PISTA}</p>
    </Card>
  );
}

function Contenido({ h, ritmos }: { h: HogarCliente; ritmos: Sistema['ritmos'] }) {
  const ref = h.mesReferencia;
  const dif = h.similares.difPct;
  return (
    <div className={g.grid}>
      <Card className={cx(g.c3, g.m1, g.mo2)} data-guia="consumo-cifras">
        <Stat
          label={capital(mesAnio(ref.mes))}
          nota={<span className="solo-pc">{frenteAlMesAnterior(h)}</span>}
        >
          <Cifra valor={ref.kwh} formato={(x) => num(x)} unidad="kWh" />
        </Stat>
      </Card>
      <Card className={cx(g.c3, g.m1, g.mo2)}>
        <Stat label="Por día" nota={<span className="solo-pc">Máximo: {momentoMaximo(h)}</span>}>
          <Cifra valor={promedioDiaMes(h)} formato={(x) => num(x, 1)} unidad="kWh" />
        </Stat>
      </Card>
      <Card className={cx(g.c3, g.m1, g.mo2)} data-guia="similares">
        <Stat
          label="Frente a similares"
          nota={<span className="solo-pc">{h.similares.n} hogares anónimos con tu ritmo</span>}
        >
          <Cifra
            valor={dif * 100}
            formato={(x) => pctSigno(x / 100)}
            color={dif > 0 ? 'var(--orange)' : 'var(--green)'}
          />
        </Stat>
      </Card>
      {h.aviso ? (
        <Card tono="durazno" className={cx(g.c3, g.mo4)} aria-label="Aviso">
          <span className="strong" style={{ color: 'var(--orange-ink)' }}>
            Aviso
          </span>
          <h2>{h.aviso.dias} días casi en cero</h2>
          <p className="muted">Tu medidor marcó casi nada esos días. ¿Estuviste fuera?</p>
        </Card>
      ) : (
        <Card className={cx(g.c3, g.m1, g.mo2)}>
          <Stat
            label="En hora punta"
            nota={<span className="solo-pc">De 6 a 9 p. m., la hora más cara</span>}
          >
            <Cifra valor={h.pctPunta * 100} formato={(x) => `${num(x)} %`} color="var(--orange)" />
          </Stat>
        </Card>
      )}

      <CuandoCard h={h} className={cx(g.c8, g.mo1)} />
      <TarjetaRitmo
        ritmo={h.ritmo}
        curvas={ritmos}
        perfil24={h.perfil24}
        vista="cliente"
        className={cx(g.c4, g.mo3)}
      />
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
