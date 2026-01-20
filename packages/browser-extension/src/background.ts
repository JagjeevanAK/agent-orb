interface ConsoleLog {
  type: string;
  message: string;
  timestamp: number;
  stack?: string;
}

interface TabState {
  sessionId: string;
  isSelectionMode: boolean;
  logs: ConsoleLog[];
}

const WS_URL = "ws://localhost:9876";
const MAX_LOGS = 100;
const RECONNECT_DELAY = 3000;

let ws: WebSocket | null = null;
let reconnectTimeout: ReturnType<typeof setTimeout> | null = null;
const tabStates = new Map<number, TabState>();

function connectWebSocket(): void {
  if (ws?.readyState === WebSocket.OPEN) return;
  
  try {
    ws = new WebSocket(WS_URL);
    
    ws.onopen = () => {
      console.log("[AgentOrb] WebSocket connected");
      broadcastConnectionState(true);
      
      for (const [tabId, state] of tabStates.entries()) {
        sendToServer({
          type: "session:connect",
          sessionId: state.sessionId,
        });
        
        getTabInfo(tabId).then((info) => {
          if (info) {
            sendToServer({
              type: "context:update",
              sessionId: state.sessionId,
              payload: info,
            });
          }
        });
      }
    };
    
    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        handleServerMessage(message);
      } catch (err) {
        console.error("[AgentOrb] Failed to parse message:", err);
      }
    };
    
    ws.onclose = () => {
      console.log("[AgentOrb] WebSocket disconnected");
      ws = null;
      broadcastConnectionState(false);
      scheduleReconnect();
    };
    
    ws.onerror = (err) => {
      console.error("[AgentOrb] WebSocket error:", err);
    };
  } catch (err) {
    console.error("[AgentOrb] Failed to connect:", err);
    scheduleReconnect();
  }
}

function scheduleReconnect(): void {
  if (reconnectTimeout) return;
  reconnectTimeout = setTimeout(() => {
    reconnectTimeout = null;
    connectWebSocket();
  }, RECONNECT_DELAY);
}

function sendToServer(message: unknown): void {
  if (ws?.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(message));
  }
}

function handleServerMessage(message: { type: string; payload?: unknown }): void {
  switch (message.type) {
    case "agent:working": {
      const { working } = message.payload as { working: boolean };
      broadcastToAllTabs({ type: "SET_AGENT_WORKING", working });
      break;
    }
    
    case "changes:applied": {
      const { summary } = message.payload as { summary: string };
      broadcastToAllTabs({ type: "SHOW_TOAST", message: `Changes applied: ${summary}` });
      break;
    }
    
    case "session:bound": {
      console.log("[AgentOrb] Session bound");
      break;
    }
  }
}

async function getTabInfo(tabId: number): Promise<{
  url: string;
  title: string;
  viewport: { width: number; height: number };
  userAgent: string;
} | null> {
  try {
    const [result] = await chrome.scripting.executeScript({
      target: { tabId },
      func: () => ({
        url: window.location.href,
        title: document.title,
        viewport: { width: window.innerWidth, height: window.innerHeight },
        userAgent: navigator.userAgent,
      }),
    });
    return result?.result ?? null;
  } catch {
    return null;
  }
}

function broadcastConnectionState(connected: boolean): void {
  broadcastToAllTabs({ type: "SET_CONNECTION_STATE", connected });
}

function broadcastToAllTabs(message: unknown): void {
  chrome.tabs.query({}, (tabs) => {
    for (const tab of tabs) {
      if (tab.id) {
        chrome.tabs.sendMessage(tab.id, message).catch(() => {});
      }
    }
  });
}

