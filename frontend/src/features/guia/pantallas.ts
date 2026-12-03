/**
 * Guía fija de cada pantalla: qué es, el recorrido paso a paso y preguntas sugeridas.
 * Los textos son fijos a propósito: siempre dicen lo mismo y no dependen de internet ni de la IA.
 * Cada paso apunta a una tarjeta por su ancla (`data-guia` o el id de su título).
 */
import type { Rol } from '../../config/nav';

export interface Paso {
  ancla: string;
  titulo: string;
  texto: string;
}

export interface Pantalla {
  id: string;
  nombre: string;
  /** Qué es esta pantalla, en dos o tres frases. */
  aqui: string;
  pasos: Paso[];
  preguntas: string[];
}

const ICE =
  'El ICE es una nota de 0 a 100 sobre cómo usa la energía un hogar: más alto es mejor. Junta cinco partes: consumo permanente (30 %), pago (25 %), uso en punta (20 %), intensidad (15 %) y reactiva (10 %).';
const PUNTA = 'La hora punta va de 6 a 9 p. m.: es cuando la red está más cargada y la energía es más cara.';

const EPM: { patron: RegExp; p: Pantalla }[] = [
  {
    patron: /^\/epm\/?$/,
    p: {
      id: 'panel',
      nombre: 'Panel general',
      aqui: 'Es el resumen de los 22 hogares en una sola vista: cifras clave arriba, el barrio en el centro y las alertas a la derecha.',
      pasos: [
        {
          ancla: 'kpis',
          titulo: 'Las cifras clave',
          texto: `Cinco números para empezar: cuántos hogares hay, cuánto consumen en promedio, su ICE promedio, cuántos tienen riesgo de mora y cuánto se ahorraría ante El Niño. ${ICE}`,
        },
        {
          ancla: 'barrio',
          titulo: 'El barrio',
          texto:
            'Cada casa es un hogar de los datos. Toca una para ver su resumen a la derecha. Las ventanas encendidas siguen el ritmo de consumo de cada hora.',
        },
        {
          ancla: 'usos',
          titulo: 'En qué se va la energía',
          texto:
            'Para el hogar seleccionado, una estimación de en qué categorías de uso se va su energía (por ejemplo, nevera y aparatos en espera). Es una estimación desde la señal del medidor, no aparatos identificados.',
        },
        {
          ancla: 'alertas',
          titulo: 'Alertas',
          texto:
            'Avisos que salen de los datos: por ejemplo, un hogar con muchas facturas en mora, hogares con consumo permanente alto o días con consumo casi en cero. Son el punto de partida para revisar.',
        },
      ],
      preguntas: [
        '¿Qué significa el ICE?',
        '¿Qué hogares tienen más riesgo de mora?',
        '¿Cuánto se ahorra ante El Niño?',
      ],
    },
  },
  {
    patron: /^\/epm\/hogares\/productos/,
    p: {
      id: 'productos',
      nombre: 'Hogares por producto',
      aqui: 'Muestra los productos del portafolio y qué hogares son candidatos para cada uno, con la evidencia de por qué.',
      pasos: [
        {
          ancla: 'productos',
          titulo: 'Un producto por tarjeta',
          texto:
            'Cada tarjeta es un producto del portafolio: cuántos hogares lo necesitan, el efecto esperado y la señal de consumo que lo justifica. Cada hogar recibe máximo 3 productos.',
        },
      ],
      preguntas: ['¿Qué producto sirve para más hogares?', '¿Por qué se recomienda cada producto?'],
    },
  },
  {
    patron: /^\/epm\/hogares/,
    p: {
      id: 'hogares',
      nombre: 'Hogares / ICE',
      aqui: `Es la tabla con la nota ICE de cada hogar, sus subíndices y su segmento. ${ICE}`,
      pasos: [
        {
          ancla: 'filtros',
          titulo: 'Filtrar',
          texto: 'Escribe un código (por ejemplo, H09) o elige un segmento para ver solo esos hogares.',
        },
        {
          ancla: 'tabla-ice',
          titulo: 'La tabla ICE',
          texto:
            'Una fila por hogar. La primera columna es la nota ICE; las siguientes son sus partes, cada una de 0 a 100. El segmento dice a qué grupo de consumo pertenece. Toca una fila para abrir la ficha del hogar.',
        },
      ],
      preguntas: [
        '¿Qué significa el ICE?',
        '¿Qué hogar tiene la nota más baja y por qué?',
        '¿Qué es un segmento?',
      ],
    },
  },
  {
    patron: /^\/epm\/hogar\//,
    p: {
      id: 'ficha',
      nombre: 'Ficha del hogar',
      aqui: 'Todo sobre un hogar: su nota, riesgo de mora, consumo, por qué tiene esa nota, cuándo usa la energía y su historial de recibos.',
      pasos: [
        {
          ancla: 'resumen-ficha',
          titulo: 'Resumen',
          texto:
            'La nota ICE, la probabilidad de mora (un modelo que estima si pagará tarde), el consumo al mes y el ahorro posible si sigue su plan.',
        },
        {
          ancla: 'porque',
          titulo: 'Por qué tiene esta nota',
          texto:
            'Qué partes de la nota suben o bajan este hogar frente a los demás. Sirve para saber qué conversar con el cliente.',
        },
        {
          ancla: 'cuando',
          titulo: 'Cuándo usa la energía',
          texto: `La curva de consumo de las 24 horas del día. ${PUNTA}`,
        },
        {
          ancla: 'hist',
          titulo: 'Historial de recibos',
          texto:
            'Sus facturas y si las pagó a tiempo. Pagar hasta 30 días después del vencimiento cuenta como a tiempo; después de eso es mora.',
        },
      ],
      preguntas: [
        '¿Por qué este hogar tiene esa nota?',
        '¿Qué le recomendarías a este hogar?',
        '¿Qué significa la probabilidad de mora?',
      ],
    },
  },
  {
    patron: /^\/epm\/nino/,
    p: {
      id: 'nino',
      nombre: 'El Niño',
      aqui: 'El Niño trae menos lluvia, menos energía hidroeléctrica y precios más altos. Esta pantalla simula cuánto pueden ahorrar los hogares y a quiénes conviene ayudar primero.',
      pasos: [
        {
          ancla: 'resumen',
          titulo: '¿Cuánto pueden lograr?',
          texto:
            'Elige cuánto recortan en nevera y aparatos en espera. Verás el ahorro en kWh y pesos, la potencia que se libera en punta y cuántas casas siguen en apuros con el alza. Las cifras son una simulación con supuestos, no una medición.',
        },
        {
          ancla: 'donde',
          titulo: '¿Dónde se puede ahorrar?',
          texto: 'En qué usos (estimados desde el medidor) está la mayor parte del ahorro posible.',
        },
        {
          ancla: 'quien',
          titulo: '¿A quién ayudar primero?',
          texto:
            'Separa los hogares que salen del apuro solo con su plan de los que además necesitan apoyo para pagar.',
        },
      ],
      preguntas: [
        '¿Qué pasa si suben las tarifas un 15 %?',
        '¿Cuántos MW se evitan en punta?',
        '¿Qué hogares quedan en riesgo?',
      ],
    },
  },
  {
    patron: /^\/epm\/prioridades/,
    p: {
      id: 'prioridades',
      nombre: 'Prioridades',
      aqui: 'Ordena los hogares por a quién conviene atender primero, juntando el potencial de ahorro y el riesgo de mora.',
      pasos: [
        {
          ancla: 'atender',
          titulo: 'A quién atender primero',
          texto:
            'La lista va de mayor a menor prioridad. Cada fila dice por qué ese hogar está arriba. Toca uno para ver su ficha.',
        },
        {
          ancla: 'rinde',
          titulo: 'Dónde rinde más una visita',
          texto:
            'Cada punto es un hogar: hacia la derecha, más ahorro posible; hacia arriba, más riesgo de mora. Los naranjas están en la lista; arriba a la derecha es donde una visita rinde más.',
        },
      ],
      preguntas: ['¿Por qué el primer hogar es prioridad?', '¿Cómo se calcula la prioridad?'],
    },
  },
  {
    patron: /^\/epm\/analisis\/relaciones/,
    p: {
      id: 'relaciones',
      nombre: 'Análisis · Relaciones',
      aqui: 'Muestra qué variables se mueven juntas. Que dos cosas se muevan juntas no quiere decir que una cause la otra.',
      pasos: [
        {
          ancla: 'corr',
          titulo: 'Correlaciones',
          texto:
            'Cada cuadro cruza dos variables. Cerca de 1: suben juntas. Cerca de −1: una sube cuando la otra baja. Cerca de 0: no hay relación clara. Con 22 hogares, tómalo como pista.',
        },
        {
          ancla: 'rm',
          titulo: 'Reactiva y mora',
          texto:
            'La energía reactiva es la que usan motores y equipos sin hacer trabajo útil; se cobra cuando pasa de un límite. Aquí se ve si los hogares con más reactiva tienen más probabilidad de mora.',
        },
        {
          ancla: 'ci',
          titulo: 'Consumo e ICE',
          texto: 'Cada punto es un hogar: a la derecha consume más por día, arriba tiene mejor nota.',
        },
      ],
      preguntas: ['¿Qué es la energía reactiva?', '¿Qué variable se relaciona más con la mora?'],
    },
  },
  {
    patron: /^\/epm\/analisis\/datos/,
    p: {
      id: 'datos',
      nombre: 'Análisis · Datos y método',
      aqui: 'Explica qué datos se usaron, qué tan buenos son y cómo se calcula cada resultado.',
      pasos: [
        {
          ancla: 'datos-cifras',
          titulo: 'Los datos',
          texto: 'Cuántos hogares, horas de medición y facturas hay detrás de todo lo que ves.',
        },
        {
          ancla: 'como',
          titulo: 'Cómo se construye',
          texto:
            'Los pasos del análisis, en orden: desde los datos crudos hasta los resultados que ves en la app.',
        },
        {
          ancla: 'calidad',
          titulo: 'Calidad de los datos',
          texto: 'Problemas encontrados (lecturas con fallas, datos faltantes) y qué se hizo con cada uno.',
        },
        {
          ancla: 'pesos',
          titulo: 'Por qué estos pesos',
          texto: 'Por qué cada parte del ICE pesa lo que pesa, y qué pasa con la nota si los pesos cambian.',
        },
      ],
      preguntas: ['¿Qué tan confiables son estos datos?', '¿Cuáles son los límites del análisis?'],
    },
  },
  {
    patron: /^\/epm\/analisis/,
    p: {
      id: 'patrones',
      nombre: 'Análisis · Patrones',
      aqui: 'Muestra cómo y cuándo consumen energía los hogares: por hora, por día de la semana y mes a mes.',
      pasos: [
        {
          ancla: 'curvas',
          titulo: 'Curvas por segmento',
          texto:
            'Cada línea es un grupo de hogares con un ritmo parecido (segmento). Abajo están las horas del día; arriba, cuánto consumen en promedio. El número junto al nombre es cuántos hogares hay en ese grupo.',
        },
        {
          ancla: 'semana',
          titulo: 'Entre semana y fin de semana',
          texto:
            'La línea continua es de lunes a viernes; la punteada, sábado y domingo. Si se separan, el fin de semana cambia el ritmo de las casas.',
        },
        {
          ancla: 'calor',
          titulo: 'Mapa de calor',
          texto: `Cada cuadro es una hora de un día de la semana. Más claro es menos consumo; naranja es el mayor consumo. ${PUNTA}`,
        },
        {
          ancla: 'mes',
          titulo: 'Mes a mes',
          texto:
            'Consumo promedio por hogar en cada mes. La barra naranja es el mes más alto; las barras claras son meses con datos incompletos y no se comparan.',
        },
      ],
      preguntas: ['¿Qué es un segmento?', '¿A qué hora se consume más?', '¿Por qué diciembre es el pico?'],
    },
  },
  {
    patron: /^\/epm\/reportes/,
    p: {
      id: 'reportes',
      nombre: 'Reportes',
      aqui: 'Descargas listas para el equipo: la tabla ICE, las fichas por cliente, el aporte ante El Niño y las prioridades.',
      pasos: [
        { ancla: 'tabla', titulo: 'Tabla ICE', texto: 'Vista previa de la tabla que se descarga en Excel.' },
        { ancla: 'fichas', titulo: 'Fichas por cliente', texto: 'Un PDF con una ficha por hogar.' },
        { ancla: 'nino', titulo: 'Aporte ante El Niño', texto: 'El plan ante El Niño en kWh y pesos.' },
        { ancla: 'prio', titulo: 'Prioridades', texto: 'La lista de a quién atender primero.' },
      ],
      preguntas: ['Hazme un informe de los hogares en riesgo', '¿Qué incluye cada reporte?'],
    },
  },
];

