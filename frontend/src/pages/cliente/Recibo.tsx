import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { useCliente } from '../../app/RoleProvider';
import { StackBar } from '../../charts/Bars';
import { RUTAS } from '../../config/routes';
import { TABS } from '../../config/tabs';
import { CONCEPTOS, CONFIANZA, SENALES } from '../../domain/catalogo';
import { capital, diaMesCorto, num, pct, pesos } from '../../domain/formato';
import type { HogarCliente } from '../../domain/types';
import { detalleLinea, lineasOrdenadas, mesRecibo } from '../../features/recibo/recibo';
import s from '../../features/recibo/recibo.module.css';
import { useServicio } from '../../services/useServicio';
import { Aviso, ButtonLink, Card, CardTitle, Chip, Cifra, cx, EmptyState, Stat, TabsRutas } from '../../ui';
import { Glyph } from '../../ui/Glyph';
import g from '../pages.module.css';

function Contenido({ h }: { h: HogarCliente }) {
  const r = h.recibo;
  if (!r)
    return (
      <EmptyState
        titulo="Todavía no tenemos un recibo tuyo"
        texto="Cuando llegue el primero, aquí te explicamos cada cobro."
      />
    );
  const lineas = lineasOrdenadas(r);
  const reactiva = lineas.find((l) => l.concepto === 'reactiva');
  const motores = h.pistas.find((p) => p.senal === 'motores');
  const estado = r.estado === 'Pendiente' ? `Pendiente · vence el ${diaMesCorto(r.vence)}` : r.estado;
  return (
    <>
      <div className={g.grid}>
        <Card className={g.c7} aria-labelledby="recibo">
          <div className={g.entre} style={{ alignItems: 'flex-start' }}>
            <span className="muted" id="recibo">
              <span className="solo-pc">Recibo de {mesRecibo(r)}</span>
              <span className="solo-movil">{capital(mesRecibo(r).replace(' de ', ' '))}</span>
            </span>
            <Chip tono={r.estado === 'Pendiente' ? 'atencion' : 'positivo'}>
              <span className="solo-pc">{estado}</span>
              <span className="solo-movil">{r.estado}</span>
            </Chip>
          </div>
          <Cifra valor={r.valor} formato={pesos} />
          <div className="solo-pc">
            <StackBar
              alto={20}
              partes={lineas
                .filter((l) => l.total > 0)
                .map((l) => ({ valor: l.total, color: CONCEPTOS[l.concepto].color }))}
              descripcion={lineas.map((l) => `${CONCEPTOS[l.concepto].nombre} ${pesos(l.total)}`).join(', ')}
            />
          </div>
          <ul className={s.lineas}>
            {lineas.map((l) => (
              <li key={l.concepto} className={s.linea}>
                <span
                  className={cx(s.cuadro, 'solo-pc')}
                  style={{ background: CONCEPTOS[l.concepto].color }}
                  aria-hidden="true"
                />
                <div className={g.texto2}>
                  <span className="strong">{CONCEPTOS[l.concepto].nombre}</span>
                  <span className="muted solo-pc">{detalleLinea(l)}</span>
                </div>
                <span className={s.monto} style={l.total < 0 ? { color: 'var(--green)' } : undefined}>
                  {pesos(l.total)}
                </span>
              </li>
            ))}
          </ul>
        </Card>

        <Card className={g.c5} aria-labelledby="reactiva">
          <div className={g.fila}>
            <Glyph name="motores" color={SENALES.motores.color} />
            <CardTitle id="reactiva">
              <span className="solo-pc">Energía reactiva en exceso</span>
              <span className="solo-movil">
                Reactiva en exceso{reactiva ? `: ${pesos(reactiva.total)}` : ''}
              </span>
            </CardTitle>
          </div>
          <p className="muted">
            <span className="solo-pc">
              Algunos aparatos con motor toman energía que no convierten en trabajo. Si pasa del límite
              permitido, se cobra aparte.
            </span>
            <span className="solo-movil">Energía que algunos motores toman y no usan.</span>
          </p>
          {reactiva ? (
            <div className="solo-pc">
              <div className={s.dosCifras}>
                <Card tono="blanca" style={{ background: 'var(--bg)', padding: '12px 14px' }}>
                  <Stat label="Este mes">
                    <Cifra valor={reactiva.cantidad} formato={(x) => num(x, 2)} unidad="kWh" mediana />
                  </Stat>
                </Card>
                <Card tono="blanca" style={{ background: 'var(--bg)', padding: '12px 14px' }}>
                  <Stat label="Te costó">
                    <Cifra valor={reactiva.total} formato={pesos} mediana />
                  </Stat>
                </Card>
              </div>
              <p className="muted" style={{ marginTop: 12 }}>
                Es el {pct(reactiva.total / r.valor)} de tu recibo.
                {motores && motores.confianza !== 'sin'
                  ? ` La pista de motores tiene ${CONFIANZA[motores.confianza].texto.toLowerCase()}.`
                  : ''}
              </p>
            </div>
          ) : (
            <p className="muted">Este mes no te cobraron reactiva en exceso.</p>
          )}
          <div className={cx(s.botones, 'solo-pc')}>
            <ButtonLink to={RUTAS.cliente.pistas} variante="outline" pequeno>
              Ver la pista de motores
            </ButtonLink>
            <ButtonLink
              to={`${RUTAS.cliente.chat}?q=${encodeURIComponent('¿Por qué me cobran reactiva?')}`}
              variante="outline"
              pequeno
            >
              Preguntar a Ritmo
            </ButtonLink>
          </div>
        </Card>
      </div>
      <Aviso chip="Aviso">
        Explicación con datos del reto. No es tu factura oficial. RITMO no recibe pagos.
      </Aviso>
    </>
  );
}

export default function Recibo() {
  const cliente = useCliente();
  const r = useServicio(() => cliente.hogar(), [cliente]);
  return (
    <Pagina titulo="Recibo" subtitulo="Qué te cobran y por qué">
      <TabsRutas label="Recibo" items={TABS.recibo} />
      <ConDatos r={r}>{(h) => <Contenido h={h} />}</ConDatos>
    </Pagina>
  );
}
