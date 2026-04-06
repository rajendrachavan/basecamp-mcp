import { BasecampClient } from "../client.js";
import type { CardTable, Card } from "../types.js";

export function registerCardTools(client: BasecampClient) {
  return {
    get_card_table: {
      description:
        "Get the kanban board (card table) for a project. Returns all columns with card counts.",
      inputSchema: {
        type: "object" as const,
        properties: {
          card_table_id: {
            type: "number",
            description:
              "The card table ID. Find it via get_projects → dock item with name 'kanban_board'.",
          },
        },
        required: ["card_table_id"],
      },
      handler: async (args: { card_table_id: number }) => {
        const data = await client.get<CardTable>(
          `card_tables/${args.card_table_id}.json`
        );
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(
                {
                  id: data.id,
                  title: data.title,
                  project: data.bucket?.name,
                  columns: data.lists?.map((col) => ({
                    id: col.id,
                    title: col.title,
                    cards_count: col.cards_count,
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

    get_cards: {
      description: "Get all cards in a kanban column.",
      inputSchema: {
        type: "object" as const,
        properties: {
          column_id: {
            type: "number",
            description: "The column (list) ID from get_card_table",
          },
        },
        required: ["column_id"],
      },
      handler: async (args: { column_id: number }) => {
        const data = await client.get<Card[]>(
          `card_tables/lists/${args.column_id}/cards.json`
        );
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(
                {
                  count: data.length,
                  cards: data.map(formatCard),
                },
                null,
                2
              ),
            },
          ],
        };
      },
    },

    get_card: {
      description: "Get full details of a specific card including description and assignees.",
      inputSchema: {
        type: "object" as const,
        properties: {
          card_id: {
            type: "number",
            description: "The card ID",
          },
        },
        required: ["card_id"],
      },
      handler: async (args: { card_id: number }) => {
        const data = await client.get<Card>(`card_tables/cards/${args.card_id}.json`);
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(formatCard(data), null, 2),
            },
          ],
        };
      },
    },

    move_card: {
      description:
        "Move a card to a different kanban column (stage). Use this to transition a task to the next status.",
      inputSchema: {
        type: "object" as const,
        properties: {
          card_id: {
            type: "number",
            description: "The card ID to move",
          },
          column_id: {
            type: "number",
            description: "The destination column ID",
          },
          position: {
            type: "number",
            description: "Position in the column (1-indexed, default: 1 = top)",
          },
        },
        required: ["card_id", "column_id"],
      },
      handler: async (args: { card_id: number; column_id: number; position?: number }) => {
        await client.post(`card_tables/cards/${args.card_id}/moves.json`, {
          column_id: args.column_id,
          position: args.position || 1,
        });
        return {
          content: [
            {
              type: "text" as const,
              text: `Card ${args.card_id} moved to column ${args.column_id} at position ${args.position || 1}.`,
            },
          ],
        };
      },
    },

    create_card: {
      description:
        "Create a new card on a kanban board column. Use get_card_table to find column IDs, and get_people for assignee IDs.",
      inputSchema: {
        type: "object" as const,
        properties: {
          column_id: {
            type: "number",
            description: "The column (list) ID to create the card in. Get from get_card_table.",
          },
          title: {
            type: "string",
            description: "Card title",
          },
          content: {
            type: "string",
            description: "HTML description (optional)",
          },
          due_on: {
            type: "string",
            description: "Due date in YYYY-MM-DD format (optional)",
          },
          assignee_ids: {
            type: "array",
            items: { type: "number" },
            description: "Array of person IDs to assign. Use get_people to find IDs.",
          },
          notify: {
            type: "boolean",
            description: "Notify assignees (default: false)",
          },
        },
        required: ["column_id", "title"],
      },
      handler: async (args: {
        column_id: number;
        title: string;
        content?: string;
        due_on?: string;
        assignee_ids?: number[];
        notify?: boolean;
      }) => {
        const { column_id, ...body } = args;
        const data = await client.post<Card>(
          `card_tables/lists/${column_id}/cards.json`,
          body
        );
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(
                { message: "Card created", card: formatCard(data) },
                null,
                2
              ),
            },
          ],
        };
      },
    },

    update_card: {
      description:
        "Update a card's title, description, due date, or assignees. Use assignee_ids to reassign.",
      inputSchema: {
        type: "object" as const,
        properties: {
          card_id: {
            type: "number",
            description: "The card ID to update",
          },
          title: {
            type: "string",
            description: "New title (optional)",
          },
          content: {
            type: "string",
            description: "New HTML description (optional)",
          },
          due_on: {
            type: "string",
            description: "Due date in YYYY-MM-DD format (optional)",
          },
          assignee_ids: {
            type: "array",
            items: { type: "number" },
            description: "Array of person IDs to assign. Use get_people to find IDs.",
          },
        },
        required: ["card_id"],
      },
      handler: async (args: {
        card_id: number;
        title?: string;
        content?: string;
        due_on?: string;
        assignee_ids?: number[];
      }) => {
        const body: Record<string, unknown> = {};
        if (args.title !== undefined) body.title = args.title;
        if (args.content !== undefined) body.content = args.content;
        if (args.due_on !== undefined) body.due_on = args.due_on;
        if (args.assignee_ids !== undefined) body.assignee_ids = args.assignee_ids;

        const data = await client.put<Card>(
          `card_tables/cards/${args.card_id}.json`,
          body
        );
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(
                { message: "Card updated", card: formatCard(data) },
                null,
                2
              ),
            },
          ],
        };
      },
    },
  };
}

function formatCard(c: any) {
  return {
    id: c.id,
    title: c.title,
    content: c.content,
    due_on: c.due_on,
    completed: c.completed,
    assignees: c.assignees?.map((p: any) => ({ id: p.id, name: p.name })),
    column: c.parent?.title,
    comment_count: c.comment_count,
    creator: c.creator?.name,
    app_url: c.app_url,
  };
}
