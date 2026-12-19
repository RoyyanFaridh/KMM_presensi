type Props = {
  className?: string;
};

const LEGEND_ITEMS = [
  {
    label: "Hadir",
    className: "bg-emerald-500",
  },
  {
    label: "Terlambat",
    className: "bg-amber-400",
  },
  {
    label: "Izin",
    className: "bg-violet-500",
  },
  {
    label: "Sakit",
    className: "bg-blue-500",
  },
  {
    label: "Alpa",
    className: "bg-red-500",
  },
];

export default function RekapitulasiLegend({ className = "" }: Props) {
  return (
    <div
      className={[
        "flex flex-wrap items-center gap-x-4 gap-y-2",
        "text-ui-sm text-secondary-text",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      role="group"
      aria-label="Keterangan status kehadiran"
    >
      {LEGEND_ITEMS.map((item) => (
        <span
          key={item.label}
          className="inline-flex items-center gap-2 whitespace-nowrap"
        >
          <span
            className={`h-2.5 w-2.5 shrink-0 rounded-full ${item.className}`}
            aria-hidden="true"
          />
          <span>{item.label}</span>
        </span>
      ))}

      <span className="inline-flex items-center gap-2 whitespace-nowrap">
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full border border-border-green bg-card-bg"
          aria-hidden="true"
        />
        <span>Belum Hadir</span>
      </span>

      <span className="inline-flex items-center gap-2 whitespace-nowrap text-sidebar-subtle">
        <span
          className="inline-flex h-2.5 w-2.5 shrink-0 items-center justify-center"
          aria-hidden="true"
        >
          -
        </span>
        <span>Tidak Berlaku</span>
      </span>
    </div>
  );
}
