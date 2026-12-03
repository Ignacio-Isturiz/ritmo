import { useState } from 'react';
import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { num } from '../../domain/formato';
import { prioridades } from '../../domain/prioridad';
import type { HogarDatos, Sistema } from '../../domain/types';
import { Segmento } from '../../features/ice/Segmento';
import { valorSub } from '../../features/ice/textos';
import {
  documentoFichas,
  documentoNino,
  exportarPrioridades,
  exportarTablaIce,
} from '../../features/reportes/acciones';
import { useImprimir } from '../../features/reportes/imprimir';
import { epmService } from '../../services/epmService';
import { useServicio } from '../../services/useServicio';
import { Aviso, Button, Card, cx, Selector, Ticks } from '../../ui';
import { CabezaTarjeta } from './CabeceraAnalisis';
import { BotonDescarga } from './CabeceraHogares';
import g from '../pages.module.css';
import p from './epm.module.css';

function Contenido({ hogares, sistema }: { hogares: HogarDatos[]; sistema: Sistema }) {
  const { imprimir, zona } = useImprimir();
  const primero = prioridades(hogares)[0]?.hogar ?? hogares[0];
  const [ficha, setFicha] = useState(primero.id);
  const hFicha = hogares.find((h) => h.id === ficha)!;
  const nino = () => imprimir('Aporte RITMO ante El Niño', documentoNino(hogares, sistema));
  const fichaUna = () => imprimir(`Ficha RITMO ${hFicha.id}`, documentoFichas([hFicha]));
  const fichasTodas = () => imprimir('Fichas RITMO 22 hogares', documentoFichas(hogares));
  const previa = hogares.slice(0, 8);
  return (
    <div className={p.reportes}>
      <Card className={cx(p.reportesTabla, 'solo-pc')} aria-labelledby="tabla">
        <CabezaTarjeta
          id="tabla"
          icono="tabla"
          titulo="Tabla ICE"
          sub={`ICE, los 5 subíndices y el segmento de los ${hogares.length} hogares · vista previa de ${previa.length}`}
          derecha={
            <span className={p.descargas}>
              <BotonDescarga
                texto="Excel"
                label="Descargar la tabla ICE en Excel"
                primario
                onClick={() => void exportarTablaIce(hogares)}
              />
              <BotonDescarga
                texto="CSV"
                label="Descargar la tabla ICE en CSV"
                onClick={() => void exportarTablaIce(hogares, 'csv')}
              />
            </span>
          }
        />
        <table className={cx(g.tabla, p.tablaReporte)}>
          <colgroup>
            <col style={{ width: '7%' }} />
            <col style={{ width: '19%' }} />
            <col style={{ width: '9%' }} />
            <col style={{ width: '7%' }} />
            <col style={{ width: '7%' }} />
            <col style={{ width: '8%' }} />
            <col style={{ width: '7%' }} />
            <col />
          </colgroup>
          <thead>
            <tr>
              <th scope="col">Hogar</th>
              <th scope="col">ICE</th>
              {['Permanente', 'Pago', 'Punta', 'Intensidad', 'Reactiva'].map((c) => (
                <th key={c} scope="col" className={p.der}>
                  {c}
                </th>
              ))}
              <th scope="col">Segmento</th>
            </tr>
          </thead>
          <tbody>
            {previa.map((h) => (
              <tr key={h.id}>
                <th scope="row" className="strong">
                  {h.id}
                </th>
                <td>
                  <span className={p.iceReporte}>
                    <strong>{num(h.ice, 1)}</strong>
                    <Ticks
                      valor={h.ice}
                      total={20}
                      color={h.ice >= 60 ? 'var(--green)' : 'var(--amber)'}
                      label={`ICE ${num(h.ice, 1)} de 100`}
                    />
                  </span>
                </td>
                <td className={p.der}>{valorSub(h.sub.permanente)}</td>
                <td className={p.der}>{valorSub(h.sub.pago)}</td>
                <td className={p.der}>{valorSub(h.sub.punta)}</td>
                <td className={p.der}>{valorSub(h.sub.intensidad)}</td>
                <td className={p.der}>{valorSub(h.sub.reactiva)}</td>
                <td>
                  <Segmento id={h.segmento} texto={h.segmentoTexto} enLinea />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <div className={cx(p.reportesAbajo, 'solo-pc')}>
        <Card className={p.reporteCard} aria-labelledby="fichas">
          <CabezaTarjeta id="fichas" icono="informe" titulo="Fichas por cliente" />
          <p className="muted">Consumo, pagos, ICE, pistas, productos con evidencia y plan en kWh y pesos.</p>
          <div className={p.botonesFicha}>
            <Selector
              label="Hogar"
              valor={ficha}
              opciones={hogares.map((h) => ({ valor: h.id, label: h.id }))}
              onCambio={setFicha}
            />
            <BotonDescarga
              texto="PDF"
              label={`Descargar la ficha de ${hFicha.id} en PDF`}
              primario
              onClick={fichaUna}
            />
            <button
              type="button"
              className={p.botonDescarga}
              onClick={fichasTodas}
              aria-label={`Descargar las ${hogares.length} fichas en PDF`}
            >
              Las {hogares.length}
            </button>
          </div>
        </Card>
        <Card className={p.reporteCard} aria-labelledby="nino">
          <CabezaTarjeta id="nino" icono="impacto" titulo="Aporte ante El Niño" />
          <p className="muted">Cuánto se ahorra, dónde y qué casas necesitan ayuda, con sus supuestos.</p>
          <BotonDescarga
            texto="Descargar PDF"
            label="Descargar el aporte ante El Niño en PDF"
            primario
            className={p.botonBloque}
            onClick={nino}
          />
        </Card>
        <Card className={p.reporteCard} aria-labelledby="prio">
          <CabezaTarjeta id="prio" icono="prioridades" titulo="Prioridades" />
          <p className="muted">Lista ordenada con el porqué de cada hogar y su ahorro posible.</p>
          <BotonDescarga
            texto="Descargar Excel"
            label="Descargar las prioridades en Excel"
            primario
            className={p.botonBloque}
            onClick={() => void exportarPrioridades(hogares)}
          />
        </Card>
      </div>
      <Card className="solo-movil">
        <ul className={g.lista}>
          {[
            {
              t: 'Tabla ICE',
              d: `${hogares.length} hogares y subíndices`,
              b: 'Excel',
              f: () => void exportarTablaIce(hogares),
            },
            { t: `Ficha ${hFicha.id}`, d: 'Una página', b: 'PDF', f: fichaUna },
            { t: 'Todas las fichas', d: `${hogares.length} páginas`, b: 'PDF', f: fichasTodas },
            { t: 'Aporte ante El Niño', d: 'Con supuestos', b: 'PDF', f: nino },
            { t: 'Prioridades', d: 'Con el porqué', b: 'Excel', f: () => void exportarPrioridades(hogares) },
          ].map((x) => (
            <li key={x.t} className={g.entre} style={{ padding: '12px 0' }}>
              <span className={g.texto2}>
                <span className="strong">{x.t}</span>
                <span className="muted">{x.d}</span>
              </span>
              <Button pequeno onClick={x.f} aria-label={`${x.t}: descargar ${x.b}`}>
                {x.b}
              </Button>
            </li>
          ))}
        </ul>
      </Card>
      <div className="solo-movil">
        <Aviso chip="Aviso">Documentos de análisis con datos del reto. No son facturas oficiales.</Aviso>
      </div>
      {zona}
    </div>
  );
}

export default function Reportes() {
  const r = useServicio(() => Promise.all([epmService.hogares(), epmService.sistema()]), []);
  return (
    <Pagina
      titulo="Reportes"
      subtitulo={
        <>
          Descargas para el equipo y el pitch
          <span className="solo-pc"> · documentos de análisis, no son facturas oficiales</span>
        </>
      }
    >
      <ConDatos r={r} forma="tabla">
        {([hs, s]) => <Contenido hogares={hs} sistema={s} />}
      </ConDatos>
    </Pagina>
  );
}
