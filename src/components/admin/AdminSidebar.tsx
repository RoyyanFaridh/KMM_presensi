"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import LogoutButton from "./LogoutButton";
import { createClient } from "../../backend/supabase/client";

import { Avatar, BrandLogo, IconButton } from "../common";

import {
  CalendarIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  CloseIcon,
  DashboardIcon,
  MenuIcon,
  PresensiIcon,
  ProfileIcon,
  UsersIcon,
} from "../common/icons";

type Account = {
  nama: string;
  email: string;
  desa: string | null;
};

const MENU_ITEMS = [
  {
    label: "Dashboard",
    href: "/admin",
    icon: <DashboardIcon className="h-4 w-4 shrink-0" />,
  },
  {
    label: "Muda-Mudi",
    href: "/admin/mudamudi",
    icon: <UsersIcon className="h-4 w-4 shrink-0" />,
  },
  {
    label: "Kegiatan",
    href: "/admin/kegiatan",
    icon: <CalendarIcon className="h-4 w-4 shrink-0" />,
  },
];

const PRESENSI_SUBMENU = [
  {
    label: "Monitoring",
    href: "/admin/presensi/monitoring",
  },
  {
    label: "Rekapitulasi",
    href: "/admin/presensi/rekapitulasi",
  },
];

const SIDEBAR_STYLES = {
  active: "bg-primary-green text-white",
  inactive: "text-sidebar-subtle hover:bg-dark-surface hover:text-white",
};

const BASE_ITEM_CLASS =
  "group relative flex h-10 w-full items-center rounded-xl text-ui-sm font-medium transition-[background-color,color] duration-200 ease-out";

