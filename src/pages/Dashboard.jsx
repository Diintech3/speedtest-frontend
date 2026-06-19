import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getDashboard } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS, CategoryScale, LinearScale,
  PointElement, LineElement, Tooltip, Legend, Filler
} from "chart.js";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend, Filler);

const statCard = (label, value, color = "#1a73e8") => (
  <div key={label} style={{ border: "1px solid #dadce0", borderRadius: 8, padding: "20px 24px", flex: "1 1 140px", minWidth: 120 }}>
    <div style={{ fontSize: 26, fontWeight: 400, color }}>{value}</div>
    <div style={{ fontSize: 12, color: "#80868b", marginTop: 4 }}>{label}</div>
  </div>
);

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) { navigate("/login"); return; }
    getDashboard()
      .then((res) => setData(res.data.data))
      .catch(() => navigate("/login"))
      .finally(() => setLoading(false));
  }, [user, navigate]);

  if (loading) return <div style={{ textAlign: "center", padding: 80, color: "#5f6368" }}>Loading…</div>;
  if (!data) return null;

  const chartData = {
    labels: data.chartData.map((d) => new Date(d.date).toLocaleDateString()),
    datasets: [
      { label: "Download (Mbps)", data: data.chartData.map((d) => d.download), borderColor: "#1a73e8", backgroundColor: "rgba(26,115,232,0.06)", fill: true, tension: 0.4, pointRadius: 4 },
      { label: "Upload (Mbps)", data: data.chartData.map((d) => d.upload), borderColor: "#34a853", backgroundColor: "rgba(52,168,83,0.06)", fill: true, tension: 0.4, pointRadius: 4 },
    ],
  };

  const chartOptions = {
    responsive: true,
    plugins: { legend: { labels: { color: "#5f6368", font: { size: 12 } } } },
    scales: {
      x: { ticks: { color: "#80868b", font: { size: 11 } }, grid: { color: "#f1f3f4" } },
      y: { ticks: { color: "#80868b", font: { size: 11 } }, grid: { color: "#f1f3f4" } },
    },
  };

  const ratingColor = (r) => ({ Excellent: "#34a853", Good: "#1a73e8", Average: "#fbbc04", Poor: "#ea4335" }[r] || "#80868b");

  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: "40px 16px", background: "#fff", minHeight: "calc(100vh - 56px)" }}>
      <h1 style={{ fontSize: 22, fontWeight: 400, color: "#202124", marginBottom: 8 }}>Dashboard</h1>
      <p style={{ fontSize: 13, color: "#80868b", marginBottom: 32 }}>Your network performance overview</p>

      {/* Stats */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 16, marginBottom: 32 }}>
        {statCard("Total tests", data.totalTests, "#202124")}
        {statCard("Avg download", `${data.avgDownload} Mbps`, "#1a73e8")}
        {statCard("Avg upload", `${data.avgUpload} Mbps`, "#34a853")}
        {statCard("Avg ping", `${data.avgPing} ms`, "#fbbc04")}
        {statCard("Best download", `${data.bestDownload} Mbps`, "#1a73e8")}
        {statCard("Best upload", `${data.bestUpload} Mbps`, "#34a853")}
      </div>

      {/* Chart */}
      <div style={{ border: "1px solid #dadce0", borderRadius: 8, padding: 24, marginBottom: 32 }}>
        <p style={{ fontSize: 14, color: "#202124", fontWeight: 500, marginBottom: 20 }}>Speed history (last 10 tests)</p>
        {data.chartData.length > 0
          ? <Line data={chartData} options={chartOptions} />
          : <p style={{ textAlign: "center", color: "#80868b", padding: "40px 0", fontSize: 14 }}>No data yet. Run your first test!</p>}
      </div>

      {/* Recent tests table */}
      {data.recentTests.length > 0 && (
        <div style={{ border: "1px solid #dadce0", borderRadius: 8, overflow: "hidden" }}>
          <div style={{ padding: "16px 20px", borderBottom: "1px solid #dadce0" }}>
            <p style={{ fontSize: 14, fontWeight: 500, color: "#202124" }}>Recent tests</p>
          </div>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ background: "#f8f9fa" }}>
                  {["Date", "Download", "Upload", "Ping", "Device", "Rating"].map((h) => (
                    <th key={h} style={{ textAlign: "left", padding: "10px 16px", color: "#5f6368", fontWeight: 500, whiteSpace: "nowrap" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.recentTests.map((t, i) => (
                  <tr key={t._id} style={{ borderTop: "1px solid #f1f3f4", background: i % 2 === 0 ? "#fff" : "#fafafa" }}>
                    <td style={{ padding: "10px 16px", color: "#5f6368", whiteSpace: "nowrap" }}>{new Date(t.createdAt).toLocaleDateString()}</td>
                    <td style={{ padding: "10px 16px", color: "#1a73e8", fontWeight: 500 }}>{t.downloadSpeed} Mbps</td>
                    <td style={{ padding: "10px 16px", color: "#34a853", fontWeight: 500 }}>{t.uploadSpeed} Mbps</td>
                    <td style={{ padding: "10px 16px", color: "#202124" }}>{t.ping} ms</td>
                    <td style={{ padding: "10px 16px", color: "#5f6368" }}>{t.device}</td>
                    <td style={{ padding: "10px 16px" }}>
                      <span style={{ color: ratingColor(t.rating), fontWeight: 500, fontSize: 12 }}>{t.rating}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
