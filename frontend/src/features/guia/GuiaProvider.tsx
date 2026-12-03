/**
 * Estado de la guía de cada pantalla: el asistente flotante, el recorrido, el resaltado al llegar con
 * «Llévame allá» y el modo «¿Qué es esto?».
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useRol } from '../../app/RoleProvider';
import { buscarAncla, esperarAncla, tarjetaDe, tituloDe } from './anclas';
import { pantallaDe, type Pantalla, type Paso } from './pantallas';
import { Recorrido, type PasoVivo } from './Recorrido';
import { buscarVista } from './vistas';

interface Guia {
  pantalla: Pantalla;
  abierto: boolean;
  abrir: () => void;
  cerrar: () => void;
  /** Abre el asistente y le hace una pregunta. */
  preguntar: (q: string) => void;
  /** Pregunta pendiente para el asistente (la consume el chat). */
  pendiente: string | null;
  consumirPendiente: () => void;
  iniciarRecorrido: () => void;
  queEs: boolean;
  alternarQueEs: () => void;
  /** «Llévame allá»: abre la pantalla de la vista y resalta su tarjeta. */
  llevar: (vista: string, hogar?: string | null, motivo?: string) => void;
  /** Ir a una ruta desde el chat (cierra el panel en celular). */
  ir: (to: string, estado?: Record<string, string>) => void;
  /** Texto de contexto que acompaña cada pregunta a la IA. */
  contexto: string;
  /** La pantalla tiene recorrido y la persona aún no lo hizo ni lo descartó. */
  recorridoPendiente: boolean;
  /** Ya pasó por alguna pantalla (para saludar solo la primera vez). */
  primeraVez: boolean;
  descartarRecorrido: () => void;
  /** Tarjeta resaltada ahora (recorrido, «Llévame allá» o «¿Qué es esto?»): el bot vuela hacia ella. */
  foco: HTMLElement | null;
}

const Ctx = createContext<Guia | null>(null);

export function useGuia(): Guia | null {
  return useContext(Ctx);
}

const RECORRIDOS = 'ritmo.guia.recorridos';

