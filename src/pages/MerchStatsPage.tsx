import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "../components/PageHeader";
import { useAuth } from "../hooks/useAuth";
import { supabase } from "../lib/supabase";

type Stats = { visitors_today: number; visitors_total: number; buyers: number; orders: number };

// Statistiche del link pubblico del merchandising: visibili solo al Team Leader.
export function MerchStatsPage() {
  const { access } = useAuth();
  const stats = useQuery({
    queryKey: ["merch-link-stats"],
    enabled: access?.isTeamLeader === true,
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("merch_link_stats");
      if (error) throw error;
      return ((Array.isArray(data) ? data[0] : data) ?? null) as Stats | null;
    },
  });

  if (!access?.isTeamLeader) {
    return <section className="panel"><PageHeader title="Statistiche merch" description="Pagina riservata al Team Leader." /></section>;
  }
  const data = stats.data;
  const conversion = data && data.visitors_total > 0 ? Math.round((data.buyers / data.visitors_total) * 100) : 0;
  const cards: [string, string | number][] = data
    ? [["Visitatori oggi", data.visitors_today], ["Visitatori totali", data.visitors_total], ["Persone che hanno ordinato", data.buyers], ["Ordini", data.orders], ["Ordinanti su visitatori", `${conversion}%`]]
    : [];
  return (
    <>
      <PageHeader title="Statistiche merch" description="Link pubblico /merchandising/ordine: visite anonime (un browser conta una volta al giorno) e persone che hanno ordinato." />
      {stats.isLoading && <p role="status">Caricamento…</p>}
      {stats.isError && <p role="alert">Statistiche non disponibili.</p>}
      <div className="stat-grid">
        {cards.map(([label, value]) => (
          <article key={label} className="panel">
            <small>{label}</small>
            <strong style={{ fontSize: "2rem", display: "block" }}>{value}</strong>
          </article>
        ))}
      </div>
    </>
  );
}
