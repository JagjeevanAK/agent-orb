# Agent Orb

A browser plugin system that enables Claude Code to interact with web pages through element selection and review dialogs.

## Features

- **Element Selection**: Click any element on a webpage to select it
- **Review Dialog**: Describe what changes you want in a popup dialog
- **Agent Working Mode**: Blocking overlay while agent processes changes
- **Session Binding**: Connect multiple browser tabs to different Claude Code sessions
- **Console/Error Capture**: Automatic capture of browser console logs and errors
- **Screenshot Capture**: Take screenshots for additional context

## Architecture

```
Browser Extension  <-->  WebSocket  <-->  MCP Server  <-->  Claude Code
```

## Setup

### Prerequisites

- [Bun](https://bun.sh) runtime
- Chrome/Chromium browser
- Claude Code with MCP support

### Installation

1. Install dependencies:

```bash
bun install
cd packages/browser-mcp && bun install
cd ../browser-extension && bun install
```

2. Build the browser extension:

```bash
bun run ext:build
```

3. Load the extension in Chrome:
   - Open `chrome://extensions`
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select `packages/browser-extension/dist`

4. Configure Claude Code to use the MCP server by adding to your MCP config:

```json
{
  "mcpServers": {
    "browser": {
      "command": "bun",
      "args": ["run", "/path/to/agent-orb/packages/browser-mcp/src/index.ts"],
      "env": {
        "WEBSOCKET_PORT": "9876"
      }
    }
  }
}
```

Or start the MCP server manually:

```bash
bun run mcp:start
```

## Usage

### Browser Extension

1. Click the Agent Orb extension icon in Chrome
2. Click "Select Element" to enter selection mode
3. Hover over elements to highlight them
4. Click an element to open the review dialog
5. Type your change request and click "Submit to Agent"

### Claude Code Commands

| Command | Description |
|---------|-------------|
| `/ui:connect [sessionId]` | Connect to a browser session |
| `/ui:status` | Show current session status |
| `/ui:inspect` | Fetch selected element and logs |
| `/ui:fix` | Auto-apply code changes based on review |
| `/ui:restyle` | Focus on Tailwind/CSS adjustments |
| `/ui:watch` | Continuous review processing mode |
| `/ui:disconnect` | Disconnect from browser session |

### MCP Tools

The MCP server exposes these tools:

- `browser_getLatestContext` - Get selected element, review text, and logs
- `browser_awaitSelection` - Wait for user to select an element
- `browser_getConsoleLogs` - Get console logs with filtering
- `browser_getScreenshot` - Get latest screenshot as base64
- `browser_setAgentWorking` - Show/hide blocking overlay
- `browser_notifyChangesApplied` - Send toast notification
- `browser_connectSession` - Bind to a browser session
- `browser_listSessions` - List active browser sessions
- `browser_clearSession` - Clear session data

## Development

### MCP Server

```bash
bun run mcp:dev  # Watch mode
```

### Browser Extension

```bash
bun run ext:watch  # Watch mode
```

After rebuilding, reload the extension in Chrome.

## Workspace Structure

```
agent-orb/
├── packages/
│   ├── browser-mcp/          # MCP server (Node/TS)
│   │   └── src/
│   │       ├── index.ts      # MCP server entry
│   │       ├── tools.ts      # Tool definitions
│   │       ├── session-store.ts
│   │       ├── websocket-server.ts
│   │       └── types.ts
│   └── browser-extension/    # Chrome extension
│       ├── src/
│       │   ├── content.ts    # Content script
│       │   ├── content.css   # Overlay styles
│       │   ├── background.ts # Service worker
│       │   └── popup.ts      # Popup UI
│       ├── manifest.json
│       └── popup.html
└── .claude-plugin/           # Claude Code plugin
    └── plugin.json
```
