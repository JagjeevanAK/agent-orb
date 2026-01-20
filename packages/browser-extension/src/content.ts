interface SelectedElement {
  selector: string;
  tagName: string;
  id?: string;
  className?: string;
  outerHTMLSnippet: string;
  text: string;
  boundingRect: { x: number; y: number; width: number; height: number };
  computedStyles: Record<string, string>;
  ancestorPath: string[];
}

interface AgentOrbState {
  sessionId: string;
  isSelectionMode: boolean;
  isAgentWorking: boolean;
  isConnected: boolean;
  hoveredElement: Element | null;
}

const state: AgentOrbState = {
  sessionId: crypto.randomUUID().slice(0, 8),
  isSelectionMode: false,
  isAgentWorking: false,
  isConnected: false,
  hoveredElement: null,
};

const OVERLAY_ID = "agent-orb-overlay";
const HIGHLIGHT_ID = "agent-orb-highlight";
const DIALOG_ID = "agent-orb-dialog";
const BADGE_ID = "agent-orb-badge";
const TOAST_ID = "agent-orb-toast";

function generateSelector(el: Element): string {
  if (el.id) return `#${el.id}`;
  
  const path: string[] = [];
  let current: Element | null = el;
  
  while (current && current !== document.body) {
    let selector = current.tagName.toLowerCase();
    
    if (current.id) {
      selector = `#${current.id}`;
      path.unshift(selector);
      break;
    }
    
    if (current.className && typeof current.className === "string") {
      const classes = current.className.trim().split(/\s+/).slice(0, 2).join(".");
      if (classes) selector += `.${classes}`;
    }
    
    const parent = current.parentElement;
    if (parent) {
      const siblings = Array.from(parent.children).filter(
        (c) => c.tagName === current!.tagName
      );
      if (siblings.length > 1) {
        const index = siblings.indexOf(current) + 1;
        selector += `:nth-of-type(${index})`;
      }
    }
    
    path.unshift(selector);
    current = parent;
  }
  
  return path.join(" > ");
}

function getAncestorPath(el: Element): string[] {
  const path: string[] = [];
  let current: Element | null = el;
  
  while (current && current !== document.body && path.length < 5) {
    path.push(current.tagName.toLowerCase() + (current.className ? `.${current.className.split(" ")[0]}` : ""));
    current = current.parentElement;
  }
  
  return path;
}

function captureElement(el: Element): SelectedElement {
  const rect = el.getBoundingClientRect();
  const computed = window.getComputedStyle(el);
  
  const styleProps = [
    "display", "position", "width", "height", "padding", "margin",
    "color", "backgroundColor", "fontSize", "fontWeight", "borderRadius",
    "border", "flexDirection", "justifyContent", "alignItems", "gap"
  ];
  
  const computedStyles: Record<string, string> = {};
  for (const prop of styleProps) {
    const value = computed.getPropertyValue(prop.replace(/([A-Z])/g, "-$1").toLowerCase());
    if (value && value !== "none" && value !== "normal" && value !== "0px") {
      computedStyles[prop] = value;
    }
  }
  
  let outerHTML = el.outerHTML;
  if (outerHTML.length > 500) {
    outerHTML = outerHTML.slice(0, 500) + "...";
  }
  
  return {
    selector: generateSelector(el),
    tagName: el.tagName.toLowerCase(),
    id: el.id || undefined,
    className: el.className && typeof el.className === "string" ? el.className : undefined,
    outerHTMLSnippet: outerHTML,
    text: (el.textContent || "").trim().slice(0, 200),
    boundingRect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
    computedStyles,
    ancestorPath: getAncestorPath(el),
  };
}

function createHighlight(): HTMLDivElement {
  let highlight = document.getElementById(HIGHLIGHT_ID) as HTMLDivElement;
  if (!highlight) {
    highlight = document.createElement("div");
    highlight.id = HIGHLIGHT_ID;
    document.body.appendChild(highlight);
  }
  return highlight;
}

function updateHighlight(el: Element | null): void {
  const highlight = createHighlight();
  
  if (!el || !state.isSelectionMode) {
    highlight.style.display = "none";
    return;
  }
  
  const rect = el.getBoundingClientRect();
  highlight.style.display = "block";
  highlight.style.top = `${rect.top + window.scrollY}px`;
  highlight.style.left = `${rect.left + window.scrollX}px`;
  highlight.style.width = `${rect.width}px`;
  highlight.style.height = `${rect.height}px`;
  
  const tag = el.tagName.toLowerCase();
  const className = el.className && typeof el.className === "string" 
    ? `.${el.className.split(" ")[0]}` 
    : "";
  highlight.setAttribute("data-label", `${tag}${className}`);
}

