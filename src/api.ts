export type Outage = {
  id: string;
  company: string;
  province: string;
  municipality?: string;
  circuit?: string;
  sectors: string[];
  reason?: string;
  start: string;
  end: string;
  sourceUrl: string;
};

export type Source = {
  company: string;
  lastAttempt: string;
  lastSuccess: string | null;
  ok: boolean;
};

const base = import.meta.env.VITE_API_URL ?? "";

async function get<T>(path: string): Promise<T> {
  const res = await fetch(base + path);
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json();
}

export async function loadSchedule(from: string, to: string) {
  const [schedule, status] = await Promise.all([
    get<{ outages: Outage[] }>(`/v1/outages?from=${from}&to=${to}`),
    get<{ sources: Source[] }>("/v1/sources"),
  ]);
  return { outages: schedule.outages, sources: status.sources };
}