function leerVistos(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(RECORRIDOS) ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

const esCelular = () => window.matchMedia?.('(max-width: 1023px)').matches ?? false;

interface Activo {
  pasos: PasoVivo[];
  i: number;
  /** Un solo resaltado (llegada o «¿Qué es esto?»), no un recorrido. */
  suelto?: boolean;
}

export function GuiaProvider({ children }: { children: ReactNode }) {
  const { rol } = useRol();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const pantalla = useMemo(() => pantallaDe(rol, pathname), [rol, pathname]);
  const [abierto, setAbierto] = useState(false);
  const [pendiente, setPendiente] = useState<string | null>(null);
  const [activo, setActivo] = useState<Activo | null>(null);
  const [queEs, setQueEs] = useState(false);
  const llegada = useRef<{ ruta: string; paso: Paso } | null>(null);
  // Pantallas cuyo recorrido ya se hizo o se descartó (por rol: «epm:panel», «cliente:inicio»).
  const [vistos, setVistos] = useState<string[]>(leerVistos);
  const clave = `${rol}:${pantalla.id}`;
  const marcarVisto = useCallback((k: string) => {
    setVistos((v) => {
      if (v.includes(k)) return v;
      const nuevos = [...v, k];
      try {
        localStorage.setItem(RECORRIDOS, JSON.stringify(nuevos));
      } catch {
        /* sin almacenamiento: el aviso vuelve en la próxima visita */
      }
      return nuevos;
    });
  }, []);

  const hogarFicha = /^\/epm\/hogar\/(H\d{2})/.exec(pathname)?.[1];
  const delHogar = hogarFicha ? ' del hogar ' + hogarFicha : '';
  const contexto = `[Pantalla actual: ${pantalla.nombre}${delHogar}]`;

  // Al cambiar de pantalla se cierra lo que estaba resaltado.
  useEffect(() => {
    setActivo(null);
    setQueEs(false);
  }, [pathname]);

  // Al llegar con «Llévame allá», espera la tarjeta y la resalta.
  useEffect(() => {
    const l = llegada.current;
    if (!l || l.ruta !== pathname) return;
    llegada.current = null;
    let vigente = true;
    void esperarAncla(l.paso.ancla).then((el) => {
      if (vigente && el) setActivo({ pasos: [{ ...l.paso, el }], i: 0, suelto: true });
    });
    return () => {
      vigente = false;
    };
  }, [pathname]);

  const iniciarRecorrido = useCallback(() => {
    const pasos = pantalla.pasos
      .map((p) => ({ ...p, el: buscarAncla(p.ancla) }))
      .filter((p): p is PasoVivo => p.el != null);
    if (!pasos.length) return;
    marcarVisto(clave);
    setQueEs(false);
    // El panel taparía las tarjetas: se cierra (la conversación se conserva).
    setAbierto(false);
    setActivo({ pasos, i: 0 });
  }, [pantalla, clave, marcarVisto]);

  const llevar = useCallback(
    (vista: string, hogar?: string | null, motivo?: string) => {
      const v = buscarVista(rol, vista);
      if (!v) return;
      const ruta = v.ruta(hogar ?? undefined);
      const conocido = pantallaDe(rol, ruta).pasos.find((p) => p.ancla === v.ancla);
      const paso: Paso = {
        ancla: v.ancla ?? '',
        titulo: conocido?.titulo ?? v.titulo,
        texto: [
          motivo && /[.!?]$/.test(motivo.trim()) ? motivo.trim() : motivo && `${motivo.trim()}.`,
          conocido?.texto,
        ]
          .filter(Boolean)
          .join(' '),
      };
      setAbierto(false);
      if (!v.ancla) return navigate(ruta);
      if (ruta === pathname) {
        void esperarAncla(paso.ancla).then(
          (el) => el && setActivo({ pasos: [{ ...paso, el }], i: 0, suelto: true }),
        );
      } else {
        llegada.current = { ruta, paso };
        navigate(ruta);
      }
    },
    [rol, pathname, navigate],
  );

  const ir = useCallback(
    (to: string, estado?: Record<string, string>) => {
      if (esCelular()) setAbierto(false);
      navigate(to, estado ? { state: estado } : undefined);
    },
    [navigate],
  );

  const preguntar = useCallback((q: string) => {
    setPendiente(q);
    setAbierto(true);
  }, []);

  // «¿Qué es esto?»: tocar una tarjeta la explica, sin activar lo que haya debajo.
  useEffect(() => {
    if (!queEs) return;
    const conocidas = new Set(pantalla.pasos.map((p) => p.ancla));
    const alTocar = (e: MouseEvent) => {
      const t = e.target as Element;
      if (t.closest('[data-guia-ui]')) return;
      const tarjeta = tarjetaDe(t, conocidas);
      if (!tarjeta) return;
      e.preventDefault();
      e.stopPropagation();
      const paso = pantalla.pasos.find((p) => p.ancla === tarjeta.ancla);
      const titulo = paso?.titulo ?? (tituloDe(tarjeta.el) || 'Esta tarjeta');
      setActivo({
        pasos: [
          {
            ancla: tarjeta.ancla ?? '',
            titulo,
            texto:
              paso?.texto ??
              'Aún no tengo una explicación escrita para esta parte. Pídemela y te la explico.',
            el: tarjeta.el,
          },
        ],
        i: 0,
        suelto: true,
      });
    };
    document.addEventListener('click', alTocar, true);
    document.body.classList.add('guia-que-es');
    return () => {
      document.removeEventListener('click', alTocar, true);
      document.body.classList.remove('guia-que-es');
    };
  }, [queEs, pantalla]);

  const valor: Guia = {
    pantalla,
    abierto,
    abrir: () => setAbierto(true),
    cerrar: () => setAbierto(false),
    preguntar,
    pendiente,
    consumirPendiente: () => setPendiente(null),
    iniciarRecorrido,
    queEs,
    alternarQueEs: () => {
      setActivo(null);
      setQueEs((x) => {
        if (!x && esCelular()) setAbierto(false);
        return !x;
      });
    },
    llevar,
    ir,
    contexto,
    recorridoPendiente: pantalla.pasos.length > 0 && !vistos.includes(clave),
    primeraVez: vistos.length === 0,
    descartarRecorrido: () => marcarVisto(clave),
    foco: activo?.pasos[activo.i]?.el ?? null,
  };

  const paso = activo?.pasos[activo.i];
  return (
    <Ctx.Provider value={valor}>
      {children}
      {activo && paso && (
        <Recorrido
          paso={paso}
          indice={activo.i}
          total={activo.pasos.length}
          suelto={activo.suelto}
          onAnterior={() => setActivo((a) => a && { ...a, i: Math.max(0, a.i - 1) })}
          onSiguiente={() => setActivo((a) => (a && a.i < a.pasos.length - 1 ? { ...a, i: a.i + 1 } : null))}
          // Cerrar la explicación (Entendido, ×, Esc o tocar fuera) también termina «¿Qué es esto?»
          onCerrar={() => {
            setActivo(null);
            setQueEs(false);
          }}
          onPreguntar={() => {
            setActivo(null);
            setQueEs(false);
            preguntar(`Explícame en palabras sencillas «${paso.titulo}» de esta pantalla.`);
          }}
        />
      )}
    </Ctx.Provider>
  );
}
