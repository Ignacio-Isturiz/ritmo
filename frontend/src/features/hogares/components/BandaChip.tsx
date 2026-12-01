export function BandaChip({ banda }: { banda: string }) {
  const clase = banda === 'bueno' ? 'chip chip-bueno' : banda === 'medio' ? 'chip chip-medio' : 'chip chip-atencion'
  return <span className={clase}>{banda}</span>
}
