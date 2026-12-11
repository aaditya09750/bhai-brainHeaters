import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, Minimize2 } from "lucide-react";
import { cn } from "../utils/cn";
import { CountUp } from "./motion";

const RANGES = ["Day", "Week", "Month", "Quarter", "Year", "All"] as const;
type Range = (typeof RANGES)[number];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const COLS = 15;

const LEVEL_BG = ["bg-transparent", "bg-[#4a2e24]", "bg-[#7a4431]", "bg-[#e9855d]"];
const LEVEL_HOVER = [
  "",
  "hover:bg-[#5c3a2d]",
  "hover:bg-[#935340]",
  "hover:bg-[#f59a75]",
];

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function buildGrid(range: Range) {
  const rnd = seeded(RANGES.indexOf(range) * 131 + 7);
  const summary = {
    Day: [12, 18, 34],
    Week: [97, 120, 259],
    Month: [412, 486, 902],
    Quarter: [1204, 1466, 2510],
    Year: [4870, 5720, 9960],
    All: [12040, 14380, 21900],
  }[range];
  return {
    summary,
    grid: DAYS.map((_, r) =>
      Array.from({ length: COLS }, () => {
        const v = rnd();
        if (r === 6) return v > 0.55 ? 1 : 0; // Sunday: sparse
        if (v > 0.8) return 3;
        if (v > 0.55) return 2;
        return 1;
      })
    ),
  };
}

type HoverState = {
  r: number;
  c: number;
  inModal: boolean;
  x: number;
  right: number;
  yTop: number;
  yBottom: number;
  wrapHeight: number;
};

