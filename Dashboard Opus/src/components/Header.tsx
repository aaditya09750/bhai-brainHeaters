import { useEffect, useState } from "react";
import { Bell, ChevronDown, Menu, Search, X } from "lucide-react";
import { cn } from "../utils/cn";

const NAV = ["Overview", "Shipping", "Tracking", "Invoices", "Analytics"];

export function Header() {
  const [active, setActive] = useState("Tracking");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="relative z-30 flex items-center justify-between gap-3 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:gap-4">
      <a
        href="#"
        className="shrink-0 justify-self-start text-[15px] font-semibold tracking-tight text-white sm:text-base"
      >
        TransGlobal
      </a>

      <nav
        aria-label="Primary"
        className="hidden items-center justify-self-center gap-1 rounded-full border border-line bg-panel p-1 lg:flex"
      >
        {NAV.map((item) => {
          const isActive = active === item;
          return (
            <button
              key={item}
              onClick={() => setActive(item)}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-2 text-[13px] font-medium transition-all duration-300 xl:px-4",
                isActive
                  ? "border-[#3a3a3a] bg-[#0f0f0f] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
                  : "border-transparent text-soft hover:bg-white/[0.04] hover:text-white"
              )}
            >
              {isActive && <span className="h-1.5 w-1.5 rounded-full bg-accent" />}
              {item}
            </button>
          );
        })}
      </nav>

      <div className="flex items-center justify-end gap-2 sm:gap-2.5 lg:justify-self-end">
        <IconButton label="Search">
          <Search className="h-[17px] w-[17px]" strokeWidth={1.8} />
        </IconButton>
        <IconButton label="Notifications" className="relative">
          <Bell className="h-[17px] w-[17px]" strokeWidth={1.8} />
          <span className="absolute right-[11px] top-[11px] h-1.5 w-1.5 rounded-full bg-accent sm:right-[9px] sm:top-[9px]" />
        </IconButton>

        <button className="group hidden shrink-0 items-center gap-2.5 rounded-full border border-line bg-panel p-1 pr-2.5 transition-colors hover:border-[#3a3a3a] sm:flex md:gap-3 md:py-1 md:pl-1 md:pr-4">
          <img
            src="/images/anna.jpg"
            alt="Anna Green"
            className="h-8 w-8 rounded-full object-cover md:h-9 md:w-9"
          />
          <span className="hidden text-left leading-tight md:block">
            <span className="block text-[13px] font-semibold text-white">Anna Green</span>
            <span className="block text-[11px] text-muted">Account Executive</span>
          </span>
          <ChevronDown className="h-4 w-4 text-soft transition-transform group-hover:translate-y-0.5 md:ml-1" />
        </button>

        <IconButton
          label={open ? "Close menu" : "Open menu"}
          className="lg:hidden"
          ariaExpanded={open}
          ariaControls="mobile-nav-drawer"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X className="h-[17px] w-[17px]" /> : <Menu className="h-[17px] w-[17px]" />}
        </IconButton>
      </div>

      {/* Backdrop for mobile/tablet drawer */}
      {open && (
        <div
          aria-hidden="true"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-20 bg-black/60 backdrop-blur-[2px] lg:hidden"
        />
      )}

      {/* Mobile & Tablet nav drawer */}
      <div
        id="mobile-nav-drawer"
        aria-hidden={!open}
        className={cn(
          "scroll-thin absolute left-0 right-0 top-full z-30 mt-3 max-h-[calc(100dvh-5rem)] origin-top overflow-y-auto rounded-3xl border border-line bg-panel p-2 shadow-2xl transition-all duration-300 lg:hidden",
          open ? "visible scale-100 opacity-100" : "invisible pointer-events-none scale-95 opacity-0"
        )}
      >
        <div className="mb-2 flex items-center gap-3 rounded-2xl p-2 md:hidden">
          <img src="/images/anna.jpg" alt="Anna Green" className="h-9 w-9 rounded-full object-cover" />
          <div className="leading-tight">
            <p className="text-[13px] font-semibold">Anna Green</p>
            <p className="text-[11px] text-muted">Account Executive</p>
          </div>
        </div>
        {NAV.map((item) => (
          <button
            key={item}
            tabIndex={open ? 0 : -1}
            onClick={() => {
              setActive(item);
              setOpen(false);
            }}
            className={cn(
              "flex min-h-[44px] w-full items-center gap-2 rounded-2xl px-4 py-3 text-left text-sm transition-colors",
              active === item ? "bg-[#0f0f0f] text-white" : "text-soft hover:bg-white/[0.04]"
            )}
          >
            {active === item && <span className="h-1.5 w-1.5 rounded-full bg-accent" />}
            {item}
          </button>
        ))}
      </div>
    </header>
  );
}

function IconButton({
  children,
  label,
  className,
  onClick,
  ariaExpanded,
  ariaControls,
}: {
  children: React.ReactNode;
  label: string;
  className?: string;
  onClick?: () => void;
  ariaExpanded?: boolean;
  ariaControls?: string;
}) {
  return (
    <button
      aria-label={label}
      aria-expanded={ariaExpanded}
      aria-controls={ariaControls}
      onClick={onClick}
      className={cn(
        "grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line bg-panel text-white transition-all duration-300 hover:border-[#3d3d3d] hover:bg-panel-2 sm:h-10 sm:w-10",
        className
      )}
    >
      {children}
    </button>
  );
}
