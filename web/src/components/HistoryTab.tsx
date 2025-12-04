import { useState, useEffect } from "react";

interface Session {
  id: string;
  title: string;
  createdAt: Date;
  messageCount: number;
  preview: string;
}

export function HistoryTab() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedSession, setSelectedSession] = useState<Session | null>(null);

  useEffect(() => {
    fetchSessions();
  }, []);

  const fetchSessions = async () => {
    setIsLoading(true);
    try {
      // Appel à votre API backend pour récupérer les sessions
      const response = await fetch("http://localhost:8000/api/sessions");
      if (!response.ok) {
        throw new Error("Failed to fetch sessions");
      }
      const data = await response.json();
      setSessions(data.sessions || []);
    } catch (error) {
      console.error("Error fetching sessions:", error);
      // Pour la démo, afficher des sessions fictives
      setSessions([
        {
          id: "1",
          title: "Discussion sur React",
          createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
          messageCount: 15,
          preview: "Comment créer un composant réutilisable en React...",
        },
        {
          id: "2",
          title: "Aide CSS Tailwind",
          createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
          messageCount: 8,
          preview: "Comment faire un responsive design avec Tailwind...",
        },
        {
          id: "3",
          title: "TypeScript Basics",
          createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000),
          messageCount: 12,
          preview: "Quelle est la différence entre type et interface...",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (date: Date) => {
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);

    if (diffInHours < 24) {
      return date.toLocaleTimeString("fr-FR", {
        hour: "2-digit",
        minute: "2-digit",
      });
    } else if (diffInHours < 48) {
      return "Hier";
    } else {
      return date.toLocaleDateString("fr-FR");
    }
  };

  const deleteSession = async (sessionId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await fetch(`http://localhost:8000/api/sessions/${sessionId}`, {
        method: "DELETE",
      });
      setSessions(sessions.filter((s) => s.id !== sessionId));
      if (selectedSession?.id === sessionId) {
        setSelectedSession(null);
      }
    } catch (error) {
      console.error("Error deleting session:", error);
    }
  };

  return (
    <div className="flex h-full gap-6 p-6">
      {/* Sessions List */}
      <div className="w-80 flex flex-col">
        <h2 className="text-lg font-semibold text-white mb-4">Sessions</h2>

        {isLoading ? (
          <div className="flex justify-center items-center h-40">
            <p className="text-slate-400">Chargement des sessions...</p>
          </div>
        ) : sessions.length === 0 ? (
          <div className="text-center text-slate-400 py-8">
            <p>Aucune session trouvée</p>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto space-y-2 pr-2">
            {sessions.map((session) => (
              <button
                key={session.id}
                onClick={() => setSelectedSession(session)}
                className={`w-full text-left p-4 rounded-lg transition-all duration-200 ${
                  selectedSession?.id === session.id
                    ? "bg-blue-600 text-white"
                    : "bg-slate-700 text-slate-100 hover:bg-slate-600"
                }`}
              >
                <div className="flex justify-between items-start gap-2">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium truncate">{session.title}</h3>
                    <p className="text-xs opacity-75 mt-1 line-clamp-2">
                      {session.preview}
                    </p>
                    <p className="text-xs opacity-60 mt-2">
                      {session.messageCount} messages • {formatDate(session.createdAt)}
                    </p>
                  </div>
                  <button
                    onClick={(e) => deleteSession(session.id, e)}
                    className="text-xs opacity-60 hover:opacity-100 hover:text-red-400 transition-colors"
                    title="Supprimer la session"
                  >
                    ✕
                  </button>
                </div>
              </button>
            ))}
          </div>
        )}

        <button
          onClick={fetchSessions}
          className="mt-4 w-full px-4 py-2 bg-slate-700 text-slate-300 rounded-lg hover:bg-slate-600 transition-colors text-sm font-medium"
        >
          ↻ Actualiser
        </button>
      </div>

      {/* Session Details */}
      <div className="flex-1 bg-slate-700/30 rounded-lg p-6 border border-slate-700">
        {selectedSession ? (
          <div className="h-full flex flex-col">
            <div className="mb-6 pb-6 border-b border-slate-600">
              <h3 className="text-2xl font-bold text-white mb-2">
                {selectedSession.title}
              </h3>
              <p className="text-slate-400 text-sm">
                {formatDate(selectedSession.createdAt)} • {selectedSession.messageCount} messages
              </p>
            </div>

            <div className="flex-1 overflow-y-auto">
              <p className="text-slate-300 leading-relaxed">
                {selectedSession.preview}
              </p>
              <div className="mt-6 p-4 bg-slate-700 rounded-lg border border-slate-600">
                <p className="text-slate-300 text-sm">
                  <strong>Note:</strong> Les détails complets de la session seraient chargés depuis la base de données.
                </p>
              </div>
            </div>

            <div className="flex gap-3 mt-6 pt-6 border-t border-slate-600">
              <button className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium">
                Charger cette session
              </button>
              <button
                onClick={() => deleteSession(selectedSession.id, { stopPropagation: () => {} } as any)}
                className="px-4 py-2 bg-red-600/20 text-red-400 rounded-lg hover:bg-red-600/30 transition-colors font-medium"
              >
                Supprimer
              </button>
            </div>
          </div>
        ) : (
          <div className="h-full flex items-center justify-center">
            <p className="text-slate-400 text-center">
              Sélectionnez une session pour voir les détails
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
