import { useGlobo } from './Globo';
import s from './charts.module.css';
import { useCaja } from './useAncho';

/** Rangos de la nota, de arriba abajo, con el color del riel. */
const RANGOS = [
  { nombre: 'Bueno', desde: 60, hasta: 100, color: '#007934', texto: 'var(--green)' },
  { nombre: 'Medio', desde: 40, hasta: 60, color: '#D5A000', texto: 'var(--amber-ink)' },
  { nombre: 'Atención', desde: 0, hasta: 40, color: '#D56B00', texto: 'var(--orange-ink)' },
];
const rangoDe = (v: number) => RANGOS.find((r) => v >= r.desde) ?? RANGOS[2];

function frenteA(valor: number, referencia?: number): string {
  if (referencia == null) return '';
  if (referencia > valor)
    return `Te faltan ${referencia - valor} puntos para igualar a hogares parecidos al tuyo.`;
  return `Estás ${valor - referencia} puntos por encima de hogares parecidos al tuyo.`;
}

/** La marca del hogar en cítrico; las de abajo, del color de su rango; las de arriba, grises. */
function colorMarca(m: number, esTu: boolean, valor: number): string {
  if (esTu) return '#7AD400';
  return m < valor ? rangoDe(valor).color : '#D9DED3';
}

/**
 * Termómetro de marcas de la nota: llena el alto y el ancho de su contenedor (cambia con el zoom y el
 * dispositivo). A la izquierda, el riel de rangos (Bueno, Medio, Atención); en el centro, 21 marcas de
 * 0 a 100 con la del hogar en cítrico; a la derecha, la referencia de hogares similares y, si la hay,
 * la meta. Al pasar el cursor explica qué significa la nota.
 */
