import { readFile, writeFile } from "fs/promises";
import { resolve } from "path";
import { fileURLToPath } from "url";
import { dirname } from "path";
import type { OAuthTokens, AuthorizationInfo } from "./types.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const TOKEN_PATH = resolve(__dirname, "..", "oauth_tokens.json");

const OAUTH_BASE = "https://launchpad.37signals.com";
const API_BASE = "https://3.basecampapi.com";
const USER_AGENT = "BasecampMCP (rajendra@envision-next.com)";

export class BasecampClient {
  private tokens: OAuthTokens | null = null;
  private accountId: string | null = null;
  private clientId: string;
  private clientSecret: string;

  constructor() {
    this.clientId = process.env.BASECAMP_CLIENT_ID || "";
    this.clientSecret = process.env.BASECAMP_CLIENT_SECRET || "";
  }

  // Load tokens from disk
  async loadTokens(): Promise<void> {
    try {
      const raw = await readFile(TOKEN_PATH, "utf-8");
      this.tokens = JSON.parse(raw);
    } catch {
      throw new Error(
        "No OAuth tokens found. Run `npm run auth` to authenticate with Basecamp."
      );
    }
  }

  // Save tokens to disk
  private async saveTokens(): Promise<void> {
    if (!this.tokens) return;
    await writeFile(TOKEN_PATH, JSON.stringify(this.tokens, null, 2));
  }

  // Refresh the access token if expired
  private async refreshIfNeeded(): Promise<void> {
    if (!this.tokens) throw new Error("Not authenticated");
    if (Date.now() < this.tokens.expires_at - 60_000) return; // 1 min buffer

    const resp = await fetch(`${OAUTH_BASE}/authorization/token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        grant_type: "refresh_token",
        refresh_token: this.tokens.refresh_token,
        client_id: this.clientId,
        client_secret: this.clientSecret,
      }),
    });

    if (!resp.ok) {
      throw new Error(`Token refresh failed: ${resp.status} ${await resp.text()}`);
    }

    const data = await resp.json();
    this.tokens = {
      access_token: data.access_token,
      refresh_token: data.refresh_token || this.tokens.refresh_token,
      expires_at: Date.now() + data.expires_in * 1000,
    };
    await this.saveTokens();
  }

  // Discover the account ID from authorization info
  async ensureAccountId(): Promise<string> {
    if (this.accountId) return this.accountId;

    await this.refreshIfNeeded();
    const resp = await fetch(`${OAUTH_BASE}/authorization.json`, {
      headers: {
        Authorization: `Bearer ${this.tokens!.access_token}`,
        "User-Agent": USER_AGENT,
      },
    });

    if (!resp.ok) {
      throw new Error(`Failed to get authorization info: ${resp.status}`);
    }

    const info: AuthorizationInfo = await resp.json();
    const bcAccount = info.accounts.find((a) => a.product === "bc3");
    if (!bcAccount) {
      throw new Error("No Basecamp 4 account found for this user");
    }

    this.accountId = String(bcAccount.id);
    return this.accountId;
  }

  // Core API request method
  async request<T>(path: string, options?: RequestInit): Promise<T> {
    await this.loadTokens();
    await this.refreshIfNeeded();
    const accountId = await this.ensureAccountId();

    const url = `${API_BASE}/${accountId}/${path.replace(/^\//, "")}`;
    const resp = await fetch(url, {
      ...options,
      headers: {
        Authorization: `Bearer ${this.tokens!.access_token}`,
        "User-Agent": USER_AGENT,
        "Content-Type": "application/json",
        ...options?.headers,
      },
    });

    if (!resp.ok) {
      const body = await resp.text();
      throw new Error(`Basecamp API ${resp.status}: ${body}`);
    }

    // 204 No Content
    if (resp.status === 204) return {} as T;

    return resp.json() as Promise<T>;
  }

  async get<T>(path: string): Promise<T> {
    return this.request<T>(path, { method: "GET" });
  }

  async post<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>(path, {
      method: "POST",
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  async put<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>(path, {
      method: "PUT",
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  async delete<T>(path: string): Promise<T> {
    return this.request<T>(path, { method: "DELETE" });
  }
}
