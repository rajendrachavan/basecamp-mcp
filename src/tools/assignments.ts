import { BasecampClient } from "../client.js";
import type { AssignmentsResponse, NotificationsResponse } from "../types.js";

export function registerAssignmentTools(client: BasecampClient) {
  return {
    get_my_assignments: {
      description:
        "Get all tasks (todos + cards) assigned to me across all projects. Returns priorities and non-priorities.",
      inputSchema: {
        type: "object" as const,
        properties: {},
      },
      handler: async () => {
        const data = await client.get<AssignmentsResponse>("my/assignments.json");
        const total = data.priorities.length + data.non_priorities.length;
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(
                {
                  summary: `${data.priorities.length} priorities, ${data.non_priorities.length} others (${total} total)`,
                  priorities: data.priorities.map(formatAssignment),
                  non_priorities: data.non_priorities.map(formatAssignment),
                },
                null,
                2
              ),
            },
          ],
        };
      },
    },

    get_my_due_assignments: {
      description:
        'Get assignments due by scope: "overdue", "due_today", "due_tomorrow", "due_later_this_week", "due_next_week", "due_later".',
      inputSchema: {
        type: "object" as const,
        properties: {
          scope: {
            type: "string",
            enum: ["overdue", "due_today", "due_tomorrow", "due_later_this_week", "due_next_week", "due_later"],
            description: "Due date scope filter (default: overdue)",
          },
        },
      },
      handler: async (args: { scope?: string }) => {
        const scope = args.scope || "overdue";
        const data = await client.get<any[]>(`my/assignments/due.json?scope=${scope}`);
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(
                {
                  scope,
                  count: data.length,
                  assignments: data.map(formatAssignment),
                },
                null,
                2
              ),
            },
          ],
        };
      },
    },

    get_my_notifications: {
      description:
        "Get my notification inbox — unreads, reads, and memories. Shows new assignments, comments, mentions.",
      inputSchema: {
        type: "object" as const,
        properties: {
          page: {
            type: "number",
            description: "Page number for read items (default: 1)",
          },
        },
      },
      handler: async (args: { page?: number }) => {
        const page = args.page || 1;
        const data = await client.get<NotificationsResponse>(
          `my/readings.json?page=${page}`
        );
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(
                {
                  summary: `${data.unreads.length} unread, ${data.reads.length} read, ${data.memories.length} memories`,
                  unreads: data.unreads.map(formatNotification),
                  reads: data.reads.map(formatNotification),
                },
                null,
                2
              ),
            },
          ],
        };
      },
    },

    mark_notifications_read: {
      description: "Mark specific notifications as read by their readable_sgid values.",
      inputSchema: {
        type: "object" as const,
        properties: {
          readable_sgids: {
            type: "array",
            items: { type: "string" },
            description: "Array of readable_sgid values from notifications",
          },
        },
        required: ["readable_sgids"],
      },
      handler: async (args: { readable_sgids: string[] }) => {
        await client.put("my/unreads.json", { readables: args.readable_sgids });
        return {
          content: [
            {
              type: "text" as const,
              text: `Marked ${args.readable_sgids.length} notification(s) as read.`,
            },
          ],
        };
      },
    },
  };
}

function formatAssignment(a: any) {
  return {
    id: a.id,
    content: a.content,
    type: a.type,
    project: a.bucket?.name,
    due_on: a.due_on,
    starts_on: a.starts_on,
    completed: a.completed,
    comments_count: a.comments_count,
    assignees: a.assignees?.map((p: any) => p.name),
    parent: a.parent?.title,
    app_url: a.app_url,
  };
}

function formatNotification(n: any) {
  return {
    id: n.id,
    section: n.section,
    title: n.title,
    type: n.type,
    project: n.bucket_name,
    creator: n.creator?.name,
    excerpt: n.content_excerpt,
    unread_count: n.unread_count,
    created_at: n.created_at,
    readable_sgid: n.readable_sgid,
    app_url: n.app_url,
  };
}