const CLIENTE: { patron: RegExp; p: Pantalla }[] = [
  {
    patron: /^\/cliente\/?$/,
    p: {
      id: 'inicio',
      nombre: 'Inicio',
      aqui: 'Es el resumen de tu hogar: tu nota, tu casa con su ritmo de consumo, en qué se te va la energía y cuánto podrías ahorrar.',
      pasos: [
        {
          ancla: 'nota-inicio',
          titulo: 'Tu nota',
          texto:
            'Una nota de 0 a 100 sobre cómo usas la energía: más alto es mejor. Se compara con hogares parecidos al tuyo.',
        },
        {
          ancla: 'casa',
          titulo: 'Tu casa',
          texto: 'Tu casa se ilumina según tu consumo de cada hora del día.',
        },
        {
          ancla: 'usos',
          titulo: 'En qué se va',
          texto:
            'Una estimación de en qué tipo de uso se va tu energía, sacada de la señal de tu medidor. No identifica aparatos ni marcas.',
        },
        {
          ancla: 'consumo-mes',
          titulo: 'Tu consumo del mes',
          texto: 'Los kWh (kilovatios hora) que gastaste en el último mes con datos, frente al mes anterior.',
        },
        {
          ancla: 'permanente',
          titulo: 'Consumo permanente',
          texto:
            'Lo que tu casa gasta aunque nadie use nada: nevera, aparatos en espera, cargadores. Bajarlo ahorra todos los días.',
        },
        {
          ancla: 'punta',
          titulo: 'En hora punta',
          texto: `Qué parte de tu consumo cae en la hora punta. ${PUNTA}`,
        },
        {
          ancla: 'ahorro',
          titulo: 'Podrías ahorrar',
          texto: 'Cuánto podrías ahorrar al mes si sigues tu plan. Es una estimación, no una promesa.',
        },
      ],
      preguntas: ['¿Por qué mi nota es esa?', '¿Cómo ahorro en mi recibo?', '¿Qué es la hora punta?'],
    },
  },
  {
    patron: /^\/cliente\/consumo\/pistas/,
    p: {
      id: 'pistas',
      nombre: 'Consumo · En qué se va',
      aqui: 'Pistas que salen de la señal de tu medidor, hora a hora. No identifican aparatos ni marcas: son señales con un nivel de confianza.',
      pasos: [
        {
          ancla: 'pistas',
          titulo: 'Tus pistas',
          texto:
            'Cada tarjeta es una señal en tu consumo. La forma del ícono es la forma de la señal, y las marcas dicen cuánta evidencia hay: más marcas, más confianza.',
        },
      ],
      preguntas: ['¿Qué significa cada pista?', '¿Qué tan seguras son estas pistas?'],
    },
  },
  {
    patron: /^\/cliente\/consumo/,
    p: {
      id: 'consumo',
      nombre: 'Consumo · Cuándo',
      aqui: 'Muestra cuándo usas la energía: por hora, por día de la semana y mes a mes, comparado con hogares parecidos al tuyo.',
      pasos: [
        { ancla: 'consumo-cifras', titulo: 'Tu mes', texto: 'Tu consumo del último mes con datos, en kWh.' },
        {
          ancla: 'similares',
          titulo: 'Frente a similares',
          texto:
            'Cuánto más o menos consumes que hogares anónimos con un ritmo parecido al tuyo. Verde es menos; naranja, más.',
        },
        {
          ancla: 'cuando',
          titulo: 'Cuándo usas la energía',
          texto: `En «Un día», tu línea verde es tu consumo en cada hora y la gris punteada, el de hogares similares. ${PUNTA} Con los botones cambias a «Tu semana» (cada cuadro es una hora de un día) o a «Mes a mes».`,
        },
        {
          ancla: 'ritmo',
          titulo: 'Tu ritmo',
          texto:
            'Si tus días se parecen más a un hogar activo de día o de noche, y qué parte de tu consumo cae en cada franja del día.',
        },
      ],
      preguntas: ['¿A qué hora gasto más?', '¿Gasto más que hogares parecidos?'],
    },
  },
  {
    patron: /^\/cliente\/nota/,
    p: {
      id: 'nota',
      nombre: 'Mi nota',
      aqui: 'Explica tu nota de energía: de qué partes está hecha y qué la sube o la baja.',
      pasos: [
        {
          ancla: 'nota',
          titulo: 'Tu nota',
          texto: 'Tu nota de 0 a 100 y en qué banda quedas. Más alto es mejor.',
        },
        {
          ancla: 'sube',
          titulo: 'Qué sube y qué baja tu nota',
          texto:
            'Tu nota junta cuatro partes: consumo permanente, uso en punta, intensidad y reactiva. Cada una va de 0 a 100 y pesa distinto. Mejorar la parte más baja es lo que más sube la nota.',
        },
      ],
      preguntas: ['¿Cómo subo mi nota?', '¿Qué es la intensidad?'],
    },
  },
  {
    patron: /^\/cliente\/plan\/simulador/,
    p: {
      id: 'simulador',
      nombre: 'Mi plan · Simulador',
      aqui: 'Compara qué pasa si sigues igual con qué pasa si cumples tu plan, en kWh y en pesos.',
      pasos: [
        {
          ancla: 'cumplimiento',
          titulo: '¿Cuánto cumplirías?',
          texto: 'Mueve la barra: 100 % es cumplir todo el plan; 50 %, la mitad.',
        },
        {
          ancla: 'comparacion',
          titulo: 'Comparación',
          texto:
            'Lo que pagarías siguiendo igual frente a lo que pagarías cumpliendo esa parte del plan. Es una estimación.',
        },
      ],
      preguntas: ['¿Cuánto ahorro si cumplo la mitad?', '¿Qué pasa si sube la tarifa?'],
    },
  },
  {
    patron: /^\/cliente\/plan/,
    p: {
      id: 'plan',
      nombre: 'Mi plan / El Niño',
      aqui: 'Tu plan de ahorro paso a paso y cómo te afectaría El Niño (menos lluvia y energía más cara).',
      pasos: [
        {
          ancla: 'ahorro-plan',
          titulo: 'Tu ahorro posible',
          texto:
            'Cuánto podrías ahorrar al mes si cumples todo el plan, en kWh y en pesos, con la tarifa de tu último recibo.',
        },
        {
          ancla: 'pasos-plan',
          titulo: 'Los pasos',
          texto: 'Las acciones, en orden de lo que más ayuda. Empieza por el primero.',
        },
        {
          ancla: 'nino',
          titulo: 'Si llega El Niño',
          texto: 'Cuánto subiría tu recibo si la energía sube de precio, y cuánto menos si cumples tu plan.',
        },
      ],
      preguntas: ['¿Por dónde empiezo?', '¿Cuánto subiría mi recibo con El Niño?'],
    },
  },
  {
    patron: /^\/cliente\/recibo\/pagos/,
    p: {
      id: 'pagos',
      nombre: 'Recibo · Mis pagos',
      aqui: 'Tus recibos y si los pagaste a tiempo.',
      pasos: [
        { ancla: 'por-pagar', titulo: 'Por pagar', texto: 'Lo que debes ahora y cuándo vence.' },
        { ancla: 'historial', titulo: 'Historial', texto: 'Tus recibos anteriores y su estado.' },
      ],
      preguntas: ['¿Estoy al día?', '¿Cuánto pago en promedio?'],
    },
  },
  {
    patron: /^\/cliente\/recibo/,
    p: {
      id: 'recibo',
      nombre: 'Recibo explicado',
      aqui: 'Tu último recibo explicado línea por línea: qué te cobran y por qué.',
      pasos: [
        {
          ancla: 'recibo',
          titulo: 'Tu recibo',
          texto: 'El total y cada concepto que lo forma. La barra de colores muestra cuánto pesa cada uno.',
        },
        {
          ancla: 'cambiar',
          titulo: 'Qué puedes cambiar',
          texto:
            'Qué parte del recibo depende de lo que usas y cuál es fija. Mueve la barra para ver cuánto bajaría si gastas menos. La reactiva es energía que usan motores (lavadora, bombas) sin hacer trabajo útil: si pasa de un límite, se cobra aparte.',
        },
      ],
      preguntas: ['¿Por qué me cobran reactiva?', '¿Qué es cada cobro?'],
    },
  },
  {
    patron: /^\/cliente\/informe/,
    p: {
      id: 'informe',
      nombre: 'Mi informe',
      aqui: 'Un PDF de 3 páginas con el resumen completo de tu hogar.',
      pasos: [
        {
          ancla: 'informe',
          titulo: 'Tu informe',
          texto:
            'Incluye tu nota, consumo, pistas, recibo explicado y plan. Toca «Descargar PDF» para guardarlo.',
        },
      ],
      preguntas: ['¿Qué incluye el informe?'],
    },
  },
];

const OTRA = (rol: Rol): Pantalla => ({
  id: 'otra',
  nombre: rol === 'epm' ? 'RITMO para EPM' : 'RITMO',
  aqui: 'Pregúntame lo que quieras sobre los datos o pídeme que te lleve a una pantalla.',
  pasos: [],
  preguntas: rol === 'epm' ? ['¿Qué significa el ICE?'] : ['¿Cómo ahorro en mi recibo?'],
});

export function pantallaDe(rol: Rol, pathname: string): Pantalla {
  const lista = rol === 'epm' ? EPM : CLIENTE;
  return lista.find((x) => x.patron.test(pathname))?.p ?? OTRA(rol);
}

/** Todas las pantallas del rol (para pruebas). */
export const PANTALLAS = { epm: EPM.map((x) => x.p), cliente: CLIENTE.map((x) => x.p) };
