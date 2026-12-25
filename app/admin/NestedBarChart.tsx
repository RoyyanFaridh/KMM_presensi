"use client";

import {
  useState,
  type CSSProperties,
  type PointerEvent,
  type MouseEvent,
} from "react";

export type KelompokDistribusi = {
  label: string;
  jumlah: number;
};

export type DesaDistribusi = {
  label: string;
  jumlah: number;
  kelompok: KelompokDistribusi[];
};

export type PondokDistribusi = {
  kelas: "Pelajar" | "Santri";
  jumlah: number;
};

type NestedBarChartProps = {
  data: DesaDistribusi[];
  emptyMessage: string;
  horizontalOnly?: boolean;
  pondok?: PondokDistribusi[];
};

const KELOMPOK_COLORS = [
  "#287A50", // Green
  "#3B82F6", // Blue
  "#F59E0B", // Amber
  "#8B5CF6", // Violet
  "#EC4899", // Pink
  "#0D9488", // Teal
  "#EA580C", // Orange
  "#6366F1", // Indigo
  "#84CC16", // Lime
  "#64748B", // Slate
  "#D946EF", // Fuchsia
  "#0891B2", // Cyan
];

const PONDOK_COLORS: Record<PondokDistribusi["kelas"], string> = {
  Pelajar: "#0D9488",
  Santri: "#D946EF",
};

function hatchStyle(color: string, active = false): CSSProperties {
  const fill = active ? "40" : "1A";
  const line = active ? "99" : "66";

  return {
    borderColor: color,
    backgroundColor: `${color}${fill}`,
    backgroundImage: `repeating-linear-gradient(135deg, ${color}${line} 0, ${color}${line} 1.5px, transparent 1.5px, transparent 6px)`,
  };
}

function formatJumlah(value: number) {
  return value.toLocaleString("id-ID");
}

