import { AlertTriangle, Download, MapPin, Plus, SlidersVertical } from "lucide-react";

export function Toolbar() {
  return (
    <section className="flex flex-col gap-3 rounded-[22px] border border-line/60 bg-panel p-2.5 lg:flex-row lg:items-center lg:justify-between lg:p-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex shrink-0 items-center gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line bg-[#111] text-soft">
            <MapPin className="h-[18px] w-[18px]" strokeWidth={1.7} />
          </span>
          <div className="leading-tight">
            <p className="text-[13px] font-semibold text-white">Orders Database</p>
            <p className="mt-0.5 text-[11px] text-muted">Today - July 15, 2023</p>
          </div>
        </div>

        <p className="flex items-center gap-1.5 text-[12px] text-soft lg:hidden">
          <AlertTriangle className="h-4 w-4 shrink-0 text-down" strokeWidth={1.8} />
          <span>
            You got <span className="font-semibold text-white">5</span> pending shipments
          </span>
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
        <p className="mr-2 hidden items-center gap-2 text-[12px] text-soft lg:flex">
          <AlertTriangle className="h-4 w-4 shrink-0 text-down" strokeWidth={1.8} />
          <span>
            You got <span className="font-semibold text-white">5</span> pending shipments
          </span>
        </p>
        <button
          aria-label="Filters"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line text-soft transition-all duration-300 hover:border-[#3d3d3d] hover:bg-panel-2 hover:text-white"
        >
          <SlidersVertical className="h-[18px] w-[18px]" strokeWidth={1.7} />
        </button>
        <button className="group flex h-11 flex-1 min-w-[132px] items-center justify-center gap-2 whitespace-nowrap rounded-full border border-line px-4 text-[12px] font-medium text-white transition-all duration-300 hover:border-[#3d3d3d] hover:bg-panel-2 sm:flex-none sm:px-5 sm:text-[13px]">
          <Download className="-ml-1 hidden h-4 w-0 opacity-0 transition-all duration-300 group-hover:w-4 group-hover:opacity-100 sm:block" />
          Download report
        </button>
        <button className="group flex h-11 flex-1 min-w-[144px] items-center justify-center gap-2 whitespace-nowrap rounded-full bg-accent px-4 text-[12px] font-semibold text-[#1a1a1a] shadow-[0_8px_24px_-10px_rgba(240,135,94,0.7)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-accent-hover sm:flex-none sm:px-6 sm:text-[13px]">
          <Plus className="-ml-1 hidden h-4 w-0 opacity-0 transition-all duration-300 group-hover:w-4 group-hover:opacity-100 sm:block" strokeWidth={2.4} />
          Create shipment
        </button>
      </div>
    </section>
  );
}
