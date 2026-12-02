# 011 · GSAP solo en la firma

**Contexto.** El movimiento debe ser sobrio, tener sentido y respetar `prefers-reduced-motion`.

**Decisión.** GSAP con `@gsap/react` (`useGSAP` limpia al desmontar), solo en tres lugares:

1. `House3D`, `EscenaHogar` y `Barrio3D`: transición de día a noche al cambiar la hora (fondo y ventanas que se encienden con desfase, 0,4 a 0,5 s).
2. `RhythmLines`: los trazos se dibujan una vez al entrar (`stroke-dashoffset`).
3. `Cifra` de 56 px: cuenta hasta su valor la primera vez que aparece.

Todo lo demás usa transiciones CSS de 160 ms (`--t-fast`). Sin ScrollTrigger, parallax ni rebotes.

**Alternativas.**

- Solo CSS: no permite cambiar el `fill` de cada ventana con desfase ni contar cifras.
- Framer Motion: otra librería para lo mismo.

**Consecuencias.** Con movimiento reducido, cada efecto se aplica directo con `gsap.set` y `--t-fast` vale 0 ms.