function MenuLinks({
  collapsed = false,
  onNavigate,
  onInteract,
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
  onInteract?: () => void;
}) {
  const pathname = usePathname();

  const presensiActive = pathname.startsWith("/admin/presensi");

  const [presensiOpen, setPresensiOpen] = useState(presensiActive);

  useEffect(() => {
    if (presensiActive) {
      setPresensiOpen(true);
    }
  }, [presensiActive]);

  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  const handleNavigate = () => {
    onInteract?.();
    onNavigate?.();
  };

  const handlePresensiClick = () => {
    onInteract?.();
    setPresensiOpen((current) => !current);
  };

  const itemClass = (active: boolean) =>
    [
      BASE_ITEM_CLASS,
      collapsed ? "justify-center px-0" : "gap-3 px-3",
      active ? SIDEBAR_STYLES.active : SIDEBAR_STYLES.inactive,
    ].join(" ");

  return (
    <div className="space-y-1">
      {MENU_ITEMS.map((item) => {
        const active = isActive(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={handleNavigate}
            title={collapsed ? item.label : undefined}
            aria-label={collapsed ? item.label : undefined}
            aria-current={active ? "page" : undefined}
            className={itemClass(active)}
          >
            {item.icon}

            {!collapsed && (
              <span className="min-w-0 truncate">{item.label}</span>
            )}
          </Link>
        );
      })}

      <div>
        <button
          type="button"
          onClick={handlePresensiClick}
          title={collapsed ? "Presensi" : undefined}
          aria-label={collapsed ? "Presensi" : undefined}
          aria-expanded={presensiOpen}
          aria-controls="admin-presensi-submenu"
          className={itemClass(presensiActive)}
        >
          <PresensiIcon className="h-4 w-4 shrink-0" />

          {!collapsed && (
            <>
              <span className="flex-1 text-left">Presensi</span>

              <ChevronDownIcon
                className={[
                  "h-4 w-4 shrink-0 transition-transform duration-300",
                  presensiOpen
                    ? "rotate-180 text-accent-green"
                    : "text-sidebar-subtle",
                ].join(" ")}
              />
            </>
          )}
        </button>

        {presensiOpen && !collapsed && (
          <div
            id="admin-presensi-submenu"
            className="ml-5 mt-1.5 space-y-1 border-l border-dark-surface pl-3"
          >
            {PRESENSI_SUBMENU.map((item) => {
              const active = pathname === item.href;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={handleNavigate}
                  aria-current={active ? "page" : undefined}
                  className={[
                    "block rounded-lg px-3 py-2 text-ui-sm font-medium transition-colors duration-200",
                    active
                      ? "bg-primary-green font-semibold text-white"
                      : "text-sidebar-subtle hover:bg-dark-surface hover:text-white",
                  ].join(" ")}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function AccountSection({
  account,
  collapsed = false,
  onNavigate,
  onInteract,
}: {
  account: Account;
  collapsed?: boolean;
  onNavigate?: () => void;
  onInteract?: () => void;
}) {
  const pathname = usePathname();

  const [accountOpen, setAccountOpen] = useState(false);

  const accountRef = useRef<HTMLDivElement>(null);

  const profileActive = pathname.startsWith("/admin/profil");
  const historyActive = pathname.startsWith("/admin/riwayat");

  const accountLabel =
    account.nama.trim() ||
    (account.desa ? `Admin ${account.desa}` : "Admin GENARA");

  useEffect(() => {
    if (!accountOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (
        accountRef.current &&
        !accountRef.current.contains(event.target as Node)
      ) {
        setAccountOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setAccountOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [accountOpen]);

  const handleNavigate = useCallback(() => {
    setAccountOpen(false);
    onInteract?.();
    onNavigate?.();
  }, [onNavigate, onInteract]);

  const accountMenuItems = [
    {
      label: "Profil",
      href: "/admin/profil",
      icon: <ProfileIcon className="h-4 w-4" />,
      active: profileActive,
    },
    {
      label: "Riwayat Aktivitas",
      href: "/admin/riwayat",
      icon: <CalendarIcon className="h-4 w-4" />,
      active: historyActive,
    },
  ];

  return (
    <div
      ref={accountRef}
      className={[
        "relative shrink-0 border-t border-dark-surface",
        collapsed ? "p-2" : "p-3",
      ].join(" ")}
    >
      {!collapsed && (
        <p className="mb-2 px-2 text-ui-xs font-semibold uppercase tracking-[0.14em] text-sidebar-section">
          Akun
        </p>
      )}

      {accountOpen && (
        <div
          className={[
            "absolute z-60 w-52",
            collapsed ? "bottom-2 left-full ml-2" : "bottom-3 left-full ml-2",
            "max-md:bottom-full max-md:left-3 max-md:right-3 max-md:mb-2 max-md:ml-0 max-md:w-auto",
          ].join(" ")}
        >
          <div className="overflow-hidden rounded-xl border border-sidebar-border bg-dark-surface p-1.5 shadow-2xl shadow-black/40">
            {accountMenuItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={handleNavigate}
                aria-current={item.active ? "page" : undefined}
                className={[
                  "group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-ui-sm font-medium transition-colors",
                  item.active
                    ? "bg-primary-green text-white"
                    : "text-sidebar-text hover:bg-charcoal hover:text-white",
                ].join(" ")}
              >
                <span
                  className={[
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-md",
                    item.active
                      ? "bg-white/20 text-white"
                      : "bg-charcoal text-sidebar-subtle group-hover:text-white",
                  ].join(" ")}
                >
                  {item.icon}
                </span>

                <span>{item.label}</span>
              </Link>
            ))}

            <div className="my-1.5 border-t border-sidebar-border" />

            <LogoutButton
              onCloseMenu={() => {
                setAccountOpen(false);
                onNavigate?.();
              }}
            />
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => {
          onInteract?.();
          setAccountOpen((current) => !current);
        }}
        title={collapsed ? accountLabel : undefined}
        aria-label="Menu akun administrator"
        aria-expanded={accountOpen}
        aria-haspopup="true"
        className={[
          "group flex w-full items-center rounded-xl text-left transition-colors duration-200",
          collapsed
            ? "mx-auto h-10 w-10 justify-center p-0"
            : "gap-3 px-2.5 py-2.5",
          accountOpen ? "bg-dark-surface" : "hover:bg-dark-surface",
        ].join(" ")}
      >
        <Avatar
          name={accountLabel}
          size="sm"
          className="bg-primary-green text-white"
        />

        {!collapsed && (
          <>
            <div className="min-w-0 flex-1">
              <p className="truncate text-ui-sm font-semibold text-white">
                {accountLabel}
              </p>

              <p className="mt-0.5 truncate text-ui-xs text-sidebar-subtle">
                {account.email || "Akun administrator"}
              </p>
            </div>

            <ChevronDownIcon
              className={[
                "h-4 w-4 shrink-0 transition-transform duration-300",
                accountOpen
                  ? "rotate-180 text-accent-green"
                  : "text-sidebar-subtle",
              ].join(" ")}
            />
          </>
        )}
      </button>
    </div>
  );
}

function SidebarContent({
  account,
  collapsed = false,
  onToggleCollapse,
  onNavigate,
  onInteract,
}: {
  account: Account;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onNavigate?: () => void;
  onInteract?: () => void;
}) {
  return (
    <div className="flex h-full min-h-0 w-full flex-col bg-charcoal">
      {/* Header */}
      <div
        className={[
          "relative flex h-18.25 shrink-0 items-center border-b border-dark-surface transition-[padding] duration-300",
          collapsed ? "justify-center px-0" : "justify-between gap-2 px-4",
        ].join(" ")}
      >
        <div
          className={[
            "flex shrink-0 items-center",
            collapsed ? "absolute left-1/2 -translate-x-1/2" : "min-w-0",
          ].join(" ")}
          title={collapsed ? "Genara" : undefined}
        >
          <BrandLogo
            size={collapsed ? "sm" : "md"}
            variant="dark"
            iconOnly={collapsed}
          />
        </div>

        {!collapsed && onToggleCollapse && (
          <IconButton
            label="Ciutkan sidebar"
            size="sm"
            variant="ghost"
            onClick={onToggleCollapse}
            className="shrink-0 text-sidebar-subtle hover:bg-dark-surface hover:text-white"
          >
            <ChevronLeftIcon className="h-4 w-4" />
          </IconButton>
        )}
      </div>

      {/* Main Navigation */}
      <nav
        aria-label="Navigasi admin"
        className={[
          "min-h-0 flex-1 overflow-y-auto overflow-x-hidden transition-[padding] duration-300",
          collapsed ? "px-2 py-5" : "px-3 py-5",
        ].join(" ")}
      >
        {!collapsed && (
          <p className="mb-2 px-2 text-ui-xs font-semibold uppercase tracking-[0.14em] text-sidebar-section">
            Menu Utama
          </p>
        )}

        <MenuLinks
          collapsed={collapsed}
          onNavigate={onNavigate}
          onInteract={onInteract}
        />
      </nav>

      {/* Account */}
      <AccountSection
        account={account}
        collapsed={collapsed}
        onNavigate={onNavigate}
        onInteract={onInteract}
      />
    </div>
  );
}

export default function AdminSidebar() {
  const [isOpen, setIsOpen] = useState(false);
  const [isPinnedOpen, setIsPinnedOpen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const [account, setAccount] = useState<Account>({
    nama: "",
    email: "",
    desa: null,
  });

  const isExpanded = isPinnedOpen || isHovered;

  useEffect(() => {
    let mounted = true;

    async function loadAccount() {
      const supabase = createClient();

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user || !mounted) return;

      const { data: profile } = await supabase
        .from("admin_profiles")
        .select("nama, desa")
        .eq("id", user.id)
        .single();

      if (!mounted) return;

      setAccount({
        nama: profile?.nama ?? "",
        email: user.email ?? "",
        desa: profile?.desa ?? null,
      });
    }

    void loadAccount();

    return () => {
      mounted = false;
    };
  }, []);

  const closeMobileMenu = useCallback(() => {
    setIsOpen(false);
  }, []);

  const pinSidebarOpen = useCallback(() => {
    setIsPinnedOpen(true);
    setIsHovered(false);
  }, []);

  const collapseSidebar = useCallback(() => {
    setIsPinnedOpen(false);
    setIsHovered(false);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeMobileMenu();
      }
    }

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, closeMobileMenu]);

  return (
    <>
      {/* Mobile Topbar */}
      <header className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between border-b border-dark-surface bg-charcoal px-4 md:hidden">
        <div className="flex min-w-0 items-center gap-2.5">
          <IconButton
            label="Buka menu navigasi"
            size="sm"
            variant="ghost"
            onClick={() => setIsOpen(true)}
            className="text-white hover:bg-dark-surface"
          >
            <MenuIcon className="h-5 w-5" />
          </IconButton>

          <BrandLogo size="sm" variant="dark" />
        </div>
      </header>

      {/* Desktop Sidebar */}
      <aside
        aria-label="Sidebar administrator"
        className={[
          "sticky top-0 z-30 hidden h-screen shrink-0 overflow-visible border-r border-dark-surface bg-charcoal md:block",
          "transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
          isPinnedOpen ? "w-60" : "w-14",
        ].join(" ")}
      >
        <div
          onMouseEnter={() => {
            if (!isPinnedOpen) {
              setIsHovered(true);
            }
          }}
          onMouseLeave={() => {
            if (!isPinnedOpen) {
              setIsHovered(false);
            }
          }}
          className={[
            "top-0 h-full overflow-visible",
            "transition-[width,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
            isPinnedOpen
              ? "relative z-30 w-60"
              : isHovered
                ? "absolute left-0 z-50 w-60 shadow-[12px_0_32px_rgba(0,0,0,0.28)]"
                : "absolute left-0 z-30 w-14",
          ].join(" ")}
        >
          <SidebarContent
            account={account}
            collapsed={!isExpanded}
            onToggleCollapse={isPinnedOpen ? collapseSidebar : undefined}
            onInteract={pinSidebarOpen}
          />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="Tutup menu navigasi"
            onClick={closeMobileMenu}
            className="absolute inset-0 bg-black/60 backdrop-blur-xs"
          />

          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Menu navigasi admin"
            className="relative flex h-full w-72 max-w-[85vw] flex-col bg-charcoal shadow-2xl"
          >
            <div className="flex h-18.25 shrink-0 items-center justify-between border-b border-dark-surface px-4">
              <BrandLogo size="md" variant="dark" />

              <IconButton
                label="Tutup menu"
                size="sm"
                variant="ghost"
                onClick={closeMobileMenu}
                className="text-sidebar-subtle hover:bg-dark-surface hover:text-white"
              >
                <CloseIcon className="h-4 w-4" />
              </IconButton>
            </div>

            <nav
              aria-label="Navigasi admin"
              className="min-h-0 flex-1 overflow-y-auto px-3 py-5"
            >
              <p className="mb-2 px-2 text-ui-xs font-semibold uppercase tracking-[0.14em] text-sidebar-section">
                Menu Utama
              </p>

              <MenuLinks onNavigate={closeMobileMenu} />
            </nav>

            <AccountSection account={account} onNavigate={closeMobileMenu} />
          </aside>
        </div>
      )}
    </>
  );
}
