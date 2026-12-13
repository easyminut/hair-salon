"use client";

export type Chair = {
  id: string;
  name: string;
  pos_x: number;
  pos_z: number;
  status: string;
  pro_name: string | null;
  wait_min: number;
  ahead: number;
  pro_status?: string | null;
};

const tone: Record<string, string> = {
  available: "#3dba7a",
  in_service: "#e05a4a",
  break: "#e0a23a",
  reserved: "#5aa2e0",
  unavailable: "#6b6560",
};

const label: Record<string, string> = {
  available: "Free",
  in_service: "Busy",
  break: "Break",
  reserved: "Hold",
  unavailable: "Off",
};

function Station({
  x,
  y,
  chair,
  wash,
  onPick,
}: {
  x: number;
  y: number;
  chair: Chair;
  wash?: boolean;
  onPick?: (id: string) => void;
}) {
  const st = chair.pro_status || chair.status;
  const c = tone[st] || tone.unavailable;
  return (
    <g role="button" tabIndex={0} onClick={() => onPick?.(chair.id)} style={{ cursor: "pointer" }}>
      <rect x={x} y={y} width="168" height="250" rx="16" fill="#161310" stroke="#3a322b" />
      <rect x={x + 14} y={y + 14} width="140" height="8" rx="3" fill="#d4af37" />
      <rect x={x + 22} y={y + 28} width="124" height="72" rx="6" fill="#0e0c0a" stroke="#c9a56a" strokeWidth="2" />
      <rect x={x + 34} y={y + 40} width="100" height="48" rx="4" fill="#2a241c" opacity="0.85" />
      {wash ? (
        <>
          <ellipse cx={x + 84} cy={y + 148} rx="36" ry="22" fill="#1c3a44" stroke="#7eb8c9" strokeWidth="2" />
          <ellipse cx={x + 84} cy={y + 148} rx="18" ry="10" fill="#8fd0e0" opacity="0.35" />
        </>
      ) : (
        <>
          <rect x={x + 58} y={y + 112} width="52" height="14" rx="4" fill="#3d342c" />
          <rect x={x + 48} y={y + 126} width="72" height="58" rx="28" fill="#4a3f36" />
          <rect x={x + 58} y={y + 136} width="52" height="40" rx="18" fill="#6b5a4a" />
          <rect x={x + 70} y={y + 184} width="28" height="22" rx="6" fill="#2e2822" />
        </>
      )}
      <circle cx={x + 24} cy={y + 24} r="6" fill={c} />
      <text x={x + 84} y={y + 222} textAnchor="middle" fill="#f6efe4" fontSize="13" fontFamily="Georgia, serif">
        {chair.name}
      </text>
      <text x={x + 84} y={y + 238} textAnchor="middle" fill="#d4af37" fontSize="11" fontFamily="system-ui">
        {(chair.pro_name || "Open").slice(0, 12)} · {label[st] || st} · {chair.wait_min}m
      </text>
    </g>
  );
}

export function Floor({
  chairs,
  onPick,
}: {
  chairs: Chair[];
  onPick?: (id: string) => void;
}) {
  const w = 940;
  const gap = 16;
  const stationW = 168;
  const count = Math.max(chairs.length, 1);
  const rowW = count * stationW + (count - 1) * gap;
  const start = Math.max(24, (w - 120 - rowW) / 2);

  return (
    <div className="glass overflow-hidden rounded-[28px] p-2 md:p-4">
      <svg viewBox={`0 0 ${w} 360`} className="h-auto w-full" role="img" aria-label="Salon floor">
        <defs>
          <pattern id="plank" width="40" height="40" patternUnits="userSpaceOnUse">
            <rect width="40" height="40" fill="#241c16" />
            <path d="M0 20h40M20 0v40" stroke="#2e261f" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width={w} height="360" rx="22" fill="url(#plank)" />
        <rect x="18" y="16" width={w - 36} height="40" rx="10" fill="#14110e" />
        <text x={w / 2 - 50} y="42" textAnchor="middle" fill="#d4af37" fontSize="15" letterSpacing="6" fontFamily="Georgia, serif">
          LUMEN
        </text>
        <rect x={w - 128} y="72" width="100" height="250" rx="14" fill="#1a1612" stroke="#d4af37" />
        <text x={w - 78} y="160" textAnchor="middle" fill="#f6efe4" fontSize="13" fontFamily="Georgia, serif">
          Desk
        </text>
        <text x={w - 78} y="182" textAnchor="middle" fill="#d4af37" fontSize="11" fontFamily="system-ui">
          QR
        </text>
        {chairs.map((chair, i) => (
          <Station
            key={chair.id}
            x={start + i * (stationW + gap)}
            y={72}
            chair={chair}
            wash={/wash/i.test(chair.name)}
            onPick={onPick}
          />
        ))}
      </svg>
    </div>
  );
}
