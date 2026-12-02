/**
 * ETL del front: une los resultados del notebook con lo descriptivo de los CSV → src/data/*.json
 *
 * Uso:  node scripts/build-data.ts <carpeta-con-los-csv> [--raiz <repo>]
 *       (por defecto: <repo>/data/raw y el repositorio de arriba)
 *
 * Del NOTEBOOK (outputs/, models/, pipeline/supuestos.py): ICE, subíndices, bandas, segmento, pistas
 * NILM, probabilidad de mora, receta de productos, plan El Niño, impacto y riesgo por alza.
 * De los CSV (solo descriptivo): perfiles por hora, consumo mes a mes, recibos y pagos.
 *
 * Node 24 ejecuta TypeScript directamente (solo sintaxis borrable).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  Alerta,
  EscenarioNino,
  HogarDatos,
  NinoHogar,
  NivelMora,
  ProductoId,
  ProductoPortafolio,
  SegmentoId,
  Sistema,
} from '../src/domain/types.ts';
import { NOMBRES, pistasDe, planDe, productosDe } from './lib/armar.ts';
import {
  describirHogar,
  horasConDato,
  kwhPuntaDelMes,
  leerConsumos,
  leerFacturas,
  mesDeReferencia,
  promedioMeses,
  tarifaUltimoRecibo,
  type Descriptivo,
} from './lib/descriptivo.ts';
import { leerNotebook, nivelConsumo, segmentoId, type FichaNotebook } from './lib/notebook.ts';
import {
  leerCsv,
  media,
  pearson,
  porNumero,
  porTexto,
  promedioPerfiles,
  r1,
  r2,
  r3,
  suma,
} from './lib/util.ts';

// ---------------------------------------------------------------- argumentos
const aqui = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const iRaiz = args.indexOf('--raiz');
const RAIZ = resolve(iRaiz >= 0 ? args[iRaiz + 1] : join(aqui, '../..'));
const posicional = args.find((a, i) => !a.startsWith('--') && (iRaiz < 0 || i !== iRaiz + 1));
const RAW = resolve(posicional ?? join(RAIZ, 'data/raw'));
const OUT = join(aqui, '../src/data');

console.log(`CSV del reto: ${RAW}\nNotebook: ${RAIZ}`);
const nb = leerNotebook(RAIZ);
const lect = leerConsumos(RAW);
const fact = leerFacturas(RAW);
const ids = [...nb.ice.keys()].sort(porTexto);

const sup = nb.supuestos;
const HORAS_PUNTA = (sup.horas_punta['18-21 h'] as number[] | undefined) ?? [18, 19, 20];
const CONDUCTA = Number(sup.ahorro_conducta_nino.medio);

function nivelMora(p: number): NivelMora {
  if (p >= 0.5) return 'alto';
  if (p >= nb.umbralMora) return 'medio';
  return 'bajo';
}

// ---------------------------------------------------------------- por hogar
const desc = new Map<string, Descriptivo>(
  ids.map((id) => [id, describirHogar(lect, id, nb.ventana.desde, nb.ventana.hasta)]),
);
const segmentoDe = (id: string): SegmentoId => segmentoId(nb.ice.get(id)!.segmentoTexto);

function similaresDe(id: string) {
  const mismos = ids.filter((x) => x !== id && segmentoDe(x) === segmentoDe(id));
  const ref = mismos.length ? mismos : ids.filter((x) => x !== id);
  const kwhDia = media(ref.map((x) => nb.ice.get(x)!.kwhDia));
  return {
    n: ref.length,
    kwhDia: r2(kwhDia),
    perfil24: promedioPerfiles(ref.map((x) => desc.get(x)!.perfil24)),
    difPct: r3(nb.ice.get(id)!.kwhDia / kwhDia - 1),
  };
}

/** Plan y riesgo por alza del notebook. La tarifa sale de su cálculo: aumento = kWh × tarifa × alza. */
function ninoDe(id: string): NinoHogar {
  const plan = nb.plan.get(id)!;
  const bajo = (nb.riesgo.get(id) ?? []).find((r) => r.escenario_alza === 'bajo');
  const kwhMes = Number(plan.kwh_mes);
  const capacidad = bajo?.mayor_pagada_a_tiempo;
  return {
    kwhMes: r1(kwhMes),
    tarifa: bajo ? r2(Number(bajo.aumento_mes) / (Number(bajo.alza) * kwhMes)) : 0,
    alzaSinPlan: Math.round(Number(plan.alza_sin_plan_pesos_mes)),
    alzaConPlan: Math.round(Number(plan.alza_con_plan_pesos_mes)),
    facturaRef: Math.round(Number(bajo?.factura_ref ?? 0)),
    capacidad: capacidad ? Math.round(Number(capacidad)) : null,
    enRiesgoSin: plan.en_riesgo_sin_plan === 'True',
    enRiesgoCon: plan.en_riesgo_con_plan === 'True',
  };
}

