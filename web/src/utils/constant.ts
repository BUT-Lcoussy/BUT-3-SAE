// src/utils/api.constants.ts

export const getApiUrls = (backendUrl: string) => {
  const API_BASE = `${backendUrl}/api`;
  const PROXY_API_BASE = `${API_BASE}/llmchat`;

  return {
    API_BASE,
    PROXY_API_BASE,
    GETMODELS_PROXY_API_BASE: `${PROXY_API_BASE}/getmodels`,
    CHAT_PROXY_API_BASE: `${API_BASE}/chat`,
  };
};