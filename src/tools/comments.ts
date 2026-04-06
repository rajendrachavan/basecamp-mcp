import { BasecampClient } from "../client.js";
import type { Comment } from "../types.js";

export function registerCommentTools(client: BasecampClient) {
  return {
    get_comments: {
      description:
        "Get all comments on a card, to-do, or any recording. Use the recording ID (same as card/todo ID).",
      inputSchema: {
        type: "object" as const,
        properties: {
          recording_id: {
            type: "number",
            description: "The recording ID (card ID, todo ID, message ID, etc.)",
          },
        },
        required: ["recording_id"],
      },
      handler: async (args: { recording_id: number }) => {
        const data = await client.get<Comment[]>(
          `recordings/${args.recording_id}/comments.json`
        );
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(
                {
                  count: data.length,
                  comments: data.map(formatComment),
                },
                null,
                2
              ),
            },
          ],
        };
      },
    },

    add_comment: {
      description:
        "Post a comment on a card, to-do, or any recording. Subscribers will be notified.",
      inputSchema: {
        type: "object" as const,
        properties: {
          recording_id: {
            type: "number",
            description: "The recording ID to comment on",
          },
          content: {
            type: "string",
            description:
              "Comment body in HTML. Supports basic tags: <div>, <br>, <strong>, <em>, <a>, <ul>, <ol>, <li>, <blockquote>, <pre>, <h1>-<h4>.",
          },
        },
        required: ["recording_id", "content"],
      },
      handler: async (args: { recording_id: number; content: string }) => {
        const data = await client.post<Comment>(
          `recordings/${args.recording_id}/comments.json`,
          { content: args.content }
        );
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(
                {
                  message: "Comment posted",
                  comment: formatComment(data),
                },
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

function formatComment(c: any) {
  return {
    id: c.id,
    author: c.creator?.name,
    content: c.content,
    created_at: c.created_at,
    parent: c.parent?.title,
    project: c.bucket?.name,
    app_url: c.app_url,
  };
}