function reactivaDe(ficha: FichaNotebook): number | null {
  const p = ficha.pistas.find((x) => x.pista === 'componente_reactiva');
  const m = p ? /(\d{1,3}(?:\.\d{1,4})?) kVArh/.exec(p.evidencia) : null;
  return m ? Number(m[1]) : null;
}

function diasDeCaida(ficha: FichaNotebook): { dias: number } | null {
  const p = ficha.pistas.find((x) => x.pista === 'caida_consumo');
  const m = p ? /\b(\d{1,4}) días/.exec(p.evidencia) : null;
  return m ? { dias: Number(m[1]) } : null;
}

function mesReferenciaDe(id: string, d: Descriptivo) {
  const ref = mesDeReferencia(d.meses);
  const anterior = d.meses[d.meses.findIndex((m) => m.mes === ref.mes) - 1];
  return {
    mes: ref.mes,
    kwh: Math.round(ref.kwh),
    difPctAnterior: anterior ? r3(ref.kwh / anterior.kwh - 1) : null,
    kwhPunta: kwhPuntaDelMes(lect, id, ref.mes, HORAS_PUNTA),
  };
}

function hogar(id: string): HogarDatos {
  const ice = nb.ice.get(id)!;
  const ficha = nb.fichas.get(id);
  if (!ficha) throw new Error(`fichas_clientes.md no tiene la ficha de ${id}.`);
  const d = desc.get(id)!;
  const facturas = fact.porHogar.get(id) ?? [];
  const tarifa = tarifaUltimoRecibo(facturas);
  const plan = nb.plan.get(id)!;
  const productos = productosDe(nb.receta.get(id) ?? [], plan);
  const ultima = facturas.find((f) => f.estado !== 'Cancelada');
  const ahorroKwh = Number(plan.ahorro_total_kwh_mes);
  return {
    id,
    segmento: segmentoDe(id),
    segmentoTexto: ice.segmentoTexto,
    nivelConsumo: nivelConsumo(ice.segmentoTexto),
    kwhDia: ice.kwhDia,
    kwhMes: Math.round(ice.kwhDia * 30),
    permanenteKw: ficha.permanenteKw,
    pctPermanente: ficha.pctPermanente,
    pctPunta: ficha.pctPunta,
    kwhPuntaDia: ficha.kwhPuntaDia,
    reactivaPorKwh: reactivaDe(ficha),
    inyecta: ice.autogeneracion,
    ice: ice.ice,
    iceRango: { p5: ice.p5, p95: ice.p95 },
    banda: ice.banda,
    puestoIce: ice.puesto,
    sub: ice.sub,
    ritmo: ice.ritmo,
    similares: similaresDe(id),
    perfil24: d.perfil24.map(r3),
    perfilSemana: d.perfilSemana.map((f) => f.map(r3)),
    maximo: d.maximo,
    meses: d.meses,
    mesReferencia: mesReferenciaDe(id, d),
    pistas: pistasDe(ficha, d.perfil24, HORAS_PUNTA),
    usos: nb.usos.get(id) ?? [],
    productos,
    plan: planDe(productos, plan, tarifa, {
      conducta: CONDUCTA,
      reduccionBase: Number(nb.nino.find((x) => x.central === 'True')!.reduccion_base),
    }),
    ahorro: {
      kwhMes: r1(ahorroKwh),
      pesosMes: Math.round(ahorroKwh * tarifa),
      baseKwhMes: r1(Number(plan.ahorro_base_kwh_mes)),
      restoKwhMes: r1(Number(plan.ahorro_resto_kwh_mes)),
      movidoKwhMes: r1(Number(plan.movible_fuera_punta_kwh_mes)),
    },
    nino: ninoDe(id),
    tarifa,
    recibo: ultima
      ? {
          emitida: ultima.emitida,
          vence: ultima.vence,
          valor: ultima.valor,
          estado: ultima.estado,
          lineas: ultima.lineas,
        }
      : null,
    facturas: facturas.map(({ lineas: _l, ...f }) => f),
    aviso: diasDeCaida(ficha),
    diasConDatos: d.diasConDatos,
    mora: {
      prob: r3(ice.prob),
      nivel: nivelMora(ice.prob),
      facturasEtiquetadas: ficha.facturasEtiquetadas,
      facturasConMora: ficha.facturasConMora,
    },
  };
}

