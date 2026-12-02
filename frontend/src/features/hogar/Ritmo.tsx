import { EJE_24H, Leyenda, LineChart } from '../../charts/LineChart';
import { hora, num } from '../../domain/formato';
import type { RitmoHogar, Sistema } from '../../domain/types';
import { Card, CardHead, CardTitle, Chip } from '../../ui';
import { COLOR_RITMO, horaPico, mezcla, NOMBRE_RITMO } from './mezclaRitmo';
import s from './ritmo.module.css';

interface Props {
  ritmo: RitmoHogar | null;
  curvas: Sistema['ritmos'];
  /** `cliente`: habla de «tu hogar» y evita términos técnicos. */
  vista: 'cliente' | 'epm';
  className?: string;
}

export function TarjetaRitmo({ ritmo, curvas, vista, className }: Props) {
  const cliente = vista === 'cliente';
  const titulo = cliente ? 'Tu ritmo: ¿de día o de noche?' : 'Ritmo diario';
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
  const antes = mezcla(ritmo.mitad1).dia;
  const despues = mezcla(ritmo.mitad2).dia;
  return (
    <Card className={className} aria-labelledby="ritmo">
      <CardHead>
        <CardTitle id="ritmo">{titulo}</CardTitle>
        <Chip>{NOMBRE_RITMO[ritmo.perfil]}</Chip>
      </CardHead>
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
      {ritmo.cambio && (
        <p className={s.cambio}>
          {cliente ? 'Tu rutina cambió' : 'Cambió de ritmo'}: pasó de {num(antes, 1)} % a {num(despues, 1)} %
          de día entre la primera y la segunda mitad del periodo.
        </p>
      )}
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
          : `Mezcla de 2 ritmos aprendidos de los días de todos los hogares (NMF). Explican ${num(curvas.explica * 100)} % de la variación entre días: es una descripción parcial. El porcentaje mide parecido, no energía. Nocturno: menos de 45 % de día; diurno: desde 60 % (cortes nuestros).`}
      </p>
    </Card>
  );
}
