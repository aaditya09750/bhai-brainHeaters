"use client";

import { useEffect, useState } from "react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";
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
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const hoursDone = (weeklyMinutes / 60).toFixed(1);
  const hoursTarget = (weeklyTargetMinutes / 60).toFixed(0);

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[13px] font-semibold text-white">7-Day Study Sessions</h3>
        <span className="text-[11px] tabular-nums text-muted">
          {hoursDone}h / {hoursTarget}h target
        </span>
      </div>

      <div className="mt-3 h-[130px] w-full">
        {mounted ? (
          <ResponsiveContainer width="100%" height={130} minWidth={0}>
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
              <Bar dataKey="minutes" fill="#f0875e" radius={[6, 6, 4, 4]} maxBarSize={24} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full w-full animate-pulse rounded-2xl bg-white/[0.03]" />
        )}
      </div>
    </div>
  );
}