const hogares = ids.map(hogar);

// ---------------------------------------------------------------- sistema
const ORDEN_SEG: SegmentoId[] = ['punta', 'permanente', 'diurno', 'reactiva', 'sinRasgo', 'autogenera'];

function escenarios(): EscenarioNino[] {
  return nb.nino.map((f) => ({
    escenario: f.escenario_reduccion as EscenarioNino['escenario'],
    central: f.central === 'True',
    reduccion: Number(f.reduccion_base),
    ahorroKwhMes: Math.round(Number(f.ahorro_kwh_mes)),
    parteAhorrada: r3(Number(f.parte_ahorrada)),
    ahorroPesosMes: Math.round(Number(f.ahorro_pesos_mes)),
    mwhAnio: r2(Number(f.mwh_ano)),
    gwhAnio: Number(f.gwh_ano),
    kwPunta: r2(Number(f.kw_punta_evitados)),
    mwPunta: Number(f.mw_punta_evitados),
    riesgoSin: Number(f.hogares_en_riesgo_sin_plan),
    riesgoCon: Number(f.hogares_en_riesgo_con_plan),
  }));
}

function alertas(): Alerta[] {
  const peor = [...hogares].sort((a, b) => b.mora.prob - a.mora.prob)[0];
  const out: Alerta[] = [
    {
      hogar: peor.id,
      texto: `${peor.mora.facturasConMora} de ${peor.mora.facturasEtiquetadas} facturas con mora; probabilidad ${Math.round(peor.mora.prob * 100)} %.`,
      tono: 'alto',
    },
  ];
  const conBase = hogares.filter((h) => h.productos.some((p) => p.id === 'EFICIENCIA'));
  if (conBase.length)
    out.push({
      hogar: null,
      texto: `${conBase.length} hogares con carga permanente alta: la eficiencia es su mayor palanca.`,
      tono: 'medio',
    });
  for (const h of hogares)
    if (h.aviso)
      out.push({ hogar: h.id, texto: `${h.aviso.dias} días con consumo casi cero.`, tono: 'neutro' });
  return out;
}

function correlaciones(): Sistema['correlaciones'] {
  const variables = ['Consumo', 'Permanente', '% punta', 'Reactiva', 'Mora', 'ICE'];
  const cols = [
    hogares.map((h) => h.kwhDia),
    hogares.map((h) => h.pctPermanente),
    hogares.map((h) => h.pctPunta),
    hogares.map((h) => h.reactivaPorKwh ?? 0),
    hogares.map((h) => h.mora.prob),
    hogares.map((h) => h.ice),
  ];
  return { variables, matriz: cols.map((a) => cols.map((b) => r2(pearson(a, b)))) };
}

