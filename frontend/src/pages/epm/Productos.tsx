import { Link } from 'react-router-dom';
import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { RUTAS } from '../../config/routes';
import { PRODUCTOS } from '../../domain/catalogo';
import { num, pesos } from '../../domain/formato';
import type { HogarDatos, ProductoId, ProductoPortafolio } from '../../domain/types';
import { descargarExcel } from '../../features/reportes/exportar';
import { epmService } from '../../services/epmService';
import { useServicio } from '../../services/useServicio';
import { Card, Cifra, cx, IconTile, type Nombre3D } from '../../ui';
import g from '../pages.module.css';
import { BotonDescarga, CabeceraHogares, TabsHogaresMovil } from './CabeceraHogares';
import p from './epm.module.css';

const lista = (ids: string[]) =>
  ids.length <= 1 ? ids.join('') : `${ids.slice(0, -1).join(', ')} y ${ids.at(-1)}`;

/** La señal que origina el producto: la primera frase de la evidencia del notebook (con coma decimal). */
const senalDe = (evidencia: string) =>
  evidencia
    .split(/[:;(]/)[0]
    .trim()
    .replaceAll(/(\d)\.(\d)/g, '$1,$2');

const ICONO: Record<ProductoId, Nombre3D> = {
  EFICIENCIA: 'energia',
  SOLAR: 'inicio',
  SOLAR_COMUNITARIA: 'comunidad',
  SOLAR_BATERIAS: 'bateria',
  EPM_A_TU_PUERTA: 'hogares',
  PREPAGO: 'pagos',
};

interface Efecto {
  valor: number | null;
  nota: string;
}

function efecto(kwh: number, movido: number, tarifa: number): Efecto {
  if (kwh > 0) return { valor: kwh, nota: `al mes · ≈ ${pesos(kwh * tarifa)}` };
  if (movido > 0) return { valor: movido, nota: 'al mes, fuera de la punta' };
  return { valor: null, nota: 'El notebook no lo estima' };
}

interface DatoProducto {
  prod: ProductoPortafolio;
  cands: HogarDatos[];
  efecto: Efecto;
  senal: string;
}

function datosProductos(hogares: HogarDatos[], portafolio: ProductoPortafolio[]): DatoProducto[] {
  const tarifa = hogares.reduce((a, h) => a + h.tarifa, 0) / hogares.length;
  return portafolio.map((prod) => {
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
}

function Contenido({ datos }: { datos: DatoProducto[] }) {
  return (
    <>
      <TabsHogaresMovil />
      <div className={cx(p.productos, 'solo-pc')} data-guia="productos">
        {datos.map(({ prod, cands, efecto: ef, senal }) => (
          <Card key={prod.id} className={p.producto} aria-labelledby={`p-${prod.id}`}>
            <div className={p.prodCabeza}>
              <IconTile name={ICONO[prod.id as ProductoId]} />
              <h2 id={`p-${prod.id}`} className="t-24">
                {PRODUCTOS[prod.id as ProductoId]}
              </h2>
            </div>
            {/* Dos columnas en filas compartidas: rótulo, cifra y nota de cada una a la misma altura */}
            <span className={p.prodRotulo}>Candidatos</span>
            <span className={p.prodRotulo}>Efecto en el plan El Niño</span>
            <div className={p.prodCifra}>
              <Cifra
                valor={cands.length}
                formato={(x) => num(x)}
                unidad={cands.length === 1 ? 'hogar' : 'hogares'}
              />
            </div>
            <div className={p.prodCifra}>
              {ef.valor === null ? (
                <span className={p.sinEstimacion}>Sin estimación</span>
              ) : (
                <Cifra valor={ef.valor} formato={(x) => num(x, 1)} unidad="kWh" color="var(--green)" />
              )}
            </div>
            <span className={p.prodNota}>con la señal</span>
            <span className={p.prodNota}>{ef.nota}</span>
            <div className={p.senal}>
              <span>Señal que lo origina</span>
              <span className="strong">{senal}</span>
            </div>
            <span className={p.idsRotulo}>Hogares candidatos · toca uno para ver su ficha</span>
            <div className={p.ids}>
              {cands.length ? (
                cands.map((h) => (
                  <Link
                    key={h.id}
                    to={RUTAS.epm.hogar(h.id)}
                    state={{ desde: 'hogares' }}
                    aria-label={`Ficha de ${h.id}`}
                  >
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
    </>
  );
}

function descargar(datos: DatoProducto[]) {
  void descargarExcel(
    datos.map(({ prod, cands, efecto: ef, senal }) => ({
      Producto: PRODUCTOS[prod.id as ProductoId],
      Candidatos: cands.length,
      Hogares: cands.map((h) => h.id).join(', '),
      'Efecto (kWh/mes)': ef.valor === null ? '' : Math.round(ef.valor * 10) / 10,
      Nota: ef.nota,
      'Señal que lo origina': senal,
    })),
    'ritmo-hogares-por-producto.xlsx',
    'Por producto',
  );
}

export default function Productos() {
  const r = useServicio(() => Promise.all([epmService.hogares(), epmService.portafolio()]), []);
  const listo = r.estado === 'listo';
  const datos = listo ? datosProductos(r.datos[0], r.datos[1]) : [];
  const sin = listo ? r.datos[0].filter((h) => h.productos.length === 0).map((h) => h.id) : [];
  const sinNinguno = sin.length
    ? `${lista(sin)} sin ninguno: no hay evidencia suficiente`
    : 'todos los hogares tienen al menos uno';
  const subtitulo = listo
    ? `Solo los ${r.datos[1].length} productos del reto, máximo 3 por hogar · ${sinNinguno}`
    : 'Hogares candidatos para cada producto';
  return (
    <Pagina
      titulo="Hogares por producto"
      tituloMovil="Por producto"
      subtitulo={subtitulo}
      accion={
        <CabeceraHogares
          descargas={
            <BotonDescarga
              texto="Excel"
              label="Descargar los candidatos por producto en Excel"
              onClick={() => descargar(datos)}
            />
          }
        />
      }
    >
      <ConDatos r={r}>{() => <Contenido datos={datos} />}</ConDatos>
    </Pagina>
  );
}
