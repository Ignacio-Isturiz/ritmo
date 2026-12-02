import { useState, type ReactNode } from 'react';
import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { TABS } from '../../config/tabs';
import { num, pct } from '../../domain/formato';
import {
  ENTRADA_NINO_INICIAL,
  ESCALAS,
  simularNino,
  type EntradaNino,
  type HogarNino,
  type ModeloNino,
} from '../../domain/simuladorNino';
import type { Sistema } from '../../domain/types';
import { energia, potencia } from '../../features/nino/nino';
import { epmService } from '../../services/epmService';
import { useServicio } from '../../services/useServicio';
import { Aviso, Card, CardTitle, cx, Segmented, Slider, Stat, TabsRutas, Ticks } from '../../ui';
import g from '../pages.module.css';
import p from './epm.module.css';

function Control({
  label,
  valor,
  texto,
  children,
}: {
  label: string;
  valor: string;
  texto?: string;
  children: ReactNode;
}) {
  return (
    <div className={p.control}>
      <div className={p.controlCab}>
        <span>{label}</span>
        <span className="t-24" aria-hidden="true">
          {valor}
        </span>
      </div>
      {children}
      {texto && <span className="sr-only">{texto}</span>}
    </div>
  );
}

function veredictoDe(e: EntradaNino, r: ReturnType<typeof simularNino>): string {
  if (r.cumple) return `Con ${pct(e.participacion)} de participación cumples la meta de ${num(e.metaMW)} MW.`;
  if (r.alcanzable)
    return `Con ${pct(e.participacion)} no llegas a ${num(e.metaMW)} MW: necesitas ${pct(r.participacionNecesaria)} de participación.`;
  return `Con ${num(e.escala)} hogares no se llega a ${num(e.metaMW)} MW ni con el 100 % de participación.`;
}

interface Props {
  hogares: HogarNino[];
  modelo: ModeloNino;
  sistema: Sistema;
}

