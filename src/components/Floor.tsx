"use client";

type Chair = {
  id: string;
  name: string;
  pos_x: number;
  pos_z: number;
  status: string;
  pro_name: string | null;
  wait_min: number;
  ahead: number;
};

const color: Record<string, string> = {
  available: "var(--ok)",
  in_service: "var(--bad)",
  break: "var(--warn)",
  reserved: "var(--info)",
  unavailable: "var(--off)",
};

export function Floor({
  chairs,
  onPick,
}: {
  chairs: Chair[];
  onPick?: (id: string) => void;
}) {
  return (
    <div className="scene overflow-hidden rounded-3xl p-4 md:p-8">
      <div className="floor relative mx-auto h-[280px] w-full max-w-xl md:h-[360px]">
        {chairs.map((c) => (
          <button
            key={c.id}
            onClick={() => onPick?.(c.id)}
            className="chair3d absolute rounded-2xl px-2 py-2 text-left text-xs text-white"
            style={{
              left: `${46 + c.pos_x * 14}%`,
              top: `${38 + c.pos_z * 16}%`,
              background: color[c.status] || color.unavailable,
              minWidth: 88,
            }}
          >
            <div className="font-semibold">{c.name}</div>
            <div>{c.pro_name || "—"}</div>
            <div>
              {c.status} · {c.wait_min}m
            </div>
          </button>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2 text-xs text-[var(--muted)]">
        <span>Green available</span>
        <span>Red in service</span>
        <span>Amber break</span>
        <span>Blue reserved</span>
        <span>Grey off</span>
      </div>
    </div>
  );
}