export default function NestedBarChart({
  data,
  emptyMessage,
  horizontalOnly = false,
  pondok = [],
}: NestedBarChartProps) {
  const [activeKey, setActiveKey] = useState<string | null>(null);

  const totalPondok = pondok.reduce((total, item) => total + item.jumlah, 0);

  const hasData = data.length > 0 || totalPondok > 0;

  if (!hasData) {
    return (
      <div className="flex min-h-24 items-center justify-center rounded-xl border border-dashed border-border-green px-4 py-6 text-center text-ui-base text-secondary-text">
        {emptyMessage}
      </div>
    );
  }

  const kelompokLabels = Array.from(
    new Set(
      data.flatMap((desa) => desa.kelompok.map((kelompok) => kelompok.label)),
    ),
  ).sort((a, b) => a.localeCompare(b, "id", { numeric: true }));

  const colorOf = (label: string) => {
    const index = kelompokLabels.indexOf(label);
    return KELOMPOK_COLORS[index % KELOMPOK_COLORS.length];
  };

  const maxTotal = Math.max(0, ...data.map((desa) => desa.jumlah), totalPondok);

  const axisMax = Math.max(4, Math.ceil((maxTotal + 1) / 4) * 4);

  const ticks = [0, 1, 2, 3, 4].map((index) => (axisMax / 4) * index);

  const getWidth = (jumlah: number) =>
    `${Math.max(0, (jumlah / axisMax) * 100)}%`;

  const pointerHandlers = (key: string) => ({
    onPointerEnter: (event: PointerEvent<HTMLButtonElement>) => {
      if (event.pointerType === "mouse") {
        setActiveKey(key);
      }
    },

    onPointerLeave: (event: PointerEvent<HTMLButtonElement>) => {
      if (
        event.pointerType === "mouse" &&
        document.activeElement !== event.currentTarget
      ) {
        setActiveKey(null);
      }
    },

    onFocus: () => setActiveKey(key),

    onBlur: () => setActiveKey(null),

    onClick: (event: MouseEvent<HTMLButtonElement>) => {
      event.stopPropagation();
      setActiveKey((current) => (current === key ? null : key));
    },
  });

  const renderPondokVertical = () => (
    <div className="flex min-w-0 flex-1 flex-col">
      <div className="relative flex-1 border-b border-border-green px-2">
        {[1, 2, 3, 4].map((index) => (
          <div
            key={index}
            className="absolute inset-x-0 border-t border-dashed border-border-green/70"
            style={{ bottom: `${index * 25}%` }}
          />
        ))}

        <div className="relative mx-auto flex h-full w-full max-w-64 items-end justify-center gap-3 px-3">
          {pondok.map((item) => {
            const key = `Pondok|${item.kelas}`;
            const isActive = activeKey === key;

            return (
              <button
                key={item.kelas}
                type="button"
                aria-label={`${item.kelas}, Pondok: ${formatJumlah(item.jumlah)} generus`}
                aria-pressed={isActive}
                className="relative flex h-full min-w-1 max-w-12 flex-1 cursor-pointer items-end outline-none focus-visible:ring-2 focus-visible:ring-primary-green focus-visible:ring-offset-2"
                {...pointerHandlers(key)}
              >
                <span
                  className="relative block w-full rounded-t-md border border-b-0 transition-colors"
                  style={{
                    ...hatchStyle(PONDOK_COLORS[item.kelas], isActive),
                    height: getWidth(item.jumlah),
                    minHeight: item.jumlah > 0 ? 2 : 0,
                  }}
                >
                  <span className="absolute bottom-full left-1/2 mb-0.5 -translate-x-1/2 whitespace-nowrap text-ui-base font-semibold tabular-nums text-primary-text">
                    {formatJumlah(item.jumlah)}
                  </span>
                </span>

                {isActive && (
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute top-0 left-0 z-20 block whitespace-nowrap rounded-lg border border-sidebar-border bg-charcoal px-2.5 py-1.5 text-left text-ui-base leading-4 text-white shadow-xl"
                  >
                    <span className="block font-semibold">{item.kelas}</span>
                    <span className="block text-sidebar-muted">Pondok</span>
                    <span className="block tabular-nums">
                      {formatJumlah(item.jumlah)} generus
                    </span>
                  </span>
                )}
              </button>
            );
          })}

          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 z-10 rounded-t-lg border border-b-0 border-dashed border-secondary-text/50 bg-secondary-text/10"
            style={{
              height: getWidth(totalPondok),
              minHeight: totalPondok > 0 ? 2 : 0,
            }}
          />
        </div>
      </div>

      <div className="flex h-10 shrink-0 flex-col justify-center px-1">
        <p className="truncate text-center text-ui-lg font-semibold text-primary-text">
          Pondok
        </p>
        <p className="text-center text-ui-base tabular-nums text-secondary-text">
          Total {formatJumlah(totalPondok)}
        </p>
      </div>
    </div>
  );

  const renderPondokHorizontal = () => (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-3">
        <p className="min-w-0 truncate text-ui-lg font-semibold text-primary-text">
          Pondok
        </p>
        <p className="shrink-0 text-ui-base tabular-nums text-secondary-text">
          Total {formatJumlah(totalPondok)}
        </p>
      </div>

      <div className="relative border-b border-l border-border-green pr-3">
        {[1, 2, 3, 4].map((index) => (
          <div
            key={index}
            className="pointer-events-none absolute inset-y-0 border-l border-dashed border-border-green/70"
            style={{ left: `${index * 25}%` }}
          />
        ))}

        <div className="relative flex flex-col gap-1.5 py-1.5 sm:gap-2 sm:py-2">
          {pondok.map((item) => {
            const key = `Pondok|${item.kelas}`;
            const isActive = activeKey === key;
            const widthPct = Math.max(0, (item.jumlah / axisMax) * 100);
            const labelInside = widthPct > 55;

            return (
              <button
                key={item.kelas}
                type="button"
                aria-label={`${item.kelas}, Pondok: ${formatJumlah(item.jumlah)} generus`}
                aria-pressed={isActive}
                className="relative block h-6 w-full cursor-pointer text-left outline-none focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-primary-green focus-visible:ring-offset-2 sm:h-7"
                {...pointerHandlers(key)}
              >
                <span
                  className="relative block h-full rounded-r-md border border-l-0 transition-colors"
                  style={{
                    ...hatchStyle(PONDOK_COLORS[item.kelas], isActive),
                    width: `${widthPct}%`,
                    minWidth: item.jumlah > 0 ? 2 : 0,
                  }}
                >
                  <span
                    className={`absolute top-1/2 -translate-y-1/2 whitespace-nowrap text-ui-base tabular-nums sm:text-ui-lg ${
                      labelInside
                        ? "right-1.5 text-primary-text"
                        : "left-full ml-1 text-secondary-text"
                    }`}
                  >
                    <span>{item.kelas}</span>
                    <span className="text-secondary-text/70">{" · "}</span>
                    <span className="font-semibold text-primary-text">
                      {formatJumlah(item.jumlah)}
                    </span>
                  </span>
                </span>

                {isActive && (
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute left-2 top-full z-20 mt-0.5 block whitespace-nowrap rounded-lg border border-sidebar-border bg-charcoal px-2.5 py-1.5 text-left text-ui-base leading-4 text-white shadow-xl"
                  >
                    <span className="block font-semibold">{item.kelas}</span>
                    <span className="block text-sidebar-muted">Pondok</span>
                    <span className="block tabular-nums">
                      {formatJumlah(item.jumlah)} generus
                    </span>
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div
          className="pointer-events-none absolute inset-y-0 left-0 z-10 rounded-r-lg border border-l-0 border-dashed border-secondary-text/50 bg-secondary-text/10"
          style={{
            width: getWidth(totalPondok),
            minWidth: totalPondok > 0 ? 2 : 0,
          }}
        />
      </div>
    </div>
  );

  return (
    <>
      {!horizontalOnly && (
        <div className="hidden h-full min-h-64 flex-col sm:flex">
          <div className="flex min-h-44 flex-1">
            <div className="flex w-9 shrink-0 flex-col">
              <div className="relative flex-1">
                {ticks.map((tick) => (
                  <span
                    key={tick}
                    className="absolute right-1.5 translate-y-1/2 text-ui-sm tabular-nums text-secondary-text"
                    style={{
                      bottom: `${(tick / axisMax) * 100}%`,
                    }}
                  >
                    {formatJumlah(tick)}
                  </span>
                ))}
              </div>
              <div className="h-10 shrink-0" />
            </div>

            <div
              className="flex min-w-0 flex-1 border-l border-border-green"
              onClick={() => setActiveKey(null)}
            >
              {data.map((desa, desaIndex) => {
                const tooltipAlign =
                  desaIndex < data.length / 2 ? "left-0" : "right-0";

                return (
                  <div
                    key={desa.label}
                    className="flex min-w-0 flex-1 flex-col"
                  >
                    <div className="relative flex-1 border-b border-border-green px-2">
                      {[1, 2, 3, 4].map((index) => (
                        <div
                          key={index}
                          className="absolute inset-x-0 border-t border-dashed border-border-green/70"
                          style={{ bottom: `${index * 25}%` }}
                        />
                      ))}

                      <div className="relative mx-auto flex h-full w-full max-w-64 items-end justify-center gap-2 px-3">
                        {desa.kelompok.map((kelompok) => {
                          const key = `${desa.label}|${kelompok.label}`;
                          const isActive = activeKey === key;

                          return (
                            <button
                              key={key}
                              type="button"
                              aria-label={`${kelompok.label}, ${desa.label}: ${formatJumlah(kelompok.jumlah)} generus`}
                              aria-pressed={isActive}
                              className="relative flex h-full min-w-1 max-w-10 flex-1 cursor-pointer items-end outline-none focus-visible:ring-2 focus-visible:ring-primary-green focus-visible:ring-offset-2"
                              {...pointerHandlers(key)}
                            >
                              <span
                                className="relative block w-full rounded-t-md border border-b-0 transition-colors"
                                style={{
                                  ...hatchStyle(
                                    colorOf(kelompok.label),
                                    isActive,
                                  ),
                                  height: getWidth(kelompok.jumlah),
                                  minHeight: kelompok.jumlah > 0 ? 2 : 0,
                                }}
                              >
                                <span className="absolute bottom-full left-1/2 mb-0.5 -translate-x-1/2 whitespace-nowrap text-ui-base font-semibold tabular-nums text-primary-text">
                                  {formatJumlah(kelompok.jumlah)}
                                </span>
                              </span>

                              {isActive && (
                                <span
                                  role="tooltip"
                                  className={`pointer-events-none absolute top-0 z-20 block whitespace-nowrap rounded-lg border border-sidebar-border bg-charcoal px-2.5 py-1.5 text-left text-ui-base leading-4 text-white shadow-xl ${tooltipAlign}`}
                                >
                                  <span className="block font-semibold">
                                    {kelompok.label}
                                  </span>
                                  <span className="block text-sidebar-muted">
                                    {desa.label}
                                  </span>
                                  <span className="block tabular-nums">
                                    {formatJumlah(kelompok.jumlah)} generus
                                  </span>
                                </span>
                              )}
                            </button>
                          );
                        })}

                        <div
                          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 rounded-t-lg border border-b-0 border-dashed border-secondary-text/50 bg-secondary-text/10"
                          style={{
                            height: getWidth(desa.jumlah),
                            minHeight: desa.jumlah > 0 ? 2 : 0,
                          }}
                        />
                      </div>
                    </div>

                    <div
                      className="flex h-10 shrink-0 flex-col justify-center px-1"
                      title={`${desa.label}: ${formatJumlah(desa.jumlah)} generus`}
                    >
                      <p className="truncate text-center text-ui-lg font-semibold text-primary-text">
                        {desa.label}
                      </p>
                      <p className="text-center text-ui-base tabular-nums text-secondary-text">
                        Total {formatJumlah(desa.jumlah)}
                      </p>
                    </div>
                  </div>
                );
              })}

              {totalPondok > 0 && renderPondokVertical()}
            </div>
          </div>
        </div>
      )}

      <div
        className={`flex flex-col gap-4 ${horizontalOnly ? "" : "sm:hidden"}`}
        onClick={() => setActiveKey(null)}
      >
        {data.map((desa) => (
          <div key={desa.label}>
            <div className="mb-1 flex items-baseline justify-between gap-3">
              <p className="min-w-0 truncate text-ui-lg font-semibold text-primary-text">
                {desa.label}
              </p>
              <p className="shrink-0 text-ui-base tabular-nums text-secondary-text">
                Total {formatJumlah(desa.jumlah)}
              </p>
            </div>

            <div className="relative border-b border-l border-border-green pr-3">
              {[1, 2, 3, 4].map((index) => (
                <div
                  key={index}
                  className="pointer-events-none absolute inset-y-0 border-l border-dashed border-border-green/70"
                  style={{ left: `${index * 25}%` }}
                />
              ))}

              <div className="relative flex flex-col gap-1.5 py-1.5 sm:gap-2 sm:py-2">
                {desa.kelompok.map((kelompok) => {
                  const key = `${desa.label}|${kelompok.label}`;
                  const isActive = activeKey === key;
                  const widthPct = Math.max(
                    0,
                    (kelompok.jumlah / axisMax) * 100,
                  );
                  const labelInside = widthPct > 55;

                  return (
                    <button
                      key={key}
                      type="button"
                      aria-label={`${kelompok.label}, ${desa.label}: ${formatJumlah(kelompok.jumlah)} generus`}
                      aria-pressed={isActive}
                      className="relative block h-6 w-full cursor-pointer text-left outline-none focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-primary-green focus-visible:ring-offset-2 sm:h-7"
                      {...pointerHandlers(key)}
                    >
                      <span
                        className="relative block h-full rounded-r-md border border-l-0 transition-colors"
                        style={{
                          ...hatchStyle(colorOf(kelompok.label), isActive),
                          width: `${widthPct}%`,
                          minWidth: kelompok.jumlah > 0 ? 2 : 0,
                        }}
                      >
                        <span
                          className={`absolute top-1/2 -translate-y-1/2 whitespace-nowrap text-ui-base tabular-nums sm:text-ui-lg ${
                            labelInside
                              ? "right-1.5 text-primary-text"
                              : "left-full ml-1 text-secondary-text"
                          }`}
                        >
                          <span>{kelompok.label}</span>
                          <span className="text-secondary-text/70">
                            {" · "}
                          </span>
                          <span className="font-semibold text-primary-text">
                            {formatJumlah(kelompok.jumlah)}
                          </span>
                        </span>
                      </span>

                      {isActive && (
                        <span
                          role="tooltip"
                          className="pointer-events-none absolute left-2 top-full z-20 mt-0.5 block whitespace-nowrap rounded-lg border border-sidebar-border bg-charcoal px-2.5 py-1.5 text-left text-ui-base leading-4 text-white shadow-xl"
                        >
                          <span className="block font-semibold">
                            {kelompok.label}
                          </span>
                          <span className="block text-sidebar-muted">
                            {desa.label}
                          </span>
                          <span className="block tabular-nums">
                            {formatJumlah(kelompok.jumlah)} generus
                          </span>
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div
                className="pointer-events-none absolute inset-y-0 left-0 z-10 rounded-r-lg border border-l-0 border-dashed border-secondary-text/50 bg-secondary-text/10"
                style={{
                  width: getWidth(desa.jumlah),
                  minWidth: desa.jumlah > 0 ? 2 : 0,
                }}
              />
            </div>
          </div>
        ))}

        {totalPondok > 0 && renderPondokHorizontal()}

        <div className="relative -mt-2 h-4 border-l border-transparent pr-3">
          {ticks.map((tick) => (
            <span
              key={tick}
              className="absolute -translate-x-1/2 text-ui-sm tabular-nums text-secondary-text"
              style={{
                left: `${(tick / axisMax) * 100}%`,
              }}
            >
              {formatJumlah(tick)}
            </span>
          ))}
        </div>
      </div>
    </>
  );
}
