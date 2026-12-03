import { useState } from 'react';
import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { useCliente } from '../../app/RoleProvider';
import { BANDAS } from '../../domain/catalogo';
import type { ClaveSub, HogarCliente } from '../../domain/types';
import { DIAS_MINIMOS_NOTA, InfoInsuficiente } from '../../features/ice/InfoInsuficiente';
import { NotaResumen, PartesNota } from '../../features/ice/Nota';
import { notaConMejoras, puntosParte, textosSubindices } from '../../features/ice/textos';
import { useServicio } from '../../services/useServicio';
import { Card, cx, IconTile } from '../../ui';
import g from '../pages.module.css';

function Contenido({ h }: { h: HogarCliente }) {
  const subs = textosSubindices(h);
  // Arranca con la parte que más suma ya marcada, para que la meta se vea desde el principio
  const mejor = [...subs].sort((a, b) => puntosParte(h.sub, b.clave) - puntosParte(h.sub, a.clave))[0];
  const [elegidas, setElegidas] = useState<ClaveSub[]>(
    mejor && puntosParte(h.sub, mejor.clave) > 0 ? [mejor.clave] : [],
  );
  const meta = elegidas.length ? notaConMejoras(h.sub, elegidas) : undefined;
  return (
    <div className={cx(g.grid, g.alto)}>
      <Card className={cx(g.c4, g.llenar)} data-guia="nota">
        <NotaResumen
          ice={h.ice}
          banda={h.banda}
          similares={h.iceSimilares}
          meta={meta}
          termometroMovil
          pagina
        />
        <p className="solo-movil muted">
          {BANDAS[h.banda].nombre} · Hogares similares: {h.iceSimilares}
        </p>
      </Card>
      <Card className={cx(g.c8, g.llenar)} aria-labelledby="sube">
        <div className={g.fila} style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
          <IconTile name="nota" />
          <div className={g.texto2}>
            <h2 id="sube" className="t-24">
              Qué sube y qué baja tu nota
            </h2>
            <p className="muted" style={{ margin: 0 }}>
              Tu nota junta cuatro partes de tu consumo, cada una de 0 a 100. Marca las que quieres mejorar.
            </p>
          </div>
        </div>
        <PartesNota subs={subs} sub={h.sub} ice={h.ice} elegidas={elegidas} onCambiar={setElegidas} />
      </Card>
    </div>
  );
}

export default function Nota() {
  const cliente = useCliente();
  const r = useServicio(() => cliente.hogar(), [cliente]);
  return (
    <Pagina titulo="Mi nota" subtitulo="Índice de Comportamiento Energético (ICE) · más alto es mejor">
      <ConDatos r={r}>
        {(h) =>
          h.diasConDatos < DIAS_MINIMOS_NOTA ? (
            <InfoInsuficiente dias={h.diasConDatos} />
          ) : (
            <Contenido h={h} />
          )
        }
      </ConDatos>
    </Pagina>
  );
}
