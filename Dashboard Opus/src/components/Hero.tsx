import { ArrowDownRight, ArrowUpRight, Box, MapPin, Truck, type LucideIcon } from "lucide-react";
import { CountUp, Reveal } from "./motion";
import { cn } from "../utils/cn";

type Stat = { label: string; value: number; change: string; up: boolean; icon: LucideIcon };

const STATS: Stat[] = [
  { label: "Total Shipments", value: 789, change: "+5,45%", up: true, icon: Box },
  { label: "Active Tracking", value: 120, change: "-0,45%", up: false, icon: MapPin },
  { label: "Delivered Shipments", value: 98, change: "+5,45%", up: true, icon: Truck },
];

export function Hero() {
  return (
    <section className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
      <Reveal>
        <h1 className="text-[clamp(1.75rem,3vw,2.75rem)] font-medium leading-[1.08] tracking-[-0.02em] text-white">
          Tracking <br className="hidden lg:block" />
          Orders List
        </h1>
      </Reveal>

      <div className="grid grid-cols-1 gap-3 xs:grid-cols-2 sm:grid-cols-3 sm:gap-4 lg:max-w-[780px] lg:flex-1 xl:max-w-[860px] xl:gap-5">
        {STATS.map((s, i) => (
          <Reveal key={s.label} delay={100 + i * 90} className="xs:max-sm:last:col-span-2">
            <StatCard {...s} />
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function StatCard({ label, value, change, up, icon: Icon }: Stat) {
  const Arrow = up ? ArrowUpRight : ArrowDownRight;
  return (
    <article className="group flex items-center gap-3 sm:gap-3.5 xl:gap-4">
      <div className="grid h-12 w-12 shrink-0 place-items-center rounded-[15px] border border-line bg-panel text-white transition-all duration-300 group-hover:-translate-y-0.5 group-hover:border-accent/40 group-hover:text-accent sm:h-[52px] sm:w-[52px] sm:rounded-[16px] lg:h-[60px] lg:w-[60px] lg:rounded-[18px] xl:h-[70px] xl:w-[70px] xl:rounded-[20px]">
        <Icon className="h-5 w-5 sm:h-5 sm:w-5 lg:h-6 lg:w-6 xl:h-7 xl:w-7" strokeWidth={1.5} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[12px] text-soft sm:text-[13px]">{label}</p>
        <div className="mt-1 flex items-end justify-between gap-2">
          <p className="text-[clamp(1.5rem,2.1vw,2rem)] font-medium leading-none tracking-tight tabular-nums">
            <CountUp value={value} />
          </p>
          <span
            className={cn(
              "mb-0.5 inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap text-[11px] font-medium",
              up ? "text-up" : "text-down"
            )}
          >
            {change}
            <Arrow className="h-3 w-3" strokeWidth={2.2} />
          </span>
        </div>
      </div>
    </article>
  );
}
