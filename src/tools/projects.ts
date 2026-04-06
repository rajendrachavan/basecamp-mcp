import { BasecampClient } from "../client.js";
import type { Project, Person } from "../types.js";

export function registerProjectTools(client: BasecampClient) {
  return {
    get_projects: {
      description: "List all active Basecamp projects I have access to.",
      inputSchema: {
        type: "object" as const,
        properties: {},
      },
      handler: async () => {
        const data = await client.get<Project[]>("projects.json");
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(
                {
                  count: data.length,
                  projects: data.map((p) => ({
                    id: p.id,
                    name: p.name,
                    description: p.description,
                    purpose: p.purpose,
                    app_url: p.app_url,
                    tools: p.dock
                      ?.filter((d) => d.enabled)
                      .map((d) => ({ name: d.name, title: d.title, id: d.id })),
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

    get_people: {
      description: "List all people on a specific project. Useful for finding person IDs for assignment.",
      inputSchema: {
        type: "object" as const,
        properties: {
          project_id: {
            type: "number",
            description: "The project (bucket) ID",
          },
        },
        required: ["project_id"],
      },
      handler: async (args: { project_id: number }) => {
        const data = await client.get<Person[]>(
          `projects/${args.project_id}/people.json`
        );
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(
                {
                  count: data.length,
                  people: data.map((p) => ({
                    id: p.id,
                    name: p.name,
                    email: p.email_address,
                    title: p.title,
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
  };
}
