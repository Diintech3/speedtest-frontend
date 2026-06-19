import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import SpeedGauge from "../components/SpeedGauge";
import { saveResult } from "../services/api";
import { useAuth } from "../context/AuthContext";

const STATUS = { IDLE: "idle", PING: "ping", DOWNLOAD: "download", UPLOAD: "upload", DONE: "done" };
const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

function getDeviceInfo() {
  const ua = navigator.userAgent;
  let browser = "Unknown", os = "Unknown", device = "Desktop";
  if (ua.includes("Edg")) browser = "Edge";
  else if (ua.includes("Chrome")) browser = "Chrome";
  else if (ua.includes("Firefox")) browser = "Firefox";
  else if (ua.includes("Safari")) browser = "Safari";
  if (ua.includes("Windows")) os = "Windows";
  else if (ua.includes("Mac")) os = "macOS";
  else if (ua.includes("Linux")) os = "Linux";
  else if (ua.includes("Android")) { os = "Android"; device = "Mobile"; }
  else if (ua.includes("iPhone") || ua.includes("iPad")) { os = "iOS"; device = ua.includes("iPad") ? "Tablet" : "Mobile"; }
  return { browser, os, device };
}

// Measure ping against real internet server
async function measurePing() {
  const pingUrl = "https://speed.cloudflare.com/__down?bytes=0";
  const pings = [];

  for (let i = 0; i < 10; i++) {
    try {
      const t0 = performance.now();
      await fetch(`${pingUrl}&_=${Date.now()}`, { cache: "no-store" });
      pings.push(performance.now() - t0);
    } catch {
      // fallback to local
      const t0 = performance.now();
      await fetch(`${API}/api/speed/ping?_=${Date.now()}`, { cache: "no-store" });
      pings.push(performance.now() - t0);
    }
  }

  pings.sort((a, b) => a - b);
  const trimmed = pings.slice(1, 9); // remove lowest and highest
  const avg = trimmed.reduce((a, b) => a + b, 0) / trimmed.length;
  const jitter = trimmed[trimmed.length - 1] - trimmed[0];
  return { ping: parseFloat(avg.toFixed(1)), jitter: parseFloat(jitter.toFixed(1)) };
}

// Real download speed using public CDN files
async function measureDownload(onProgress) {
  // Use public CDN test files - these are on real internet servers
  const testFiles = [
    "https://speed.cloudflare.com/__down?bytes=10000000",
    "https://httpbin.org/bytes/10000000",
  ];

  for (const url of testFiles) {
    try {
      const t0 = performance.now();
      const res = await fetch(url + `&_=${Date.now()}`, { cache: "no-store" });
      if (!res.ok || !res.body) continue;

      const reader = res.body.getReader();
      let received = 0;
      let speed = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        received += value.length;
        const elapsed = (performance.now() - t0) / 1000;
        if (elapsed >= 1) {
          speed = parseFloat(((received * 8) / elapsed / 1_000_000).toFixed(2));
          onProgress(speed);
        }
      }

      const totalTime = (performance.now() - t0) / 1000;
      return parseFloat(((received * 8) / totalTime / 1_000_000).toFixed(2));
    } catch {
      continue;
    }
  }

  // Fallback to local if all CDN fail
  const url = `${API}/api/speed/download?size=25&_=${Date.now()}`;
  const t0 = performance.now();
  const res = await fetch(url, { cache: "no-store" });
  if (!res.body) throw new Error("Stream not supported");
  const reader = res.body.getReader();
  let received = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    received += value.length;
    const elapsed = (performance.now() - t0) / 1000;
    if (elapsed >= 0.5) onProgress(parseFloat(((received * 8) / elapsed / 1_000_000).toFixed(2)));
  }
  const totalTime = (performance.now() - t0) / 1000;
  return parseFloat(((received * 8) / totalTime / 1_000_000).toFixed(2));
}

