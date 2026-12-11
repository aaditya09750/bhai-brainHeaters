import { Header } from "./components/Header";
import { Hero } from "./components/Hero";
import { Toolbar } from "./components/Toolbar";
import { AnalyticView } from "./components/AnalyticView";
import { TrackingHistory } from "./components/TrackingHistory";
import { MapCard } from "./components/MapCard";
import { RecentActivities } from "./components/RecentActivities";
import { Reveal } from "./components/motion";

export default function App() {
  return (
    <div className="safe-shell flex min-h-dvh w-full flex-col bg-ink text-white">
      <div className="mx-auto flex w-full max-w-[1920px] flex-1 flex-col">
        <Reveal>
          <Header />
        </Reveal>

        <main className="mt-5 flex-1 space-y-4 sm:mt-6 sm:space-y-5">
          <Hero />

          <Reveal delay={120}>
            <Toolbar />
          </Reveal>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 sm:gap-5 lg:grid-cols-12 lg:items-stretch">
            <Reveal className="h-full md:col-span-2 lg:col-span-6" delay={0}>
              <AnalyticView />
            </Reveal>
            <Reveal className="h-full lg:col-span-3" delay={100}>
              <TrackingHistory />
            </Reveal>
            <Reveal className="h-full lg:col-span-3" delay={200}>
              <MapCard />
            </Reveal>
          </div>

          <Reveal className="pt-1">
            <RecentActivities />
          </Reveal>
        </main>

        <footer className="mt-auto pt-8 text-center text-[11px] text-white/40">
          © 2023 TransGlobal Logistics · All shipments tracked in real time
        </footer>
      </div>
    </div>
  );
}