export function NotaTermometro({
  valor,
  referencia,
  refTexto = 'Similares',
  meta,
  minAlto = 200,
}: {
  valor: number;
  referencia?: number;
  refTexto?: string;
  /** Nota a la que llegaría con las mejoras elegidas. */
  meta?: number;
  minAlto?: number;
}) {
  const [ref, { w, h }] = useCaja<HTMLDivElement>({ w: 260, h: minAlto });
  const { enPunto, cerrar, globo } = useGlobo(ref);

  const T = 12;
  const B = h - 12;
  const y = (v: number) => B - (v / 100) * (B - T);
  const conNombres = w >= 200;
  // «Atención» en negrita mide ≈ 70 px y termina 10 px antes del riel
  const xRiel = conNombres ? 80 : 0;
  const x0 = xRiel + 16;
  const marcas = Array.from({ length: 21 }, (_, i) => i * 5);
  const tu = Math.round(valor / 5) * 5;
  const rango = rangoDe(valor);
  const cerca = (a?: number) => a != null && Math.abs(a - valor) < 9;
  const conMeta = meta != null && Math.round(meta) > valor;
  const refJuntoMeta = conMeta && referencia != null && Math.abs(referencia - meta) < 9;
  const tuCerca = cerca(referencia) || (conMeta && cerca(meta));

  // Ancho del rótulo más largo (≈ 7 px por carácter a 15 px): las marcas se acortan para dejarle sitio
  const rotulos = [`Tú · ${valor}`];
  if (referencia != null) rotulos.push(`${refTexto} · ${referencia}`);
  if (conMeta) rotulos.push(`Meta · ${Math.round(meta!)}`);
  const anchoRotulo = Math.max(...rotulos.map((t) => t.length)) * 7;
  const largo = Math.max(28, Math.min(150, w * (conNombres ? 0.28 : 0.3), w - x0 - 20 - anchoRotulo - 4));
  // Los rótulos empiezan pasada la marca del hogar (que es 14 px más larga)
  const xTexto = x0 + largo + 20;
  // Centrado: el dibujo va de 0 al final del rótulo más largo
  const dx = Math.max(0, Math.round((w - xTexto - anchoRotulo) / 2));

  const comparacion = referencia == null ? '' : `. ${refTexto}: ${referencia}`;
  const etiqueta = `Tu nota: ${valor} de 100, rango ${rango.nombre}${comparacion}.`;

  const leer = () => {
    const siguiente = RANGOS.find((r) => r.desde > valor && r.desde <= 60 && r.desde > rango.desde);
    const partes = [
      frenteA(valor, referencia),
      siguiente ? `Con ${siguiente.desde} pasas a ${siguiente.nombre}.` : '',
      conMeta ? `Con las mejoras que marcaste llegarías a ${Math.round(meta!)}.` : '',
    ];
    enPunto(dx + x0 + largo, y(valor), {
      titulo: `Tu nota: ${valor} de 100`,
      filas: [
        {
          nombre: 'Rango',
          valor: `${rango.nombre} (${rango.desde} a ${Math.min(rango.hasta, 100)})`,
          color: rango.color,
        },
        ...(referencia != null ? [{ nombre: refTexto, valor: String(referencia), color: '#5B615C' }] : []),
        ...(conMeta ? [{ nombre: 'Meta', valor: String(Math.round(meta!)), color: '#7AD400' }] : []),
      ],
      texto: partes.filter(Boolean).join(' '),
    });
  };

  return (
    <div ref={ref} className={s.termometro} style={{ minHeight: minAlto }}>
      <svg
        width={w}
        height={h}
        role="img"
        aria-label={etiqueta}
        onMouseMove={leer}
        onMouseLeave={cerrar}
        className={s.termometroSvg}
      >
        <g transform={`translate(${dx} 0)`}>
          {/* Riel de rangos */}
          {RANGOS.map((r) => {
            // El rango del hogar y, si hay meta, el que alcanzaría: en color pleno
            const activo = r === rango || (conMeta && r === rangoDe(Math.round(meta!)));
            return (
              <g key={r.nombre}>
                <rect
                  x={xRiel}
                  y={y(r.hasta) + 1.5}
                  width={6}
                  height={Math.max(0, y(r.desde) - y(r.hasta) - 3)}
                  rx={4}
                  fill={r.color}
                  opacity={activo ? 1 : 0.3}
                />
                {conNombres && (
                  <text
                    x={xRiel - 10}
                    y={(y(r.desde) + y(r.hasta)) / 2 + 5}
                    textAnchor="end"
                    fontSize={15}
                    fontWeight={activo ? 800 : 600}
                    fill={r.texto}
                  >
                    {r.nombre}
                  </text>
                )}
              </g>
            );
          })}
          {/* Marcas */}
          {marcas.map((m) => {
            const esTu = m === tu;
            return (
              <line
                key={m}
                x1={x0}
                x2={x0 + (esTu ? largo + 14 : largo)}
                y1={y(m)}
                y2={y(m)}
                stroke={colorMarca(m, esTu, valor)}
                strokeWidth={esTu ? 7 : 3}
                strokeLinecap="round"
              />
            );
          })}
          {conMeta && (
            <g>
              <line
                x1={x0}
                x2={xTexto - 6}
                y1={y(meta!)}
                y2={y(meta!)}
                stroke="#007934"
                strokeWidth={1.5}
                strokeDasharray="4 3"
              />
              <text x={xTexto} y={y(meta!) + 5} fontSize={15} fontWeight={700} fill="#0E2A1C">
                Meta · {Math.round(meta!)}
              </text>
            </g>
          )}
          {referencia != null && (
            <g>
              <line
                x1={x0}
                x2={xTexto - 6}
                y1={y(referencia)}
                y2={y(referencia)}
                stroke="#0E2A1C"
                strokeWidth={1.5}
                strokeDasharray="4 3"
              />
              <text x={xTexto} y={y(referencia) + (refJuntoMeta ? -12 : 5)} fontSize={15} fill="#0E2A1C">
                {refTexto} · {referencia}
              </text>
            </g>
          )}
          <text x={xTexto} y={y(valor) + (tuCerca ? 24 : 6)} fontSize={15} fontWeight={800} fill="#0E2A1C">
            Tú · {valor}
          </text>
        </g>
      </svg>
      {globo}
    </div>
  );
}
