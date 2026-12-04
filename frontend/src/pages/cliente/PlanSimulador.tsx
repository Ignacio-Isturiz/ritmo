import { useState } from 'react';
import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { useCliente } from '../../app/RoleProvider';
import { Bars } from '../../charts/Bars';
import { Lienzo } from '../../charts/Lienzo';
import { TABS } from '../../config/tabs';
import { capital, mesAnio, num, pct, pesos } from '../../domain/formato';
import { ATAJOS_CUMPLIMIENTO, entradaDelHogar, simularCliente } from '../../domain/simuladorCliente';
import type { HogarCliente } from '../../domain/types';
import s from '../../features/plan/plan.module.css';
import { useServicio } from '../../services/useServicio';
import { Aviso, Card, Cifra, cx, IconTile, Segmented, Slider, TabsRutas } from '../../ui';
import g from '../pages.module.css';

function Contenido({ h }: { h: HogarCliente }) {
  const [c, setC] = useState(0.6);
  const ref = h.mesReferencia;
  const r = simularCliente(entradaDelHogar(h), c);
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
    {
      nombre: 'Alza por El Niño (+15 %)',
      igual: pesos(r.sigoIgual.alza),
      plan: pesos(r.conPlan.alza),
      corto: 'Alza',
    },
    {
      nombre: 'Consumo en hora punta',
      igual: `${num(r.sigoIgual.punta, 1)} kWh`,
      plan: `${num(r.conPlan.punta, 1)} kWh`,
      corto: 'En punta',
    },
  ];
  return (
    <div className={cx(g.grid, g.alto, g.filaFlexible)}>
      <Card className={cx(g.c5, s.simIzq)} data-guia="cumplimiento">
        <div className={s.simCabeza}>
          <IconTile name="simulador" />
          <div className={g.texto2}>
            <h2 className="t-24">
              <span className="solo-pc">¿Cuánto del plan cumplirías?</span>
              <span className="solo-movil">Cumplo el plan al</span>
            </h2>
            <p className="muted solo-pc">Mueve la barra o elige un valor. Compara con seguir igual.</p>
          </div>
        </div>
        <div className={s.simControles}>
          <Cifra valor={c * 100} formato={(x) => num(x)} unidad="%" grandeEnMovil />
          <Slider
            valor={Math.round(c * 100)}
            min={0}
            max={100}
            paso={5}
            onCambio={(v) => setC(v / 100)}
            label="Cuánto del plan cumplirías"
            texto={`${pctTxt} del plan`}
          />
          <div className={s.atajos}>
            <Segmented
              label="Atajos de cumplimiento"
              opciones={ATAJOS_CUMPLIMIENTO.map((v) => ({ valor: v, label: pct(v) }))}
              valor={c}
              onCambio={setC}
            />
          </div>
        </div>
        <div className={cx(s.ahorraBox, 'solo-pc')} aria-live="polite">
          <span className="muted">Ahorras al mes</span>
          <div className={s.ahorraCifras}>
            <Cifra valor={r.ahorroKwh} formato={(x) => num(x, 1)} unidad="kWh" color="var(--green)" />
            <Cifra
              valor={r.ahorroPesos}
              formato={(x) => num(x)}
              prefijo={
                <span className={s.signoPeso} aria-hidden="true">
                  $
                </span>
              }
              color="var(--green)"
            />
            <span className="sr-only">{pesos(r.ahorroPesos)} al mes</span>
          </div>
        </div>
      </Card>

      <Card className={cx(g.c7, s.simDer)} aria-label="Comparación" data-guia="comparacion">
        <div className={s.comparar} role="table" aria-label={`Si sigo igual frente a si cumplo el ${pctTxt}`}>
          <div role="row" style={{ display: 'contents' }}>
            <span role="columnheader" className="sr-only">
              Dato
            </span>
            <span role="columnheader" className={cx(s.cab, s.cabIgual)} style={{ gridColumn: 2 }}>
              Si sigo igual
            </span>
            <span role="columnheader" className={cx(s.cab, s.cabPlan)} aria-live="polite">
              {/* En celular la columna es angosta: «Al 60 %» cabe sin cortarse */}
              <span className="solo-movil">Al</span>
              <span className="solo-pc">Si cumplo</span> {pctTxt.replace(' ', ' ')}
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
        <div className={cx(s.simBarras, 'solo-pc')}>
          <Lienzo min={110}>
            {(alto) => (
              <Bars
                alto={alto}
                valores={r.acumulado.map((v) => Math.max(v, 1))}
                etiquetas={r.acumulado.map((_, i) => `Mes ${i + 1}`)}
                colores={() => 'var(--lime)'}
                descripcion={`Ahorro acumulado: ${r.acumulado.map((v, i) => 'mes ' + (i + 1) + ' ' + pesos(v)).join(', ')}.`}
              />
            )}
          </Lienzo>
        </div>
      </Card>
      <div className={cx(g.c12, s.simAviso)}>
        <Aviso chip="Estimación, no promesa">
          <span className="solo-pc">
            {capital(mesAnio(ref.mes))} ({num(ref.kwh)} kWh) como punto de partida · tarifa {pesos(h.tarifa)}
            /kWh · plan completo = {num(h.ahorro.kwhMes, 1)} kWh/mes · alza por El Niño del análisis del
            equipo.
          </span>
          <span className="solo-movil">
            Parte de {mesAnio(ref.mes)} ({num(ref.kwh)} kWh) y de tu tarifa: {pesos(h.tarifa)}/kWh.
          </span>
        </Aviso>
      </div>
    </div>
  );
}
export default function PlanSimulador() {
  const cliente = useCliente();
  const r = useServicio(() => cliente.hogar(), [cliente]);
  return (
    <Pagina
      titulo="Mi plan"
      subtitulo="Compara seguir igual con cumplir tu plan"
      accion={
        <div className="solo-pc">
          <TabsRutas label="Mi plan" items={TABS.plan} />
        </div>
      }
    >
      <div className="solo-movil">
        <TabsRutas label="Mi plan" items={TABS.plan} />
      </div>
      <ConDatos r={r}>{(h) => <Contenido h={h} />}</ConDatos>
    </Pagina>
  );
}
