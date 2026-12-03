import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { RUTAS } from '../../config/routes';
import { SEGMENTOS } from '../../domain/catalogo';
import { fechaCorta, hora, mesAnio, num, pct } from '../../domain/formato';
import { prioridades } from '../../domain/prioridad';
import type { Alerta, HogarDatos, Sistema } from '../../domain/types';
import { aCasa, BarrioCard } from '../../features/barrio/BarrioCard';
import { UsosCard } from '../../features/nilm/UsosCard';
import { epmService } from '../../services/epmService';
import { useServicio } from '../../services/useServicio';
import { AlertCard, Card, cx, Icon3D, StatCard, type ItemAlerta } from '../../ui';
import g from '../pages.module.css';
import p from './epm.module.css';

/** «Ir a hogar»: escribe un código (H21) y Enter abre su ficha. */
function IrAHogar({ ids }: { ids: string[] }) {
  const navigate = useNavigate();
  const [texto, setTexto] = useState('');
  const [error, setError] = useState(false);
  const ir = (e: FormEvent) => {
    e.preventDefault();
    const q = texto.trim().toUpperCase();
    const id = ids.find((x) => x === q || x === `H${q.padStart(2, '0')}`);
    if (!id) return setError(true);
    navigate(RUTAS.epm.hogar(id), { state: { desde: 'panel' } });
  };
  return (
    <form className={cx(p.pildora, p.irHogar, error && p.pildoraError)} onSubmit={ir} role="search">
      <Icon3D name="hogares" size={22} />
      <label htmlFor="ir-hogar" className="sr-only">
        Ir a la ficha de un hogar (escribe su código y pulsa Enter)
      </label>
      <input
        id="ir-hogar"
        value={texto}
        onChange={(e) => {
          setTexto(e.target.value);
          setError(false);
        }}
        placeholder={`Ir a hogar: ${ids.at(-2) ?? ids[0]}`}
        autoComplete="off"
        aria-invalid={error}
        list="ids-hogares"
      />
      <datalist id="ids-hogares">
        {ids.map((id) => (
          <option key={id} value={id} />
        ))}
      </datalist>
    </form>
  );
}

/**
 * Alertas del sistema en formato «título · texto». Las de «consumo casi cero» de varios hogares se
 * juntan en una sola fila. Los textos salen tal cual de los datos.
 */
