import Image from "next/image";

type Props = {
  size?: "sm" | "md" | "lg";
  variant?: "dark" | "light";
  className?: string;
  showSubtitle?: boolean;
  iconOnly?: boolean;
};

const ICON_SIZES = {
  sm: "h-7 w-7 rounded-lg",
  md: "h-9 w-9 rounded-xl",
  lg: "h-11 w-11 rounded-2xl",
};

const TITLE_SIZES = {
  sm: "text-xs font-bold tracking-tight",
  md: "text-sm font-bold tracking-tight",
  lg: "text-base font-bold tracking-tight",
};

const SUBTITLE_SIZES = {
  sm: "text-[8px] leading-3",
  md: "text-[9px] leading-3.5",
  lg: "text-[10px] leading-4",
};

export function BrandLogo({
  size = "md",
  variant = "light",
  className = "",
  showSubtitle = true,
  iconOnly = false,
}: Props) {
  const isDark = variant === "dark";

  return (
    <div
      className={`flex min-w-0 items-center ${
        iconOnly ? "justify-center" : "gap-3"
      } ${className}`}
    >
      <div
        aria-hidden="true"
        className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-lg shadow-xs ring-1 ${ICON_SIZES[size]}`}
      >
        <Image
          src="/qr/logo-KMM-bantul-2.webp"
          alt=""
          width={44}
          height={44}
          sizes="44px"
          priority
          draggable={false}
          className="h-full w-full object-cover"
        />
      </div>

      {!iconOnly && (
        <div className="min-w-0">
          <span
            className={`block truncate ${TITLE_SIZES[size]} ${
              isDark ? "text-white" : "text-primary-text"
            }`}
          >
            Genara
          </span>

          {showSubtitle && (
            <span
              className={`block truncate font-medium ${SUBTITLE_SIZES[size]} ${
                isDark ? "text-sidebar-subtle" : "text-secondary-text"
              }`}
            >
              Generus Administrasi dan Presensi
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export default BrandLogo;
