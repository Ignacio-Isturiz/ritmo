/** Documento imprimible de un informe del chat («Guardar como PDF»). Fluye en las páginas que necesite. */
import { formatoValor, GraficaDatos } from '../../charts/GraficaDatos';
import s from './informe.module.css';
import type { BloqueInforme, SeccionInforme, TablaDatos } from './servidor';
import { Texto } from './Texto';

export function TablaInforme({ t, maximo }: { t: TablaDatos; maximo?: number }) {
  const filas = maximo ? t.filas.slice(0, maximo) : t.filas;
  return (
    <>
      <table className={s.tabla}>
        <thead>
          <tr>
            {t.columnas.map((c) => (
              <th key={c}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((f, i) => (
            <tr key={i}>
              {f.map((v, j) => (
                <td key={j}>{formatoValor(v)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {(t.recortado || filas.length < t.filas.length) && (
        <p className={s.nota}>Se muestran {filas.length} filas; la tabla tiene más.</p>
      )}
    </>
  );
}

function Seccion({ x }: { x: SeccionInforme }) {
  return (
    <section className={s.seccion}>
      <h2>{x.titulo}</h2>
      <Texto texto={x.texto} />
      {x.grafica && x.tabla && x.tabla.filas.length > 0 && (
        <GraficaDatos d={{ ...x.tabla, ...x.grafica, titulo: x.titulo }} anchoFijo={640} />
      )}
      {x.tabla && <TablaInforme t={x.tabla} />}
    </section>
  );
}

export function InformeHoja({ b }: { b: BloqueInforme }) {
  return (
    <article className={s.hoja}>
      <header>
        <span className={s.marca}>ritmo</span>
        <h1>{b.titulo}</h1>
        <p className={s.nota}>
          Generado el {new Date().toLocaleDateString('es-CO', { dateStyle: 'long' })} · datos de 22 hogares
        </p>
      </header>
      {b.secciones.map((x, i) => (
        <Seccion key={i} x={x} />
      ))}
      <footer className={s.nota}>
        Las tablas y gráficas salen de los datos del reto. El texto lo redacta una IA: conviene revisarlo.
      </footer>
    </article>
  );
}
