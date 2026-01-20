import Link from "next/link";
import { MousePointer2, Zap, Code2, ArrowRight, Github, Terminal } from "lucide-react";

function FeatureCard({ 
  icon: Icon, 
  title, 
  description 
}: { 
  icon: React.ComponentType<{ className?: string }>; 
  title: string; 
  description: string;
}) {
  return (
    <div className="group relative rounded-2xl border border-zinc-200 bg-white p-6 transition-all hover:border-violet-300 hover:shadow-lg dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-violet-700">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-900/30 dark:text-violet-400">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="mb-2 text-lg font-semibold text-zinc-900 dark:text-zinc-100">{title}</h3>
      <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{description}</p>
    </div>
  );
}

function CodeBlock({ children }: { children: string }) {
  return (
    <pre className="overflow-x-auto rounded-xl bg-zinc-900 p-4 text-sm text-zinc-100">
      <code>{children}</code>
    </pre>
  );
}

export default function Home() {
  return (
    <div className="min-h-screen bg-white dark:bg-zinc-950">
      <header className="sticky top-0 z-50 border-b border-zinc-200 bg-white/80 backdrop-blur-sm dark:border-zinc-800 dark:bg-zinc-950/80">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-indigo-500">
              <span className="text-lg text-white">&#9679;</span>
            </div>
            <span className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Agent Orb</span>
          </div>
          <nav className="flex items-center gap-6">
            <Link 
              href="/docs" 
              className="text-sm text-zinc-600 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              Documentation
            </Link>
            <a 
              href="https://github.com/JagjeevanAK/agent-orb"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-zinc-600 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              GitHub
            </a>
          </nav>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden py-24 sm:py-32">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(45%_40%_at_50%_60%,rgba(139,92,246,0.12),transparent)]" />
          <div className="mx-auto max-w-6xl px-6">
            <div className="mx-auto max-w-3xl text-center">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-violet-200 bg-violet-50 px-4 py-1.5 text-sm text-violet-700 dark:border-violet-800 dark:bg-violet-900/30 dark:text-violet-300">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-violet-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-violet-500" />
                </span>
                Now available for Claude Code
              </div>
              
              <h1 className="mb-6 text-4xl font-bold tracking-tight text-zinc-900 sm:text-5xl md:text-6xl dark:text-zinc-100">
                Select elements.{" "}
                <span className="bg-gradient-to-r from-violet-600 to-indigo-600 bg-clip-text text-transparent">
                  Describe changes.
                </span>{" "}
                Let AI apply them.
              </h1>
              
              <p className="mb-10 text-lg text-zinc-600 dark:text-zinc-400">
                Agent Orb connects your browser to Claude Code. Click any element, 
                describe what you want to change, and watch the AI update your codebase in real-time.
              </p>
              
              <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
                <Link
                  href="/docs/getting-started"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-violet-600 px-6 font-medium text-white transition-colors hover:bg-violet-700"
                >
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="https://github.com/JagjeevanAK/agent-orb"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-zinc-200 bg-white px-6 font-medium text-zinc-900 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700"
                >
                  <Github className="h-4 w-4" />
                  View on GitHub
                </a>
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-zinc-200 py-24 dark:border-zinc-800">
          <div className="mx-auto max-w-6xl px-6">
            <div className="mb-16 text-center">
              <h2 className="mb-4 text-3xl font-bold text-zinc-900 dark:text-zinc-100">
                How it works
              </h2>
              <p className="text-zinc-600 dark:text-zinc-400">
                Three simple steps to AI-powered UI changes
              </p>
            </div>
            
            <div className="grid gap-8 md:grid-cols-3">
              <FeatureCard
                icon={MousePointer2}
                title="1. Select Element"
                description="Click the extension icon and hover over any element. Click to select it and open the review dialog."
              />
              <FeatureCard
                icon={Terminal}
                title="2. Describe Changes"
                description="Type what you want to change in natural language. 'Make this button larger and blue' works great."
              />
              <FeatureCard
                icon={Code2}
                title="3. AI Applies Changes"
                description="Claude Code finds the relevant code, applies your changes, and notifies you when done. Refresh to see results."
              />
            </div>
          </div>
        </section>

        <section className="border-t border-zinc-200 bg-zinc-50 py-24 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mx-auto max-w-6xl px-6">
            <div className="grid items-center gap-12 lg:grid-cols-2">
              <div>
                <h2 className="mb-4 text-3xl font-bold text-zinc-900 dark:text-zinc-100">
                  Powerful MCP Tools
                </h2>
                <p className="mb-6 text-zinc-600 dark:text-zinc-400">
                  The MCP server exposes a full set of tools for Claude Code to interact 
                  with your browser sessions. Get context, manage state, and coordinate 
                  the entire workflow.
                </p>
                <ul className="space-y-3 text-sm text-zinc-600 dark:text-zinc-400">
                  <li className="flex items-center gap-2">
                    <Zap className="h-4 w-4 text-violet-500" />
                    <code className="rounded bg-zinc-200 px-1.5 py-0.5 dark:bg-zinc-800">browser_getLatestContext</code> - Full element and log context
                  </li>
                  <li className="flex items-center gap-2">
                    <Zap className="h-4 w-4 text-violet-500" />
                    <code className="rounded bg-zinc-200 px-1.5 py-0.5 dark:bg-zinc-800">browser_awaitSelection</code> - Wait for user selection
                  </li>
                  <li className="flex items-center gap-2">
                    <Zap className="h-4 w-4 text-violet-500" />
                    <code className="rounded bg-zinc-200 px-1.5 py-0.5 dark:bg-zinc-800">browser_setAgentWorking</code> - Control blocking overlay
                  </li>
                  <li className="flex items-center gap-2">
                    <Zap className="h-4 w-4 text-violet-500" />
                    <code className="rounded bg-zinc-200 px-1.5 py-0.5 dark:bg-zinc-800">browser_notifyChangesApplied</code> - Toast notifications
                  </li>
                </ul>
                <Link
                  href="/docs/mcp-tools"
                  className="mt-6 inline-flex items-center gap-1 text-sm font-medium text-violet-600 hover:text-violet-700 dark:text-violet-400"
                >
                  View all tools
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
              <div>
                <CodeBlock>{`// Connect to a browser session
await browser_connectSession({ 
  sessionId: "abc12345" 
});

// Wait for user to select element
const review = await browser_awaitSelection({
  sessionId: "abc12345",
  timeoutMs: 60000
});

// Get full context
const context = await browser_getLatestContext({
  sessionId: "abc12345"
});

// Apply changes and notify
await browser_notifyChangesApplied({
  sessionId: "abc12345",
  summary: "Updated button styles"
});`}</CodeBlock>
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-zinc-200 py-24 dark:border-zinc-800">
          <div className="mx-auto max-w-6xl px-6">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="mb-4 text-3xl font-bold text-zinc-900 dark:text-zinc-100">
                Ready to get started?
              </h2>
              <p className="mb-8 text-zinc-600 dark:text-zinc-400">
                Set up Agent Orb in minutes and start making AI-powered UI changes.
              </p>
              <CodeBlock>{`# Clone and install
git clone https://github.com/JagjeevanAK/agent-orb.git
cd agent-orb && bun install

# Build extension
bun run ext:build

# Load in Chrome: chrome://extensions -> Load unpacked -> dist/`}</CodeBlock>
              <Link
                href="/docs/getting-started"
                className="mt-8 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-violet-600 px-6 font-medium text-white transition-colors hover:bg-violet-700"
              >
                Read the full guide
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-zinc-200 py-8 dark:border-zinc-800">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <p className="text-sm text-zinc-500">
              Built by{" "}
              <a 
                href="https://github.com/JagjeevanAK" 
                className="text-zinc-700 hover:text-zinc-900 dark:text-zinc-300"
              >
                JagjeevanAK
              </a>
            </p>
            <div className="flex items-center gap-4">
              <a 
                href="https://github.com/JagjeevanAK/agent-orb"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300"
              >
                GitHub
              </a>
              <Link 
                href="/docs"
                className="text-sm text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300"
              >
                Documentation
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
