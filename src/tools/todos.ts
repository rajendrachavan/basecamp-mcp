import { BasecampClient } from "../client.js";
import type { TodoList, Todo } from "../types.js";

export function registerTodoTools(client: BasecampClient) {
  return {
    get_todolists: {
      description: "Get all to-do lists in a project's todoset.",
      inputSchema: {
        type: "object" as const,
        properties: {
          todoset_id: {
            type: "number",
            description:
              "The todoset ID. Find it via get_projects → dock item with name 'todoset'.",
          },
        },
        required: ["todoset_id"],
      },
      handler: async (args: { todoset_id: number }) => {
        const data = await client.get<TodoList[]>(
          `todosets/${args.todoset_id}/todolists.json`
        );
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(
                {
                  count: data.length,
                  todolists: data.map((tl) => ({
                    id: tl.id,
                    name: tl.name || tl.title,
                    description: tl.description,
                    completed: tl.completed,
                    completed_ratio: tl.completed_ratio,
                    project: tl.bucket?.name,
                    app_url: tl.app_url,
                  })),
                },
                null,
                2
              ),
            },
          ],
        };
      },
    },

    get_todos: {
      description: "Get all to-dos in a specific to-do list.",
      inputSchema: {
        type: "object" as const,
        properties: {
          todolist_id: {
            type: "number",
            description: "The to-do list ID from get_todolists",
          },
          completed: {
            type: "boolean",
            description: "If true, return only completed todos (default: false = active)",
          },
        },
        required: ["todolist_id"],
      },
      handler: async (args: { todolist_id: number; completed?: boolean }) => {
        const qs = args.completed ? "?completed=true" : "";
        const data = await client.get<Todo[]>(
          `todolists/${args.todolist_id}/todos.json${qs}`
        );
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(
                {
                  count: data.length,
                  todos: data.map(formatTodo),
                },
                null,
                2
              ),
            },
          ],
        };
      },
    },

    get_todo: {
      description: "Get full details of a specific to-do item.",
      inputSchema: {
        type: "object" as const,
        properties: {
          todo_id: {
            type: "number",
            description: "The to-do ID",
          },
        },
        required: ["todo_id"],
      },
      handler: async (args: { todo_id: number }) => {
        const data = await client.get<Todo>(`todos/${args.todo_id}.json`);
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(formatTodo(data), null, 2),
            },
          ],
        };
      },
    },

    create_todo: {
      description:
        "Create a new to-do in a to-do list. Use get_todolists to find list IDs, and get_people for assignee IDs.",
      inputSchema: {
        type: "object" as const,
        properties: {
          todolist_id: {
            type: "number",
            description: "The to-do list ID to create the to-do in. Get from get_todolists.",
          },
          content: {
            type: "string",
            description: "What the to-do is for (title)",
          },
          description: {
            type: "string",
            description: "HTML details about the to-do (optional)",
          },
          due_on: {
            type: "string",
            description: "Due date in YYYY-MM-DD format (optional)",
          },
          starts_on: {
            type: "string",
            description: "Start date in YYYY-MM-DD format (optional)",
          },
          assignee_ids: {
            type: "array",
            items: { type: "number" },
            description: "Array of person IDs to assign",
          },
          completion_subscriber_ids: {
            type: "array",
            items: { type: "number" },
            description: "Array of person IDs to notify on completion (optional)",
          },
          notify: {
            type: "boolean",
            description: "Notify assignees (default: false)",
          },
        },
        required: ["todolist_id", "content"],
      },
      handler: async (args: {
        todolist_id: number;
        content: string;
        description?: string;
        due_on?: string;
        starts_on?: string;
        assignee_ids?: number[];
        completion_subscriber_ids?: number[];
        notify?: boolean;
      }) => {
        const { todolist_id, ...body } = args;
        const data = await client.post<Todo>(
          `todolists/${todolist_id}/todos.json`,
          body
        );
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(
                { message: "Todo created", todo: formatTodo(data) },
                null,
                2
              ),
            },
          ],
        };
      },
    },

    update_todo: {
      description:
        "Update a to-do's content, description, dates, or assignees. Use assignee_ids to reassign.",
      inputSchema: {
        type: "object" as const,
        properties: {
          todo_id: {
            type: "number",
            description: "The to-do ID",
          },
          content: {
            type: "string",
            description: "New title/content (optional)",
          },
          description: {
            type: "string",
            description: "New HTML description (optional)",
          },
          due_on: {
            type: "string",
            description: "Due date in YYYY-MM-DD format (optional)",
          },
          starts_on: {
            type: "string",
            description: "Start date in YYYY-MM-DD format (optional)",
          },
          assignee_ids: {
            type: "array",
            items: { type: "number" },
            description: "Array of person IDs to assign",
          },
        },
        required: ["todo_id"],
      },
      handler: async (args: {
        todo_id: number;
        content?: string;
        description?: string;
        due_on?: string;
        starts_on?: string;
        assignee_ids?: number[];
      }) => {
        const { todo_id, ...body } = args;
        const data = await client.put<Todo>(`todos/${todo_id}.json`, body);
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(
                { message: "Todo updated", todo: formatTodo(data) },
                null,
                2
              ),
            },
          ],
        };
      },
    },

    complete_todo: {
      description: "Mark a to-do as completed.",
      inputSchema: {
        type: "object" as const,
        properties: {
          todo_id: {
            type: "number",
            description: "The to-do ID to complete",
          },
        },
        required: ["todo_id"],
      },
      handler: async (args: { todo_id: number }) => {
        await client.post(`todos/${args.todo_id}/completion.json`);
        return {
          content: [
            {
              type: "text" as const,
              text: `Todo ${args.todo_id} marked as completed.`,
            },
          ],
        };
      },
    },

    uncomplete_todo: {
      description: "Reopen a completed to-do.",
      inputSchema: {
        type: "object" as const,
        properties: {
          todo_id: {
            type: "number",
            description: "The to-do ID to reopen",
          },
        },
        required: ["todo_id"],
      },
      handler: async (args: { todo_id: number }) => {
        await client.delete(`todos/${args.todo_id}/completion.json`);
        return {
          content: [
            {
              type: "text" as const,
              text: `Todo ${args.todo_id} reopened.`,
            },
          ],
        };
      },
    },
  };
}

function formatTodo(t: any) {
  return {
    id: t.id,
    content: t.content,
    description: t.description,
    completed: t.completed,
    due_on: t.due_on,
    starts_on: t.starts_on,
    assignees: t.assignees?.map((p: any) => ({ id: p.id, name: p.name })),
    comments_count: t.comments_count,
    project: t.bucket?.name,
    creator: t.creator?.name,
    app_url: t.app_url,
  };
}
