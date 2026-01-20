// @ts-nocheck
import { browser } from 'fumadocs-mdx/runtime/browser';
import type * as Config from '../source.config';

const create = browser<typeof Config, import("fumadocs-mdx/runtime/types").InternalTypeConfig & {
  DocData: {
  }
}>();
const browserCollections = {
  docs: create.doc("docs", {"architecture.mdx": () => import("../content/docs/architecture.mdx?collection=docs"), "browser-extension.mdx": () => import("../content/docs/browser-extension.mdx?collection=docs"), "commands.mdx": () => import("../content/docs/commands.mdx?collection=docs"), "development.mdx": () => import("../content/docs/development.mdx?collection=docs"), "getting-started.mdx": () => import("../content/docs/getting-started.mdx?collection=docs"), "index.mdx": () => import("../content/docs/index.mdx?collection=docs"), "mcp-server.mdx": () => import("../content/docs/mcp-server.mdx?collection=docs"), "mcp-tools.mdx": () => import("../content/docs/mcp-tools.mdx?collection=docs"), }),
};
export default browserCollections;