// Real upload speed using Cloudflare speed test endpoint
async function measureUpload(onProgress) {
  const MB = 10;
  const bytes = MB * 1024 * 1024;
  const data = new Uint8Array(bytes);
  for (let i = 0; i < bytes; i += 65536) {
    crypto.getRandomValues(data.subarray(i, Math.min(i + 65536, bytes)));
  }

  // Try Cloudflare upload endpoint first
  const uploadUrls = [
    "https://speed.cloudflare.com/__up",
    `${API}/api/speed/upload?_=${Date.now()}`,
  ];

  for (const uploadUrl of uploadUrls) {
    try {
      return await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        const t0 = performance.now();

        xhr.upload.onprogress = (e) => {
          if (e.loaded > 65536) {
            const elapsed = (performance.now() - t0) / 1000;
            if (elapsed >= 1) {
              const speed = parseFloat(((e.loaded * 8) / elapsed / 1_000_000).toFixed(2));
              onProgress(speed);
            }
          }
        };

        xhr.onload = () => {
          const elapsed = (performance.now() - t0) / 1000;
          resolve(parseFloat(((bytes * 8) / elapsed / 1_000_000).toFixed(2)));
        };

        xhr.onerror = () => reject(new Error("Upload failed"));
        xhr.ontimeout = () => reject(new Error("Upload timeout"));
        xhr.timeout = 30000;

        xhr.open("POST", uploadUrl);
        xhr.setRequestHeader("Content-Type", "application/octet-stream");
        const token = localStorage.getItem("token");
        if (token && uploadUrl.includes("localhost")) {
          xhr.setRequestHeader("Authorization", `Bearer ${token}`);
        }
        xhr.send(data.buffer);
      });
    } catch {
      continue;
    }
  }

  throw new Error("All upload endpoints failed");
}

