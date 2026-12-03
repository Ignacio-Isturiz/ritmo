import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { TABS } from '../../config/tabs';
import { PESOS_ICE } from '../../domain/catalogo';
import { fechaCorta, num, pct } from '../../domain/formato';
import type { Sistema } from '../../domain/types';
import { epmService } from '../../services/epmService';
import { useServicio } from '../../services/useServicio';
import { Card, CardTitle, Cifra, cx, Stat, TabsRutas } from '../../ui';
import g from '../pages.module.css';
import p from './epm.module.css';

const PASOS = [
  { t: 'ETL y calidad', d: 'Une consumo, facturas, pagos y mora.' },
  { t: 'Variables y NILM', d: 'Permanente, punta, reactiva y pistas.' },
  { t: 'Segmentos', d: 'Nivel de consumo + rasgo NILM.' },
  { t: 'Mora', d: 'Modelo supervisado de pagos.' },
  { t: 'ICE y receta', d: '5 subíndices; hasta 3 productos.' },
  { t: 'Esta app', d: 'Solo lo descriptivo: horas, meses, recibos.' },
];

/** Justificación de los pesos, tomada de pipeline/scoring.py. */
const PORQUE: Record<string, string> = {
  permanente: 'Mayor energía evitable sin cambiar hábitos y base del plan El Niño.',
  pago: 'La capacidad de pago define el riesgo ante el alza; el modelo es limitado, por eso no domina.',
  punta: 'Es lo que pesa en la demanda del sistema (MW); se puede mover sin ahorrar.',
  intensidad:
    'Más kWh/día es más exposición al precio, pero sin saber cuántas personas viven no es solo conducta.',
  reactiva: 'Se cobra como reactiva en exceso, pero mueve poca energía.',
};

function Contenido({ s }: { s: Sistema }) {
  const limpio = s.duplicados === 0 && s.negativos === 0;
  return (
    <div className={cx(g.grid, g.alto, p.filasDatos)}>
      <Card className={cx(g.c3, g.m1)} data-guia="datos-cifras">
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
          {PASOS.map((x, i) => (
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

      <Card className={cx(g.c6, 'solo-pc', p.tarjetaScroll)} aria-labelledby="calidad">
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
              <span className="strong">Caída de consumo</span>
              <span>
                {x.hogar}: {x.dias} días casi en cero
              </span>
              <span className="muted" style={{ gridColumn: '1 / -1' }}>
                Pista «caída de consumo» del notebook: menos del 25 % de su mediana. Causa desconocida.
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
      <Card className={cx(g.c6, 'solo-pc', p.tarjetaScroll)} aria-labelledby="pesos">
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
