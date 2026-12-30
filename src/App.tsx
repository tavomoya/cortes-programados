import { useCallback, useEffect, useMemo, useState } from "react";
import { loadSchedule, type Outage, type Source } from "./api";
import { dayLabel, dayOf, daysFrom, fold, formatStamp, formatTime, isOnDay, matches, phase, sortByMatch } from "./schedule";

const SAVED_KEY = "mis-sectores";

function readSaved(): string[] {
  try {
    const value = JSON.parse(localStorage.getItem(SAVED_KEY) ?? "[]");
    return Array.isArray(value) ? value.filter((v) => typeof v === "string") : [];
  } catch {
    return [];
  }
}

type Data = { outages: Outage[]; sources: Source[] };

export function App() {
  const [now, setNow] = useState(() => new Date());
  const today = dayOf(now);
  const days = useMemo(() => daysFrom(new Date(`${today}T12:00:00Z`), 7), [today]);
  const [picked, setPicked] = useState(today);
  const day = days.includes(picked) ? picked : today;
  const [query, setQuery] = useState("");
  const [company, setCompany] = useState("");
  const [saved, setSaved] = useState(readSaved);
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await loadSchedule(days[0], days[6]));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [days]);

  useEffect(() => {
    void load();
    const onShow = () => document.visibilityState === "visible" && void load();
    document.addEventListener("visibilitychange", onShow);
    return () => document.removeEventListener("visibilitychange", onShow);
  }, [load]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const updateSaved = (next: string[]) => {
    setSaved(next);
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(next));
    } catch {
      // Private browsing: the list still works until the page closes.
    }
  };

  const term = query.trim();
  const canSave = term.length > 2 && !saved.some((s) => fold(s) === fold(term));
  const found = (data?.outages ?? []).filter((o) => (!company || o.company === company) && (!term || matches(o, term)));
  const onDay = found.filter((o) => isOnDay(o, day));
  const visible = [...onDay.filter((o) => phase(o, now) !== "past"), ...onDay.filter((o) => phase(o, now) === "past")];
  const companies = [...new Set(data?.outages.map((o) => o.company))].sort();

  return (
    <>
      <header>
        <h1>Cortes Programados</h1>
        <p>Interrupciones anunciadas en la República Dominicana</p>
      </header>
      <main>
        <form className="search" role="search" onSubmit={(e) => e.preventDefault()}>
          <input
            type="search" value={query} onChange={(e) => setQuery(e.target.value)}
            aria-label="Buscar" placeholder="Sector, provincia o circuito"
          />
          {canSave && <button type="button" onClick={() => { updateSaved([...saved, term]); setQuery(""); }}>Guardar</button>}
        </form>

        {saved.length > 0 && data && (
          <section className="saved" aria-labelledby="saved-title">
            <h2 id="saved-title">Mis sectores</h2>
            <ul>
              {saved.map((s) => {
                const next = data.outages.find((o) => matches(o, s) && phase(o, now) !== "past");
                return (
                  <li key={s} className={next ? "hit" : ""}>
                    <button type="button" className="open" onClick={() => {
                      setQuery(s);
                      setCompany("");
                      if (next) setPicked(days.find((d) => isOnDay(next, d)) ?? today);
                    }}>
                      <strong>{s}</strong>
                      <span>{next ? describeNext(next, now, today) : "Sin cortes anunciados en 7 días"}</span>
                    </button>
                    <button type="button" className="remove" aria-label={`Quitar ${s}`} onClick={() => updateSaved(saved.filter((x) => x !== s))}>×</button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <nav className="days" aria-label="Día">
          {days.map((d) => {
            const label = dayLabel(d, today);
            const count = found.filter((o) => isOnDay(o, d)).length;
            return (
              <button key={d} type="button" aria-pressed={d === day} aria-label={`${label.full}, ${count} cortes`} onClick={() => setPicked(d)}>
                <span>{label.name}</span><b>{label.number}</b><small>{data ? count : "·"}</small>
              </button>
            );
          })}
        </nav>

        {companies.length > 1 && (
          <div className="chips" role="group" aria-label="Distribuidora">
            {["", ...companies].map((c) => (
              <button key={c} type="button" aria-pressed={c === company} onClick={() => setCompany(c)}>{c || "Todas"}</button>
            ))}
          </div>
        )}

        {failed && (
          <p className="notice" role="alert">
            No pudimos cargar los cortes. <button type="button" onClick={() => void load()}>Reintentar</button>
          </p>
        )}
        {!data && !failed && <p className="empty" role="status">Cargando…</p>}
        {data && visible.length === 0 && (
          <p className="empty">{term || company ? "Ningún corte anunciado coincide con tu búsqueda este día." : "Las distribuidoras no han anunciado cortes para este día."}</p>
        )}
        <ul className="outages">
          {visible.map((o) => <OutageCard key={o.id} outage={o} now={now} query={term} />)}
        </ul>
        {data && <Sources sources={data.sources} />}
      </main>
    </>
  );
}

function describeNext(o: Outage, now: Date, today: string) {
  if (phase(o, now) === "now") return `En curso, hasta las ${formatTime(o.end)}`;
  const start = dayOf(new Date(o.start));
  return `${start === today ? "Hoy" : dayLabel(start, today).full}, ${formatTime(o.start)} a ${formatTime(o.end)}`;
}

const SHORT_LIST = 8;

function OutageCard({ outage: o, now, query }: { outage: Outage; now: Date; query: string }) {
  const [open, setOpen] = useState(false);
  const state = phase(o, now);
  const sectors = sortByMatch(o.sectors, query);
  const place = o.municipality && fold(o.municipality) !== fold(o.province) ? `${o.municipality}, ${o.province}` : o.province;
  return (
    <li className={state}>
      <p className="time">
        {formatTime(o.start)} – {formatTime(o.end)}
        {state === "now" && <mark>En curso</mark>}
        {state === "past" && <span> · Terminado</span>}
      </p>
      <h3>{place}</h3>
      <p>{(open ? sectors : sectors.slice(0, SHORT_LIST)).join(", ")}</p>
      {sectors.length > SHORT_LIST && (
        <button type="button" className="more" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? "Ver menos" : `Ver ${sectors.length - SHORT_LIST} sectores más`}
        </button>
      )}
      <p className="meta">
        {[o.company, o.circuit && `Circuito ${o.circuit}`, o.reason].filter(Boolean).join(" · ")}
        {" · "}<a href={o.sourceUrl} target="_blank" rel="noreferrer">Ver anuncio</a>
      </p>
    </li>
  );
}

function Sources({ sources }: { sources: Source[] }) {
  return (
    <footer>
      <h2>Fuentes</h2>
      <ul>
        {sources.map((s) => (
          <li key={s.company}>
            <strong>{s.company}</strong>{" "}
            {s.lastSuccess ? `actualizado ${formatStamp(s.lastSuccess)}` : "sin datos todavía"}
            {!s.ok && s.lastSuccess && " (la última consulta falló)"}
          </li>
        ))}
      </ul>
      <p>Solo incluye cortes anunciados por las distribuidoras. Las averías no aparecen aquí.</p>
    </footer>
  );
}
