import { z } from "zod";
import { sessionStore } from "./session-store.ts";

export const toolDefinitions = [
  {
    name: "browser_getLatestContext",
    description: "Get the latest browser context including selected element, review text, logs, and screenshot metadata",
    inputSchema: {
      type: "object" as const,
      properties: {
        sessionId: {
          type: "string",
          description: "The session ID to get context from",
        },
      },
      required: ["sessionId"],
    },
  },
  {
    name: "browser_awaitSelection",
    description: "Wait for user to select an element and submit a review. Blocks until selection is made or timeout.",
    inputSchema: {
      type: "object" as const,
      properties: {
        sessionId: {
          type: "string",
          description: "The session ID to await selection from",
        },
        timeoutMs: {
          type: "number",
          description: "Timeout in milliseconds (default: 60000)",
        },
      },
      required: ["sessionId"],
    },
  },
  {
    name: "browser_getConsoleLogs",
    description: "Get console logs and errors from the browser session",
    inputSchema: {
      type: "object" as const,
      properties: {
        sessionId: {
          type: "string",
          description: "The session ID to get logs from",
        },
        filter: {
          type: "string",
          enum: ["all", "errors", "warnings", "logs"],
          description: "Filter logs by type (default: all)",
        },
        limit: {
          type: "number",
          description: "Maximum number of logs to return (default: 50)",
        },
      },
      required: ["sessionId"],
    },
  },
  {
    name: "browser_getScreenshot",
    description: "Get the latest screenshot from the browser session as base64",
    inputSchema: {
      type: "object" as const,
      properties: {
        sessionId: {
          type: "string",
          description: "The session ID to get screenshot from",
        },
      },
      required: ["sessionId"],
    },
  },
  {
    name: "browser_clearSession",
    description: "Clear stored logs, context, and pending reviews for a session",
    inputSchema: {
      type: "object" as const,
      properties: {
        sessionId: {
          type: "string",
          description: "The session ID to clear",
        },
      },
      required: ["sessionId"],
    },
  },
  {
    name: "browser_setAgentWorking",
    description: "Tell the browser extension to show/hide the 'Agent is working' blocking overlay",
    inputSchema: {
      type: "object" as const,
      properties: {
        sessionId: {
          type: "string",
          description: "The session ID",
        },
        working: {
          type: "boolean",
          description: "Whether agent is currently working",
        },
      },
      required: ["sessionId", "working"],
    },
  },
  {
    name: "browser_notifyChangesApplied",
    description: "Send a toast notification to the browser that changes were applied",
    inputSchema: {
      type: "object" as const,
      properties: {
        sessionId: {
          type: "string",
          description: "The session ID",
        },
        summary: {
          type: "string",
          description: "Summary of changes applied",
        },
      },
      required: ["sessionId", "summary"],
    },
  },
  {
    name: "browser_connectSession",
    description: "Bind Claude Code session to a browser session ID",
    inputSchema: {
      type: "object" as const,
      properties: {
        sessionId: {
          type: "string",
          description: "The session ID to connect to",
        },
      },
      required: ["sessionId"],
    },
  },
  {
    name: "browser_listSessions",
    description: "List all active browser sessions",
    inputSchema: {
      type: "object" as const,
      properties: {},
      required: [],
    },
  },
  {
    name: "browser_disconnectSession",
    description: "Unbind Claude Code from a browser session",
    inputSchema: {
      type: "object" as const,
      properties: {
        sessionId: {
          type: "string",
          description: "The session ID to disconnect from",
        },
      },
      required: ["sessionId"],
    },
  },
  {
    name: "browser_checkStopRequested",
    description: "Check if user has requested to stop the current agent operation",
    inputSchema: {
      type: "object" as const,
      properties: {
        sessionId: {
          type: "string",
          description: "The session ID to check",
        },
      },
      required: ["sessionId"],
    },
  },
];

