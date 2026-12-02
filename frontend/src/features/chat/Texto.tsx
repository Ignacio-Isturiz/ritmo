/** Formato mínimo de las respuestas (párrafos, listas, negritas y tablas) sin insertar HTML. */
import type { ReactNode } from 'react';
import s from './chat.module.css';

function enLinea(t: string): ReactNode[] {
  return t
    .replaceAll('`', '')
    .split('**')
    .map((trozo, i) =>
      i % 2 ? (
        <strong key={i} className={s.cifra}>
          {trozo}
        </strong>
      ) : (
        trozo
      ),
    );
}

const celdas = (linea: string) =>
  linea
    .trim()
    .replaceAll(/^\||\|$/g, '')
    .split('|')
    .map((c) => c.trim());

const esSeparador = (linea: string) => celdas(linea).every((c) => /^:?-+:?$/.test(c));

type Clase = 'tabla' | 'vinetas' | 'numeros' | 'texto';
function clase(linea: string): Clase {
  if (linea.trimStart().startsWith('|')) return 'tabla';
  if (/^\s*[-*•] /.test(linea)) return 'vinetas';
  if (/^\s*\d{1,3}\. /.test(linea)) return 'numeros';
  return 'texto';
}

function agrupar(texto: string): { clase: Clase; lineas: string[] }[] {
  const grupos: { clase: Clase; lineas: string[] }[] = [];
  let corte = true;
  for (const linea of texto.split('\n')) {
    if (!linea.trim()) {
      corte = true;
      continue;
    }
    const c = clase(linea);
    const ultimo = grupos.at(-1);
    if (!corte && ultimo?.clase === c) ultimo.lineas.push(linea);
    else grupos.push({ clase: c, lineas: [linea] });
    corte = false;
  }
  return grupos;
}

function Tabla({ lineas }: { lineas: string[] }) {
  return (
    <div className={s.desliza}>
      <table className={s.tabla}>
        <tbody>
          {lineas
            .filter((l) => !esSeparador(l))
            .map((l, i) => (
              <tr key={i}>
                {celdas(l).map((c, j) => (
                  <td key={j}>{enLinea(c)}</td>
                ))}
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}

function Grupo({ clase: c, lineas }: { clase: Clase; lineas: string[] }) {
  if (c === 'tabla') return <Tabla lineas={lineas} />;
  if (c === 'texto')
    return <p className={s.parrafo}>{enLinea(lineas.map((l) => l.replace(/^#{1,6} /, '')).join('\n'))}</p>;
  const items = lineas.map((l, i) => <li key={i}>{enLinea(l.replace(/^\s*([-*•]|\d{1,3}\.) /, ''))}</li>);
  return c === 'numeros' ? <ol className={s.lista}>{items}</ol> : <ul className={s.lista}>{items}</ul>;
}

export function Texto({ texto }: { texto: string }) {
  return (
    <>
      {agrupar(texto).map((g, i) => (
        <Grupo key={i} {...g} />
      ))}
    </>
  );
}
