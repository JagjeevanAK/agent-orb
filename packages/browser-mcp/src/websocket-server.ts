import { WebSocketServer, type WebSocket } from "ws";
import { sessionStore } from "./session-store.ts";
import type { ExtensionMessage, SelectedElement, ConsoleLog, BrowserContext } from "./types.ts";

const WS_PORT = parseInt(process.env.WEBSOCKET_PORT ?? "9876", 10);

let wss: WebSocketServer | null = null;

export function startWebSocketServer(): WebSocketServer {
  if (wss) return wss;

  wss = new WebSocketServer({ port: WS_PORT });
  console.error(`[MCP] WebSocket server listening on ws://localhost:${WS_PORT}`);

  wss.on("connection", (ws: WebSocket) => {
    let currentSessionId: string | null = null;

    ws.on("message", (data: Buffer) => {
      try {
        const message = JSON.parse(data.toString()) as ExtensionMessage;
        handleMessage(ws, message, (sessionId) => {
          currentSessionId = sessionId;
        });
      } catch (err) {
        console.error("[MCP] Failed to parse WebSocket message:", err);
      }
    });

    ws.on("close", () => {
      if (currentSessionId) {
        console.error(`[MCP] Session ${currentSessionId} disconnected`);
        sessionStore.removeWebSocket(currentSessionId);
      }
    });

    ws.on("error", (err) => {
      console.error("[MCP] WebSocket error:", err);
    });
  });

  return wss;
}

function handleMessage(
  ws: WebSocket,
  message: ExtensionMessage,
  setSessionId: (id: string) => void
): void {
  const { type, sessionId, payload } = message;

  switch (type) {
    case "session:connect": {
      setSessionId(sessionId);
      sessionStore.setWebSocket(sessionId, ws as unknown as globalThis.WebSocket);
      console.error(`[MCP] Session ${sessionId} connected`);
      
      ws.send(JSON.stringify({ 
        type: "session:bound", 
        payload: { sessionId } 
      }));
      break;
    }

    case "context:update": {
      const ctx = payload as Partial<BrowserContext>;
      sessionStore.updateContext(sessionId, ctx);
      break;
    }

    case "logs:update": {
      const logs = payload as ConsoleLog[];
      sessionStore.addConsoleLogs(sessionId, logs);
      break;
    }

    case "selection:submit": {
      const { element, reviewText } = payload as { element: SelectedElement; reviewText: string };
      sessionStore.submitSelection(sessionId, element, reviewText);
      console.error(`[MCP] Session ${sessionId} submitted review: "${reviewText.slice(0, 50)}..."`);
      break;
    }

    case "agent:stop": {
      sessionStore.requestStop(sessionId);
      console.error(`[MCP] Session ${sessionId} requested stop`);
      break;
    }

    default:
      console.error(`[MCP] Unknown message type: ${type}`);
  }
}

export function stopWebSocketServer(): void {
  if (wss) {
    wss.close();
    wss = null;
  }
}
