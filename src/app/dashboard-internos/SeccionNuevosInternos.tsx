"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Clock, Download } from "lucide-react";

type Interno = {
  documento: string;
  nombre: string;
  ips: string;
  inicio_practica: string;
  total_reportes: number;
  historico: unknown[];
};

type Vista = "sin-llenar" | "llenaron" | "todos";

const MESES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

const foco =
  "outline-none focus-visible:ring-2 focus-visible:ring-[#466b3f]/40 focus-visible:ring-offset-1";

// Acepta "AAAA-MM-DD" o "DD/MM/AAAA" y devuelve "AAAA-MM".
function cohorteDe(fecha: string): string | null {
  const texto = (fecha || "").trim();
  let anio: string;
  let mes: string;

  const iso = /^(\d{4})-(\d{1,2})(?:-|$)/.exec(texto);
  const latino = /^\d{1,2}\/(\d{1,2})\/(\d{4})/.exec(texto);

  if (iso) [, anio, mes] = iso;
  else if (latino) [, mes, anio] = latino;
  else return null;

  const n = Number(mes);
  if (n < 1 || n > 12) return null;
  return `${anio}-${String(n).padStart(2, "0")}`;
}

function etiquetaCohorte(c: string) {
  const [anio, mes] = c.split("-");
  return `${MESES[Number(mes) - 1]} ${anio}`;
}

function yaLleno(e: Interno) {
  return e.total_reportes > 0 || e.historico.length > 0;
}