function createReviewDialog(element: SelectedElement, rect: DOMRect): void {
  removeReviewDialog();
  
  const dialog = document.createElement("div");
  dialog.id = DIALOG_ID;
  
  const maxX = window.innerWidth - 340;
  const maxY = window.innerHeight - 280;
  let x = Math.min(rect.right + 10, maxX);
  let y = Math.min(rect.top, maxY);
  
  if (x < 10) x = 10;
  if (y < 10) y = 10;
  
  dialog.style.left = `${x}px`;
  dialog.style.top = `${y}px`;
  
  dialog.innerHTML = `
    <div class="agent-orb-dialog-header">
      <span class="agent-orb-dialog-title">Review Element</span>
      <button class="agent-orb-dialog-close">&times;</button>
    </div>
    <div class="agent-orb-dialog-preview">
      <code>&lt;${element.tagName}${element.className ? ` class="${element.className.slice(0, 50)}"` : ""}&gt;</code>
      <p>${element.text.slice(0, 100) || "(no text)"}</p>
    </div>
    <label class="agent-orb-dialog-label">What would you like to change?</label>
    <textarea class="agent-orb-dialog-input" placeholder="e.g., Make the button larger and change the color to green" rows="3"></textarea>
    <div class="agent-orb-dialog-actions">
      <button class="agent-orb-btn agent-orb-btn-secondary agent-orb-btn-cancel">Cancel</button>
      <button class="agent-orb-btn agent-orb-btn-primary agent-orb-btn-submit">Submit to Agent</button>
    </div>
  `;
  
  document.body.appendChild(dialog);
  
  const textarea = dialog.querySelector(".agent-orb-dialog-input") as HTMLTextAreaElement;
  const closeBtn = dialog.querySelector(".agent-orb-dialog-close") as HTMLButtonElement;
  const cancelBtn = dialog.querySelector(".agent-orb-btn-cancel") as HTMLButtonElement;
  const submitBtn = dialog.querySelector(".agent-orb-btn-submit") as HTMLButtonElement;
  
  setTimeout(() => textarea.focus(), 50);
  
  closeBtn.onclick = removeReviewDialog;
  cancelBtn.onclick = removeReviewDialog;
  
  submitBtn.onclick = () => {
    const reviewText = textarea.value.trim();
    if (!reviewText) {
      textarea.style.borderColor = "#ef4444";
      return;
    }
    
    chrome.runtime.sendMessage({
      type: "SUBMIT_REVIEW",
      payload: { element, reviewText },
    });
    
    removeReviewDialog();
    showToast("Review submitted to agent");
  };
  
  textarea.onkeydown = (e) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      submitBtn.click();
    } else if (e.key === "Escape") {
      removeReviewDialog();
    }
  };
}

function removeReviewDialog(): void {
  const dialog = document.getElementById(DIALOG_ID);
  if (dialog) dialog.remove();
}

function createBlockingOverlay(): void {
  let overlay = document.getElementById(OVERLAY_ID);
  if (overlay) return;
  
  overlay = document.createElement("div");
  overlay.id = OVERLAY_ID;
  overlay.innerHTML = `
    <div class="agent-orb-overlay-content">
      <button class="agent-orb-stop-btn">Stop Agent</button>
      <div class="agent-orb-spinner"></div>
      <h2>Agent is working...</h2>
      <p>Analyzing element and applying your requested changes</p>
    </div>
  `;
  
  document.body.appendChild(overlay);
  
  const stopBtn = overlay.querySelector(".agent-orb-stop-btn") as HTMLButtonElement;
  stopBtn.onclick = () => {
    chrome.runtime.sendMessage({ type: "STOP_AGENT" });
    showToast("Stop requested");
  };
}

function removeBlockingOverlay(): void {
  const overlay = document.getElementById(OVERLAY_ID);
  if (overlay) overlay.remove();
}

function createSessionBadge(): void {
  let badge = document.getElementById(BADGE_ID);
  if (badge) return;
  
  badge = document.createElement("div");
  badge.id = BADGE_ID;
  updateBadge();
  document.body.appendChild(badge);
  
  badge.onclick = () => {
    navigator.clipboard.writeText(state.sessionId);
    showToast(`Session ID copied: ${state.sessionId}`);
  };
}

function updateBadge(): void {
  const badge = document.getElementById(BADGE_ID);
  if (!badge) return;
  
  const statusClass = state.isConnected ? "connected" : "disconnected";
  badge.className = `agent-orb-badge ${statusClass}`;
  badge.innerHTML = `
    <span class="agent-orb-badge-dot"></span>
    <span class="agent-orb-badge-text">${state.isConnected ? state.sessionId : "Disconnected"}</span>
  `;
}

