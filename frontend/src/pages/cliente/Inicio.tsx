import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { useCliente } from '../../app/RoleProvider';
import { RUTAS } from '../../config/routes';
import { capital, mesAnio, mesNombre, num, pct, pesos } from '../../domain/formato';
import type { HogarCliente } from '../../domain/types';
import { frenteAlMesAnterior } from '../../features/hogar/consumo';
import { EscenaHogar } from '../../features/hogar/EscenaHogar';
import { NotaResumen } from '../../features/ice/Nota';
import { SenalesResumen } from '../../features/nilm/SenalesResumen';
import { UsosCard } from '../../features/nilm/UsosCard';
import usos from '../../features/nilm/usos.module.css';
import { useServicio } from '../../services/useServicio';
import { Card, Cifra, cx, Stat, TextLink } from '../../ui';
import g from '../pages.module.css';

function Contenido({ h }: { h: HogarCliente }) {
  const ref = h.mesReferencia;
  const mes = mesNombre(ref.mes);
  const siguiente = h.plan[0];
  return (
    <div className={cx(g.grid, g.alto, g.filaFlexible)}>
      <Card className={cx(g.c3, g.m1, g.mo2, g.llenar)} data-guia="nota-inicio">
        <NotaResumen ice={h.ice} banda={h.banda} similares={h.iceSimilares} />
        <div className="solo-pc">
          <TextLink to={RUTAS.cliente.nota}>Qué sube o baja mi nota</TextLink>
        </div>
      </Card>

      {/* PC estrecho o con zoom: la casa a lo ancho arriba; debajo, la nota junto a los usos */}
      <div
        className={cx(g.c5, g.mo1, g.llenar, g.estrechoPrimero)}
        style={{ display: 'flex', flexDirection: 'column' }}
        data-guia="casa"
      >
        <EscenaHogar perfil24={h.perfil24} pistas={h.pistas} inyecta={h.inyecta} className={g.llenar} />
      </div>

      <UsosCard h={h} className={cx(g.c4, g.mo6, g.llenar, g.estrechoMitad, usos.inicio)}>
        <SenalesResumen pistas={h.pistas} />
        <TextLink to={RUTAS.cliente.pistas}>Ver todas las pistas</TextLink>
      </UsosCard>

      <Card className={cx(g.c3, g.m1, g.mo4)} data-guia="consumo-mes">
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
      <Card className={cx(g.c3, 'solo-pc')} data-guia="permanente">
        <Stat
          label="Consumo permanente"
          nota={`El ${pct(h.pctPermanente)} de tu consumo, aunque nadie use nada`}
        >
          <Cifra valor={h.permanenteKw} formato={(x) => num(x, 2)} unidad="kW" />
        </Stat>
      </Card>
      <Card className={cx(g.c3, g.m1, g.mo5)} data-guia="punta">
        <Stat label="En hora punta" nota={<span className="solo-pc">De 6 a 9 p. m., la hora más cara</span>}>
          <Cifra valor={h.pctPunta * 100} formato={(x) => `${num(x)} %`} color="var(--orange)" />
        </Stat>
      </Card>
      <Card tono="oscura" className={cx(g.c3, g.m1, g.mo3)} data-guia="ahorro">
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
            formato={(x) => num(x, 1)}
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
        <Card className={cx('solo-movil', g.mo7)}>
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
