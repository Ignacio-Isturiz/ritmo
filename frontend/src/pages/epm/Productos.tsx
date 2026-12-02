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
import { Aviso, Card, CardTitle, Cifra, cx, Stat, TabsRutas } from '../../ui';
import g from '../pages.module.css';
import p from './epm.module.css';

const lista = (ids: string[]) =>
  ids.length <= 1 ? ids.join('') : `${ids.slice(0, -1).join(', ')} y ${ids[ids.length - 1]}`;

function Contenido({ hogares, portafolio }: { hogares: HogarDatos[]; portafolio: ProductoPortafolio[] }) {
  const sin = hogares.filter((h) => h.productos.length === 0).map((h) => h.id);
  const datos = portafolio.map((prod) => {
    const cands = hogares.filter((h) => h.productos.some((x) => x.id === prod.id));
    const recs = cands.map((h) => h.productos.find((x) => x.id === prod.id)!);
    const kwh = recs.reduce((a, x) => a + (x.ahorroKwhMes ?? 0), 0);
    const pesosMes = recs.reduce((a, x) => a + (x.ahorroPesosMes ?? 0), 0);
    return {
      prod,
      cands,
      kwh,
      pesosMes,
      senal: recs[0]?.senal ?? '—',
      soloPesos: recs.length > 0 && recs.every((x) => x.ahorroKwhMes === null && x.ahorroPesosMes !== null),
    };
  });
  return (
    <>
      <Aviso chip="Portafolio" tono="oscuro">
        Solo los {portafolio.length} productos del reto, máximo 3 por hogar.{' '}
        {sin.length
          ? `${lista(sin)} no ${sin.length === 1 ? 'tiene' : 'tienen'} ninguno: su ritmo no muestra una señal clara.`
          : 'Todos los hogares tienen al menos uno.'}
      </Aviso>
      <div className={cx(g.grid, 'solo-pc')}>
        {datos.map(({ prod, cands, kwh, pesosMes, senal, soloPesos }) => (
          <Card key={prod.id} className={cx(g.c4, p.producto)} aria-labelledby={`p-${prod.id}`}>
            <CardTitle id={`p-${prod.id}`}>{PRODUCTOS[prod.id as ProductoId]}</CardTitle>
            <div className={p.prodCifras}>
              <Stat label="Candidatos">
                <Cifra valor={cands.length} formato={(x) => num(x)} />
              </Stat>
              <Stat
                label="Ahorro posible"
                nota={
                  kwh > 0
                    ? `kWh/mes · ≈ ${pesos(pesosMes)}`
                    : soloPesos
                      ? 'al mes en reactiva'
                      : 'Control del gasto'
                }
              >
                {kwh > 0 ? (
                  <Cifra valor={kwh} formato={(x) => num(x)} color="var(--green)" />
                ) : soloPesos ? (
                  <Cifra valor={pesosMes} formato={pesos} color="var(--green)" mediana />
                ) : (
                  <span className="t-56" style={{ color: 'var(--green)' }} aria-label="Sin ahorro en kWh">
                    —
                  </span>
                )}
              </Stat>
            </div>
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
