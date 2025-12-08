import { useState, useRef, useEffect } from "react";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  llmId?: number;
  responseTimeMs?: number;
}

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  llmId?: number;
  responseTimeMs?: number;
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
  // Track loading LLMs per user message id so prior responses aren't hidden
  const [loadingByMessage, setLoadingByMessage] = useState<Record<string, number[]>>({});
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

  const handleSendMessage = async (e: any) => {
    e.preventDefault();

    if (!inputValue.trim()) return;

    // Add user message
    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: inputValue,
      timestamp: new Date(),
    };

    setMessages((prev: Message[]) => [...prev, userMessage]);
    setInputValue("");
    setIsLoading(true);
    setLoadingByMessage((prev) => ({ ...prev, [userMessage.id]: LLMS.map((l) => l.id) }));

    // Send to all 4 LLMs in parallel and append results as they arrive
    const promises = LLMS.map((llm) => {
      const start = Date.now();

      return fetch("http://localhost:8000/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: userMessage.content,
          llm_id: llm.id,
        }),
      })
        .then(async (response) => {
          if (!response.ok) throw new Error(`LLM ${llm.id} failed`);
          const data = await response.json();
          const responseTime = Date.now() - start;

          const assistantMessage: Message = {
            id: (Date.now() + llm.id).toString(),
            role: "assistant",
            content: data.response,
            timestamp: new Date(),
            llmId: llm.id,
            responseTimeMs: responseTime,
          };

          setMessages((prev: Message[]) => [...prev, assistantMessage]);

          return { llmId: llm.id, success: true, responseTimeMs: responseTime };
        })
        .catch((error) => {
          const responseTime = Date.now() - start;
          const assistantMessage: Message = {
            id: (Date.now() + llm.id).toString(),
            role: "assistant",
            content: `Erreur avec ${llm.name}: ${error.message}`,
            timestamp: new Date(),
            llmId: llm.id,
            responseTimeMs: responseTime,
          };

          setMessages((prev: Message[]) => [...prev, assistantMessage]);

          return { llmId: llm.id, success: false, responseTimeMs: responseTime };
        })
        .finally(() => {
          setLoadingByMessage((prev: Record<string, number[]>) => {
            const copy: Record<string, number[]> = { ...prev };
            const arr = copy[userMessage.id] ?? [];
            const filtered = arr.filter((id) => id !== llm.id);
            if (filtered.length > 0) {
              copy[userMessage.id] = filtered;
            } else {
              delete copy[userMessage.id];
            }
            return copy;
          });
        });
    });

    try {
      await Promise.all(promises);
    } catch (error) {
      console.error("Error during LLM requests:", error);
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
                  onChange={(e: any) => setInputValue(e.target.value)}
                  onKeyDown={(e: any) => {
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
              .filter((m: Message) => m.role === "user")
              .map((userMsg: Message) => {
                const llmResponses = messages.filter(
                  (m: Message) => m.role === "assistant" && m.timestamp > userMsg.timestamp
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
                        const response = llmResponses.find((m) => m.llmId === llm.id);
                        const isLoading = !!loadingByMessage[userMsg.id]?.includes(llm.id);

                        return (
                          <div key={llm.id} className={`border-l-4 rounded-lg p-4 ${llm.color}`}>
                            <p className="font-semibold text-white text-sm mb-2">{llm.name}</p>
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
                                  {response.responseTimeMs ? `${(response.responseTimeMs / 1000).toFixed(1)}s · ` : ""}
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
              onChange={(e: any) => setInputValue(e.target.value)}
              onKeyDown={(e: any) => {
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
