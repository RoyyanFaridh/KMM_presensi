
type IconProps = {
    className?: string;
};

const iconProps = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
};

export function DetailIcon({ className }: IconProps) {
    return (
        <svg {...iconProps} className={className}>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 11v5" />
            <path d="M12 8h.01" />
        </svg>
    );
}

export function EditIcon({ className }: IconProps) {
    return (
        <svg {...iconProps} className={className}>
            <path d="m14 5 5 5" />
            <path d="m4 20 4.5-1 11-11a2.1 2.1 0 0 0-3-3l-11 11L4 20Z" />
        </svg>
    );
}

export function DeleteIcon({ className }: IconProps) {
    return (
        <svg {...iconProps} className={className}>
            <path d="M4 7h16" />
            <path d="M10 7V4h4v3" />
            <path d="m6 7 1 13h10l1-13" />
            <path d="M10 11v5M14 11v5" />
        </svg>
    );
}

export function ChevronLeftIcon({ className }: IconProps) {
    return (
        <svg {...iconProps} className={className}>
            <path d="m15 18-6-6 6-6" />
        </svg>
    );
}

export function ChevronRightIcon({ className }: IconProps) {
    return (
        <svg {...iconProps} className={className}>
            <path d="m9 18 6-6-6-6" />
        </svg>
    );
}

export function DownloadIcon({ className }: IconProps) {
    return (
        <svg {...iconProps} className={className}>
            <path d="M12 3v12" />
            <path d="m7 10 5 5 5-5" />
            <path d="M5 20h14" />
        </svg>
    );
}

export function UploadIcon({ className }: IconProps) {
    return (
        <svg {...iconProps} className={className}>
            <path d="M12 15V3" />
            <path d="m7 8 5-5 5 5" />
            <path d="M5 20h14" />
        </svg>
    );
}

export function PlusIcon({ className }: IconProps) {
    return (
        <svg {...iconProps} className={className}>
            <path d="M12 5v14M5 12h14" />
        </svg>
    );
}

export function UsersIcon({ className }: IconProps) {
    return (
        <svg {...iconProps} className={className}>
            <circle cx="9" cy="8" r="3" />
            <path d="M3.5 19a5.5 5.5 0 0 1 11 0" />
            <path d="M16 11a3 3 0 1 0 0-6" />
            <path d="M17 14a5 5 0 0 1 3.5 5" />
        </svg>
    );
}

export function MaleIcon({ className }: IconProps) {
    return (
        <svg {...iconProps} className={className}>
            <circle cx="10" cy="14" r="5.5" />
            <path d="m14 10 6-6" />
            <path d="M15 4h5v5" />
        </svg>
    );
}

export function FemaleIcon({ className }: IconProps) {
    return (
        <svg {...iconProps} className={className}>
            <circle cx="12" cy="9" r="5.5" />
            <path d="M12 14.5v6" />
            <path d="M9 18h6" />
        </svg>
    );
}

export function GroupsIcon({ className }: IconProps) {
    return (
        <svg {...iconProps} className={className}>
            <circle cx="12" cy="7" r="2.5" />
            <circle cx="5" cy="10" r="2" />
            <circle cx="19" cy="10" r="2" />
            <path d="M7 19a5 5 0 0 1 10 0" />
            <path d="M1.5 18a3.5 3.5 0 0 1 4-3.5" />
            <path d="M22.5 18a3.5 3.5 0 0 0-4-3.5" />
        </svg>
    );
}

export function ChevronDownIcon({ className }: IconProps) {
    return (
        <svg {...iconProps} className={className}>
            <path d="m6 9 6 6 6-6" />
        </svg>
    );
}

export function QRCodeIcon({ className }: IconProps) {
    return (
        <svg {...iconProps} className={className}>
            <rect x="3.5" y="3.5" width="6" height="6" rx="1" />
            <rect x="14.5" y="3.5" width="6" height="6" rx="1" />
            <rect x="3.5" y="14.5" width="6" height="6" rx="1" />
            <path d="M14.5 14.5h2v2h-2zM18.5 14.5v2M14.5 18.5h2M18.5 18.5h2v2h-2z" />
        </svg>
    );
}

export function CloseIcon({ className }: IconProps) {
    return (
        <svg {...iconProps} className={className}>
            <path d="m6 6 12 12M18 6 6 18" />
        </svg>
    );
}

export function AlertCircleIcon({ className }: IconProps) {
    return (
        <svg {...iconProps} className={className}>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v5" />
            <path d="M12 16h.01" />
        </svg>
    );
}

