"use client";

import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import { PanelCard } from "@/components/ui/Primitives";
import type { DailyStudyAnalyticsPoint } from "@/types/student";

export function StudyAnalyticsCard({
  dailyMinutes,
  weeklyMinutes,
  weeklyTargetMinutes,
}: {
  dailyMinutes: DailyStudyAnalyticsPoint[];
  weeklyMinutes: number;
  weeklyTargetMinutes: number;
}) {
  const hoursDone = (weeklyMinutes / 60).toFixed(1);
  const hoursTarget = (weeklyTargetMinutes / 60).toFixed(0);

  return (
    <PanelCard>
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-[13px] font-semibold text-white">7-Day Study Analytics</h2>
          <p className="text-[11px] text-muted">
            Computed from persisted study sessions ({hoursDone}h / {hoursTarget}h target)
          </p>
        </div>
      </div>

      <div className="mt-3 h-[120px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={dailyMinutes} margin={{ top: 6, right: 4, left: 4, bottom: 0 }}>
            <XAxis
              dataKey="dayLabel"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#8b8b8b", fontSize: 10 }}
            />
            <Tooltip
              cursor={{ fill: "rgba(255,255,255,0.03)" }}
              contentStyle={{
                backgroundColor: "#0e0e0e",
                border: "1px solid #272727",
                borderRadius: "12px",
                fontSize: "11px",
                color: "#ffffff",
              }}
              formatter={(value) => [`${String(value ?? 0)} min`, "Studied"]}
            />
            <Bar dataKey="minutes" fill="#f0875e" radius={[6, 6, 4, 4]} maxBarSize={26} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </PanelCard>
  );
}
