export interface BoundingRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SelectedElement {
  selector: string;
  tagName: string;
  id?: string;
  className?: string;
  outerHTMLSnippet: string;
  text: string;
  boundingRect: BoundingRect;
  computedStyles: Record<string, string>;
  ancestorPath: string[];
}

export interface ConsoleLog {
  type: "log" | "warn" | "error" | "info" | "debug";
  message: string;
  timestamp: number;
  stack?: string;
}

export interface NetworkRequest {
  url: string;
  method: string;
  status?: number;
  duration?: number;
  type: string;
  failed: boolean;
}

export interface BrowserContext {
  sessionId: string;
  url: string;
  title: string;
  viewport: { width: number; height: number };
  userAgent: string;
  selectedElement?: SelectedElement;
  reviewText?: string;
  consoleLogs: ConsoleLog[];
  errors: ConsoleLog[];
  networkSummary?: NetworkRequest[];
  screenshot?: string;
  agentWorking: boolean;
  timestamp: number;
}

export interface Session {
  sessionId: string;
  context: BrowserContext;
  wsConnection?: WebSocket;
  claudeSessionBound: boolean;
  stopRequested: boolean;
  pendingReviews: Array<{ element: SelectedElement; reviewText: string; timestamp: number }>;
}

export interface ExtensionMessage {
  type: "selection:submit" | "session:connect" | "agent:stop" | "context:update" | "logs:update";
  sessionId: string;
  payload?: unknown;
}

export interface MCPToExtensionMessage {
  type: "agent:working" | "changes:applied" | "session:bound" | "session:error";
  payload?: unknown;
}
