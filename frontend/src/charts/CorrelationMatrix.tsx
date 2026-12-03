import s from './charts.module.css';
import { lecturaCorrelacion, useGlobo } from './Globo';

function color(r: number): string {
  const t = Math.min(1, Math.abs(r));
  if (r >= 0) {
    // verde: de casi blanco a bosque
    const a = [232, 244, 236];
    const b = [26, 138, 74];
    return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;
  }
  const a = [250, 236, 222];
  const b = [230, 160, 96];
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * Math.min(1, t * 1.6))).join(',')})`;
}

/** Matriz de correlaciones: verde = suben juntas, naranja = una sube y la otra baja. */
export function CorrelationMatrix({
  variables,
  matriz,
  formato,
  llenar,
}: {
  variables: string[];
  matriz: number[][];
  formato: (x: number) => string;
  /** Las filas reparten el alto de la tarjeta y las cifras van en 24. */
  llenar?: boolean;
}) {
  const cols = `minmax(72px, auto) repeat(${variables.length}, minmax(0, 1fr))`;
  const filas = llenar ? `auto repeat(${variables.length}, minmax(0, 1fr))` : undefined;
  const { ref, enElemento, cerrar, globo } = useGlobo<HTMLDivElement>();
  return (
    <div ref={ref} className={llenar ? `${s.wrap} ${s.matrizLlena}` : s.wrap}>
      <div
        className={s.matriz}
        style={{ gridTemplateColumns: cols, gridTemplateRows: filas }}
        role="table"
        aria-label="Correlaciones entre variables"
        onMouseLeave={cerrar}
      >
        <div role="row" style={{ display: 'contents' }}>
          <span role="columnheader" />
          {variables.map((v) => (
            <span key={v} role="columnheader" className={s.matrizCab} title={v}>
              {v}
            </span>
          ))}
        </div>
        {matriz.map((fila, i) => (
          <div role="row" key={variables[i]} style={{ display: 'contents' }}>
            <span role="rowheader" className={s.matrizFila}>
              {variables[i]}
            </span>
            {fila.map((r, j) => (
              <span
                role="cell"
                key={j}
                className={s.matrizCelda}
                style={{ background: color(r), color: Math.abs(r) > 0.72 && r > 0 ? '#fff' : 'var(--ink)' }}
                aria-label={`${variables[i]} y ${variables[j]}: ${formato(r)}`}
                onMouseEnter={(e) =>
                  enElemento(e.currentTarget, {
                    titulo: `${variables[i]} y ${variables[j]}`,
                    filas: [{ nombre: 'Correlación', valor: formato(r), color: color(r) }],
                    texto: lecturaCorrelacion(r, variables[i], variables[j]),
                  })
                }
              >
                {formato(r)}
              </span>
            ))}
          </div>
        ))}
      </div>
      {globo}
    </div>
  );
}
