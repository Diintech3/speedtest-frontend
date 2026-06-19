export default function SpeedGauge({ value, max = 200, activeColor = "#1a73e8" }) {
  const percent = Math.min(value / max, 1);

  // Arc from 210deg to 330deg (240deg sweep) on a 200x200 viewBox, center (100,100), r=85
  const cx = 100, cy = 100, r = 85;
  const startAngle = 210;
  const totalAngle = 240;
  const endAngle = startAngle + totalAngle * percent;

  const toRad = (deg) => (deg * Math.PI) / 180;
  const pt = (deg) => ({
    x: cx + r * Math.cos(toRad(deg)),
    y: cy + r * Math.sin(toRad(deg)),
  });

  const arcPath = (from, to, color, width = 10) => {
    const s = pt(from), e = pt(to);
    const large = to - from > 180 ? 1 : 0;
    return (
      <path
        d={`M ${s.x} ${s.y} A ${r} ${r} 0 ${large} 1 ${e.x} ${e.y}`}
        fill="none"
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
      />
    );
  };

  // Tick marks
  const ticks = [0, 15, 50, 100, 200];
  const totalRange = max;

  return (
    <div style={{ width: 260, flexShrink: 0 }}>
      <svg viewBox="0 0 200 200" width="260" height="260">
        {/* Background track */}
        {arcPath(210, 210 + 240, "#e8eaed")}

        {/* Active arc */}
        {value > 0 && arcPath(210, Math.max(211, endAngle), activeColor)}

        {/* Tick labels */}
        {ticks.map((tick) => {
          const angle = 210 + (tick / totalRange) * 240;
          const labelR = r + 20;
          const lx = cx + labelR * Math.cos(toRad(angle));
          const ly = cy + labelR * Math.sin(toRad(angle));
          return (
            <text key={tick} x={lx} y={ly} textAnchor="middle" dominantBaseline="middle"
              fontSize="9" fill="#80868b">
              {tick}
            </text>
          );
        })}

        {/* Center value */}
        <text x="100" y="96" textAnchor="middle" fontSize="38" fontWeight="400" fill="#202124"
          style={{ transition: "all 0.3s" }}>
          {value > 0 ? value.toFixed(1) : "0"}
        </text>
        <text x="100" y="118" textAnchor="middle" fontSize="11" fill="#80868b">
          Mbps
        </text>
      </svg>
    </div>
  );
}
