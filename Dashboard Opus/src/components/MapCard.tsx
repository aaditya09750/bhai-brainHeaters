import { useEffect, useState } from "react";
import { MessageCircle, Maximize2, Minimize2, Navigation, Phone } from "lucide-react";
import { cn } from "../utils/cn";

type MapLabel = { name: string; x: number; y: number; bold?: boolean; primary?: boolean };

const LABELS: MapLabel[] = [
  { name: "Oborniki", x: 28, y: 14 },
  { name: "Murowana Goślina", x: 44, y: 22 },
  { name: "Gniezno", x: 78, y: 24, primary: true },
  { name: "Pobiedziska", x: 60, y: 36 },
  { name: "Swarzędz", x: 48, y: 50, primary: true },
  { name: "Poznań", x: 18, y: 52, bold: true, primary: true },
  { name: "Kostrzyn", x: 70, y: 48 },
  { name: "Luboń", x: 24, y: 66 },
  { name: "Mosina", x: 24, y: 82 },
  { name: "Środa Wlkp.", x: 58, y: 70, primary: true },
  { name: "Września", x: 84, y: 60 },
  { name: "Śrem", x: 46, y: 88 },
  { name: "Pyzdry", x: 82, y: 88 },
];

function MapCanvas({ expanded, onToggle }: { expanded: boolean; onToggle: () => void }) {
  return (
    <div className="group relative h-full w-full overflow-hidden">
      {/* Container-size wrapper keeps 1:1 map image, SVG route, labels, and pin locked at any card aspect ratio */}
      <div className="pointer-events-none absolute inset-0 [container-type:size]">
        <div className="absolute left-1/2 top-1/2 h-[max(100cqw,100cqh)] w-[max(100cqw,100cqh)] -translate-x-1/2 -translate-y-1/2 transition-transform duration-[1.5s] ease-out group-hover:scale-[1.06]">
          <img
            src="/images/map.jpg"
            alt="Map around Poznań showing the shipment route"
            className="h-full w-full scale-105 object-cover opacity-80 brightness-[0.85] grayscale"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/40" />

          {/* Route */}
          <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden>
            <path
              d="M0 44 C 12 46, 22 50, 32 52"
              fill="none"
              stroke="#8b8b8b"
              strokeWidth="1.5"
              strokeDasharray="3 4"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d="M32 52 C 46 52, 54 58, 64 66 S 84 80, 104 86"
              fill="none"
              stroke="#e9c448"
              strokeWidth="3"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d="M32 52 C 46 52, 54 58, 64 66 S 84 80, 104 86"
              fill="none"
              stroke="#fff6c8"
              strokeWidth="1.2"
              strokeDasharray="4 16"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              className="route-flow opacity-70"
            />
          </svg>

          {LABELS.map((l) => (
            <span
              key={l.name}
              className={cn(
                "pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]",
                l.bold ? "text-[12px] font-semibold text-white" : "text-[9px] text-white/70",
                !l.primary && !expanded && "hidden @[270px]:inline"
              )}
              style={{ left: `${l.x}%`, top: `${l.y}%` }}
            >
              {l.name}
            </span>
          ))}

          {/* Vehicle marker */}
          <div className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: "32%", top: "52%" }}>
            <span className="ping-soft absolute inset-0 rounded-full bg-[#e9c448]" />
            <span className="relative grid h-7 w-7 place-items-center rounded-full border-[3px] border-[#1a1a1a] bg-[#e9c448] shadow-[0_0_0_3px_rgba(233,196,72,0.35)]">
              <Navigation className="h-3 w-3 rotate-90 fill-[#1a1a1a] text-[#1a1a1a]" />
            </span>
          </div>
        </div>
      </div>

      <button
        onClick={onToggle}
        aria-label={expanded ? "Collapse map" : "Expand map"}
        aria-expanded={expanded}
        className="absolute right-3 top-3 z-10 grid h-10 w-10 place-items-center rounded-full bg-black/55 text-white backdrop-blur transition-all duration-300 hover:scale-105 hover:bg-black/75 sm:h-8 sm:w-8"
      >
        {expanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
      </button>
    </div>
  );
}

function CourierCard({ compact = false }: { compact?: boolean }) {
  return (
    <article
      className={cn(
        "flex items-center justify-between gap-3 rounded-[22px] border border-line/60 bg-panel p-2.5 pr-3",
        compact && "rounded-[18px]"
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <img
          src="/images/mark.jpg"
          alt="Mark Melody"
          className="h-11 w-11 shrink-0 rounded-[14px] object-cover"
        />
        <div className="min-w-0 leading-tight">
          <p className="text-[10px] text-muted">Courier</p>
          <p className="mt-0.5 truncate text-[13px] font-semibold text-white">Mark Melody</p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <a
          href="#"
          aria-label="Message courier"
          className="grid h-10 w-10 place-items-center rounded-full border border-line text-soft transition-all duration-300 hover:border-accent/50 hover:text-accent sm:h-8 sm:w-8"
        >
          <MessageCircle className="h-4 w-4" strokeWidth={1.7} />
        </a>
        <a
          href="tel:+48000000000"
          aria-label="Call courier"
          className="grid h-10 w-10 place-items-center rounded-full border border-line text-soft transition-all duration-300 hover:border-accent/50 hover:text-accent sm:h-8 sm:w-8"
        >
          <Phone className="h-4 w-4" strokeWidth={1.7} />
        </a>
      </div>
    </article>
  );
}

export function MapCard() {
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExpanded(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [expanded]);

  return (
    <>
      <div className="flex h-full flex-col gap-3">
        <article className="@container relative min-h-[250px] flex-1 overflow-hidden rounded-[22px] border border-line/60 bg-[#1a1a1a]">
          <MapCanvas expanded={false} onToggle={() => setExpanded(true)} />
        </article>

        <CourierCard />
      </div>

      {expanded && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Expanded route map"
          onClick={() => setExpanded(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-md sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-[88dvh] w-full max-w-5xl flex-col gap-3 rounded-[26px] border border-line bg-ink p-3 shadow-2xl sm:p-4"
          >
            <div className="flex items-center justify-between px-1">
              <div>
                <p className="text-[11px] text-muted">Live Route · #17986-12-779fg</p>
                <p className="text-[14px] font-semibold text-white">Hannover — Warsaw (via Poznań)</p>
              </div>
              <span className="rounded-full bg-lime px-2.5 py-1 text-[10px] font-semibold text-[#1d1f0c]">
                In transit
              </span>
            </div>

            <div className="@container relative flex-1 overflow-hidden rounded-[20px] border border-line/60 bg-[#1a1a1a]">
              <MapCanvas expanded={true} onToggle={() => setExpanded(false)} />
            </div>

            <CourierCard compact />
          </div>
        </div>
      )}
    </>
  );
}
