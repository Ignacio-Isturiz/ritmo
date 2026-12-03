import { useState } from 'react';
import { RUTAS } from '../../config/routes';
import { CONCEPTOS, SENALES } from '../../domain/catalogo';
import { num, pct, pesos } from '../../domain/formato';
import type { HogarCliente, LineaRecibo, Recibo } from '../../domain/types';
import { Button, ButtonLink, Card, Cifra, cx, IconTile, Slider } from '../../ui';
import { Glyph } from '../../ui/Glyph';
import s from './recibo.module.css';

const DE_TI = new Set<LineaRecibo['concepto']>(['activa', 'reactiva']);

/**
 * Qué parte del recibo depende del hogar y cuánto bajaría si gasta menos. El cálculo es simple y
 * transparente: kWh que dejas de usar × lo que te cobran por kWh. El subsidio y los cargos fijos no
 * cambian en esta estimación.
 */
export function QuePuedesCambiar({
  h,
  r,
  className,
}: {
  h: Pick<HogarCliente, 'ahorro'>;
  r: Recibo;
  className?: string;
}) {
  const activa = r.lineas.find((l) => l.concepto === 'activa');
  const reactiva = r.lineas.find((l) => l.concepto === 'reactiva' && l.total > 0);
  const deTi = r.lineas.filter((l) => DE_TI.has(l.concepto)).reduce((a, l) => a + l.total, 0);
  const fijo = r.valor - deTi;
  const planPct = activa?.cantidad ? Math.min(40, Math.round((h.ahorro.kwhMes / activa.cantidad) * 100)) : 0;
  const [menos, setMenos] = useState(planPct || 10);

  const kwhMenos = ((activa?.cantidad ?? 0) * menos) / 100;
  const ahorro = kwhMenos * (activa?.unitario ?? 0);

  return (
    <Card className={cx(s.cambiar, className)} aria-labelledby="cambiar">
      <div className={s.cambiarCabeza}>
        <IconTile name="recibo" />
        <h2 id="cambiar" className="t-24">
          Qué puedes cambiar
        </h2>
      </div>

      <div className={s.reparto}>
        <div className={s.repartoBarra} aria-hidden="true">
          <span style={{ flexGrow: Math.abs(deTi), background: CONCEPTOS.activa.color }} />
          <span style={{ flexGrow: Math.max(0, Math.abs(fijo)), background: 'var(--line)' }} />
        </div>
        <dl className={s.repartoCifras}>
          <div>
            <dt>Depende de ti</dt>
            <dd>
              <Cifra valor={deTi} formato={pesos} color="var(--green)" />
            </dd>
            <dd className={s.repartoNota}>Energía activa y reactiva</dd>
          </div>
          <div>
            <dt>Fijo o del Estado</dt>
            <dd>
              <Cifra valor={fijo} formato={pesos} />
            </dd>
            <dd className={s.repartoNota}>
              {fijo < 0 ? 'Tu subsidio pesa más que el alumbrado' : 'Alumbrado, subsidio y contribución'}
            </dd>
          </div>
        </dl>
      </div>

      {activa && (
        <div className={s.simula}>
          <div className={s.simulaCab}>
            <span className="strong">Si gastas {menos} % menos energía</span>
            <span className={s.simulaAhorro}>−{pesos(ahorro)}</span>
          </div>
          <Slider
            valor={menos}
            min={0}
            max={40}
            onCambio={setMenos}
            label="Porcentaje de energía que dejas de usar"
            texto={`${menos} % menos: ahorras ${pesos(ahorro)}`}
          />
          <p className={s.simulaTexto}>
            Son {num(kwhMenos, 1)} kWh menos a {pesos(activa.unitario)} cada uno: tu recibo quedaría en{' '}
            <strong>{pesos(r.valor - ahorro)}</strong>.{menos === planPct && ' Es lo que logra tu plan.'}
          </p>
          {planPct > 0 && menos !== planPct && (
            <Button variante="outline" pequeno onClick={() => setMenos(planPct)}>
              Ver lo que logra mi plan ({planPct} %)
            </Button>
          )}
        </div>
      )}

      {reactiva && (
        <div className={s.reactiva}>
          <Glyph name="motores" color={SENALES.motores.color} />
          <p>
            <strong>Reactiva en exceso: {pesos(reactiva.total)}</strong> ({pct(reactiva.total / r.valor)} del
            recibo). Algunos motores toman energía que no usan; si pasa del límite, se cobra aparte.
          </p>
        </div>
      )}

      <div className={s.botones}>
        <ButtonLink to={RUTAS.cliente.plan} variante="lime">
          Ver mi plan
        </ButtonLink>
        <ButtonLink
          to={`${RUTAS.cliente.chat}?q=${encodeURIComponent('¿Cómo puedo bajar mi recibo?')}`}
          variante="outline"
        >
          Preguntar a Ritmo
        </ButtonLink>
      </div>
    </Card>
  );
}
