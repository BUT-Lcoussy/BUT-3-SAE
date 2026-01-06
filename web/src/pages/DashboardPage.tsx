export function DashboardPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Background glow */}
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(99,102,241,0.15),_transparent_60%)]" />

      <div className="relative max-w-7xl mx-auto px-6 py-10 space-y-10">

        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-medium tracking-wide text-slate-200">
            Synthèse des variantes
          </h1>

          <div className="flex items-center gap-2 text-sm">
            <span className="text-slate-400">Trier par</span>
            <select className="rounded-lg bg-slate-900/70 border border-indigo-500/40 px-3 py-2 text-slate-200 focus:outline-none">
              <option>Taux d’acceptation</option>
              <option>Date</option>
              <option>Nom</option>
            </select>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <StatCard label="Variantes créées" value={1} accent="violet" />
          <StatCard label="Anecdotes générées" value={0} accent="blue" />
          <StatCard label="J’aime" value={0} accent="green" />
          <StatCard label="Je n’aime pas" value={0} accent="red" />
          <StatCard label="Validées" value={0} accent="amber" />
        </div>

        {/* Tabs */}
        <div className="flex gap-8 border-b border-white/10 text-sm">
          <Tab label="Toutes (1)" active />
          <Tab label="J’aime (0)" />
          <Tab label="Je n’aime pas (0)" />
          <Tab label="Non évaluées (0)" />
        </div>

        {/* Variant card */}
        <div className="rounded-2xl bg-slate-900/60 backdrop-blur border border-white/10 shadow-xl">
          <div className="flex items-center justify-between p-5 border-b border-white/10">
            <div>
              <h2 className="font-medium text-indigo-400">
                Variante 1 – Grand public
              </h2>
              <p className="text-sm text-slate-400">
                Cible : Grand public adulte
              </p>
            </div>

            <button className="rounded-lg bg-indigo-500/10 text-indigo-300 px-4 py-2 text-sm hover:bg-indigo-500/20 transition">
              ✔ Valider
            </button>
          </div>

          <div className="p-8 text-center text-slate-400">
            <div className="flex flex-col items-center gap-3">
              <span className="text-3xl opacity-60">✦</span>
              <p>Aucune anecdote générée pour cette variante</p>
            </div>
          </div>

          <div className="border-t border-white/10 px-5 py-4 text-sm text-slate-400 hover:text-slate-200 cursor-pointer transition">
            ▾ Voir les détails du prompt
          </div>
        </div>

      </div>
    </div>
  );
}

/* ---------- Sub components ---------- */

function StatCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent: "violet" | "blue" | "green" | "red" | "amber";
}) {
  const accents: Record<typeof accent, string> = {
    violet: "text-violet-400",
    blue: "text-blue-400",
    green: "text-emerald-400",
    red: "text-red-400",
    amber: "text-amber-400",
  };

  return (
    <div className="rounded-2xl bg-slate-900/60 backdrop-blur border border-white/10 p-4 text-center">
      <div className={`text-3xl font-semibold ${accents[accent]}`}>
        {value}
      </div>
      <div className="mt-1 text-sm text-slate-400">
        {label}
      </div>
    </div>
  );
}

function Tab({ label, active = false }: { label: string; active?: boolean }) {
  return (
    <button
      className={`pb-3 transition ${
        active
          ? "border-b-2 border-indigo-500 text-indigo-400"
          : "text-slate-400 hover:text-slate-200"
      }`}
    >
      {label}
    </button>
  );
}

export default DashboardPage;
