import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { useTranslation } from "react-i18next";
import type { SentimentPoint } from "@shared/types";

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  return `${m}m`;
}

export default function SentimentTimeline({ data }: { data: SentimentPoint[] }) {
  const { t } = useTranslation();
  const speakers = [...new Set(data.map((d) => d.speaker))];
  const colors = ["#7c3aed", "#3b82f6", "#10b981", "#f59e0b", "#ef4444"];

  // Group by time buckets for each speaker
  const grouped = data.reduce(
    (acc, point) => {
      const key = Math.floor(point.time / 60) * 60;
      if (!acc[key]) acc[key] = { time: key };
      acc[key][point.speaker] = point.score;
      acc[key][`${point.speaker}_emotion`] = point.emotion;
      return acc;
    },
    {} as Record<number, any>
  );

  const chartData = Object.values(grouped).sort((a, b) => a.time - b.time);

  return (
    <div className="glass-card p-5">
      <h3 className="text-sm font-semibold text-gray-300 mb-4">{t("meeting.sentiment")}</h3>
      <ResponsiveContainer width="100%" height={250}>
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
          <XAxis
            dataKey="time"
            tickFormatter={formatTime}
            stroke="#555"
            tick={{ fontSize: 11 }}
          />
          <YAxis domain={[-1, 1]} stroke="#555" tick={{ fontSize: 11 }} />
          <Tooltip
            contentStyle={{
              backgroundColor: "#1a1a1a",
              border: "1px solid #2a2a2a",
              borderRadius: "8px",
              fontSize: "12px",
            }}
            labelFormatter={formatTime}
          />
          <Legend
            formatter={(value: string) => <span className="text-gray-300 text-xs">{value}</span>}
          />
          {speakers.map((speaker, i) => (
            <Line
              key={speaker}
              type="monotone"
              dataKey={speaker}
              stroke={colors[i % colors.length]}
              strokeWidth={2}
              dot={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
