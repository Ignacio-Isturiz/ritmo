import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { PESOS_ICE } from '../../domain/catalogo';
import { fechaCorta, num, pct } from '../../domain/formato';
import type { Sistema } from '../../domain/types';
import { epmService } from '../../services/epmService';
import { useServicio } from '../../services/useServicio';
import { Card, cx, StatCard, Ticks } from '../../ui';
import { CabezaTarjeta, TabsAnalisis } from './CabeceraAnalisis';
import p from './epm.module.css';

const PASOS = [
  { t: 'ETL y calidad', d: 'Une consumo, facturas, pagos y mora.' },
  { t: 'Variables y NILM', d: 'Permanente, punta, reactiva y pistas.' },
  { t: 'Segmentos', d: 'Nivel de consumo + rasgo NILM.' },
  { t: 'Mora', d: 'Modelo supervisado de pagos.' },
  { t: 'ICE y receta', d: '5 subíndices; hasta 3 productos.' },
  { t: 'Esta app', d: 'Solo describe: horas, meses, recibos.' },
];

/** Justificación de cada peso (resumen de pipeline/scoring.py). */
const PORQUE: Record<string, string> = {
  permanente: 'Mayor energía evitable sin cambiar hábitos; base del plan El Niño.',
  pago: 'La capacidad de pago define el riesgo ante el alza.',
  punta: 'Es lo que pesa en la demanda del sistema; se puede mover.',
  intensidad: 'Más kWh por día es más exposición al precio.',
  reactiva: 'Se cobra como energía y suele venir de motores.',
};

function Contenido({ s }: { s: Sistema }) {
  const limpio = s.duplicados === 0 && s.negativos === 0;
  return (
    <div className={p.datos}>
      <div className={p.datosCifras} data-guia="datos-cifras">
        <StatCard
          icono="consumo"
          label={
            <>
              <span className="solo-pc">Lecturas horarias</span>
              <span className="solo-movil">Lecturas</span>
            </>
          }
          valor={s.lecturas}
          formato={(x) => num(x)}
          nota={
            limpio
              ? 'Sin duplicados ni negativos'
              : `${s.duplicados} duplicados · ${s.negativos} negativos descartados`
          }
        />
        <StatCard
          icono="hogares"
          label="Hogares"
          valor={s.hogares}
          formato={(x) => num(x)}
          nota={`${pct(Math.min(1, s.horasConDato))} de las horas con dato`}
        />
        <StatCard
          icono="plan"
          label="Período"
          valor={s.periodo.meses}
          formato={(x) => num(x)}
          unidad="meses"
          nota={`${fechaCorta(s.periodo.desde)} a ${fechaCorta(s.periodo.hasta)}`}
        />
        <StatCard
          icono="recibo"
          label="Facturas"
          valor={s.facturas.total}
          formato={(x) => num(x)}
          nota={
            <>
              {s.facturas.pagadas} pagadas · {s.facturas.pendientes} por pagar
              <span className="sr-only"> · {s.facturas.canceladas} canceladas</span>
            </>
          }
        />
      </div>

      <Card aria-labelledby="como" className={p.comoCard}>
        <CabezaTarjeta id="como" icono="analisis" titulo="Cómo se construye" />
        <ol className={p.pasosMetodo}>
          {PASOS.map((x, i) => (
            <li key={x.t}>
              <span className={p.pasoMetodoCab}>
                <span className={cx(p.pasoMetodoNum, i % 2 === 1 && p.pasoMetodoNumOscuro)}>{i + 1}</span>
                <span className="strong">{x.t}</span>
              </span>
              <span className="muted solo-pc">{x.d}</span>
            </li>
          ))}
        </ol>
      </Card>

      <div className={cx(p.datosAbajo, 'solo-pc')}>
        <Card aria-labelledby="calidad" className={p.analisisCard}>
          <CabezaTarjeta id="calidad" icono="tabla" titulo="Calidad de los datos" />
          <ul className={p.filasDatos}>
            <li>
              <span className="strong">Horas con dato</span>
              <span className={p.valorVerde}>
                {pct(Math.min(1, s.horasConDato))} en los {s.hogares} hogares
              </span>
              <span className="muted">Ninguna hora faltante en la ventana común.</span>
            </li>
            <li>
              <span className="strong">Lecturas en cero</span>
              <span className="strong">
                {num(s.ceros.total)} · {pct(s.ceros.parte)} son de {s.ceros.hogar}
              </span>
              <span className="muted">
                {s.ceros.hogar} tiene paneles: de día su consumo neto es cero. No es un error.
              </span>
            </li>
            {s.caidas.map((x) => (
              <li key={x.hogar}>
                <span className="strong">Caída de consumo</span>
                <span className="strong">
                  {x.hogar}: {x.dias} días casi en cero
                </span>
                <span className="muted">Menos del 25 % de su mediana. Causa desconocida.</span>
              </li>
            ))}
            <li>
              <span className="strong">Ventana de la nota</span>
              <span className="strong">
                {fechaCorta(s.ventanaNota.desde)} a {fechaCorta(s.ventanaNota.hasta)}
              </span>
              <span className="muted">Común a todos los hogares para compararlos igual.</span>
            </li>
          </ul>
        </Card>
        <Card aria-labelledby="pesos" className={cx(p.analisisCard, p.pesosCard)}>
          <CabezaTarjeta
            id="pesos"
            icono="nota"
            titulo="Por qué estos pesos"
            derecha={<span className="muted">Los {PESOS_ICE.length} subíndices del ICE</span>}
          />
          <ul className={p.filasDatos}>
            {PESOS_ICE.map((x) => (
              <li key={x.clave}>
                <span className="strong">{x.nombre}</span>
                <span className={p.pesoValor}>
                  <Ticks valor={x.peso * 100} max={30} color="var(--green)" label={`Peso ${pct(x.peso)}`} />
                  <strong>{pct(x.peso)}</strong>
                </span>
                <span className="muted">{PORQUE[x.clave]}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}

export default function Datos() {
  const r = useServicio(() => epmService.sistema(), []);
  return (
    <Pagina
      titulo="Análisis"
      subtitulo="Datos usados y cómo se calcula cada resultado"
      accion={<TabsAnalisis pc />}
    >
      <TabsAnalisis />
      <ConDatos r={r}>{(s) => <Contenido s={s} />}</ConDatos>
    </Pagina>
  );
}