function Contenido({ hogares, modelo, sistema }: Props) {
  const [e, setE] = useState<EntradaNino>(ENTRADA_NINO_INICIAL);
  const set = (k: keyof EntradaNino) => (v: number) => setE((x) => ({ ...x, [k]: v }));
  const r = simularNino(hogares, modelo, e);
  const n = sistema.nino;
  const mw = potencia(r.mw);
  const gwh = energia(r.gwhAnio);
  const veredicto = veredictoDe(e, r);
  return (
    <>
      <Card className="solo-pc">
        <div className={g.paso}>
          <span className={cx(g.numPaso, g.numPasoOscuro)}>?</span>
          <span className={g.texto2}>
            <span className="strong">¿Para qué sirve?</span>
            <span className="muted">
              Para decidir cuántos hogares hay que sumar a los planes para cumplir una meta de reducción en
              hora punta durante El Niño, y ver cuántos clientes quedarían en riesgo si sube la tarifa.
            </span>
          </span>
        </div>
      </Card>
      <div className={g.grid}>
        <Card className={g.c4} aria-labelledby="supuestos">
          <CardTitle id="supuestos">
            <span className="solo-pc">Tus supuestos</span>
            <span className="sr-only">Supuestos</span>
          </CardTitle>
          <Control label="Meta en hora punta" valor={`${num(e.metaMW)} MW`}>
            <Slider
              valor={e.metaMW}
              min={1}
              max={40}
              onCambio={set('metaMW')}
              label="Meta en hora punta"
              texto={`${e.metaMW} MW`}
            />
          </Control>
          <Control label="Participación de hogares" valor={pct(e.participacion)}>
            <Slider
              valor={Math.round(e.participacion * 100)}
              min={0}
              max={100}
              paso={5}
              onCambio={(v) => set('participacion')(v / 100)}
              label="Participación de hogares"
              texto={pct(e.participacion)}
            />
          </Control>
          <Control label="Alza de tarifa" valor={`+${pct(e.alza)}`}>
            <Slider
              valor={Math.round(e.alza * 100)}
              min={0}
              max={30}
              onCambio={(v) => set('alza')(v / 100)}
              label="Alza de tarifa"
              texto={`más ${pct(e.alza)}`}
            />
          </Control>
          <div className={g.pila} style={{ gap: 8 }}>
            <span className="strong">Hogares</span>
            <Segmented
              label="Cantidad de hogares"
              opciones={ESCALAS.map((v) => ({ valor: v, label: num(v) }))}
              valor={e.escala}
              onCambio={set('escala')}
            />
          </div>
        </Card>
        <Card className={g.c8} aria-labelledby="resultado">
          <CardTitle id="resultado">
            <span className="solo-pc">Resultado</span>
            <span className="sr-only">Resultado</span>
          </CardTitle>
          <p className={cx(p.veredicto, !r.cumple && p.veredictoNo)} role="status" aria-live="polite">
            {veredicto}
          </p>
          <div className={cx(g.pila, 'solo-pc')} style={{ gap: 8 }}>
            <div className={g.entre}>
              <span className="strong">Avance hacia la meta</span>
              <span className="muted">
                Participación necesaria: {r.alcanzable ? pct(r.participacionNecesaria) : 'más de 100 %'}
              </span>
            </div>
            <Ticks
              valor={r.avance * 100}
              total={40}
              color="var(--green)"
              label={`Avance: ${pct(r.avance)}`}
            />
          </div>
          <div className={g.grid}>
            <Card tono="oscura" className={cx(g.c6, g.m1)}>
              <Stat
                label={
                  <>
                    <span className="solo-pc">Menos en hora punta</span>
                    <span className="solo-movil">En punta</span>
                  </>
                }
              >
                <span className="t-24" style={{ color: 'var(--lime)' }}>
                  {mw.formato(mw.valor)} {mw.unidad}
                </span>
              </Stat>
            </Card>
            <Card className={cx(g.c6, g.m1)} style={{ background: 'var(--bg)' }}>
              <Stat
                label={
                  <>
                    <span className="solo-pc">Energía ahorrada al año</span>
                    <span className="solo-movil">Ahorro</span>
                  </>
                }
              >
                <span className="t-24">
                  {gwh.formato(gwh.valor)} {gwh.unidad}
                </span>
              </Stat>
            </Card>
          </div>
          <div className={g.pila} style={{ gap: 10 }}>
            <span className="strong">Clientes en riesgo por el alza</span>
            <div className={p.barraRiesgo}>
              <span>Sin plan</span>
              <Ticks
                valor={r.riesgoSin * 100}
                total={30}
                color="var(--orange)"
                label={`Sin plan: ${pct(r.riesgoSin)}`}
              />
              <span className="t-24" style={{ color: 'var(--orange)' }}>
                {pct(r.riesgoSin)}
              </span>
            </div>
            <div className={p.barraRiesgo}>
              <span>Con plan</span>
              <Ticks
                valor={r.riesgoCon * 100}
                total={30}
                color="var(--green)"
                label={`Con plan: ${pct(r.riesgoCon)}`}
              />
              <span className="t-24" style={{ color: 'var(--green)' }}>
                {pct(r.riesgoCon)}
              </span>
            </div>
          </div>
        </Card>
      </div>
      <Aviso chip="Estimación, no promesa">
        Del escenario medio del notebook: cada hogar que participa evita {num(modelo.kwPorHogar * 1000, 1)} W
        en punta y ahorra {num(modelo.kwhAnioPorHogar, 1)} kWh al año ({pct(n.conducta)} del consumo no
        permanente, Eficiencia quita {pct(n.reduccionPermanente)} de la carga permanente y se mueve{' '}
        {pct(n.desplazamiento)} de la punta a la madrugada) · más hogares = extrapolación lineal · en riesgo
        por alza: la factura supera la mayor que el hogar ya pagó a tiempo.
      </Aviso>
    </>
  );
}

export default function NinoSimulador() {
  const r = useServicio(() => epmService.datosNino(), []);
  return (
    <Pagina
      titulo="Impacto ante El Niño"
      tituloMovil="El Niño"
      subtitulo="Simulador para decidir metas y participación"
    >
      <TabsRutas label="El Niño" items={TABS.nino} />
      <ConDatos r={r}>
        {(d) => <Contenido hogares={d.hogares} modelo={d.modelo} sistema={d.sistema} />}
      </ConDatos>
    </Pagina>
  );
}
