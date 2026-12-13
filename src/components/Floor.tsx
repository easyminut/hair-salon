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
  onPick,
}: {
  x: number;
  y: number;
  chair: Chair;
  onPick?: (id: string) => void;
}) {
  const st = chair.pro_status || chair.status;
  const c = tone[st] || tone.unavailable;
  return (
    <g
      role="button"
      tabIndex={0}
      onClick={() => onPick?.(chair.id)}
      style={{ cursor: "pointer" }}
    >
      <rect x={x} y={y} width="150" height="168" rx="18" fill="#1a1612" stroke="#3a322b" />
      <rect x={x + 18} y={y + 12} width="114" height="52" rx="8" fill="#2a2420" stroke="#c9a56a" strokeWidth="3" />
      <ellipse cx={x + 75} cy={y + 38} rx="28" ry="16" fill="#8a7a6a" opacity="0.45" />
      <rect x={x + 58} y={y + 72} width="34" height="18" rx="4" fill="#3d342c" />
      <ellipse cx={x + 75} cy={y + 108} rx="36" ry="22" fill="#4a3f36" />
      <ellipse cx={x + 75} cy={y + 104} rx="28" ry="16" fill="#6b5a4a" />
      <circle cx={x + 22} cy={y + 22} r="7" fill={c} />
      <text x={x + 75} y={y + 142} textAnchor="middle" fill="#f6efe4" fontSize="12" fontFamily="system-ui">
        {chair.name}
      </text>
      <text x={x + 75} y={y + 158} textAnchor="middle" fill="#d4af37" fontSize="10" fontFamily="system-ui">
        {(chair.pro_name || "Open").slice(0, 14)} · {label[st] || st} · {chair.wait_min}m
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
  const slots = [
    { x: 40, y: 70 },
    { x: 210, y: 70 },
    { x: 380, y: 70 },
    { x: 550, y: 70 },
  ];

  return (
    <div className="glass overflow-hidden rounded-[28px] p-2 md:p-4">
      <svg viewBox="0 0 740 280" className="h-auto w-full" role="img" aria-label="Salon floor">
        <defs>
          <pattern id="wood" width="28" height="28" patternUnits="userSpaceOnUse">
            <rect width="28" height="28" fill="#2b231c" />
            <path d="M0 14h28" stroke="#3a3128" strokeWidth="2" />
          </pattern>
        </defs>
        <rect width="740" height="280" rx="24" fill="url(#wood)" />
        <rect x="16" y="16" width="708" height="36" rx="8" fill="#1c1814" />
        <text x="370" y="40" textAnchor="middle" fill="#d4af37" fontSize="14" letterSpacing="4" fontFamily="system-ui">
          LUMEN SALON
        </text>
        <rect x="620" y="64" width="96" height="88" rx="12" fill="#241f1a" stroke="#d4af37" />
        <text x="668" y="104" textAnchor="middle" fill="#f6efe4" fontSize="11" fontFamily="system-ui">
          Desk
        </text>
        <text x="668" y="122" textAnchor="middle" fill="#9b9086" fontSize="10" fontFamily="system-ui">
          QR
        </text>
        {chairs.map((chair, i) => (
          <Station key={chair.id} x={slots[i]?.x ?? 40 + i * 170} y={slots[i]?.y ?? 70} chair={chair} onPick={onPick} />
        ))}
      </svg>
    </div>
  );
}
