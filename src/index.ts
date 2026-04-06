#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { BasecampClient } from "./client.js";
import { registerAssignmentTools } from "./tools/assignments.js";
import { registerProjectTools } from "./tools/projects.js";
import { registerCardTools } from "./tools/cards.js";
import { registerTodoTools } from "./tools/todos.js";
import { registerCommentTools } from "./tools/comments.js";

const client = new BasecampClient();

const server = new Server(
  { name: "basecamp-mcp", version: "1.0.0" },
  { capabilities: { tools: {} } }
);

// Collect all tools from each module
const allToolSets = [
  registerAssignmentTools(client),
  registerProjectTools(client),
  registerCardTools(client),
  registerTodoTools(client),
  registerCommentTools(client),
];

// Build a flat registry: name → { description, inputSchema, handler }
const toolRegistry = new Map<
  string,
  { description: string; inputSchema: any; handler: (args: any) => Promise<any> }
>();

for (const toolSet of allToolSets) {
  for (const [name, def] of Object.entries(toolSet)) {
    toolRegistry.set(name, def as any);
  }
}

// Handle tools/list
server.setRequestHandler(ListToolsRequestSchema, async () => {
  const tools = [];
  for (const [name, def] of toolRegistry) {
    tools.push({
      name,
      description: def.description,
      inputSchema: def.inputSchema,
    });
  }
  return { tools };
});

// Handle tools/call
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  const tool = toolRegistry.get(name);
  if (!tool) {
    return {
      content: [{ type: "text", text: `Unknown tool: ${name}` }],
      isError: true,
    };
  }
  try {
    return await tool.handler(args || {});
  } catch (err: any) {
    return {
      content: [{ type: "text", text: `Error: ${err.message}` }],
      isError: true,
    };
  }
});

// Start the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Basecamp MCP server running on stdio");
}

main().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
