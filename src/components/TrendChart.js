"use client";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
  export default function TrendChart({ title, data, color = "blue" }) {
    // Transform data for recharts
    const chartData = data.map((point) => ({
      name: point.date,
      value: point.value,
    }));

    const strokeColor = color === "red" ? "#ef4444" : "#6744ea";
    const fillColor = color === "red" ? "#fecaca" : "#ede9fe";

    return (
      <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
        <h3 className="text-lg font-semibold text-gray-900 mb-6">{title}</h3>
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart
            width={500}
            height={200}
            data={chartData}
            margin={{
              top: 10,
              right: 30,
              left: 0,
              bottom: 0,
            }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
            <XAxis
              dataKey="name"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 12, fill: "#6b7280" }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 12, fill: "#6b7280" }}
              domain={[0, "auto"]} allowDecimals={false}
            />
            <Tooltip itemStyle={{color:"white"}}
              contentStyle={{
                backgroundColor: "#1f2937",
                border: "none",
                borderRadius: "8px",
                color: "white",
                fontSize: "12px",
              }}
              formatter={(value, name) => [
                `${value}${title === "Conversion Rate" ? "%" : ""}`,
                "",
              ]}
              labelFormatter={(label) => `(${label})`}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke={strokeColor}
              fill={fillColor}
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    );
  };