export function AnalyticView() {
  const [range, setRange] = useState<Range>("Week");
  const [hover, setHover] = useState<HoverState | null>(null);
  const [expanded, setExpanded] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const modalWrapRef = useRef<HTMLDivElement>(null);
  const { grid, summary } = useMemo(() => buildGrid(range), [range]);

  const labels = ["Minimal number", "Average number", "Maximum number"];

  const inspectCell = useCallback((r: number, c: number, el: HTMLButtonElement, inModal: boolean) => {
    const wrap = inModal ? modalWrapRef.current : wrapRef.current;
    if (!wrap) return;
    const cellRect = el.getBoundingClientRect();
    const wrapRect = wrap.getBoundingClientRect();
    setHover({
      r,
      c,
      inModal,
      x: cellRect.left - wrapRect.left + cellRect.width / 2,
      right: wrapRect.right - cellRect.right,
      yTop: cellRect.top - wrapRect.top,
      yBottom: cellRect.bottom - wrapRect.top,
      wrapHeight: wrapRect.height,
    });
  }, []);

  useEffect(() => {
    if (!hover) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      const insideCard = wrapRef.current?.contains(target);
      const insideModal = modalWrapRef.current?.contains(target);
      if (!insideCard && !insideModal) {
        setHover(null);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [hover]);

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setExpanded(false);
        setHover(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [expanded]);

  const renderPanelContent = (isModal: boolean) => {
    const showTooltip = hover && hover.inModal === isModal && grid[hover.r][hover.c] > 0;
    return (
      <>
        <header className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
          <h2 className="text-[14px] font-semibold text-white">Analytic view</h2>
          <div className="flex min-w-0 max-w-full items-center gap-1">
            <div className="scroll-thin flex min-w-0 items-center gap-0.5 overflow-x-auto">
              {RANGES.map((r) => (
                <button
                  key={r}
                  onClick={() => {
                    setRange(r);
                    setHover(null);
                  }}
                  className={cn(
                    "flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] transition-all duration-300",
                    range === r
                      ? "border-[#3a3a3a] bg-[#0f0f0f] text-white"
                      : "border-transparent text-muted hover:text-white"
                  )}
                >
                  {range === r && <span className="h-1.5 w-1.5 rounded-full bg-accent" />}
                  {r}
                </button>
              ))}
            </div>
            <button
              onClick={() => {
                setExpanded((e) => !e);
                setHover(null);
              }}
              aria-label={isModal ? "Close expanded analytics" : "Expand analytics"}
              aria-expanded={expanded}
              className="ml-1 grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line text-soft transition-all duration-300 hover:border-accent/50 hover:text-accent"
            >
              {isModal ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <ArrowUpRight className="h-4 w-4 transition-transform duration-300 hover:rotate-45" />
              )}
            </button>
          </div>
        </header>

        <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-4">
          {summary.map((n, i) => (
            <div key={labels[i]} className={cn("min-w-0", i === 1 && "lg:pl-4 xl:pl-6", i === 2 && "lg:pl-6 xl:pl-10")}>
              <p className="flex items-start gap-1 text-[clamp(1.125rem,2.4vw,1.875rem)] font-medium leading-none tracking-tight tabular-nums">
                <CountUp key={`${range}-${i}`} value={n} duration={900} />
                <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-soft sm:h-4 sm:w-4" strokeWidth={2} />
              </p>
              <p className="mt-1.5 truncate text-[10px] text-muted sm:mt-2 sm:text-[11px]">{labels[i]}</p>
            </div>
          ))}
        </div>

        <div
          ref={isModal ? modalWrapRef : wrapRef}
          className="relative mt-5 flex-1 sm:mt-6"
          onMouseLeave={() => setHover(null)}
        >
          <div className="scroll-thin overflow-x-auto pb-1">
            <div
              className={cn(
                "grid grid-cols-[28px_1fr] gap-x-2 sm:min-w-0 sm:grid-cols-[32px_1fr]",
                isModal ? "min-w-[520px]" : "min-w-[400px]"
              )}
            >
              {grid.map((row, r) => (
                <div key={DAYS[r]} className="contents">
                  <span
                    className={cn(
                      "sticky left-0 z-10 mb-[4px] flex items-center bg-panel pr-1 text-[10px] text-muted",
                      isModal ? "h-8 sm:h-10" : "h-[24px] lg:h-[clamp(22px,2vw,30px)]"
                    )}
                  >
                    {DAYS[r]}
                  </span>
                  <div
                    className="mb-[4px] grid gap-[4px]"
                    style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }}
                  >
                    {row.map((lvl, c) => (
                      <button
                        key={`${range}-${c}`}
                        aria-label={`${DAYS[r]}, ${range === "Week" ? "week" : "period"} ${c + 1}: level ${lvl}`}
                        onMouseEnter={(e) => inspectCell(r, c, e.currentTarget, isModal)}
                        onFocus={(e) => inspectCell(r, c, e.currentTarget, isModal)}
                        onClick={(e) => {
                          if (hover && hover.inModal === isModal && hover.r === r && hover.c === c) setHover(null);
                          else inspectCell(r, c, e.currentTarget, isModal);
                        }}
                        style={{ animationDelay: `${c * 18 + r * 30}ms` }}
                        className={cn(
                          "cell-in rounded-[6px] outline-none transition-all duration-200 sm:rounded-[7px]",
                          isModal ? "h-8 sm:h-10" : "h-[24px] lg:h-[clamp(22px,2vw,30px)]",
                          LEVEL_BG[lvl],
                          LEVEL_HOVER[lvl],
                          lvl > 0 && "hover:scale-[1.08] focus-visible:ring-2 focus-visible:ring-accent/60",
                          lvl === 0 && "pointer-events-none",
                          hover &&
                            hover.inModal === isModal &&
                            hover.r === r &&
                            hover.c === c &&
                            lvl > 0 &&
                            "ring-1 ring-white/35"
                        )}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {showTooltip && (
            <div
              role="status"
              className={cn(
                "pointer-events-none absolute z-20 whitespace-nowrap rounded-xl border border-line bg-[#0e0e0e]/95 px-3 py-2 text-[11px] shadow-xl backdrop-blur",
                hover.c > 2 && hover.c < COLS - 3 && "-translate-x-1/2"
              )}
              style={{
                ...(hover.c <= 2
                  ? { left: `${Math.max(0, hover.x - 12)}px` }
                  : hover.c >= COLS - 3
                    ? { right: `${Math.max(0, hover.right)}px` }
                    : { left: `${hover.x}px` }),
                ...(hover.r <= 1
                  ? { top: `${hover.yBottom + 6}px` }
                  : { bottom: `${hover.wrapHeight - hover.yTop + 6}px` }),
              }}
            >
              <p className="font-semibold text-white">
                {DAYS[hover.r]} · {range === "Week" ? `Week ${hover.c + 1}` : `Period ${hover.c + 1}`}
              </p>
              <p className="text-muted">
                {grid[hover.r][hover.c] * 38 + ((hover.c * 7 + hover.r * 3) % 21)} shipments
              </p>
            </div>
          )}
        </div>

        <footer className="mt-2 flex items-center justify-end gap-2 text-[10px] text-muted">
          Less
          {[1, 2, 3].map((l) => (
            <span key={l} className={cn("h-2.5 w-4 rounded-[4px]", LEVEL_BG[l])} />
          ))}
          More
        </footer>
      </>
    );
  };

  return (
    <>
      <article className="flex h-full flex-col rounded-[22px] border border-line/60 bg-panel p-4 sm:p-5">
        {renderPanelContent(false)}
      </article>

      {expanded && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Expanded analytic view"
          onClick={() => {
            setExpanded(false);
            setHover(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-md sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[90dvh] w-full max-w-5xl flex-col overflow-y-auto rounded-[24px] border border-line bg-panel p-4 shadow-2xl sm:p-6"
          >
            {renderPanelContent(true)}
          </div>
        </div>
      )}
    </>
  );
}
