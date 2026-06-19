import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { getHistory, deleteResult } from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function History() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tests, setTests] = useState([]);
  const [pagination, setPagination] = useState({});
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const fetchHistory = async (p = 1) => {
    setLoading(true);
    try {
      const res = await getHistory(p);
      setTests(res.data.data);
      setPagination(res.data.pagination);
    } catch { navigate("/login"); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    if (!user) { navigate("/login"); return; }
    fetchHistory(page);
  }, [user, page]);

  const handleDelete = async (id) => {
    if (!confirm("Delete this result?")) return;
    try { await deleteResult(id); toast.success("Deleted"); fetchHistory(page); }
    catch { toast.error("Failed to delete"); }
  };

  const ratingColor = (r) => ({ Excellent: "#34a853", Good: "#1a73e8", Average: "#fbbc04", Poor: "#ea4335" }[r] || "#80868b");

  return (
    <div style={{ maxWidth: 1000, margin: "0 auto", padding: "40px 16px", background: "#fff", minHeight: "calc(100vh - 56px)" }}>
      <h1 style={{ fontSize: 22, fontWeight: 400, color: "#202124", marginBottom: 8 }}>Test history</h1>
      <p style={{ fontSize: 13, color: "#80868b", marginBottom: 32 }}>All your previous speed test results</p>

      {loading ? (
        <div style={{ textAlign: "center", padding: 80, color: "#5f6368" }}>Loading…</div>
      ) : tests.length === 0 ? (
        <div style={{ textAlign: "center", padding: 80, border: "1px solid #dadce0", borderRadius: 8 }}>
          <p style={{ color: "#80868b", fontSize: 14, marginBottom: 16 }}>No test history found</p>
          <button onClick={() => navigate("/")} style={{ background: "#1a73e8", color: "#fff", border: "none", padding: "10px 24px", borderRadius: 4, fontSize: 14, cursor: "pointer" }}>
            Run speed test
          </button>
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div style={{ border: "1px solid #dadce0", borderRadius: 8, overflowX: "auto", marginBottom: 24 }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, minWidth: 700 }}>
              <thead>
                <tr style={{ background: "#f8f9fa" }}>
                  {["#", "Date & Time", "Download", "Upload", "Ping", "Jitter", "Device", "OS", "Rating", ""].map((h) => (
                    <th key={h} style={{ textAlign: "left", padding: "10px 14px", color: "#5f6368", fontWeight: 500, whiteSpace: "nowrap" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tests.map((t, i) => (
                  <tr key={t._id} style={{ borderTop: "1px solid #f1f3f4" }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = "#f8f9fa")}
                    onMouseLeave={(e) => (e.currentTarget.style.background = "")}>
                    <td style={{ padding: "10px 14px", color: "#80868b" }}>{(page - 1) * 10 + i + 1}</td>
                    <td style={{ padding: "10px 14px", color: "#5f6368", whiteSpace: "nowrap" }}>{new Date(t.createdAt).toLocaleString()}</td>
                    <td style={{ padding: "10px 14px", color: "#1a73e8", fontWeight: 500 }}>{t.downloadSpeed} Mbps</td>
                    <td style={{ padding: "10px 14px", color: "#34a853", fontWeight: 500 }}>{t.uploadSpeed} Mbps</td>
                    <td style={{ padding: "10px 14px", color: "#202124" }}>{t.ping} ms</td>
                    <td style={{ padding: "10px 14px", color: "#202124" }}>{t.jitter} ms</td>
                    <td style={{ padding: "10px 14px", color: "#5f6368" }}>{t.device}</td>
                    <td style={{ padding: "10px 14px", color: "#5f6368" }}>{t.os}</td>
                    <td style={{ padding: "10px 14px" }}>
                      <span style={{ color: ratingColor(t.rating), fontWeight: 500, fontSize: 12 }}>{t.rating}</span>
                    </td>
                    <td style={{ padding: "10px 14px" }}>
                      <button onClick={() => handleDelete(t._id)}
                        style={{ background: "none", border: "none", cursor: "pointer", color: "#ea4335", fontSize: 12 }}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 16 }}>
              <button disabled={page === 1} onClick={() => setPage(page - 1)}
                style={{ border: "1px solid #dadce0", background: "none", padding: "8px 20px", borderRadius: 4, fontSize: 13, cursor: page === 1 ? "not-allowed" : "pointer", color: page === 1 ? "#bdc1c6" : "#1a73e8" }}>
                Previous
              </button>
              <span style={{ fontSize: 13, color: "#5f6368" }}>Page {page} of {pagination.pages}</span>
              <button disabled={page === pagination.pages} onClick={() => setPage(page + 1)}
                style={{ border: "1px solid #dadce0", background: "none", padding: "8px 20px", borderRadius: 4, fontSize: 13, cursor: page === pagination.pages ? "not-allowed" : "pointer", color: page === pagination.pages ? "#bdc1c6" : "#1a73e8" }}>
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
