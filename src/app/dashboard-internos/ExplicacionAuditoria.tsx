"use client";

import { useState } from "react";
import { CalendarClock, ChevronDown, Info } from "lucide-react";

type Estudiante = { historico: { alertas: string[] }[] };

// Los textos deben coincidir exactamente con los que genera audit_dashboard.js
const ALERTAS: { texto: string; explicacion: string }[] = [
  {
    texto: "Múltiples cargues del mismo mes",
    explicacion: "Tiene dos o más planillas cargadas para el mismo periodo de cotización.",
  },
  {
    texto: "N° planilla repetido en meses distintos",
    explicacion: "El mismo número de planilla aparece en periodos diferentes.",
  },
  {
    texto: "Sin PDF adjunto",
    explicacion: "Registró la planilla, pero no cargó el soporte en PDF.",
  },
  {
    texto: "Valor distinto al configurado",
    explicacion: "El valor pagado no coincide con el valor esperado para ese año.",
  },
  {
    texto: "Reporta no haber recibido giro",
    explicacion: "Indicó en el formulario que no recibió el giro del mes.",
  },
  {
    texto: "Renuncia al estímulo",
    explicacion: "Manifestó que renuncia al estipendio o apoyo de sostenimiento.",
  },
];

const MESES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

const foco =
  "outline-none focus-visible:ring-2 focus-visible:ring-[#466b3f]/40 focus-visible:ring-offset-1";

// Mes actual y mes anterior en hora de Colombia
function mesesReferencia() {
  const [anio, mes] = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Bogota",
    year: "numeric",
    month: "2-digit",
  })
    .format(new Date())
    .split("-")
    .map(Number);

  const anterior = mes === 1 ? { anio: anio - 1, mes: 12 } : { anio, mes: mes - 1 };
  return {
    actual: `${MESES[mes - 1]} de ${anio}`,
    anterior: `${MESES[anterior.mes - 1]} de ${anterior.anio}`,
  };
}

export default function ExplicacionAuditoria({
  estudiantes,
  cargando,
  alertaActiva,
  onFiltrarAlerta,
}: {
  estudiantes: Estudiante[];
  cargando: boolean;
  alertaActiva: string;
  onFiltrarAlerta: (alerta: string) => void;
}) {
  const [abierto, setAbierto] = useState(true);
  const { actual, anterior } = mesesReferencia();

  // Estudiantes con al menos una planilla con esa alerta
  const contar = (texto: string) =>
    estudiantes.filter((e) =>
      e.historico.some((h) => (h.alertas || []).includes(texto))
    ).length;

  return (
    <section
      aria-labelledby="titulo-explicacion"
      className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <h3
          id="titulo-explicacion"
          className="flex items-center gap-2 text-base font-bold text-gray-900"
        >
          <Info className="h-5 w-5 text-[#466b3f]" aria-hidden />
          Cómo leer esta auditoría
        </h3>
        <button
          type="button"
          onClick={() => setAbierto((v) => !v)}
          aria-expanded={abierto}
          className={`inline-flex items-center gap-1 rounded text-sm font-medium text-[#466b3f] hover:underline ${foco}`}
        >
          {abierto ? "Ocultar" : "Mostrar"}
          <ChevronDown
            className={`h-4 w-4 transition-transform motion-reduce:transition-none ${abierto ? "rotate-180" : ""}`}
            aria-hidden
          />
        </button>
      </div>

      {abierto && (
        <div className="mt-3 space-y-4">
          <p className="text-sm text-gray-700">
            Esta información se toma de todas las planillas que los internos
            entregan en nuestro repositorio institucional de REDCap. A cada
            estudiante se le revisa mes a mes y se marcan estas alertas:
          </p>

          <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {ALERTAS.map((a) => {
              const activa = alertaActiva === a.texto;
              return (
                <li key={a.texto}>
                  <button
                    type="button"
                    aria-pressed={activa}
                    onClick={() => onFiltrarAlerta(activa ? "todas" : a.texto)}
                    className={`flex h-full w-full flex-col items-start gap-1 rounded-lg border p-3 text-left transition ${foco} ${
                      activa
                        ? "border-red-300 bg-red-50"
                        : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50"
                    }`}
                  >
                    <span className="flex w-full items-start justify-between gap-2">
                      <span className="text-sm font-semibold text-gray-900">{a.texto}</span>
                      <span className="flex-none rounded-md bg-red-50 px-2 py-0.5 text-xs font-semibold tabular-nums text-red-700 ring-1 ring-inset ring-red-200">
                        {cargando ? "…" : contar(a.texto)}
                      </span>
                    </span>
                    <span className="text-xs text-gray-600">{a.explicacion}</span>
                  </button>
                </li>
              );
            })}
          </ul>

          <p className="text-xs text-gray-500">
            El número es la cantidad de estudiantes con esa alerta. Haz clic en
            una para filtrar la tabla; vuelve a hacer clic para quitar el filtro.
            Si un estudiante tiene meses pendientes, se muestra como «Pendiente»
            aunque también tenga alertas.
          </p>

          <div className="flex items-start gap-3 rounded-lg border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900">
            <CalendarClock className="mt-0.5 h-5 w-5 flex-none" aria-hidden />
            <p>
              <span className="font-semibold">Nota:</span> una vez inicia el
              nuevo mes, todos los estudiantes activos quedan pendientes de la
              planilla del mes anterior. Hoy estamos en {actual}, así que se
              espera la planilla de {anterior}; el mes en curso no cuenta como
              faltante hasta que termine.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}