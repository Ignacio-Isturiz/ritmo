import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { useCliente } from '../../app/RoleProvider';
import { BANDAS } from '../../domain/catalogo';
import { DIAS_MINIMOS_NOTA, InfoInsuficiente } from '../../features/ice/InfoInsuficiente';
import { BandasIce, NotaResumen, PesosIce, SubindicesFilas } from '../../features/ice/Nota';
import { loQueMasBaja, textosSubindices } from '../../features/ice/textos';
import { useServicio } from '../../services/useServicio';
import { Card, CardTitle, cx } from '../../ui';
import g from '../pages.module.css';

const RESUMEN_BAJA: Record<string, string> = {
  punta: 'Tu consumo de 6 a 10 p. m.',
  permanente: 'Lo que tu casa gasta cuando nadie usa nada.',
  similares: 'Gastas más por día que hogares con tu ritmo.',
  regularidad: 'Tus horarios cambian mucho de un día a otro.',
  reactiva: 'La energía reactiva en exceso.',
};

export default function Nota() {
  const cliente = useCliente();
  const r = useServicio(() => cliente.hogar(), [cliente]);
  return (
    <Pagina titulo="Mi nota" subtitulo="Índice de Comportamiento Energético (ICE) · más alto es mejor">
      <ConDatos r={r}>
        {(h) => {
          if (h.diasConDatos < DIAS_MINIMOS_NOTA) return <InfoInsuficiente dias={h.diasConDatos} />;
          const subs = textosSubindices(h);
          return (
            <div className={cx(g.grid, g.alto)}>
              <Card className={cx(g.c4, g.llenar)}>
                <NotaResumen ice={h.ice} banda={h.banda} similares={h.similares.ice} />
                <p className="solo-movil muted">
                  {BANDAS[h.banda].nombre} · Hogares similares: {h.similares.ice}
                </p>
                <div className="solo-pc">
                  <BandasIce banda={h.banda} />
                </div>
              </Card>
              <Card className={cx(g.c8, g.llenar)} aria-labelledby="sube">
                <CardTitle id="sube">Qué sube y qué baja tu nota</CardTitle>
                <p className="muted">Tu nota junta cinco partes. Cada una va de 0 a 100 y pesa distinto.</p>
                <SubindicesFilas subs={subs} />
                <div className={cx(g.empuja, 'solo-pc')}>
                  <PesosIce />
                </div>
              </Card>
              <Card className="solo-movil">
                <span className="muted">Lo que más la baja</span>
                <span className="strong">{RESUMEN_BAJA[loQueMasBaja(subs).clave]}</span>
              </Card>
            </div>
          );
        }}
      </ConDatos>
    </Pagina>
  );
}
