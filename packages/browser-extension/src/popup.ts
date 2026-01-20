async function getCurrentTab(): Promise<chrome.tabs.Tab | null> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab ?? null;
}

async function sendMessage(message: unknown): Promise<unknown> {
  const tab = await getCurrentTab();
  if (!tab?.id) return null;
  return chrome.runtime.sendMessage(message);
}

async function updateUI(): Promise<void> {
  const tab = await getCurrentTab();
  if (!tab?.id) return;
  
  const state = await chrome.runtime.sendMessage({ type: "GET_TAB_STATE" }) as {
    sessionId: string | null;
    isSelectionMode: boolean;
    isConnected: boolean;
  };
  
  const statusEl = document.getElementById("status") as HTMLDivElement;
  const sessionEl = document.getElementById("session-id") as HTMLSpanElement;
  const selectBtn = document.getElementById("select-btn") as HTMLButtonElement;
  const screenshotBtn = document.getElementById("screenshot-btn") as HTMLButtonElement;
  
  if (state.isConnected) {
    statusEl.className = "status connected";
    statusEl.querySelector("span")!.textContent = "Connected";
  } else {
    statusEl.className = "status disconnected";
    statusEl.querySelector("span")!.textContent = "Disconnected";
  }
  
  sessionEl.textContent = state.sessionId ?? "—";
  
  if (state.isSelectionMode) {
    selectBtn.textContent = "Cancel Selection";
    selectBtn.className = "btn btn-secondary";
  } else {
    selectBtn.textContent = "Select Element";
    selectBtn.className = "btn btn-primary";
  }
}

document.getElementById("select-btn")?.addEventListener("click", async () => {
  await sendMessage({ type: "TOGGLE_SELECTION" });
  await updateUI();
  window.close();
});

document.getElementById("screenshot-btn")?.addEventListener("click", async () => {
  await sendMessage({ type: "CAPTURE_SCREENSHOT" });
  const statusEl = document.getElementById("screenshot-status") as HTMLSpanElement;
  statusEl.textContent = "Screenshot captured!";
  setTimeout(() => { statusEl.textContent = ""; }, 2000);
});

document.getElementById("copy-session")?.addEventListener("click", async () => {
  const sessionEl = document.getElementById("session-id") as HTMLSpanElement;
  await navigator.clipboard.writeText(sessionEl.textContent ?? "");
  
  const btn = document.getElementById("copy-session") as HTMLButtonElement;
  const originalText = btn.textContent;
  btn.textContent = "Copied!";
  setTimeout(() => { btn.textContent = originalText; }, 1500);
});

updateUI();
