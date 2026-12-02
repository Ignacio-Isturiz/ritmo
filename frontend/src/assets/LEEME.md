# Gráficos de RITMO

Salen de los mismos archivos con los que se generó el diseño. **No se redibujan:** se copian a `src/assets/` y se usan tal cual.

## logo/
- `ritmo-simbolo-verde.svg`, `-tinta.svg`, `-citrico.svg`: símbolo de 24 marcas, una por hora; las 3 naranjas son la punta (7 a 9 p. m.). El cítrico es para fondos oscuros.
- `ritmo-horizontal.svg`, `ritmo-horizontal-sobre-oscuro.svg`: símbolo con la palabra «ritmo» en Nunito 900. La palabra es texto, así que la fuente Nunito debe estar cargada.

## iconos/ (24 × 24, trazo de 2 px)
Usan `currentColor`: toman el color del texto del elemento que los contiene. Ideal: importarlos como componentes React (por ejemplo con `vite-plugin-svgr`).
inicio-panel, consumo, nota, pistas, recibo, pagos, plan, simulador, informe-descargar, mas, hogares, prioridades, analisis, oportunidades, el-nino, reportes.
El ícono del chat («Pregúntale a Ritmo») es el símbolo del logo.

## glifos/ (40 × 20)
La forma de cada señal NILM: carga-base, alta-potencia, motores, iluminacion-tv, solar. También usan `currentColor`, y van dentro de una caja de 56 × 44 con el color de la señal al 8 %.

## casa/
- `casa.svg` (día), `casa-noche.svg`, `casa-con-paneles.svg`, `casa-con-paneles-noche.svg`.
- Partes con clase para cambiarlas con CSS:
  - `.ventana`: `#FFD978` de noche, `#CFE3E8` de día.
  - `.panel`: los paneles solares.
  - `.panel-linea`: las líneas de los paneles; en `#7AD400` cuando producen.
  - `.medidor`: el punto de luz del medidor.
- Para la interacción por hora, pon el SVG en línea dentro del componente y cambia la clase `dia`/`noche` en el `<svg>`. El fondo del escenario (`#0E2A1C` de noche, `#E3ECD9` de día) lo pone la tarjeta que lo contiene.
- Los paneles solo se muestran si el hogar inyecta energía.

## barrio/
- `barrio-22-hogares.svg` (con fondo) y `-sin-fondo.svg`.
- Cada casa tiene `data-hogar="H01"` … `"H22"` en:
  - `.ventana`: enciende o apaga según la hora.
  - `.seleccion`: borde cuando la casa está elegida.
  - `.zona-clic`: área transparente para el clic.
- `.etiqueta`: los nombres de los segmentos (blanco de noche, tinta de día).
- La altura de cada casa, su segmento y el punto de mora están dibujados con los datos de ejemplo. Si el back entrega otros datos, hay que regenerarlo con `referencia/barrio.py`, o pasar esa lógica a TypeScript con el mismo cálculo.

## firma/
`lineas-ritmo-H11.svg` y `lineas-ritmo-promedio.svg`: las líneas de ritmo, con 5 trazos hechos con la curva de 24 h. Para otro hogar se generan con `referencia/lineas_ritmo.py` (suavizado Catmull-Rom). Van solo de fondo: debajo del menú lateral, en el chat y en la entrada.

## referencia/
Código Python original, solo como referencia matemática (proyección isométrica, orden de dibujo, curvas). No es parte del front ni se ejecuta en el proyecto.

## tokens.css
Colores, 3 tamaños de letra (56 / 24 / 15), radios (20 / 12 / 8 / 4) y el degradado del chat.
