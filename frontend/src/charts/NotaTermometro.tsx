/**
 * Termómetro de marcas de la nota: 21 marcas de 0 a 100, la del hogar en cítrico y la referencia de
 * hogares similares con línea discontinua.
 */
function colorMarca(m: number, esTu: boolean, valor: number): string {
  if (esTu) return '#7AD400';
  return m < valor ? '#007934' : '#D9DED3';
}

export function NotaTermometro({
  valor,
  referencia,
  refTexto = 'Similares',
  alto = 180,
}: {
  valor: number;
  referencia?: number;
  refTexto?: string;
  alto?: number;
}) {
  const T = 8;
  const B = alto - 8;
  const y = (v: number) => B - (v / 100) * (B - T);
  const marcas = Array.from({ length: 21 }, (_, i) => i * 5);
  const tu = Math.round(valor / 5) * 5;
  const comparacion = referencia == null ? '' : `. ${refTexto}: ${referencia}`;
  const etiqueta = `Tu nota: ${valor} de 100${comparacion}.`;
  return (
    <svg
      viewBox={`0 0 200 ${alto}`}
      width="100%"
      height={alto}
      role="img"
      aria-label={etiqueta}
      style={{ maxWidth: 260, display: 'block' }}
    >
      {marcas.map((m) => {
        const esTu = m === tu;
        return (
          <line
            key={m}
            x1={4}
            x2={esTu ? 34 : 22}
            y1={y(m)}
            y2={y(m)}
            stroke={colorMarca(m, esTu, valor)}
            strokeWidth={esTu ? 7 : 3}
            strokeLinecap="round"
          />
        );
      })}
      {[100, 50, 0].map((m) => (
        <text key={m} x={36} y={y(m) + 5} fontSize={15} fill="#5B615C">
          {m}
        </text>
      ))}
      {referencia != null && (
        <g>
          <line
            x1={4}
            x2={64}
            y1={y(referencia)}
            y2={y(referencia)}
            stroke="#5B615C"
            strokeWidth={1.5}
            strokeDasharray="4 3"
          />
          <text x={70} y={y(referencia) + 5} fontSize={15} fill="#5B615C">
            {refTexto} · {referencia}
          </text>
        </g>
      )}
      <text
        x={70}
        y={y(valor) + (referencia != null && Math.abs(referencia - valor) < 8 ? 22 : 5)}
        fontSize={15}
        fontWeight={700}
        fill="#0E2A1C"
      >
        Tú · {valor}
      </text>
    </svg>
  );
}
