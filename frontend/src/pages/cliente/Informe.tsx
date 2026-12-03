import { useState } from 'react';
import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { useCliente } from '../../app/RoleProvider';
import { capital, mesAnio, num, pesos } from '../../domain/formato';
import type { HogarCliente } from '../../domain/types';
import { HojaPrevia, paginasInformeCliente } from '../../features/reportes/InformeCliente';
import s from '../../features/reportes/hoja.module.css';
import { useImprimir } from '../../features/reportes/imprimir';
import { Visor } from '../../features/reportes/Visor';
import { useServicio } from '../../services/useServicio';
import { Button, Card, cx, IconTile } from '../../ui';
import g from '../pages.module.css';

function Contenido({ h }: { h: HogarCliente }) {
  const { imprimir, zona } = useImprimir();
  const [ver, setVer] = useState<number | null>(null);
  const paginas = paginasInformeCliente(h);
  const previas = paginasInformeCliente(h, true);
  const mes = mesAnio(h.mesReferencia.mes);
  const descargar = () =>
    imprimir(
      `Informe RITMO hogar ${h.id} ${mes}`,
      paginas.map((p) => <div key={p.titulo}>{p.nodo}</div>),
    );
  const incluye = [
    ['Mi nota y qué la mueve', `${Math.round(h.ice)}/100, frente a similares`],
    ['Consumo por hora y por mes', 'Frente a hogares similares'],
    ['Pistas de uso', `${h.pistas.length} señales con su confianza`],
    ['Recibo explicado', h.recibo ? capital(mesAnio(h.recibo.emitida.slice(0, 7))) : 'Sin recibo'],
    ['Mi plan', `${num(h.ahorro.kwhMes, 1)} kWh y ${pesos(h.ahorro.pesosMes)} al mes`],
    ['Sigo igual o cumplo el plan', 'Comparación'],
  ];
  return (
    <div className={s.pantallaInforme}>
      <Card className="solo-pc" data-guia="informe">
        <div className={g.entre} style={{ flexWrap: 'nowrap' }}>
          <div className={g.paso}>
            <IconTile name="informe" />
            <div className={g.texto2}>
              <h2 className="t-24">
                Informe del hogar {h.id} · {mes} · 3 páginas
              </h2>
              <span className="muted">
                Incluye tu nota, consumo, pistas, recibo explicado, plan con kWh y pesos, y la simulación.
                Toca una página para verla en grande.
              </span>
            </div>
          </div>
          <Button onClick={descargar} icono="informe">
            Descargar PDF
          </Button>
        </div>
      </Card>
      <div className={cx(s.previa, 'solo-pc')}>
        {previas.map((p, i) => (
          <button
            key={p.titulo}
            type="button"
            className={s.miniatura}
            onClick={() => setVer(i)}
            aria-label={`Ver la página ${i + 1}: ${p.titulo}`}
          >
            <HojaPrevia etiqueta={p.titulo}>{p.nodo}</HojaPrevia>
          </button>
        ))}
      </div>

      <Card className="solo-movil" data-guia="informe">
        <span className="muted">PDF · 3 páginas</span>
        <h2>Informe del hogar {h.id}</h2>
        <span className="muted">{capital(mes)} · no es una factura oficial</span>
      </Card>
      <Card className="solo-movil" aria-labelledby="incluye">
        <span className="muted" id="incluye">
          Qué incluye
        </span>
        <ol className={g.lista}>
          {incluye.map(([t, d], i) => (
            <li key={t} className={g.paso} style={{ padding: '10px 0' }}>
              <span className={g.numPaso}>{i + 1}</span>
              <span className={g.texto2}>
                <span className="strong">{t}</span>
                <span className="muted">{d}</span>
              </span>
            </li>
          ))}
        </ol>
      </Card>
      <div className="solo-movil">
        <Button bloque onClick={descargar}>
          Descargar PDF
        </Button>
        <Button bloque variante="outline" onClick={() => setVer(0)} style={{ marginTop: 10 }}>
          Ver las páginas
        </Button>
      </div>
      <Visor
        paginas={paginas}
        indice={ver}
        onCambiar={setVer}
        onCerrar={() => setVer(null)}
        onDescargar={descargar}
      />
      {zona}
    </div>
  );
}

export default function Informe() {
  const cliente = useCliente();
  const r = useServicio(() => cliente.hogar(), [cliente]);
  return (
    <Pagina titulo="Mi informe" subtitulo="Descarga el resumen completo de tu hogar">
      <ConDatos r={r}>{(h) => <Contenido h={h} />}</ConDatos>
    </Pagina>
  );
}
