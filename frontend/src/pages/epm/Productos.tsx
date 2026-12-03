import { Link } from 'react-router-dom';
import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { RUTAS } from '../../config/routes';
import { TABS } from '../../config/tabs';
import { PRODUCTOS } from '../../domain/catalogo';
import { num, pesos } from '../../domain/formato';
import type { HogarDatos, ProductoId, ProductoPortafolio } from '../../domain/types';
import { epmService } from '../../services/epmService';
import { useServicio } from '../../services/useServicio';
import { Aviso, Card, CardTitle, Cifra, cx, TabsRutas } from '../../ui';
import g from '../pages.module.css';
import p from './epm.module.css';

const lista = (ids: string[]) =>
  ids.length <= 1 ? ids.join('') : `${ids.slice(0, -1).join(', ')} y ${ids.at(-1)}`;

/** La señal que origina el producto: la primera frase de la evidencia del notebook. */
const senalDe = (evidencia: string) => evidencia.split(/[:;(]/)[0].trim();

interface Efecto {
  valor: number | null;
  nota: string;
}

function efecto(kwh: number, movido: number, tarifa: number): Efecto {
  if (kwh > 0) return { valor: kwh, nota: `kWh/mes ahorrados · ≈ ${pesos(kwh * tarifa)}` };
  if (movido > 0) return { valor: movido, nota: 'kWh/mes fuera de la punta' };
  return { valor: null, nota: 'Sin estimación de kWh en el notebook' };
}

function mensajeSin(sin: string[]): string {
  if (!sin.length) return 'Todos los hogares tienen al menos uno.';
  return `${lista(sin)} no ${sin.length === 1 ? 'tiene' : 'tienen'} ninguno: no hay evidencia suficiente.`;
}

function Contenido({ hogares, portafolio }: { hogares: HogarDatos[]; portafolio: ProductoPortafolio[] }) {
  const sin = hogares.filter((h) => h.productos.length === 0).map((h) => h.id);
  const tarifa = hogares.reduce((a, h) => a + h.tarifa, 0) / hogares.length;
  const datos = portafolio.map((prod) => {
    const cands = hogares.filter((h) => h.productos.some((x) => x.id === prod.id));
    const recs = cands.map((h) => h.productos.find((x) => x.id === prod.id)!);
    const kwh = recs.reduce((a, x) => a + (x.ahorroKwhMes ?? 0), 0);
    const movido = recs.reduce((a, x) => a + (x.movidoKwhMes ?? 0), 0);
    return {
      prod,
      cands,
      efecto: efecto(kwh, movido, tarifa),
      senal: recs[0] ? senalDe(recs[0].evidencia) : '—',
    };
  });
  return (
    <>
      <Aviso chip="Portafolio" tono="oscuro">
        Receta del notebook: solo los {portafolio.length} productos del reto, máximo 3 por hogar.{' '}
        {mensajeSin(sin)}
      </Aviso>
      <div className={cx(p.productos, 'solo-pc')} data-guia="productos">
        {datos.map(({ prod, cands, efecto: ef, senal }) => (
          <Card key={prod.id} className={p.producto} aria-labelledby={`p-${prod.id}`}>
            <CardTitle id={`p-${prod.id}`}>{PRODUCTOS[prod.id as ProductoId]}</CardTitle>
            {/* Dos columnas en filas compartidas: rótulo, cifra y nota de cada una a la misma altura */}
            <span className={p.prodRotulo}>Candidatos</span>
            <span className={p.prodRotulo}>Efecto (plan El Niño)</span>
            {/* Cada cifra en su celda: así se encoge si la tarjeta es estrecha */}
            <div className={p.prodCifra}>
              <Cifra valor={cands.length} formato={(x) => num(x)} />
            </div>
            <div className={p.prodCifra}>
              {ef.valor === null ? (
                <Cifra valor={0} formato={() => '—'} color="var(--gray)" />
              ) : (
                <Cifra valor={ef.valor} formato={(x) => num(x, 1)} color="var(--green)" />
              )}
            </div>
            <span className={p.prodNota}>
              {cands.length === 1 ? 'hogar con la señal' : 'hogares con la señal'}
            </span>
            <span className={p.prodNota}>{ef.nota}</span>
            <div className={p.senal}>
              <span>Señal que lo origina</span>
              <span className="strong">{senal}</span>
            </div>
            <div className={p.ids}>
              {cands.length ? (
                cands.map((h) => (
                  <Link key={h.id} to={RUTAS.epm.hogar(h.id)} state={{ desde: 'hogares' }}>
                    {h.id}
                  </Link>
                ))
              ) : (
                <span className="muted">Ningún hogar muestra esta señal.</span>
              )}
            </div>
          </Card>
        ))}
      </div>
      <Card className="solo-movil" aria-labelledby="cand">
        <span className="muted" id="cand">
          Candidatos por producto
        </span>
        <ul className={g.lista}>
          {datos.map(({ prod, cands, senal }) => (
            <li key={prod.id} className={g.entre} style={{ padding: '12px 0' }}>
              <span className={g.texto2}>
                <span className="strong">{PRODUCTOS[prod.id as ProductoId]}</span>
                <span className="muted">{senal}</span>
              </span>
              <span className="t-24">{cands.length}</span>
            </li>
          ))}
        </ul>
      </Card>
      {sin.length > 0 && (
        <Card tono="crema" className="solo-movil">
          {sin.length} hogares sin productos: no hay señal clara.
        </Card>
      )}
    </>
  );
}

export default function Productos() {
  const r = useServicio(() => Promise.all([epmService.hogares(), epmService.portafolio()]), []);
  return (
    <Pagina titulo="Hogares" subtitulo="Hogares candidatos para cada producto">
      <TabsRutas label="Hogares" items={TABS.hogares} />
      <ConDatos r={r}>{([hs, pf]) => <Contenido hogares={hs} portafolio={pf} />}</ConDatos>
    </Pagina>
  );
}