function getOrCreateTabState(tabId: number, sessionId?: string): TabState {
  let state = tabStates.get(tabId);
  if (!state) {
    state = {
      sessionId: sessionId ?? crypto.randomUUID().slice(0, 8),
      isSelectionMode: false,
      logs: [],
    };
    tabStates.set(tabId, state);
  }
  return state;
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const tabId = sender.tab?.id;
  
  switch (message.type) {
    case "CONTENT_READY": {
      if (!tabId) break;
      const state = getOrCreateTabState(tabId, message.payload?.sessionId);
      
      sendToServer({
        type: "session:connect",
        sessionId: state.sessionId,
      });
      
      sendToServer({
        type: "context:update",
        sessionId: state.sessionId,
        payload: {
          url: message.payload?.url,
          title: message.payload?.title,
          viewport: { width: 0, height: 0 },
          userAgent: "",
        },
      });
      
      chrome.tabs.sendMessage(tabId, {
        type: "SET_SESSION_ID",
        sessionId: state.sessionId,
      }).catch(() => {});
      
      chrome.tabs.sendMessage(tabId, {
        type: "SET_CONNECTION_STATE",
        connected: ws?.readyState === WebSocket.OPEN,
      }).catch(() => {});
      
      sendResponse({ sessionId: state.sessionId });
      break;
    }
    
    case "CONSOLE_LOG": {
      if (!tabId) break;
      const state = getOrCreateTabState(tabId);
      state.logs.push(message.payload);
      
      if (state.logs.length > MAX_LOGS) {
        state.logs.shift();
      }
      
      sendToServer({
        type: "logs:update",
        sessionId: state.sessionId,
        payload: [message.payload],
      });
      break;
    }
    
    case "SUBMIT_REVIEW": {
      if (!tabId) break;
      const state = getOrCreateTabState(tabId);
      
      sendToServer({
        type: "selection:submit",
        sessionId: state.sessionId,
        payload: message.payload,
      });
      break;
    }
    
    case "STOP_AGENT": {
      if (!tabId) break;
      const state = getOrCreateTabState(tabId);
      
      sendToServer({
        type: "agent:stop",
        sessionId: state.sessionId,
      });
      break;
    }
    
    case "SELECTION_MODE_OFF": {
      if (!tabId) break;
      const state = getOrCreateTabState(tabId);
      state.isSelectionMode = false;
      break;
    }
    
    case "GET_TAB_STATE": {
      if (!tabId) {
        sendResponse({ error: "No tab ID" });
        break;
      }
      const state = tabStates.get(tabId);
      sendResponse({
        sessionId: state?.sessionId ?? null,
        isSelectionMode: state?.isSelectionMode ?? false,
        isConnected: ws?.readyState === WebSocket.OPEN,
      });
      break;
    }
    
    case "TOGGLE_SELECTION": {
      if (!tabId) break;
      const state = getOrCreateTabState(tabId);
      state.isSelectionMode = !state.isSelectionMode;
      
      chrome.tabs.sendMessage(tabId, {
        type: "TOGGLE_SELECTION_MODE",
        enabled: state.isSelectionMode,
      }).catch(() => {});
      
      sendResponse({ isSelectionMode: state.isSelectionMode });
      break;
    }
    
    case "CAPTURE_SCREENSHOT": {
      chrome.tabs.captureVisibleTab({ format: "png" }, (dataUrl) => {
        if (!tabId) return;
        const state = tabStates.get(tabId);
        if (state) {
          sendToServer({
            type: "context:update",
            sessionId: state.sessionId,
            payload: { screenshot: dataUrl },
          });
        }
        sendResponse({ success: true, screenshot: dataUrl });
      });
      return true;
    }
  }
  
  return true;
});

chrome.tabs.onRemoved.addListener((tabId) => {
  tabStates.delete(tabId);
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === "complete" && tab.url) {
    const state = tabStates.get(tabId);
    if (state) {
      sendToServer({
        type: "context:update",
        sessionId: state.sessionId,
        payload: {
          url: tab.url,
          title: tab.title ?? "",
        },
      });
    }
  }
});

connectWebSocket();
