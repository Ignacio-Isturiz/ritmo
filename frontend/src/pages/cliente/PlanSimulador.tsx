import { useState } from 'react';
import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { useCliente } from '../../app/RoleProvider';
import { Bars } from '../../charts/Bars';
import { TABS } from '../../config/tabs';
import { mesAnio, num, pct, pesos } from '../../domain/formato';
import { ATAJOS_CUMPLIMIENTO, simularCliente } from '../../domain/simuladorCliente';
import type { HogarCliente } from '../../domain/types';
import s from '../../features/plan/plan.module.css';
import { useServicio } from '../../services/useServicio';
import { Aviso, Card, CardTitle, Cifra, cx, Segmented, Slider, TabsRutas } from '../../ui';
import g from '../pages.module.css';

function Contenido({ h }: { h: HogarCliente }) {
  const [c, setC] = useState(0.6);
  const ref = h.mesReferencia;
  const r = simularCliente(
    {
      consumoMes: ref.kwh,
      tarifa: h.tarifa,
      ahorroPlanKwh: h.ahorro.kwhMes,
      iceActual: h.ice,
      iceConPlan: h.iceConPlan,
      puntaMes: ref.kwhPunta,
      puntaAhorroKwh: h.ahorro.kwhPuntaMes,
    },
    c,
  );
  const pctTxt = pct(c);
  const filas = [
    {
      nombre: 'Consumo al mes',
      igual: `${num(r.sigoIgual.consumo)} kWh`,
      plan: `${num(r.conPlan.consumo)} kWh`,
      corto: 'Consumo',
    },
    {
      nombre: 'Pago estimado al mes',
      igual: pesos(r.sigoIgual.pago),
      plan: pesos(r.conPlan.pago),
      corto: 'Pago',
    },
    { nombre: 'Tu nota ICE', igual: num(r.sigoIgual.nota), plan: num(r.conPlan.nota), corto: 'Nota' },
    {
      nombre: 'Consumo en hora punta',
      igual: `${num(r.sigoIgual.punta, 1)} kWh`,
      plan: `${num(r.conPlan.punta, 1)} kWh`,
      corto: 'En punta',
    },
  ];
  return (
    <>
      <div className={g.grid}>
        <Card className={cx(g.c4, s.simIzq)}>
          <CardTitle>
            <span className="solo-pc">¿Cuánto del plan cumplirías?</span>
            <span className="solo-movil">Cumplo el plan al</span>
          </CardTitle>
          <p className="muted solo-pc">Mueve la barra o elige un valor. Compara con seguir igual.</p>
          <Cifra valor={c * 100} formato={(x) => `${num(x)} %`} grandeEnMovil mediana={false} />
          <Slider
            valor={Math.round(c * 100)}
            min={0}
            max={100}
            paso={5}
            onCambio={(v) => setC(v / 100)}
            label="Cuánto del plan cumplirías"
            texto={`${pctTxt} del plan`}
          />
          <Segmented
            label="Atajos de cumplimiento"
            opciones={ATAJOS_CUMPLIMIENTO.map((v) => ({ valor: v, label: pct(v) }))}
            valor={c}
            onCambio={setC}
          />
          <div className={cx(s.ahorraBox, 'solo-pc')} aria-live="polite">
            <span className="muted">Ahorras al mes</span>
            <span className="t-24">
              {num(r.ahorroKwh)} kWh · {pesos(r.ahorroPesos)}
            </span>
          </div>
        </Card>

        <Card className={g.c8} aria-label="Comparación">
          <div
            className={s.comparar}
            role="table"
            aria-label={`Si sigo igual frente a si cumplo el ${pctTxt}`}
          >
            <div role="row" style={{ display: 'contents' }}>
              <span role="columnheader" className="sr-only">
                Dato
              </span>
              <span role="columnheader" className={cx(s.cab, s.cabIgual)} style={{ gridColumn: 2 }}>
                Si sigo igual
              </span>
              <span role="columnheader" className={cx(s.cab, s.cabPlan)} aria-live="polite">
                Si cumplo el {pctTxt}
              </span>
            </div>
            {filas.map((f) => (
              <div role="row" key={f.nombre} style={{ display: 'contents' }}>
                <span role="rowheader" className="strong">
                  <span className="solo-pc">{f.nombre}</span>
                  <span className="solo-movil">{f.corto}</span>
                </span>
                <span role="cell" className={s.valorSim}>
                  {f.igual}
                </span>
                <span role="cell" className={cx(s.valorSim, s.valorPlan)}>
                  {f.plan}
                </span>
              </div>
            ))}
          </div>
          <div className={g.entre}>
            <span className="strong">
              <span className="solo-pc">Ahorro acumulado en 6 meses</span>
              <span className="solo-movil">En 6 meses ahorrarías</span>
            </span>
            <span className="t-24" style={{ color: 'var(--green)' }}>
              {pesos(r.acumulado[5])}
            </span>
          </div>
          <div className="solo-pc">
            <Bars
              alto={110}
              valores={r.acumulado.map((v) => Math.max(v, 1))}
              etiquetas={r.acumulado.map((_, i) => `Mes ${i + 1}`)}
              colores={() => 'var(--lime)'}
              descripcion={`Ahorro acumulado: ${r.acumulado.map((v, i) => `mes ${i + 1} ${pesos(v)}`).join(', ')}.`}
            />
          </div>
        </Card>
      </div>
      <Aviso chip="Estimación, no promesa">
        <span className="solo-pc">
          Supuestos: {mesAnio(ref.mes)} ({num(ref.kwh)} kWh) como punto de partida · tarifa {pesos(h.tarifa)}
          /kWh · plan completo = {num(h.ahorro.kwhMes)} kWh/mes · la nota sube hasta {h.iceConPlan} al bajar
          el consumo en punta y el permanente.
        </span>
      </Aviso>
    </>
  );
}

export default function PlanSimulador() {
  const cliente = useCliente();
  const r = useServicio(() => cliente.hogar(), [cliente]);
  return (
    <Pagina titulo="Mi plan" subtitulo="Compara seguir igual con cumplir tu plan">
      <TabsRutas label="Mi plan" items={TABS.plan} />
      <ConDatos r={r}>{(h) => <Contenido h={h} />}</ConDatos>
    </Pagina>
  );
}