function filasAlertas(alertas: Alerta[]): ItemAlerta[] {
  const filas: ItemAlerta[] = [];
  const ceros = alertas.filter((a) => a.hogar && /días con consumo casi cero/.test(a.texto));
  for (const a of alertas) {
    if (ceros.includes(a)) continue;
    const grupo = /^(\d+ hogares) con (.+?): (.+)$/.exec(a.texto);
    if (grupo) {
      const [, quienes, que, resto] = grupo;
      filas.push({
        icono: 'pistas',
        titulo: `${quienes} · ${que}`,
        texto: resto.charAt(0).toUpperCase() + resto.slice(1),
        to: RUTAS.epm.prioridades,
      });
    } else if (a.hogar && /mora/.test(a.texto)) {
      filas.push({
        icono: 'alerta',
        tono: 'alerta',
        titulo: `${a.hogar} · mora`,
        texto: a.texto,
        to: RUTAS.epm.hogar(a.hogar),
      });
    } else {
      filas.push({
        icono: 'alerta',
        titulo: a.hogar ?? 'Aviso',
        texto: a.texto,
        to: a.hogar ? RUTAS.epm.hogar(a.hogar) : undefined,
      });
    }
  }
  if (ceros.length) {
    const ids = ceros.map((a) => a.hogar!);
    const dias = ceros.map((a) => /^(\d+)/.exec(a.texto)?.[1] ?? '');
    const y = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}` : xs[0]);
    filas.push({
      icono: 'consumo',
      titulo: `${y(ids)} · consumo casi en cero`,
      texto: `${y(dias)} días con consumo casi cero.`,
      to: RUTAS.epm.hogar(ids[0]),
    });
  }
  return filas;
}

/** Panel: cifras arriba; el barrio a la izquierda; en qué se va y las alertas a la derecha. */
function Contenido({ hogares, sistema }: { hogares: HogarDatos[]; sistema: Sistema }) {
  const primero = prioridades(hogares)[0]?.hogar ?? hogares[0];
  const [sel, setSel] = useState<string>(primero.id);
  const h = hogares.find((x) => x.id === sel)!;
  const casas = useMemo(() => hogares.map(aCasa), [hogares]);
  const nino = sistema.nino.escenarios.find((e) => e.central)!;
  const consumo = hogares.reduce((a, x) => a + x.kwhMes, 0) / hogares.length;
  const ice = hogares.reduce((a, x) => a + x.ice, 0) / hogares.length;
  const sobre60 = hogares.filter((x) => x.ice >= 60).length;
  const alto = hogares.filter((x) => x.mora.nivel === 'alto').length;
  const medios = hogares.filter((x) => x.mora.nivel === 'medio').length;
  const pico = sistema.perfilPromedio.indexOf(Math.max(...sistema.perfilPromedio));
  const segs = sistema.segmentos.filter((s) => s.n > 0).length;
  const abrirFicha = { pathname: RUTAS.epm.hogar(h.id) };

  return (
    <div className={p.panel}>
      <div className={p.kpis} data-guia="kpis">
        <StatCard
          icono="hogares"
          label="Hogares"
          valor={hogares.length}
          formato={(x) => num(x)}
          nota={`${segs} segmentos de consumo`}
        />
        <StatCard
          icono="consumo"
          label="Consumo promedio"
          valor={consumo}
          formato={(x) => num(x)}
          unidad="kWh"
          nota={`Al mes · punta a las ${hora(pico)}`}
        />
        <StatCard
          icono="nota"
          label="ICE promedio"
          valor={ice}
          formato={(x) => num(x)}
          unidad="/100"
          nota={`${sobre60} de ${hogares.length} hogares sobre 60`}
        />
        <StatCard
          icono="alerta"
          tonoIcono="orange"
          label="Riesgo de mora"
          valor={alto + medios}
          formato={(x) => num(x)}
          unidad="hogares"
          color="var(--orange)"
          nota={`${alto} alto · ${medios} medio`}
        />
        <StatCard
          icono="nino"
          label="Ahorro El Niño"
          oscura
          valor={nino.ahorroKwhMes}
          formato={(x) => num(x)}
          unidad="kWh"
          nota={`Al mes, si las ${hogares.length} cumplen`}
        />
      </div>

      <div className={p.cuerpo}>
        <div className={p.barrio} data-guia="barrio">
          <BarrioCard
            casas={casas}
            perfilPromedio={sistema.perfilPromedio}
            seleccion={sel}
            onSeleccion={setSel}
            hogares={hogares}
            rotulo={
              <>
                <span id="sel">Hogar seleccionado</span>
                <span className={p.selTitulo} aria-live="polite">
                  {h.id} · {SEGMENTOS[h.segmento].nombre}
                </span>
                <span>
                  ICE {num(h.ice, 1)} · {num(h.kwhMes)} kWh/mes · mora {pct(h.mora.prob)}
                </span>
                <Link to={abrirFicha} state={{ desde: 'panel' }}>
                  Abrir ficha ›
                </Link>
              </>
            }
          />
        </div>
        <div className={p.lateral}>
          <Card className="solo-movil">
            <Link
              to={abrirFicha}
              state={{ desde: 'panel' }}
              className={g.entre}
              style={{ textDecoration: 'none' }}
            >
              <span className={g.texto2}>
                <span className="t-24">
                  {h.id} · ICE {h.ice}
                </span>
                <span className="muted">
                  {SEGMENTOS[h.segmento].nombre} · mora {pct(h.mora.prob)}
                </span>
              </span>
              <span className="strong" style={{ color: 'var(--green)' }}>
                Abrir ›
              </span>
            </Link>
          </Card>
          <UsosCard h={h} titulo="En qué se va su energía" />
          <AlertCard
            titulo="Alertas"
            enlace={{ to: RUTAS.epm.prioridades, texto: 'Ver todas' }}
            items={filasAlertas(sistema.alertas)}
            className={p.alertasCard}
            data-guia="alertas"
          />
        </div>
      </div>
    </div>
  );
}

export default function Panel() {
  const r = useServicio(() => Promise.all([epmService.hogares(), epmService.sistema()]), []);
  const sistema = r.estado === 'listo' ? r.datos[1] : null;
  const ids = r.estado === 'listo' ? r.datos[0].map((x) => x.id).sort((a, b) => a.localeCompare(b)) : [];
  const periodo = sistema?.periodo;
  return (
    <Pagina
      titulo="Panel general"
      tituloMovil="Panel"
      subtitulo={
        periodo &&
        `${sistema.hogares} hogares · datos del reto de ${mesAnio(periodo.desde.slice(0, 7))} a ${mesAnio(periodo.hasta.slice(0, 7))}`
      }
      accion={
        periodo && (
          <div className={cx(p.acciones, 'solo-pc')}>
            <IrAHogar ids={ids} />
            <span className={cx(p.pildora, 'strong')}>
              <Icon3D name="consumo" size={22} />
              Datos al {fechaCorta(periodo.hasta)}
            </span>
          </div>
        )
      }
    >
      <ConDatos r={r} forma="escena">
        {([hogares, s]) => <Contenido hogares={hogares} sistema={s} />}
      </ConDatos>
    </Pagina>
  );
}
