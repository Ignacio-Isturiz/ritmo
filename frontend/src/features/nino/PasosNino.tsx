import { Card, cx } from '../../ui';
import s from './nino.module.css';
import { PASOS_NINO } from './nino';

/** Los 3 pasos que explican por qué importa la punta durante El Niño. */
export function PasosNino() {
  return (
    <Card className={s.card}>
      <ol className={s.pasos}>
        {PASOS_NINO.map((x, i) => (
          <li key={x.titulo} className={s.paso}>
            <span className={cx(s.num, i < 2 && s.numOscuro)}>{i + 1}</span>
            <span className={s.texto}>
              <span className="strong">{x.titulo}</span>
              <span className="muted">{x.texto}</span>
            </span>
          </li>
        ))}
      </ol>
    </Card>
  );
}