export default function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [status, setStatus] = useState(STATUS.IDLE);
  const [results, setResults] = useState({ ping: 0, download: 0, upload: 0, jitter: 0 });
  const [gaugeVal, setGaugeVal] = useState(0);
  const [statusLabel, setStatusLabel] = useState("");
  const cancelledRef = useRef(false);
  const animRef = useRef(null);

  const smoothGauge = (target) => {
    clearInterval(animRef.current);
    let current = gaugeVal;
    animRef.current = setInterval(() => {
      current += (target - current) * 0.15;
      if (Math.abs(current - target) < 0.1) {
        current = target;
        clearInterval(animRef.current);
      }
      setGaugeVal(parseFloat(current.toFixed(2)));
    }, 50);
  };

  useEffect(() => () => clearInterval(animRef.current), []);

  const runTest = async () => {
    cancelledRef.current = false;
    setStatus(STATUS.PING);
    setResults({ ping: 0, download: 0, upload: 0, jitter: 0 });
    setGaugeVal(0);

    try {
      // ── PING ──
      setStatusLabel("Measuring ping…");
      const { ping, jitter } = await measurePing();
      if (cancelledRef.current) return;
      setResults((r) => ({ ...r, ping, jitter }));


      // ── DOWNLOAD ──
      setStatus(STATUS.DOWNLOAD);
      setStatusLabel("Testing download speed…");
      setGaugeVal(0);

      const downloadSpeed = await measureDownload((speed) => {
        if (!cancelledRef.current) {
          setGaugeVal(speed);
          setResults((r) => ({ ...r, download: speed }));
        }
      });
      if (cancelledRef.current) return;
      setResults((r) => ({ ...r, download: downloadSpeed }));
      smoothGauge(downloadSpeed);
      await new Promise((r) => setTimeout(r, 600));

      // ── UPLOAD ──
      setStatus(STATUS.UPLOAD);
      setStatusLabel("Testing upload speed…");
      setGaugeVal(0);

      const uploadSpeed = await measureUpload((speed) => {
        if (!cancelledRef.current) {
          setGaugeVal(speed);
          setResults((r) => ({ ...r, upload: speed }));
        }
      });
      if (cancelledRef.current) return;
      setResults((r) => ({ ...r, upload: uploadSpeed }));
      smoothGauge(uploadSpeed);
      await new Promise((r) => setTimeout(r, 600));

      // ── SAVE ──
      if (user) {
        const deviceInfo = getDeviceInfo();
        await saveResult({
          downloadSpeed,
          uploadSpeed,
          ping: ping.toFixed(2),
          jitter: jitter.toFixed(2),
          ...deviceInfo,
        });
        toast.success("Result saved!");
      }

      setStatus(STATUS.DONE);
      setStatusLabel("");
    } catch (err) {
      if (!cancelledRef.current) {
        toast.error("Test failed. Check your connection.");
        setStatus(STATUS.IDLE);
        setStatusLabel("");
        setGaugeVal(0);
      }
    }
  };

  const cancelTest = () => {
    cancelledRef.current = true;
    clearInterval(animRef.current);
    setStatus(STATUS.IDLE);
    setGaugeVal(0);
    setStatusLabel("");
    setResults({ ping: 0, download: 0, upload: 0, jitter: 0 });
  };

  const isRunning = [STATUS.PING, STATUS.DOWNLOAD, STATUS.UPLOAD].includes(status);
  const showGauge = status !== STATUS.IDLE;
  const activeColor = status === STATUS.UPLOAD ? "#34a853" : "#1a73e8";

  return (
    <div style={{ minHeight: "calc(100vh - 56px)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "24px 16px", background: "#fff" }}>

      <h1 style={{ fontSize: 22, fontWeight: 400, color: "#202124", marginBottom: 40 }}>
        Internet speed test
      </h1>

      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginBottom: 8 }}>

        {showGauge ? (
          <>
            <SpeedGauge value={gaugeVal} max={200} activeColor={activeColor} />

            <p style={{ fontSize: 14, color: "#5f6368", marginTop: -12, marginBottom: 16, minHeight: 20 }}>
              {statusLabel}
            </p>

            <div style={{ display: "flex", gap: 40, marginBottom: 24 }}>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: 28, fontWeight: 400, color: results.download > 0 ? "#202124" : "#bdc1c6" }}>
                  {results.download > 0 ? results.download.toFixed(1) : "–"}
                </div>
                <div style={{ fontSize: 12, color: "#80868b" }}>Mbps download</div>
              </div>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: 28, fontWeight: 400, color: results.upload > 0 ? "#202124" : "#bdc1c6" }}>
                  {results.upload > 0 ? results.upload.toFixed(1) : "–"}
                </div>
                <div style={{ fontSize: 12, color: "#80868b" }}>Mbps upload</div>
              </div>
            </div>

            {isRunning ? (
              <button onClick={cancelTest}
                style={{ border: "1px solid #dadce0", background: "none", color: "#5f6368", padding: "8px 24px", borderRadius: 4, fontSize: 14, cursor: "pointer" }}>
                Cancel
              </button>
            ) : status === STATUS.DONE ? (
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center" }}>
                <button onClick={runTest}
                  style={{ border: "1px solid #dadce0", background: "none", color: "#1a73e8", padding: "8px 28px", borderRadius: 4, fontSize: 14, cursor: "pointer", fontWeight: 500 }}>
                  Test again
                </button>
                {user && (
                  <button onClick={() => navigate("/history")}
                    style={{ border: "1px solid #dadce0", background: "none", color: "#5f6368", padding: "8px 28px", borderRadius: 4, fontSize: 14, cursor: "pointer" }}>
                    View history
                  </button>
                )}
              </div>
            ) : null}
          </>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 32 }}>
            <button onClick={runTest}
              style={{ width: 140, height: 140, borderRadius: "50%", background: "#1a73e8", border: "none", color: "#fff", fontSize: 22, fontWeight: 500, cursor: "pointer", letterSpacing: 1, boxShadow: "0 1px 6px rgba(32,33,36,0.28)", transition: "box-shadow 0.2s, transform 0.1s" }}
              onMouseEnter={(e) => (e.currentTarget.style.boxShadow = "0 4px 12px rgba(32,33,36,0.38)")}
              onMouseLeave={(e) => (e.currentTarget.style.boxShadow = "0 1px 6px rgba(32,33,36,0.28)")}
              onMouseDown={(e) => (e.currentTarget.style.transform = "scale(0.96)")}
              onMouseUp={(e) => (e.currentTarget.style.transform = "scale(1)")}>
              GO
            </button>
            {!user && (
              <p style={{ fontSize: 13, color: "#80868b" }}>
                <button onClick={() => navigate("/login")} style={{ background: "none", border: "none", color: "#1a73e8", cursor: "pointer", fontSize: 13 }}>Sign in</button>
                {" "}to save your results
              </p>
            )}
          </div>
        )}
      </div>

      {status === STATUS.DONE && (
        <div style={{ display: "flex", gap: 32, marginTop: 8 }}>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 16, fontWeight: 400, color: "#202124" }}>{results.ping.toFixed(0)} ms</div>
            <div style={{ fontSize: 11, color: "#80868b" }}>Ping</div>
          </div>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 16, fontWeight: 400, color: "#202124" }}>{results.jitter.toFixed(0)} ms</div>
            <div style={{ fontSize: 11, color: "#80868b" }}>Jitter</div>
          </div>
        </div>
      )}
    </div>
  );
}