type SortIconProps = IconProps & {
    direction?: "asc" | "desc" | "none";
};

export function SortIcon({
    className,
    direction = "none",
}: SortIconProps) {
    return (
        <svg {...iconProps} className={className}>
            {direction === "asc" ? (
                <path d="m5 14 5-5 5 5" />
            ) : direction === "desc" ? (
                <path d="m5 10 5 5 5-5" />
            ) : (
                <>
                    <path d="m5 9 5-5 5 5" />
                    <path d="m5 15 5 5 5-5" />
                </>
            )}
        </svg>
    );
}

export function CheckIcon({ className }: IconProps) {
    return (
        <svg {...iconProps} className={className}>
            <path d="m5 12 4 4L19 6" />
        </svg>
    );
}

export function InfoIcon({ className }: IconProps) {
    return (
        <svg {...iconProps} className={className}>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 11v5" />
            <path d="M12 8h.01" />
        </svg>
    );
}

export function AlertTriangleIcon({ className }: IconProps) {
    return (
        <svg {...iconProps} className={className}>
            <path d="M10.3 3.5 2.9 16.3A2 2 0 0 0 4.6 19.3h14.8a2 2 0 0 0 1.7-3L13.7 3.5a2 2 0 0 0-3.4 0Z" />
            <path d="M12 9v3" />
            <path d="M12 15h.01" />
        </svg>
    );
}

export function TableIcon({ className }: IconProps) {
    return (
        <svg {...iconProps} className={className}>
            <rect x="3" y="4" width="18" height="16" rx="2" />
            <path d="M3 10h18M9 4v16" />
        </svg>
    );
}

export function SearchIcon({ className }: IconProps) {
    return (
        <svg {...iconProps} className={className}>
            <circle cx="11" cy="11" r="7" />
            <path d="m16 16 4 4" />
        </svg>
    );
}

export function CalendarIcon({ className }: IconProps) {
    return (
        <svg {...iconProps} className={className}>
            <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
            <path d="M7.5 3.5v3M16.5 3.5v3M3.5 9.5h17M8 13h3M8 16h6" />
        </svg>
    );
}

export function ClockIcon({ className }: IconProps) {
    return (
        <svg {...iconProps} className={className}>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
        </svg>
    );
}

export function LocationIcon({ className }: IconProps) {
    return (
        <svg {...iconProps} className={className}>
            <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
            <circle cx="12" cy="10" r="2.5" />
        </svg>
    );
}

export function ChevronUpIcon({ className }: IconProps) {
    return (
        <svg {...iconProps} className={className}>
            <path d="m6 14 6-6 6 6" />
        </svg>
    );
}

export function ChevronsUpDownIcon({ className }: IconProps) {
    return (
        <svg {...iconProps} className={className}>
            <path d="m7 9 5-5 5 5M7 15l5 5 5-5" />
        </svg>
    );
}

export function DashboardIcon({ className }: IconProps) {
  return (
    <svg {...iconProps} className={className}>
      <rect x="3" y="3" width="5" height="5" rx="1" />
      <rect x="12" y="3" width="5" height="5" rx="1" />
      <rect x="3" y="12" width="5" height="5" rx="1" />
      <rect x="12" y="12" width="5" height="5" rx="1" />
    </svg>
  );
}

export function JamaahIcon({ className }: IconProps) {
  return (
    <svg {...iconProps} className={className}>
      <circle cx="10" cy="6" r="3" />
      <path d="M4.5 17c.5-3 2.4-4.5 5.5-4.5s5 1.5 5.5 4.5" />
    </svg>
  );
}

export function PresensiIcon({ className }: IconProps) {
  return (
    <svg {...iconProps} className={className}>
      <path d="M5 3.5h7l3 3v10H5z" />
      <path d="M12 3.5V7h3M7.5 10h5M7.5 13h5" />
    </svg>
  );
}

export function ProfileIcon({ className }: IconProps) {
  return (
    <svg {...iconProps} className={className}>
      <circle cx="10" cy="6.5" r="2.75" />
      <path d="M4.5 17c.55-3.05 2.4-4.75 5.5-4.75s4.95 1.7 5.5 4.75" />
    </svg>
  );
}

export function MenuIcon({ className }: IconProps) {
  return (
    <svg {...iconProps} className={className}>
      <path d="M3.5 5.5h13M3.5 10h13M3.5 14.5h13" />
    </svg>
  );
}
