import { ArrowLeftRight, Clock, MoreHorizontal } from "lucide-react";

const STEPS = [
  { label: "Current Location", place: "Poznan, Poland", date: "7th July, 2023, 08:00" },
  { label: "Departure Waypoint", place: "Berlin, Germany", date: "4th July, 2023, 15:00" },
  { label: "Arrival Waypoint", place: "Hannover, Germany", date: "4th July, 2023, 10:00" },
];

export function TrackingHistory() {
  return (
    <article className="@container flex h-full flex-col rounded-[22px] border border-line/60 bg-panel p-4 sm:p-5">
      <header className="flex items-center justify-between">
        <h2 className="text-[14px] font-semibold text-white">Tracking History</h2>
        <button
          aria-label="More options"
          className="grid h-8 w-8 place-items-center rounded-full border border-line text-soft transition-all duration-300 hover:border-[#3d3d3d] hover:bg-panel-2 hover:text-white"
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
      </header>

      <div className="mt-4">
        <p className="text-[10px] text-muted">Tracking ID</p>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[13px] font-semibold tracking-tight text-white">#17986-12-779fg</p>
          <span className="shrink-0 rounded-full bg-lime px-2.5 py-1 text-[10px] font-semibold text-[#1d1f0c]">
            In transit
          </span>
        </div>
      </div>

      <ol className="relative mt-5 space-y-4">
        <span
          aria-hidden
          className="absolute bottom-3 left-[3px] top-3 border-l border-dashed border-[#4a4a4a]"
        />
        {STEPS.map((s, i) => (
          <li
            key={s.label}
            className="group relative flex flex-col gap-0.5 pl-4 @[270px]:flex-row @[270px]:items-start @[270px]:justify-between @[270px]:gap-3"
          >
            <span className="absolute left-0 top-[5px] grid h-[7px] w-[7px] place-items-center">
              {i === 0 && <span className="ping-soft absolute inset-0 rounded-full bg-lime" />}
              <span className="relative h-[7px] w-[7px] rounded-full bg-lime" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] text-muted">{s.label}</p>
              <p className="mt-0.5 truncate text-[12px] font-medium text-white transition-colors group-hover:text-lime">
                {s.place}
              </p>
            </div>
            <p className="shrink-0 text-[11px] text-soft @[270px]:pt-3">{s.date}</p>
          </li>
        ))}
      </ol>

      <div className="mt-auto space-y-3 pt-5">
        <InfoRow icon={<ArrowLeftRight className="h-4 w-4" strokeWidth={1.7} />} label="Route" value="Hannover - Warsaw" />
        <InfoRow icon={<Clock className="h-4 w-4" strokeWidth={1.7} />} label="Estimated delivery date" value="8th July, 2023" />
      </div>
    </article>
  );
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="group flex items-center gap-3">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line bg-[#111] text-soft transition-colors group-hover:border-accent/40 group-hover:text-accent">
        {icon}
      </span>
      <div className="leading-tight">
        <p className="text-[10px] text-muted">{label}</p>
        <p className="mt-0.5 text-[12px] font-medium text-white">{value}</p>
      </div>
    </div>
  );
}
