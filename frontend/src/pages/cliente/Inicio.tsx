import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { useCliente } from '../../app/RoleProvider';
import { RUTAS } from '../../config/routes';
import { capital, mesAnio, mesNombre, num, pesos } from '../../domain/formato';
import type { HogarCliente } from '../../domain/types';
import { frenteAlMesAnterior } from '../../features/hogar/consumo';
import { EscenaHogar } from '../../features/hogar/EscenaHogar';
import { NotaResumen, SubindicesCompactos } from '../../features/ice/Nota';
import { textosSubindices } from '../../features/ice/textos';
import { useServicio } from '../../services/useServicio';
import { Card, CardTitle, Cifra, cx, Stat, TextLink } from '../../ui';
import g from '../pages.module.css';

const ORDEN_INICIO = ['punta', 'regularidad', 'reactiva', 'similares'];

function Contenido({ h }: { h: HogarCliente }) {
  const subs = textosSubindices(h)
    .filter((x) => x.clave !== 'permanente')
    .sort((a, b) => ORDEN_INICIO.indexOf(a.clave) - ORDEN_INICIO.indexOf(b.clave));
  const ref = h.mesReferencia;
  const mes = mesNombre(ref.mes);
  const siguiente = h.plan[0];
  return (
    <div className={cx(g.grid, g.alto, g.filaFlexible)}>
      <Card className={cx(g.c3, g.m1, g.mo2, g.llenar)}>
        <NotaResumen ice={h.ice} banda={h.banda} similares={h.similares.ice} />
        <div className="solo-pc">
          <TextLink to={RUTAS.cliente.nota}>Qué sube o baja mi nota</TextLink>
        </div>
      </Card>

      <div className={cx(g.c6, g.mo1, g.llenar)} style={{ display: 'flex', flexDirection: 'column' }}>
        <EscenaHogar perfil24={h.perfil24} pistas={h.pistas} inyecta={h.inyecta} className={g.llenar} />
      </div>

      <Card className={cx(g.c3, 'solo-pc', g.llenar)} aria-labelledby="mueve">
        <CardTitle id="mueve">Qué mueve tu nota</CardTitle>
        <div className={g.scrollInterno}>
          <SubindicesCompactos subs={subs} />
        </div>
      </Card>

      <Card className={cx(g.c3, g.m1, g.mo4)}>
        <Stat
          label={
            <>
              <span className="solo-pc">Consumo en {mes}</span>
              <span className="solo-movil">{capital(mes)}</span>
            </>
          }
          nota={<span className="solo-pc">{frenteAlMesAnterior(h)}</span>}
        >
          <Cifra valor={ref.kwh} formato={(x) => num(x)} unidad="kWh" />
        </Stat>
      </Card>
      <Card className={cx(g.c3, 'solo-pc')}>
        <Stat
          label="Consumo permanente"
          nota={`${num(h.permanenteKwh * 24 * 30.4)} kWh al mes sin que nadie use nada`}
        >
          <Cifra valor={h.permanenteKwh} formato={(x) => num(x, 2)} unidad="kWh/h" />
        </Stat>
      </Card>
      <Card className={cx(g.c3, g.m1, g.mo5)}>
        <Stat label="En hora punta" nota={<span className="solo-pc">De 6 a 10 p. m., la hora más cara</span>}>
          <Cifra valor={h.pctPunta * 100} formato={(x) => `${num(x)} %`} color="var(--orange)" />
        </Stat>
      </Card>
      <Card tono="oscura" className={cx(g.c3, g.m1, g.mo3)}>
        <Stat
          label={
            <>
              <span className="solo-pc">Podrías ahorrar</span>
              <span className="solo-movil">Ahorro posible</span>
            </>
          }
          nota={<span className="solo-pc">≈ {pesos(h.ahorro.pesosMes)} · estimación</span>}
        >
          <Cifra
            valor={h.ahorro.kwhMes}
            formato={(x) => num(x)}
            prefijo="≈ "
            unidad="kWh/mes"
            color="var(--lime)"
          />
        </Stat>
        <span className="solo-pc">
          <TextLink to={RUTAS.cliente.plan} claro>
            Ver mi plan
          </TextLink>
        </span>
      </Card>

      {siguiente && (
        <Card className={cx('solo-movil', g.mo6)}>
          <div className={g.paso}>
            <span className={g.numPaso}>1</span>
            <div className={g.texto2}>
              <span className={g.verde}>Tu siguiente paso</span>
              <span className="strong">{siguiente.titulo}</span>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}

export default function Inicio() {
  const cliente = useCliente();
  const r = useServicio(() => cliente.hogar(), [cliente]);
  const sub =
    r.estado === 'listo'
      ? `Hogar ${r.datos.id} · datos del reto hasta ${mesAnio(r.datos.mesReferencia.mes)}`
      : `Hogar ${cliente.hogarId}`;
  return (
    <Pagina
      titulo="Hola, este es el ritmo de tu hogar"
      tituloMovil={`Hola, ${cliente.hogarId}`}
      subtitulo={sub}
    >
      <ConDatos r={r} forma="escena">
        {(h) => <Contenido h={h} />}
      </ConDatos>
    </Pagina>
  );
}
