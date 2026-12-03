import { EJE_24H, Leyenda, LineChart } from '../../charts/LineChart';
import { hora, num } from '../../domain/formato';
import type { RitmoHogar, Sistema } from '../../domain/types';
import { Card, CardHead, CardTitle, Chip, cx, IconTile } from '../../ui';
import { COLOR_RITMO, horaPico, mezcla, NOMBRE_RITMO } from './mezclaRitmo';
import s from './ritmo.module.css';

interface Props {
  ritmo: RitmoHogar | null;
  curvas: Sistema['ritmos'];
  /** `cliente`: habla de «tu hogar» y evita términos técnicos. */
  vista: 'cliente' | 'epm';
  className?: string;
  /** Consumo por hora del hogar: en la vista cliente se reparte por franjas del día. */
  perfil24?: number[];
  /** Ficha EPM: ícono 3D, gráfica baja sin leyenda; la nota de método va en el globo. */
  compacta?: boolean;
}

const FRANJAS = [
  { nombre: 'Madrugada', rango: '12 a 6 a. m.', desde: 0, hasta: 6 },
  { nombre: 'Mañana', rango: '6 a. m. a 12 p. m.', desde: 6, hasta: 12 },
  { nombre: 'Tarde', rango: '12 a 6 p. m.', desde: 12, hasta: 18 },
  { nombre: 'Hora punta', rango: '6 a 9 p. m.', desde: 18, hasta: 21 },
  { nombre: 'Noche', rango: '9 p. m. a 12 a. m.', desde: 21, hasta: 24 },
];

