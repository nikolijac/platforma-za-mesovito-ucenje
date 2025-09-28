import { useState, useEffect, useMemo, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import { motion } from "framer-motion";
import { BarChart3, Target, Clock, Award, BookOpen } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  LineChart,
  Line,
  ReferenceLine,
} from "recharts";
import { api } from "../api/client";

const timeframeOptions = [
  { label: "Poslednjih 7 dana", value: "week" },
  { label: "Poslednjih 30 dana", value: "month" },
  { label: "Poslednja 3 meseca", value: "quarter" },
  { label: "Svi testovi", value: "all" },
];

const emptyStats = {
  appliedTimeframe: "all",
  totalTests: 0,
  averageScore: 0,
  bestScore: 0,
  totalTime: 0,
  subjects: [],
  recentTests: [],
  histogram: {
    binSize: 5,
    maxPoints: 0,
    passingThresholdPoints: 0,
    bins: [],
  },
  progress: [],
};

const Statistics = () => {
  const { token } = useAuth();
  const [stats, setStats] = useState(emptyStats);
  const [timeframe, setTimeframe] = useState("month");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchStatistics = useCallback(
    async (rangeValue) => {
      setIsLoading(true);
      setError("");
      try {
        const { data } = await api.get("/statistics/", {
          params: { range: rangeValue },
        });
        setStats({ ...emptyStats, ...data });
      } catch (err) {
        const message = err.response?.data?.detail || err.message || "Neuspesno ucitavanje statistike";
        setError(message);
        setStats({ ...emptyStats });
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!token) {
      setIsLoading(false);
      setStats({ ...emptyStats });
      return;
    }
    fetchStatistics(timeframe);
  }, [token, timeframe, fetchStatistics]);

  const histogramData = stats.histogram?.bins || [];
  const progressData = stats.progress || [];
  const maxPoints = stats.histogram?.maxPoints || 0;
  const passThreshold = stats.histogram?.passingThresholdPoints || 0;

  const progressChartData = useMemo(
    () =>
      progressData.map((entry) => {
        const dateLabel = entry.date
          ? new Date(entry.date).toLocaleDateString("sr-RS")
          : `Test #${entry.sequence}`;

        return {
          ...entry,
          label: dateLabel,
        };
      }),
    [progressData]
  );

  const totalTimeInMinutes = Math.round((stats.totalTime || 0) / 60);

  const handleTimeframeChange = (value) => {
    setTimeframe(value);
  };

  const renderHistogram = () => {
    if (!histogramData.length) {
      return <div className="text-sm text-neutral-500">Nema dostupnih podataka za odabrani period.</div>;
    }

    return (
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={histogramData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis dataKey="label" stroke="#737373" tick={{ fontSize: 12 }} />
          <YAxis allowDecimals={false} stroke="#737373" tick={{ fontSize: 12 }} />
          <RechartsTooltip
            cursor={{ fill: "rgba(37, 99, 235, 0.08)" }}
            contentStyle={{ borderRadius: 12, border: "1px solid #e5e7eb" }}
            formatter={(value, name) => {
              if (name === "count") {
                return [value, "Broj testova"];
              }
              return [value, name];
            }}
            labelFormatter={(label) => `${label} poena`}
          />
          <Bar dataKey="count" radius={[6, 6, 0, 0]}>
            {histogramData.map((entry) => (
              <Cell key={entry.rangeStart} fill={entry.passing ? "#16a34a" : "#dc2626"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    );
  };

  const renderProgressChart = () => {
    if (!progressChartData.length) {
      return <div className="text-sm text-neutral-500">Nema testova za prikaz trenda.</div>;
    }

    return (
      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={progressChartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis dataKey="label" stroke="#737373" tick={{ fontSize: 12 }} angle={-20} dy={10} />
          <YAxis
            stroke="#737373"
            tick={{ fontSize: 12 }}
            domain={[0, maxPoints || "auto"]}
            allowDecimals={false}
          />
          {passThreshold > 0 && (
            <ReferenceLine
              y={passThreshold}
              stroke="#10b981"
              strokeDasharray="4 4"
              label={{ value: "Prag prolaza", fill: "#047857", position: "right", fontSize: 12 }}
            />
          )}
          <RechartsTooltip
            cursor={{ strokeDasharray: "3 3" }}
            contentStyle={{ borderRadius: 12, border: "1px solid #e5e7eb" }}
            formatter={(value, name) => {
              if (name === "pointsScored") {
                return [`${value} poena`, "Ostvareno"];
              }
              return [value, name];
            }}
            labelFormatter={(label, payload) => {
              const item = payload?.[0]?.payload;
              if (!item) return label;
              return `${label} - ${item.pointsScored}/${item.maxPoints} poena (${item.percent}%)`;
            }}
          />
          <Line
            type="monotone"
            dataKey="pointsScored"
            name="Ostvareni poeni"
            stroke="#2563eb"
            strokeWidth={2}
            dot={{ r: 5, strokeWidth: 2, stroke: "#2563eb", fill: "#fff" }}
            activeDot={{ r: 6, strokeWidth: 0, fill: "#2563eb" }}
          />
        </LineChart>
      </ResponsiveContainer>
    );
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-neutral-600">Učitavanje statistike...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <BarChart3 className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-xl font-semibold text-neutral-900 mb-2">Greška</h2>
          <p className="text-neutral-600 mb-4">{error}</p>
          <button onClick={() => fetchStatistics(timeframe)} className="btn-primary">
            Pokušajte ponovo
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50 py-12 px-4">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-12"
        >
          <div className="w-20 h-20 mx-auto mb-6 bg-primary-100 rounded-full flex items-center justify-center">
            <BarChart3 className="w-10 h-10 text-primary" />
          </div>
          <h1 className="text-4xl font-bold text-neutral-900 mb-4">Moja statistika</h1>
          <p className="text-xl text-neutral-600 max-w-2xl mx-auto">
            Pratite svoj napredak i rezultate testova
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8"
        >
          <div>
            <h2 className="text-2xl font-semibold text-neutral-900">Pregled performansi</h2>
            <p className="text-sm text-neutral-500">Odaberite period za analizu rezultata</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {timeframeOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => handleTimeframeChange(option.value)}
                className={`px-4 py-2 rounded-lg border transition-colors duration-200 ${
                  timeframe === option.value
                    ? "bg-primary text-white border-primary shadow-sm"
                    : "bg-white border-neutral-200 text-neutral-700 hover:border-primary hover:text-primary"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12"
        >
          <div className="bg-white rounded-xl shadow-sm border border-neutral-200 p-6 text-center">
            <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <BookOpen className="w-6 h-6 text-primary" />
            </div>
            <h3 className="text-2xl font-bold text-neutral-900 mb-2">{stats.totalTests}</h3>
            <p className="text-neutral-600">Ukupno testova</p>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-neutral-200 p-6 text-center">
            <div className="w-12 h-12 bg-secondary-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Target className="w-6 h-6 text-secondary" />
            </div>
            <h3 className="text-2xl font-bold text-neutral-900 mb-2">{stats.averageScore}%</h3>
            <p className="text-neutral-600">Prosecan rezultat</p>         
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-neutral-200 p-6 text-center">
            <div className="w-12 h-12 bg-accent-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Award className="w-6 h-6 text-accent" />
            </div>
            <h3 className="text-2xl font-bold text-neutral-900 mb-2">{stats.bestScore}%</h3>
            <p className="text-neutral-600">Najbolji rezultat</p>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-neutral-200 p-6 text-center">
            <div className="w-12 h-12 bg-neutral-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Clock className="w-6 h-6 text-neutral-600" />
            </div>
            <h3 className="text-2xl font-bold text-neutral-900 mb-2">{totalTimeInMinutes}m</h3>
            <p className="text-neutral-600">Ukupno vreme</p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15 }}
          className="grid gap-6 lg:grid-cols-2"
        >
          <div className="bg-white rounded-xl shadow-sm border border-neutral-200 p-6 flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-neutral-900">Distribucija rezultata</h3>
              <span className="text-sm text-neutral-500">Bin: {stats.histogram?.binSize || 5} poena</span>
            </div>
            {renderHistogram()}
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-neutral-200 p-6 flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-neutral-900">Trend poena</h3>
              <span className="text-sm text-neutral-500">Prag prolaza: {passThreshold} poena</span>
            </div>
            {renderProgressChart()}
          </div>
        </motion.div>

        {stats.totalTests === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-center py-16"
          >
            <div className="w-24 h-24 bg-neutral-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <BarChart3 className="w-12 h-12 text-neutral-400" />
            </div>
            <h3 className="text-xl font-semibold text-neutral-900 mb-2">
              Još uvek nema statistike
            </h3>
            <p className="text-neutral-600 mb-6">
              Položite svoj prvi test da biste videli svoju statistiku
            </p>
            <button className="btn-primary">
              Započni test
            </button>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default Statistics;
