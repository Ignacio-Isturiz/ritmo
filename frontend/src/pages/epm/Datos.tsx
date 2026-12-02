import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { TABS } from '../../config/tabs';
import { PESOS_ICE } from '../../domain/catalogo';
import { diaMes, fechaCorta, fechaLarga, num, pct } from '../../domain/formato';
import type { Sistema } from '../../domain/types';
import { epmService } from '../../services/epmService';
import { useServicio } from '../../services/useServicio';
import { Card, CardTitle, Cifra, cx, Stat, TabsRutas } from '../../ui';
import g from '../pages.module.css';
import p from './epm.module.css';

const PASOS = (s: Sistema) => [
  { t: 'ETL', d: 'Une consumo, facturas, pagos y mora por hogar.' },
  { t: 'Variables', d: 'Perfil de 24 h, base, % en punta, picos, reactiva, regularidad.' },
  { t: 'Segmentos', d: 'Reglas sobre la forma del perfil (k-means no dio grupos estables).' },
  {
    t: 'Mora',
    d:
      s.moraFuente === 'notebook'
        ? 'Modelo supervisado con historial de pagos.'
        : 'Tasa de mora del historial de pagos.',
  },
  { t: 'ICE', d: '5 subíndices de 0 a 100 con pesos justificados.' },
  { t: 'Portafolio', d: 'Hasta 3 productos, cada uno con su señal.' },
];

const PORQUE: Record<string, string> = {
  punta: 'Es lo que más pesa en El Niño: MW en punta.',
  permanente: 'Ahorro que no cambia hábitos: lo más fácil.',
  similares: 'Compara con hogares de su mismo ritmo.',
  regularidad: 'Hábitos estables se pueden planear.',
  reactiva: 'Cuesta dinero y señala motores con fallas.',
};

function Contenido({ s }: { s: Sistema }) {
  const limpio = s.duplicados === 0 && s.negativos === 0;
  return (
    <div className={g.grid}>
      <Card className={cx(g.c3, g.m1)}>
        <Stat
          label={
            <>
              <span className="solo-pc">Lecturas horarias</span>
              <span className="solo-movil">Lecturas</span>
            </>
          }
          nota={
            <span className="solo-pc">
              {limpio
                ? 'Sin duplicados ni negativos'
                : `${s.duplicados} duplicados · ${s.negativos} negativos descartados`}
            </span>
          }
        >
          <Cifra valor={s.lecturas} formato={(x) => num(x)} />
        </Stat>
      </Card>
      <Card className={cx(g.c3, g.m1)}>
        <Stat
          label="Hogares"
          nota={<span className="solo-pc">{pct(Math.min(1, s.horasConDato))} de horas con dato</span>}
        >
          <Cifra valor={s.hogares} formato={(x) => num(x)} />
        </Stat>
      </Card>
      <Card className={cx(g.c3, g.m1)}>
        <Stat
          label={
            <>
              <span className="solo-pc">Período</span>
              <span className="solo-movil">Meses</span>
            </>
          }
          nota={
            <span className="solo-pc">
              {fechaCorta(s.periodo.desde)} a {fechaCorta(s.periodo.hasta)}
            </span>
          }
        >
          <Cifra
            valor={s.periodo.meses}
            formato={(x) => num(x)}
            unidad={<span className="solo-pc">meses</span>}
          />
        </Stat>
      </Card>
      <Card className={cx(g.c3, g.m1)}>
        <Stat
          label="Facturas"
          nota={
            <span className="solo-pc">{`${s.facturas.pagadas} pagadas · ${s.facturas.pendientes} pendientes · ${s.facturas.canceladas} canceladas`}</span>
          }
        >
          <Cifra valor={s.facturas.total} formato={(x) => num(x)} />
        </Stat>
      </Card>

      <Card className={g.c12} aria-labelledby="como">
        <CardTitle id="como">
          <span className="solo-pc">Cómo se construye</span>
          <span className="sr-only">Cómo se construye</span>
        </CardTitle>
        <ol className={p.metodo} style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {PASOS(s).map((x, i) => (
            <li
              key={x.t}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 2,
                background: 'var(--bg)',
                borderRadius: 12,
                padding: '8px 12px',
              }}
            >
              <span className={g.fila}>
                <span className={cx(g.numPaso, i % 2 === 1 && g.numPasoOscuro)}>{i + 1}</span>
                <span className="strong">{x.t}</span>
              </span>
              <span className="muted solo-pc">{x.d}</span>
            </li>
          ))}
        </ol>
      </Card>

      <Card className={cx(g.c6, 'solo-pc')} aria-labelledby="calidad">
        <CardTitle id="calidad">Calidad de los datos</CardTitle>
        <ul className={p.tablaSimple}>
          <li style={{ gridTemplateColumns: '1fr auto' }}>
            <span className="strong">Horas con dato</span>
            <span className="strong" style={{ color: 'var(--green)' }}>
              {pct(Math.min(1, s.horasConDato))} en los {s.hogares} hogares
            </span>
          </li>
          <li style={{ gridTemplateColumns: '1fr auto' }}>
            <span className="strong">Lecturas en cero</span>
            <span>
              {num(s.ceros.total)} · {pct(s.ceros.parte)} son de {s.ceros.hogar}
            </span>
            <span className="muted" style={{ gridColumn: '1 / -1' }}>
              {s.ceros.hogar} tiene paneles: de día su consumo neto es cero. No es un error.
            </span>
          </li>
          {s.caidas.map((x) => (
            <li key={x.hogar} style={{ gridTemplateColumns: '1fr auto' }}>
              <span className="strong">Caída brusca</span>
              <span>
                {x.hogar} desde el {fechaLarga(x.desde)}
              </span>
              <span className="muted" style={{ gridColumn: '1 / -1' }}>
                Se excluye de la nota desde el {diaMes(x.desde)} hasta que vuelva a la normalidad.
              </span>
            </li>
          ))}
          <li style={{ gridTemplateColumns: '1fr auto' }}>
            <span className="strong">Ventana de la nota</span>
            <span>
              {fechaCorta(s.ventanaNota.desde)} a {fechaCorta(s.ventanaNota.hasta)}
            </span>
          </li>
        </ul>
      </Card>
      <Card className={cx(g.c6, 'solo-pc')} aria-labelledby="pesos">
        <CardTitle id="pesos">Por qué estos pesos</CardTitle>
        <ul className={p.tablaSimple}>
          {PESOS_ICE.map((x) => (
            <li key={x.clave}>
              <span className="strong">{x.nombre}</span>
              <span className="strong" style={{ color: 'var(--green)' }}>
                {pct(x.peso)}
              </span>
              <span className="muted">{PORQUE[x.clave]}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

export default function Datos() {
  const r = useServicio(() => epmService.sistema(), []);
  return (
    <Pagina titulo="Análisis" subtitulo="Datos usados y cómo se calcula cada resultado">
      <TabsRutas label="Análisis" items={TABS.analisis} />
      <ConDatos r={r}>{(s) => <Contenido s={s} />}</ConDatos>
    </Pagina>
  );
}
