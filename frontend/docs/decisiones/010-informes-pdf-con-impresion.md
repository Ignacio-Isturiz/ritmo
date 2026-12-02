# 010 · Informes a PDF con `@media print`

**Contexto.** Hay que descargar el informe del cliente (3 páginas), las fichas por hogar y el aporte ante El Niño, con el mismo diseño de la app.

**Decisión.**

- Las hojas son componentes React (`features/reportes/`). Se muestran como vista previa y, al descargar, se montan en una zona de impresión y se abre el diálogo del navegador («Guardar como PDF»).
- La Tabla ICE y las prioridades se exportan a Excel con SheetJS, que se carga solo al descargar.
- El CSV lleva BOM para que Excel lea bien las tildes.

**Alternativas.** jsPDF con html2canvas: texto convertido en imagen, archivos pesados y fuentes que no cargan bien.

**Consecuencias.** El PDF conserva el texto seleccionable y las fuentes de la marca. La persona confirma la descarga en el diálogo del navegador. Todas las hojas dicen «Documento informativo · no es factura oficial».