export async function handleToolCall(
  name: string,
  args: Record<string, unknown>
): Promise<{ content: Array<{ type: "text"; text: string }> }> {
  const result = await executeToolCall(name, args);
  return {
    content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
  };
}

async function executeToolCall(
  name: string,
  args: Record<string, unknown>
): Promise<unknown> {
  switch (name) {
    case "browser_getLatestContext": {
      const sessionId = args.sessionId as string;
      const session = sessionStore.getSession(sessionId);
      if (!session) {
        return { error: `Session ${sessionId} not found` };
      }
      return {
        ...session.context,
        pendingReviewCount: session.pendingReviews.length,
        stopRequested: session.stopRequested,
      };
    }

    case "browser_awaitSelection": {
      const sessionId = args.sessionId as string;
      const timeoutMs = (args.timeoutMs as number) ?? 60000;
      const startTime = Date.now();

      while (Date.now() - startTime < timeoutMs) {
        const review = sessionStore.getNextReview(sessionId);
        if (review) {
          return {
            success: true,
            element: review.element,
            reviewText: review.reviewText,
          };
        }

        if (sessionStore.isStopRequested(sessionId)) {
          return { success: false, reason: "stop_requested" };
        }

        await new Promise((resolve) => setTimeout(resolve, 500));
      }

      return { success: false, reason: "timeout" };
    }

    case "browser_getConsoleLogs": {
      const sessionId = args.sessionId as string;
      const filter = (args.filter as string) ?? "all";
      const limit = (args.limit as number) ?? 50;
      const session = sessionStore.getSession(sessionId);

      if (!session) {
        return { error: `Session ${sessionId} not found` };
      }

      let logs = [...session.context.consoleLogs, ...session.context.errors];
      
      if (filter === "errors") {
        logs = session.context.errors;
      } else if (filter === "warnings") {
        logs = logs.filter((l) => l.type === "warn");
      } else if (filter === "logs") {
        logs = logs.filter((l) => l.type === "log" || l.type === "info");
      }

      logs.sort((a, b) => b.timestamp - a.timestamp);
      return { logs: logs.slice(0, limit) };
    }

    case "browser_getScreenshot": {
      const sessionId = args.sessionId as string;
      const session = sessionStore.getSession(sessionId);
      if (!session) {
        return { error: `Session ${sessionId} not found` };
      }
      if (!session.context.screenshot) {
        return { error: "No screenshot available" };
      }
      return {
        screenshot: session.context.screenshot,
        timestamp: session.context.timestamp,
      };
    }

    case "browser_clearSession": {
      const sessionId = args.sessionId as string;
      sessionStore.clearSession(sessionId);
      return { success: true };
    }

    case "browser_setAgentWorking": {
      const sessionId = args.sessionId as string;
      const working = args.working as boolean;
      sessionStore.setAgentWorking(sessionId, working);
      return { success: true, working };
    }

    case "browser_notifyChangesApplied": {
      const sessionId = args.sessionId as string;
      const summary = args.summary as string;
      sessionStore.notifyChangesApplied(sessionId, summary);
      return { success: true };
    }

    case "browser_connectSession": {
      const sessionId = args.sessionId as string;
      const success = sessionStore.bindClaudeSession(sessionId);
      if (success) {
        return { success: true, sessionId };
      }
      return { error: `Session ${sessionId} not found. Make sure the browser extension is connected.` };
    }

    case "browser_listSessions": {
      return { sessions: sessionStore.listSessions() };
    }

    case "browser_disconnectSession": {
      const sessionId = args.sessionId as string;
      sessionStore.unbindClaudeSession(sessionId);
      return { success: true };
    }

    case "browser_checkStopRequested": {
      const sessionId = args.sessionId as string;
      return { stopRequested: sessionStore.isStopRequested(sessionId) };
    }

    default:
      return { error: `Unknown tool: ${name}` };
  }
}
