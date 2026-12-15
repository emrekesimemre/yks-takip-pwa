export type Plan = "free" | "pro";

export const FREE = { students: 3, scans: 6 } as const;

export type Usage = {
  plan: Plan;
  activeStudents: number;
  remainingStudents: number | null;
  aiScanCount: number;
  remainingScans: number | null;
  aiScanResetAt: string;
};

const cycleMs = 30 * 24 * 60 * 60 * 1000;

// Keep the original registration time as the anchor, even after inactivity.
export function nextScanReset(now = new Date(), previous?: Date | null) {
  if (!previous) return new Date(now.getTime() + cycleMs);
  const elapsed = now.getTime() - previous.getTime();
  return new Date(previous.getTime() + Math.max(0, Math.floor(elapsed / cycleMs) + 1) * cycleMs);
}

export function planUsage(
  plan: Plan,
  activeStudents: number,
  count: number,
  resetAt: Date | null,
  now = new Date(),
): Usage {
  const expired = !resetAt || resetAt <= now;
  const aiScanCount = expired ? 0 : count;
  return {
    plan,
    activeStudents,
    aiScanCount,
    remainingStudents: plan === "free" ? Math.max(0, FREE.students - activeStudents) : null,
    remainingScans: plan === "free" ? Math.max(0, FREE.scans - aiScanCount) : null,
    aiScanResetAt: (expired ? nextScanReset(now, resetAt) : resetAt).toISOString(),
  };
}
