/** Descargas de EPM reutilizadas por Reportes, Prioridades, Hogares, la Ficha y el chat. */
import type { HogarDatos } from '../../domain/types';
import { TAMANO_LISTA } from '../../services/epmService';
import { descargarCsv, descargarExcel, filasPrioridades, filasTablaIce } from './exportar';
import { FichaHoja } from './HojasEpm';

export const porqueTexto = (h: HogarDatos) =>
  (h.prioridad?.razones ?? []).slice(1).join(' ').replace(/\.$/, '') || h.prioridad?.razones[0] || '';

export const exportarTablaIce = (hs: HogarDatos[], formato: 'xlsx' | 'csv' = 'xlsx') =>
  formato === 'xlsx'
    ? descargarExcel(filasTablaIce(hs), 'ritmo-tabla-ice.xlsx', 'Tabla ICE')
    : descargarCsv(filasTablaIce(hs), 'ritmo-tabla-ice.csv');

export const exportarPrioridades = (hs: HogarDatos[]) =>
  descargarExcel(
    filasPrioridades(
      hs
        .filter((h) => h.prioridad && h.prioridad.puesto <= TAMANO_LISTA)
        .sort((a, b) => a.prioridad!.puesto - b.prioridad!.puesto),
      porqueTexto,
    ),
    'ritmo-prioridades.xlsx',
    'Prioridades',
  );

export function documentoFichas(hs: HogarDatos[]) {
  return hs.map((h, i) => <FichaHoja key={h.id} h={h} pagina={i + 1} total={hs.length} />);
}