function showToast(message: string, duration = 3000): void {
  let toast = document.getElementById(TOAST_ID);
  if (toast) toast.remove();
  
  toast = document.createElement("div");
  toast.id = TOAST_ID;
  toast.textContent = message;
  document.body.appendChild(toast);
  
  setTimeout(() => toast?.remove(), duration);
}

function handleMouseOver(e: MouseEvent): void {
  if (!state.isSelectionMode || state.isAgentWorking) return;
  
  const target = e.target as Element;
  if (target.id?.startsWith("agent-orb") || target.closest(`#${DIALOG_ID}`)) return;
  
  state.hoveredElement = target;
  updateHighlight(target);
}

function handleMouseOut(): void {
  state.hoveredElement = null;
  updateHighlight(null);
}

function handleClick(e: MouseEvent): void {
  if (!state.isSelectionMode || state.isAgentWorking) return;
  
  const target = e.target as Element;
  if (target.id?.startsWith("agent-orb") || target.closest(`#${DIALOG_ID}`)) return;
  
  e.preventDefault();
  e.stopPropagation();
  
  const element = captureElement(target);
  const rect = target.getBoundingClientRect();
  
  createReviewDialog(element, rect);
  state.isSelectionMode = false;
  updateHighlight(null);
  
  chrome.runtime.sendMessage({ type: "SELECTION_MODE_OFF" });
}

function patchConsoleMethods(): void {
  const originalConsole = {
    log: console.log,
    warn: console.warn,
    error: console.error,
    info: console.info,
    debug: console.debug,
  };
  
  const sendLog = (type: string, args: unknown[]) => {
    const message = args.map((a) => 
      typeof a === "object" ? JSON.stringify(a).slice(0, 500) : String(a)
    ).join(" ");
    
    chrome.runtime.sendMessage({
      type: "CONSOLE_LOG",
      payload: { type, message, timestamp: Date.now() },
    });
  };
  
  console.log = (...args) => { originalConsole.log(...args); sendLog("log", args); };
  console.warn = (...args) => { originalConsole.warn(...args); sendLog("warn", args); };
  console.error = (...args) => { originalConsole.error(...args); sendLog("error", args); };
  console.info = (...args) => { originalConsole.info(...args); sendLog("info", args); };
  console.debug = (...args) => { originalConsole.debug(...args); sendLog("debug", args); };
}

function captureErrors(): void {
  window.onerror = (message, source, lineno, colno, error) => {
    chrome.runtime.sendMessage({
      type: "CONSOLE_LOG",
      payload: {
        type: "error",
        message: `${message} at ${source}:${lineno}:${colno}`,
        timestamp: Date.now(),
        stack: error?.stack,
      },
    });
  };
  
  window.onunhandledrejection = (e) => {
    chrome.runtime.sendMessage({
      type: "CONSOLE_LOG",
      payload: {
        type: "error",
        message: `Unhandled rejection: ${e.reason}`,
        timestamp: Date.now(),
      },
    });
  };
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  switch (message.type) {
    case "TOGGLE_SELECTION_MODE":
      state.isSelectionMode = message.enabled;
      updateHighlight(state.isSelectionMode ? state.hoveredElement : null);
      sendResponse({ success: true });
      break;
      
    case "SET_AGENT_WORKING":
      state.isAgentWorking = message.working;
      if (message.working) {
        createBlockingOverlay();
        removeReviewDialog();
      } else {
        removeBlockingOverlay();
      }
      sendResponse({ success: true });
      break;
      
    case "SHOW_TOAST":
      showToast(message.message);
      sendResponse({ success: true });
      break;
      
    case "SET_CONNECTION_STATE":
      state.isConnected = message.connected;
      updateBadge();
      sendResponse({ success: true });
      break;
      
    case "SET_SESSION_ID":
      state.sessionId = message.sessionId;
      updateBadge();
      sendResponse({ success: true });
      break;
      
    case "GET_PAGE_INFO":
      sendResponse({
        url: window.location.href,
        title: document.title,
        viewport: { width: window.innerWidth, height: window.innerHeight },
        userAgent: navigator.userAgent,
      });
      break;
  }
  return true;
});

function init(): void {
  createSessionBadge();
  patchConsoleMethods();
  captureErrors();
  
  document.addEventListener("mouseover", handleMouseOver, true);
  document.addEventListener("mouseout", handleMouseOut, true);
  document.addEventListener("click", handleClick, true);
  
  chrome.runtime.sendMessage({
    type: "CONTENT_READY",
    payload: {
      sessionId: state.sessionId,
      url: window.location.href,
      title: document.title,
    },
  });
}

init();
