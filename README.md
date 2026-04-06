# Basecamp MCP Server

A lean [Model Context Protocol](https://modelcontextprotocol.io/) server that connects AI assistants to your Basecamp account. Pull assignments, manage todos, move kanban cards, post comments — all through natural conversation.

## Features

- **Assignments** — View your assignments, filter by due date, manage notifications
- **Projects & People** — List projects, browse team members
- **Todos** — Create, update, complete, and reopen to-dos across any project
- **Kanban Cards** — View boards, create/update cards, move cards between columns
- **Comments** — Read and post comments on any Basecamp recording

## Available Tools

| Tool | Description |
|------|-------------|
| `get_my_assignments` | Get all tasks assigned to you across projects |
| `get_my_due_assignments` | Filter assignments by due date scope |
| `get_my_notifications` | View your notification inbox |
| `mark_notifications_read` | Mark notifications as read |
| `get_projects` | List all active projects |
| `get_people` | List people on a project |
| `get_todolists` | Get to-do lists in a project |
| `get_todos` | Get to-dos in a list |
| `get_todo` | Get details of a specific to-do |
| `create_todo` | Create a new to-do |
| `update_todo` | Update a to-do |
| `complete_todo` | Mark a to-do as completed |
| `uncomplete_todo` | Reopen a completed to-do |
| `get_card_table` | Get a kanban board with columns |
| `get_cards` | Get cards in a column |
| `get_card` | Get details of a specific card |
| `create_card` | Create a new card |
| `update_card` | Update a card |
| `move_card` | Move a card between columns |
| `get_comments` | Get comments on any recording |
| `add_comment` | Post a comment on any recording |

## Prerequisites

- Node.js >= 18
- A Basecamp account with API access

## Setup

### 1. Register a Basecamp OAuth App

1. Go to [launchpad.37signals.com/integrations](https://launchpad.37signals.com/integrations)
2. Register a new application
3. Set the redirect URI to `http://localhost:9292/callback`

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` with your Basecamp OAuth credentials:

```
BASECAMP_CLIENT_ID=your_client_id_here
BASECAMP_CLIENT_SECRET=your_client_secret_here
```

### 4. Authenticate

```bash
export BASECAMP_CLIENT_ID=your_client_id
export BASECAMP_CLIENT_SECRET=your_client_secret
npm run auth
```

This opens a browser for Basecamp OAuth authorization and saves tokens locally.

### 5. Build

```bash
npm run build
```

## Usage

### With Claude Code

Add to your Claude Code MCP settings (`~/.claude/settings.json`):

```json
{
  "mcpServers": {
    "basecamp": {
      "command": "node",
      "args": ["/path/to/basecamp-mcp/dist/index.js"]
    }
  }
}
```

### Development

```bash
npm run dev
```

## License

MIT
