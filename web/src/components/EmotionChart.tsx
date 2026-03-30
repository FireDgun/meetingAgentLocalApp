import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { useTranslation } from "react-i18next";
import type { SpeakerStat } from "@shared/types";

const COLORS = ["#7c3aed", "#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#ec4899", "#06b6d4", "#84cc16"];

export default function EmotionChart({ speakerStats }: { speakerStats: Record<string, SpeakerStat> }) {
  const { t } = useTranslation();
  const data = Object.entries(speakerStats).map(([name, stat], i) => ({
    name,
    value: stat.talk_time_percent,
    color: COLORS[i % COLORS.length],
    emotion: stat.dominant_emotion,
    talkTime: Math.round(stat.talk_time_seconds / 60),
  }));

  return (
    <div className="glass-card p-5">
      <h3 className="text-sm font-semibold text-gray-300 mb-4">{t("meeting.speakerDistribution")}</h3>
      <ResponsiveContainer width="100%" height={250}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={90}
            paddingAngle={3}
            dataKey="value"
          >
            {data.map((entry, i) => (
              <Cell key={i} fill={entry.color} stroke="transparent" />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              backgroundColor: "#1a1a1a",
              border: "1px solid #2a2a2a",
              borderRadius: "8px",
              fontSize: "12px",
            }}
            formatter={(value: number, name: string, props: any) => [
              `${value.toFixed(1)}% (${props.payload.talkTime}m) — ${props.payload.emotion}`,
              name,
            ]}
          />
          <Legend
            formatter={(value: string) => <span className="text-gray-300 text-xs">{value}</span>}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