/** Qué parte del consumo de un día cae en cada franja: la más pesada, resaltada. */
function Franjas({ perfil24 }: { perfil24: number[] }) {
  const total = perfil24.reduce((a, v) => a + v, 0) || 1;
  const partes = FRANJAS.map((f) => ({
    ...f,
    parte: perfil24.slice(f.desde, f.hasta).reduce((a, v) => a + v, 0) / total,
  }));
  const mayor = Math.max(...partes.map((p) => p.parte));
  return (
    <div className={s.franjas}>
      <span className="strong">Cómo se reparte tu día</span>
      <ul>
        {partes.map((p) => (
          <li key={p.nombre}>
            <span className={s.franjaNombre}>
              <span className="strong">{p.nombre}</span>
              <span className="muted">{p.rango}</span>
            </span>
            <span className={s.franjaBarra} aria-hidden="true">
              <i
                style={{
                  width: `${(p.parte / mayor) * 100}%`,
                  background: p.desde === 18 ? 'var(--orange)' : undefined,
                }}
              />
            </span>
            <strong className={s.franjaCifra}>{num(p.parte * 100)} %</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** «la 1 p. m.», «las 8 p. m.» */
const aLas = (h: string) => (h.startsWith('1 ') ? 'la ' : 'las ') + h;

export function TarjetaRitmo({ ritmo, curvas, vista, className, perfil24, compacta }: Props) {
  const cliente = vista === 'cliente';
  const titulo = cliente ? '¿De día o de noche?' : 'Ritmo diario';
  if (!ritmo)
    return (
      <Card className={className} aria-labelledby="ritmo">
        <CardTitle id="ritmo">{titulo}</CardTitle>
        <p className="muted">
          No evaluable: {cliente ? 'tu hogar genera' : 'este hogar genera'} energía propia y eso oculta cuánto
          se consume de día.
        </p>
      </Card>
    );
  const m = mezcla(ritmo.dia);
  const metodo = `Mezcla de 2 ritmos aprendidos de los días de todos los hogares (NMF). Explican ${num(curvas.explica * 100)} % de la variación entre días: es una descripción parcial. El porcentaje mide parecido, no energía. Nocturno: menos de 45 % de día; diurno: desde 60 % (cortes nuestros).`;
  if (compacta)
    return (
      <Card className={cx(s.compacta, className)} aria-labelledby="ritmo">
        <div className={s.cabezaCompacta}>
          <IconTile name="analisis" />
          <h2 id="ritmo" className="t-24">
            {titulo}
          </h2>
          <Chip>{NOMBRE_RITMO[ritmo.perfil]} · 2 ritmos NMF</Chip>
        </div>
        <div
          className={s.barra}
          role="img"
          aria-label={`${num(m.dia, 1)} % ritmo de día y ${num(m.noche, 1)} % de noche`}
        >
          <span style={{ flexGrow: m.dia, background: COLOR_RITMO.dia }} />
          <span style={{ flexGrow: m.noche, background: COLOR_RITMO.noche }} />
        </div>
        <div className={s.cifras}>
          <span>
            <strong>{num(m.dia, 1)} %</strong> de día
          </span>
          <span>
            <strong>{num(m.noche, 1)} %</strong> de noche
          </span>
        </div>
        <LineChart
          alto={36}
          eje={EJE_24H}
          series={[
            { id: 'dia', nombre: 'Ritmo de día', valores: curvas.dia, color: COLOR_RITMO.dia },
            { id: 'noche', nombre: 'Ritmo de noche', valores: curvas.noche, color: COLOR_RITMO.noche },
          ]}
          etiquetaX={hora}
          unidad=""
          interpretar={(i) =>
            `${curvas.dia[i] >= curvas.noche[i] ? 'A esta hora pesa más el ritmo de día.' : 'A esta hora pesa más el ritmo de noche.'} ${metodo}`
          }
          descripcion={`Los dos ritmos de referencia: el de día tiene su pico a la ${horaPico(curvas.dia)} y el de noche a las ${horaPico(curvas.noche)}. ${metodo}`}
        />
      </Card>
    );
  const antes = mezcla(ritmo.mitad1).dia;
  const despues = mezcla(ritmo.mitad2).dia;
  const grafica = (
    <>
      <Leyenda
        items={[
          { texto: `Ritmo de día (pico ${horaPico(curvas.dia)})`, color: COLOR_RITMO.dia },
          { texto: `Ritmo de noche (pico ${horaPico(curvas.noche)})`, color: COLOR_RITMO.noche },
        ]}
      />
      <LineChart
        alto={110}
        eje={EJE_24H}
        series={[
          { id: 'dia', nombre: 'Ritmo de día', valores: curvas.dia, color: COLOR_RITMO.dia },
          { id: 'noche', nombre: 'Ritmo de noche', valores: curvas.noche, color: COLOR_RITMO.noche },
        ]}
        etiquetaX={hora}
        unidad=""
        interpretar={(i) =>
          curvas.dia[i] >= curvas.noche[i]
            ? 'A esta hora pesa más la forma de un día activo de día.'
            : 'A esta hora pesa más la forma de un día de noche.'
        }
        descripcion={`Los dos ritmos de referencia: el de día tiene su pico a la ${horaPico(curvas.dia)} y el de noche a las ${horaPico(curvas.noche)}.`}
      />
      <p className="muted">
        {cliente
          ? 'Las líneas son dos formas típicas de usar la energía. Tu porcentaje dice a cuál se parecen más tus días; no es la parte exacta de energía que gastas de día.'
          : metodo}
      </p>
    </>
  );
  return (
    <Card className={cx(cliente && s.cliente, className)} aria-labelledby="ritmo">
      {cliente ? (
        <div className={s.cabezaCompacta}>
          <IconTile name="analisis" />
          <h2 id="ritmo" className="t-24">
            {titulo}
          </h2>
        </div>
      ) : (
        <CardHead>
          <CardTitle id="ritmo">{titulo}</CardTitle>
          <Chip>{NOMBRE_RITMO[ritmo.perfil]}</Chip>
        </CardHead>
      )}
      <div
        className={s.barra}
        role="img"
        aria-label={`${num(m.dia, 1)} % ritmo de día y ${num(m.noche, 1)} % de noche`}
      >
        <span style={{ flexGrow: m.dia, background: COLOR_RITMO.dia }} />
        <span style={{ flexGrow: m.noche, background: COLOR_RITMO.noche }} />
      </div>
      {cliente ? (
        <div className={s.reparto}>
          <span className={s.lado}>
            <strong style={{ color: COLOR_RITMO.dia }}>{num(m.dia, 1)} %</strong>
            <span className="muted">de día</span>
          </span>
          <Chip>{NOMBRE_RITMO[ritmo.perfil]}</Chip>
          <span className={cx(s.lado, s.ladoDer)}>
            <strong style={{ color: COLOR_RITMO.noche }}>{num(m.noche, 1)} %</strong>
            <span className="muted">de noche</span>
          </span>
        </div>
      ) : (
        <div className={s.cifras}>
          <span>
            <strong>{num(m.dia, 1)} %</strong> de día
          </span>
          <span>
            <strong>{num(m.noche, 1)} %</strong> de noche
          </span>
        </div>
      )}
      {ritmo.cambio && (
        <p className={s.cambio}>
          {cliente ? 'Tu rutina cambió' : 'Cambió de ritmo'}: pasó de {num(antes, 1)} % a {num(despues, 1)} %
          de día entre la primera y la segunda mitad del periodo.
        </p>
      )}
      {cliente ? (
        <>
          <p className={cx(s.explica, 'muted')}>
            {m.dia >= m.noche
              ? `Tus días se parecen más a un hogar activo de día: el consumo fuerte llega hacia ${aLas(horaPico(curvas.dia))}`
              : `Tus días se parecen más a un hogar que se activa de noche: el consumo fuerte llega hacia ${aLas(horaPico(curvas.noche))}, cerca de la hora punta.`}
          </p>
          {perfil24 && <Franjas perfil24={perfil24} />}
          <details className={s.detalle}>
            <summary>Ver las dos formas típicas ›</summary>
            {grafica}
          </details>
        </>
      ) : (
        grafica
      )}
    </Card>
  );
}
