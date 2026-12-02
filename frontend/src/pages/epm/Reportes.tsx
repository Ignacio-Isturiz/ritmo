import { useState } from 'react';
import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { SEGMENTOS } from '../../domain/catalogo';
import { ENTRADA_NINO_INICIAL, equivalencias, simularNino } from '../../domain/simuladorNino';
import type { HogarDatos, Sistema } from '../../domain/types';
import { aNino } from '../../features/nino/nino';
import { documentoFichas, exportarPrioridades, exportarTablaIce } from '../../features/reportes/acciones';
import { NinoHoja } from '../../features/reportes/HojasEpm';
import { useImprimir } from '../../features/reportes/imprimir';
import { epmService } from '../../services/epmService';
import { useServicio } from '../../services/useServicio';
import { Aviso, Button, Card, CardHead, CardTitle, cx, Selector } from '../../ui';
import g from '../pages.module.css';
import p from './epm.module.css';

function Contenido({ hogares, sistema }: { hogares: HogarDatos[]; sistema: Sistema }) {
  const { imprimir, zona } = useImprimir();
  const primero = hogares.find((h) => h.prioridad?.puesto === 1) ?? hogares[0];
  const [ficha, setFicha] = useState(primero.id);
  const hFicha = hogares.find((h) => h.id === ficha)!;
  const nino = () => {
    const e = ENTRADA_NINO_INICIAL;
    const r = simularNino(hogares.map(aNino), e, sistema.supuestos);
    const eq = equivalencias(
      r,
      sistema.perfilPromedio[20],
      hogares.reduce((a, h) => a + h.kwhMes, 0) / hogares.length,
    );
    imprimir('Aporte RITMO ante El Niño', <NinoHoja r={r} e={e} sistema={sistema} equivalencias={eq} />);
  };
  const fichaUna = () => imprimir(`Ficha RITMO ${hFicha.id}`, documentoFichas([hFicha]));
  const fichasTodas = () => imprimir('Fichas RITMO 22 hogares', documentoFichas(hogares));
  const previa = hogares.slice(0, 8);
  return (
    <>
      <Card className="solo-pc" aria-labelledby="tabla">
        <CardHead>
          <CardTitle id="tabla">Tabla ICE</CardTitle>
          <div className={g.fila}>
            <Button onClick={() => void exportarTablaIce(hogares)}>Excel</Button>
            <Button variante="outline" onClick={() => void exportarTablaIce(hogares, 'csv')}>
              CSV
            </Button>
          </div>
        </CardHead>
        <p className="muted">
          ICE, los 5 subíndices y el segmento de los {hogares.length} hogares. Vista previa de {previa.length}
          .
        </p>
        <table className={cx(g.tabla, p.compacta)}>
          <thead>
            <tr>
              {[
                'Hogar',
                'ICE',
                'Punta',
                'Permanente',
                'Similares',
                'Regularidad',
                'Reactiva',
                'Segmento',
              ].map((c) => (
                <th key={c} scope="col">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {previa.map((h) => (
              <tr key={h.id}>
                <th scope="row" className="strong" style={{ color: 'var(--ink)', position: 'static' }}>
                  {h.id}
                </th>
                <td className="strong">{h.ice}</td>
                <td>{h.sub.punta}</td>
                <td>{h.sub.permanente}</td>
                <td>{h.sub.similares}</td>
                <td>{h.sub.regularidad}</td>
                <td>{h.sub.reactiva}</td>
                <td>{SEGMENTOS[h.segmento].nombre}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <div className={cx(g.grid, 'solo-pc')}>
        <Card className={g.c4} aria-labelledby="fichas">
          <CardTitle id="fichas">Fichas por cliente</CardTitle>
          <p className="muted">Consumo, pagos, ICE, pistas, productos con evidencia y plan en kWh y pesos.</p>
          <Selector
            label="Hogar"
            valor={ficha}
            opciones={hogares.map((h) => ({ valor: h.id, label: h.id }))}
            onCambio={setFicha}
          />
          <div className={g.empuja} style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 8 }}>
            <Button bloque onClick={fichaUna}>
              Descargar PDF
            </Button>
            <Button
              variante="outline"
              onClick={fichasTodas}
              aria-label={`Descargar las ${hogares.length} fichas en PDF`}
            >
              Las {hogares.length}
            </Button>
          </div>
        </Card>
        <Card className={g.c4} aria-labelledby="nino">
          <CardTitle id="nino">Aporte ante El Niño</CardTitle>
          <p className="muted">MW evitados en punta, GWh ahorrados y clientes en riesgo, con supuestos.</p>
          <div className={g.empuja}>
            <Button bloque onClick={nino}>
              Descargar PDF
            </Button>
          </div>
        </Card>
        <Card className={g.c4} aria-labelledby="prio">
          <CardTitle id="prio">Prioridades</CardTitle>
          <p className="muted">Lista ordenada con el porqué de cada hogar.</p>
          <div className={g.empuja}>
            <Button bloque onClick={() => void exportarPrioridades(hogares)}>
              Descargar Excel
            </Button>
          </div>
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
      <Aviso chip="Aviso">Documentos de análisis con datos del reto. No son facturas oficiales.</Aviso>
      {zona}
    </>
  );
}

export default function Reportes() {
  const r = useServicio(() => Promise.all([epmService.hogares(), epmService.sistema()]), []);
  return (
    <Pagina titulo="Reportes" subtitulo="Descargas para el equipo y el pitch">
      <ConDatos r={r} forma="tabla">
        {([hs, s]) => <Contenido hogares={hs} sistema={s} />}
      </ConDatos>
    </Pagina>
  );
}