function descargarCSV(lista: Interno[], cohorte: string) {
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const filas = [
    ["Documento", "Nombre", "IPS", "Inicio práctica", "¿Llenó?", "Reportes"],
    ...lista.map((e) => [
      e.documento,
      e.nombre,
      e.ips,
      e.inicio_practica,
      yaLleno(e) ? "Sí" : "No",
      e.total_reportes,
    ]),
  ].map((fila) => fila.map(esc).join(";"));

  const blob = new Blob(["\uFEFF" + filas.join("\n")], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `nuevos_internos_${cohorte}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function SeccionNuevosInternos<T extends Interno>({
  estudiantes,
  loading,
  onVerHistorial,
}: {
  estudiantes: T[];
  loading: boolean;
  onVerHistorial: (est: T) => void;
}) {
  const [cohorteElegida, setCohorteElegida] = useState("");
  const [vista, setVista] = useState<Vista>("sin-llenar");

  const cohortes = useMemo(
    () =>
      [
        ...new Set(
          estudiantes
            .map((e) => cohorteDe(e.inicio_practica))
            .filter((c): c is string => c !== null)
        ),
      ]
        .sort()
        .reverse(),
    [estudiantes]
  );

  // Por defecto, el mes de inicio más reciente.
  const cohorte = cohortes.includes(cohorteElegida)
    ? cohorteElegida
    : cohortes[0] ?? "";

  const nuevos = estudiantes
    .filter((e) => cohorte && cohorteDe(e.inicio_practica) === cohorte)
    .sort((a, b) => (a.nombre || "").localeCompare(b.nombre || "", "es"));

  const llenaron = nuevos.filter(yaLleno);
  const sinLlenar = nuevos.filter((e) => !yaLleno(e));
  const visibles =
    vista === "llenaron" ? llenaron : vista === "sin-llenar" ? sinLlenar : nuevos;

  const sinFecha = estudiantes.filter(
    (e) => cohorteDe(e.inicio_practica) === null
  ).length;

  const avance = nuevos.length
    ? Math.round((llenaron.length / nuevos.length) * 100)
    : 0;

  const pestanas: { v: Vista; t: string; n: number }[] = [
    { v: "sin-llenar", t: "No han llenado", n: sinLlenar.length },
    { v: "llenaron", t: "Ya llenaron", n: llenaron.length },
    { v: "todos", t: "Todos", n: nuevos.length },
  ];

  return (
    <section
      aria-labelledby="titulo-nuevos"
      className="rounded-xl border border-gray-200 bg-white shadow-sm"
    >
      <div className="space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 id="titulo-nuevos" className="text-lg font-bold text-gray-900">
              Nuevos internos
            </h3>
            <p className="mt-1 text-sm text-gray-600">
              Quiénes ya registraron al menos un reporte y quiénes no.
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-2">
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-gray-600">
                Inicio de práctica
              </span>
              <select
                value={cohorte}
                onChange={(e) => setCohorteElegida(e.target.value)}
                disabled={loading || cohortes.length === 0}
                className={`h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-800 ${foco}`}
              >
                {cohortes.length === 0 && <option value="">Sin fechas</option>}
                {cohortes.map((c) => (
                  <option key={c} value={c}>
                    {etiquetaCohorte(c)}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={() => descargarCSV(visibles, cohorte)}
              disabled={loading || visibles.length === 0}
              className={`inline-flex h-10 items-center gap-2 rounded-lg border border-gray-300 bg-white px-3.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 ${foco}`}
            >
              <Download className="h-4 w-4" aria-hidden />
              Exportar lista
            </button>
          </div>
        </div>

        {loading ? (
          <p className="py-6 text-center text-sm text-gray-500">
            Cargando internos...
          </p>
        ) : (
          <>
            <div>
              <div className="mb-1.5 flex justify-between text-xs text-gray-600">
                <span>
                  {llenaron.length} de {nuevos.length} ya llenaron
                </span>
                <span className="font-semibold tabular-nums">{avance}%</span>
              </div>
              <div
                role="progressbar"
                aria-label="Avance de diligenciamiento"
                aria-valuenow={avance}
                aria-valuemin={0}
                aria-valuemax={100}
                className="h-3 overflow-hidden rounded-full bg-gray-100"
              >
                <div
                  className="h-full bg-emerald-600"
                  style={{ width: `${avance}%` }}
                />
              </div>
            </div>

            <div
              role="group"
              aria-label="Filtrar nuevos internos"
              className="flex flex-wrap gap-2"
            >
              {pestanas.map((p) => (
                <button
                  key={p.v}
                  type="button"
                  aria-pressed={vista === p.v}
                  onClick={() => setVista(p.v)}
                  className={`rounded-lg border px-3 py-1.5 text-sm font-medium ${foco} ${
                    vista === p.v
                      ? "border-[#466b3f] bg-[#466b3f] text-white"
                      : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  {p.t} ({p.n})
                </button>
              ))}
            </div>

            {visibles.length === 0 ? (
              <p className="rounded-lg bg-gray-50 px-4 py-6 text-center text-sm text-gray-600">
                No hay internos en esta vista.
              </p>
            ) : (
              <ul className="max-h-[360px] divide-y divide-gray-100 overflow-auto rounded-lg border border-gray-200">
                {visibles.map((e, i) => (
                  <li key={`${e.documento}-${i}`}>
                    <button
                      type="button"
                      onClick={() => onVerHistorial(e)}
                      className={`flex w-full flex-wrap items-center justify-between gap-2 px-4 py-3 text-left hover:bg-[#f6f9f5] focus-visible:ring-inset ${foco}`}
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-gray-900">
                          {e.nombre || "Sin nombre"}
                        </span>
                        <span className="block text-xs text-gray-500">
                          CC {e.documento || "—"} · {e.ips || "Sin IPS"} · Inicia{" "}
                          {e.inicio_practica}
                        </span>
                      </span>

                      {yaLleno(e) ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-200">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                          Ya llenó
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-inset ring-amber-200">
                          <Clock className="h-3.5 w-3.5" aria-hidden />
                          No ha llenado
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {sinFecha > 0 && (
              <p className="flex items-center gap-1.5 text-xs text-amber-800">
                <AlertTriangle className="h-4 w-4 flex-none" aria-hidden />
                Internos sin fecha de inicio válida (no incluidos aquí): {sinFecha}
              </p>
            )}
          </>
        )}
      </div>
    </section>
  );
}