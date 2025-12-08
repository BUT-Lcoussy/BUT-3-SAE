import { useState, useRef, useEffect } from "react";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  llmId?: number;
}

interface LLM {
  id: number;
  name: string;
  color: string;
}

const LLMS: LLM[] = [
  { id: 1, name: "Mistral:7b", color: "border-purple-500 bg-purple-600/20" },
  { id: 2, name: "llama2:7b", color: "border-green-500 bg-green-600/20" },
  { id: 3, name: "olmo2:7b", color: "border-blue-500 bg-blue-600/20" },
  { id: 4, name: "undefined", color: "border-amber-500 bg-amber-600/20" },
];

export function ChatTab() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [loadingLLMs, setLoadingLLMs] = useState<number[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Focus on input when component mounts
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!inputValue.trim()) return;

    // Add user message
    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: inputValue,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputValue("");
    setIsLoading(true);
    setLoadingLLMs([1, 2, 3, 4]);

    // Send to all 4 LLMs in parallel
    const promises = LLMS.map((llm) =>
      fetch("http://localhost:8000/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: inputValue,
          llm_id: llm.id,
        }),
      })
        .then((response) => {
          if (!response.ok) throw new Error(`LLM ${llm.id} failed`);
          return response.json();
        })
        .then((data) => ({
          llmId: llm.id,
          content: data.response,
          success: true,
        }))
        .catch((error) => ({
          llmId: llm.id,
          content: `Erreur avec ${llm.name}: ${error.message}`,
          success: false,
        }))
        .finally(() => {
          setLoadingLLMs((prev) => prev.filter((id) => id !== llm.id));
        })
    );

    try {
      const results = await Promise.all(promises);

      const assistantMessages = results.map((result) => ({
        id: (Date.now() + result.llmId).toString(),
        role: "assistant" as const,
        content: result.content,
        timestamp: new Date(),
        llmId: result.llmId,
      }));

      setMessages((prev) => [...prev, ...assistantMessages]);
    } catch (error) {
      console.error("Error:", error);
    } finally {
      setIsLoading(false);
      inputRef.current?.focus();
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Messages Container - 4 column grid */}
      <div className="flex-1 overflow-y-auto p-6">
        {messages.length === 0 ? (
          <div className="h-full flex items-center justify-center px-6">
            <div className="w-full max-w-6xl">
              <form onSubmit={handleSendMessage} className="flex flex-col items-center gap-4">
                <textarea
                  ref={inputRef}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && e.ctrlKey) {
                      handleSendMessage(e as any);
                    }
                  }}
                  placeholder="Posez votre question... (Ctrl+Entrée pour envoyer)"
                  className="w-full px-6 py-4 bg-slate-700 text-white placeholder-slate-400 rounded-lg border border-slate-600 focus:border-blue-500 focus:outline-none resize-none max-h-40 text-lg"
                  rows={4}
                  disabled={isLoading}
                />
                <button
                  type="submit"
                  disabled={isLoading || !inputValue.trim()}
                  className="px-12 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 text-lg"
                >
                  {isLoading ? "..." : "Envoyer"}
                </button>
              </form>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {messages
              .filter((m) => m.role === "user")
              .map((userMsg) => {
                const llmResponses = messages.filter(
                  (m) => m.role === "assistant" && m.timestamp > userMsg.timestamp
                );

                return (
                  <div key={userMsg.id} className="mb-6">
                    <div className="mb-4 p-4 bg-blue-600 text-white rounded-lg max-w-2xl">
                      <p className="font-semibold mb-2">Vous</p>
                      <p className="leading-relaxed whitespace-pre-wrap">{userMsg.content}</p>
                      <p className="text-xs mt-2 opacity-70">
                        {userMsg.timestamp.toLocaleTimeString("fr-FR", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>

                    {/* 4 column grid for LLM responses */}
                    <div className="grid grid-cols-4 gap-4">
                      {LLMS.map((llm) => {
                        const response = llmResponses.find(
                          (m) => m.llmId === llm.id
                        );
                        const isLoading = loadingLLMs.includes(llm.id);

                        return (
                          <div
                            key={llm.id}
                            className={`border-l-4 rounded-lg p-4 ${llm.color}`}
                          >
                            <p className="font-semibold text-white text-sm mb-2">
                              {llm.name}
                            </p>
                            {isLoading ? (
                              <div className="flex gap-1.5">
                                <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce"></div>
                                <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-100"></div>
                                <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-200"></div>
                              </div>
                            ) : response ? (
                              <>
                                <p className="text-xs leading-relaxed whitespace-pre-wrap text-slate-100">
                                  {response.content}
                                </p>
                                <p className="text-xs mt-2 opacity-60">
                                  {response.timestamp.toLocaleTimeString("fr-FR", {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </p>
                              </>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

            {loadingLLMs.length > 0 && (
              <div>
                <div className="mb-4 p-4 bg-blue-600 text-white rounded-lg max-w-2xl">
                  <p className="font-semibold mb-2">Vous</p>
                  <p className="leading-relaxed whitespace-pre-wrap">{inputValue}</p>
                </div>

                <div className="grid grid-cols-4 gap-4">
                  {LLMS.map((llm) => (
                    <div
                      key={llm.id}
                      className={`border-l-4 rounded-lg p-4 ${llm.color}`}
                    >
                      <p className="font-semibold text-white text-sm mb-2">{llm.name}</p>
                      <div className="flex gap-1.5">
                        <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce"></div>
                        <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-100"></div>
                        <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-200"></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input Area - only show when there are messages */}
      {messages.length > 0 && (
        <div className="border-t border-slate-700 bg-slate-800/50 backdrop-blur p-6">
          <form onSubmit={handleSendMessage} className="flex flex-col items-center gap-4 max-w-6xl mx-auto">
            <textarea
              ref={inputRef}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && e.ctrlKey) {
                  handleSendMessage(e as any);
                }
              }}
              placeholder="Posez votre question... (Ctrl+Entrée pour envoyer)"
              className="w-full px-6 py-4 bg-slate-700 text-white placeholder-slate-400 rounded-lg border border-slate-600 focus:border-blue-500 focus:outline-none resize-none max-h-40 text-lg"
              rows={4}
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={isLoading || !inputValue.trim()}
              className="px-12 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 text-lg"
            >
              {isLoading ? "..." : "Envoyer"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