const cerosMax = [...lect.ceros.entries()].sort((a, b) => porNumero(b[1], a[1]))[0];
const totalCeros = suma([...lect.ceros.values()]);
const mesesProm = promedioMeses(hogares);

const sistema: Sistema = {
  generado: new Date().toISOString().slice(0, 10),
  fuente: 'Notebook del equipo (outputs/) + CSV del reto para lo descriptivo',
  periodo: { desde: lect.primera, hasta: lect.ultima, meses: mesesProm.length },
  ventanaNota: nb.ventana,
  lecturas: lect.lecturas,
  duplicados: lect.duplicados,
  negativos: lect.negativos,
  hogares: hogares.length,
  horasConDato: r3(horasConDato(lect)),
  facturas: fact.conteo,
  ceros: { total: totalCeros, hogar: cerosMax[0], parte: r3(cerosMax[1] / totalCeros) },
  caidas: hogares.flatMap((h) => (h.aviso ? [{ hogar: h.id, dias: h.aviso.dias }] : [])),
  perfilPromedio: promedioPerfiles(ids.map((id) => desc.get(id)!.perfil24)),
  perfilLaborable: promedioPerfiles(ids.map((id) => desc.get(id)!.perfilLab)),
  perfilFinde: promedioPerfiles(ids.map((id) => desc.get(id)!.perfilFinde)),
  calor: Array.from({ length: 7 }, (_, dia) =>
    promedioPerfiles(ids.map((id) => desc.get(id)!.perfilSemana[dia])),
  ),
  mesesPromedio: mesesProm,
  segmentos: ORDEN_SEG.map((sg) => {
    const del = ids.filter((id) => segmentoDe(id) === sg);
    return { id: sg, n: del.length, perfil24: promedioPerfiles(del.map((id) => desc.get(id)!.perfil24)) };
  }),
  ritmos: nb.ritmos,
  correlaciones: correlaciones(),
  alertas: alertas(),
  nino: {
    horasPunta: HORAS_PUNTA,
    alza: Number(nb.nino[0].alza),
    conducta: CONDUCTA,
    kwhMes: Math.round(Number(nb.nino[0].kwh_mes)),
    kwPuntaBase: r2(Number(nb.nino[0].kw_punta_base)),
    parteMovible: r3(Number(nb.nino[0].max_parte_punta_movible)),
    escenarios: escenarios(),
  },
  mora: {
    umbral: nb.umbralMora,
    fuente: 'Modelo supervisado del notebook (scoring final, models/mora_config.json)',
  },
  resumenModelo: nb.resumen,
};

const portafolio: ProductoPortafolio[] = leerCsv(join(RAW, 'portafolio.csv')).map((r) => ({
  id: r.codigo as ProductoId,
  nombre: NOMBRES[r.codigo as ProductoId] ?? r.producto,
  queEs: r.que_es,
}));

mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, 'hogares.json'), JSON.stringify(hogares));
writeFileSync(join(OUT, 'sistema.json'), JSON.stringify(sistema));
writeFileSync(join(OUT, 'portafolio.json'), JSON.stringify(portafolio, null, 2));

console.table(
  hogares.map((h) => ({
    id: h.id,
    seg: h.segmento,
    ice: h.ice,
    mesRef: `${h.mesReferencia.mes} ${h.mesReferencia.kwh}`,
    ahorro: h.ahorro.kwhMes,
    prod: h.productos.map((p) => p.id.slice(0, 6)).join(' '),
    pistas: h.pistas.map((p) => `${p.senal.slice(0, 3)}:${p.confianza.slice(0, 2)}`).join(' '),
    mora: `${h.mora.nivel} ${h.mora.prob}`,
  })),
);
console.log(`Listo: ${OUT}`);
