/** Respuesta del chat con IA: texto en vivo, gráficas, ilustraciones, informes y fuentes. */
import { useNavigate } from 'react-router-dom';
import { GraficaDatos } from '../../charts/GraficaDatos';
import { useRol } from '../../app/RoleProvider';
import { useGuia } from '../guia/GuiaProvider';
import { buscarVista } from '../guia/vistas';
import { Simbolo } from '../../ui/Logo';
import s from './chat.module.css';
import { Ilustracion } from './Ilustracion';
import { excelDeInforme, excelDeTabla } from './informe';
import { InformeHoja, TablaInforme } from './InformeHoja';
import { Procesando } from './Procesando';
import type { BloqueGrafica, BloqueInforme, BloqueVista, RespuestaIA } from './servidor';
import { Texto } from './Texto';

type Imprimir = (titulo: string, nodo: React.ReactNode) => void;

function Grafica({ b }: { b: BloqueGrafica }) {
  return (
    <div className={s.bloque}>
      <GraficaDatos d={b} />
      <details className={s.datos}>
        <summary>Ver datos</summary>
        <div className={s.papel}>
          <TablaInforme t={b} maximo={50} />
        </div>
        <button type="button" className={s.accion} onClick={() => void excelDeTabla(b.titulo, b)}>
          Descargar datos en Excel
        </button>
      </details>
    </div>
  );
}

function TarjetaInforme({ b, imprimir }: { b: BloqueInforme; imprimir: Imprimir }) {
  return (
    <div className={s.informe}>
      <strong>{b.titulo}</strong>
      <ul className={s.lista}>
        {b.secciones.map((x, i) => (
          <li key={i}>
            {x.titulo}
            {x.tabla ? ` · ${x.tabla.filas.length} filas` : ''}
          </li>
        ))}
      </ul>
      <div className={s.acciones}>
        {b.formatos.includes('pdf') && (
          <button
            type="button"
            className={s.accion}
            onClick={() => imprimir(b.titulo, <InformeHoja b={b} />)}
          >
            Guardar en PDF
          </button>
        )}
        {b.formatos.includes('xlsx') && (
          <button type="button" className={s.accion} onClick={() => void excelDeInforme(b)}>
            Descargar Excel
          </button>
        )}
      </div>
    </div>
  );
}

/** «Llévame allá»: abre la pantalla donde se ve la respuesta y resalta la tarjeta. */
function Vista({ b }: { b: BloqueVista }) {
  const guia = useGuia();
  const { rol } = useRol();
  const navigate = useNavigate();
  const v = buscarVista(rol, b.vista);
  if (!v) return null;
  const ir = () => (guia ? guia.llevar(b.vista, b.hogar, b.motivo) : navigate(v.ruta(b.hogar ?? undefined)));
  return (
    <div className={s.acciones}>
      <button type="button" className={s.accion} onClick={ir}>
        Llévame allá: {b.vista === 'ficha' && b.hogar ? `ficha de ${b.hogar}` : v.titulo} ›
      </button>
    </div>
  );
}

function Parte({ p, imprimir }: { p: RespuestaIA['partes'][number]; imprimir: Imprimir }) {
  if (p.tipo === 'texto') return <Texto texto={p.texto} />;
  if (p.tipo === 'grafica') return <Grafica b={p} />;
  if (p.tipo === 'ilustracion') return <Ilustracion b={p} />;
  if (p.tipo === 'vista') return <Vista b={p} />;
  return <TarjetaInforme b={p} imprimir={imprimir} />;
}

export function RespuestaViva({ r, imprimir }: { r: RespuestaIA; imprimir: Imprimir }) {
  const ancha = r.partes.some((p) => p.tipo !== 'texto' && p.tipo !== 'vista');
  return (
    <div className={`${s.bot} ${ancha ? s.botAncho : ''}`}>
      <span className={s.avatar} aria-hidden="true">
        <Simbolo size={26} />
      </span>
      <div className={s.burbuja}>
        {r.partes.map((p, i) => (
          <Parte key={i} p={p} imprimir={imprimir} />
        ))}
        {!r.listo && <Procesando haciendo={r.haciendo} />}
        {r.error && (
          <p className={s.fallo} role="alert">
            {r.error}
          </p>
        )}
        {r.listo && r.fuentes.length > 0 && <span className={s.fuente}>Fuente: {r.fuentes.join(' · ')}</span>}
      </div>
    </div>
  );
}
