import { useState } from "react";
import { ChatTab } from "./components/ChatTab";
import { HistoryTab } from "./components/HistoryTab";
import "./index.css";

export function App() {
  const [activeTab, setActiveTab] = useState<"chat" | "history">("chat");

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <div className="w-screen h-screen flex flex-col">
        {/* Header */}
        <div className="border-b border-slate-700 bg-slate-800/50 backdrop-blur">
          <div className="px-8 py-4">
            <h1 className="text-2xl font-bold text-white mb-4">Chat avec LLM</h1>
            
            {/* Tabs */}
            <div className="flex gap-2">
              <button
                onClick={() => setActiveTab("chat")}
                className={`px-6 py-2 rounded-lg font-medium transition-all duration-200 ${
                  activeTab === "chat"
                    ? "bg-blue-600 text-white shadow-lg shadow-blue-600/50"
                    : "bg-slate-700 text-slate-300 hover:bg-slate-600"
                }`}
              >
                💬 Chat
              </button>
              <button
                onClick={() => setActiveTab("history")}
                className={`px-6 py-2 rounded-lg font-medium transition-all duration-200 ${
                  activeTab === "history"
                    ? "bg-blue-600 text-white shadow-lg shadow-blue-600/50"
                    : "bg-slate-700 text-slate-300 hover:bg-slate-600"
                }`}
              >
                📚 Historique
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden">
          {activeTab === "chat" && <ChatTab />}
          {activeTab === "history" && <HistoryTab />}
        </div>
      </div>
    </div>
  );
}

export default App;
