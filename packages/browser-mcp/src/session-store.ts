import type { Session, BrowserContext, SelectedElement, ConsoleLog, ExtensionMessage, MCPToExtensionMessage } from "./types.ts";

const MAX_LOGS = 100;
const MAX_PENDING_REVIEWS = 10;

class SessionStore {
  private sessions = new Map<string, Session>();

  createSession(sessionId: string): Session {
    const session: Session = {
      sessionId,
      context: this.createEmptyContext(sessionId),
      claudeSessionBound: false,
      stopRequested: false,
      pendingReviews: [],
    };
    this.sessions.set(sessionId, session);
    return session;
  }

  getSession(sessionId: string): Session | undefined {
    return this.sessions.get(sessionId);
  }

  getOrCreateSession(sessionId: string): Session {
    return this.sessions.get(sessionId) ?? this.createSession(sessionId);
  }

  listSessions(): Array<{ sessionId: string; url: string; bound: boolean; hasReview: boolean }> {
    return Array.from(this.sessions.values()).map((s) => ({
      sessionId: s.sessionId,
      url: s.context.url,
      bound: s.claudeSessionBound,
      hasReview: s.pendingReviews.length > 0 || !!s.context.selectedElement,
    }));
  }

  deleteSession(sessionId: string): boolean {
    const session = this.sessions.get(sessionId);
    if (session?.wsConnection) {
      try {
        session.wsConnection.close();
      } catch {}
    }
    return this.sessions.delete(sessionId);
  }

  setWebSocket(sessionId: string, ws: WebSocket): void {
    const session = this.getOrCreateSession(sessionId);
    session.wsConnection = ws;
  }

  removeWebSocket(sessionId: string): void {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.wsConnection = undefined;
    }
  }

  bindClaudeSession(sessionId: string): boolean {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.claudeSessionBound = true;
      this.sendToExtension(sessionId, { type: "session:bound" });
      return true;
    }
    return false;
  }

  unbindClaudeSession(sessionId: string): void {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.claudeSessionBound = false;
    }
  }

  updateContext(sessionId: string, partial: Partial<BrowserContext>): void {
    const session = this.getOrCreateSession(sessionId);
    session.context = { ...session.context, ...partial, timestamp: Date.now() };
  }

  addConsoleLogs(sessionId: string, logs: ConsoleLog[]): void {
    const session = this.getOrCreateSession(sessionId);
    const isError = (log: ConsoleLog) => log.type === "error";
    
    for (const log of logs) {
      if (isError(log)) {
        session.context.errors.push(log);
        if (session.context.errors.length > MAX_LOGS) {
          session.context.errors.shift();
        }
      } else {
        session.context.consoleLogs.push(log);
        if (session.context.consoleLogs.length > MAX_LOGS) {
          session.context.consoleLogs.shift();
        }
      }
    }
  }

  submitSelection(sessionId: string, element: SelectedElement, reviewText: string): void {
    const session = this.getOrCreateSession(sessionId);
    session.context.selectedElement = element;
    session.context.reviewText = reviewText;
    session.pendingReviews.push({ element, reviewText, timestamp: Date.now() });
    
    if (session.pendingReviews.length > MAX_PENDING_REVIEWS) {
      session.pendingReviews.shift();
    }
  }

  getNextReview(sessionId: string): { element: SelectedElement; reviewText: string } | undefined {
    const session = this.sessions.get(sessionId);
    return session?.pendingReviews.shift();
  }

  setAgentWorking(sessionId: string, working: boolean): void {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.context.agentWorking = working;
      session.stopRequested = false;
      this.sendToExtension(sessionId, { type: "agent:working", payload: { working } });
    }
  }

  requestStop(sessionId: string): void {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.stopRequested = true;
    }
  }

  isStopRequested(sessionId: string): boolean {
    return this.sessions.get(sessionId)?.stopRequested ?? false;
  }

  notifyChangesApplied(sessionId: string, summary: string): void {
    this.sendToExtension(sessionId, { type: "changes:applied", payload: { summary } });
  }

  clearSession(sessionId: string): void {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.context = this.createEmptyContext(sessionId);
      session.pendingReviews = [];
      session.stopRequested = false;
    }
  }

  setScreenshot(sessionId: string, screenshot: string): void {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.context.screenshot = screenshot;
    }
  }

  sendToExtension(sessionId: string, message: MCPToExtensionMessage): boolean {
    const session = this.sessions.get(sessionId);
    if (session?.wsConnection && session.wsConnection.readyState === WebSocket.OPEN) {
      session.wsConnection.send(JSON.stringify(message));
      return true;
    }
    return false;
  }

  private createEmptyContext(sessionId: string): BrowserContext {
    return {
      sessionId,
      url: "",
      title: "",
      viewport: { width: 0, height: 0 },
      userAgent: "",
      consoleLogs: [],
      errors: [],
      agentWorking: false,
      timestamp: Date.now(),
    };
  }
}

export const sessionStore = new SessionStore();
