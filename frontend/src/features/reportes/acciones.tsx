/** Descargas de EPM reutilizadas por Reportes, Prioridades, Hogares, la Ficha y el chat. */
import { prioridades, TAMANO_LISTA } from '../../domain/prioridad';
import type { HogarDatos, Sistema } from '../../domain/types';
import { porqueTexto } from '../prioridades/prioridades';
import { descargarCsv, descargarExcel, filasPrioridades, filasTablaIce } from './exportar';
import { FichaHoja, NinoHoja } from './HojasEpm';

export const exportarTablaIce = (hs: HogarDatos[], formato: 'xlsx' | 'csv' = 'xlsx') =>
  formato === 'xlsx'
    ? descargarExcel(filasTablaIce(hs), 'ritmo-tabla-ice.xlsx', 'Tabla ICE')
    : descargarCsv(filasTablaIce(hs), 'ritmo-tabla-ice.csv');

export const exportarPrioridades = (hs: HogarDatos[]) =>
  descargarExcel(
    filasPrioridades(prioridades(hs).slice(0, TAMANO_LISTA), porqueTexto),
    'ritmo-prioridades.xlsx',
    'Prioridades',
  );

export function documentoFichas(hs: HogarDatos[]) {
  return hs.map((h, i) => <FichaHoja key={h.id} h={h} pagina={i + 1} total={hs.length} />);
}

/** Hoja «Aporte ante El Niño» con el plan del notebook. */
export function documentoNino(hogares: HogarDatos[], sistema: Sistema) {
  return <NinoHoja hogares={hogares} sistema={sistema} />;
}
