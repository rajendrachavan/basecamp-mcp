/**
 * Interactive OAuth setup script.
 * Run: npm run auth
 *
 * Prerequisites:
 *   1. Register your app at https://launchpad.37signals.com/integrations
 *   2. Set env vars: BASECAMP_CLIENT_ID, BASECAMP_CLIENT_SECRET
 *   3. Use redirect URI: http://localhost:9292/callback
 */

import { createServer } from "http";
import { execFile } from "child_process";
import { writeFile } from "fs/promises";
import { resolve } from "path";
import { fileURLToPath } from "url";
import { dirname } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const CLIENT_ID = process.env.BASECAMP_CLIENT_ID;
const CLIENT_SECRET = process.env.BASECAMP_CLIENT_SECRET;
const REDIRECT_URI = "http://localhost:9292/callback";
const TOKEN_PATH = resolve(__dirname, "..", "oauth_tokens.json");

if (!CLIENT_ID || !CLIENT_SECRET) {
  console.error("Error: Set BASECAMP_CLIENT_ID and BASECAMP_CLIENT_SECRET environment variables.");
  console.error("");
  console.error("Steps:");
  console.error("  1. Go to https://launchpad.37signals.com/integrations");
  console.error("  2. Register a new application");
  console.error("  3. Set redirect URI to: http://localhost:9292/callback");
  console.error("  4. Export the client ID and secret:");
  console.error("     export BASECAMP_CLIENT_ID=your_client_id");
  console.error("     export BASECAMP_CLIENT_SECRET=your_client_secret");
  process.exit(1);
}

const authUrl =
  `https://launchpad.37signals.com/authorization/new` +
  `?response_type=code&client_id=${CLIENT_ID}&redirect_uri=${encodeURIComponent(REDIRECT_URI)}`;

console.log("Opening Basecamp authorization page...");
console.log("");
console.log("If it doesn't open automatically, visit:");
console.log(authUrl);
console.log("");

// Open browser safely using execFile (no shell injection)
const openCmd =
  process.platform === "darwin"
    ? "open"
    : process.platform === "win32"
      ? "start"
      : "xdg-open";
execFile(openCmd, [authUrl], (err) => {
  if (err) console.log("Could not open browser automatically. Please visit the URL above.");
});

// Start local server to catch the callback
const server = createServer(async (req, res) => {
  const url = new URL(req.url!, `http://localhost:9292`);

  if (url.pathname !== "/callback") {
    res.writeHead(404);
    res.end("Not found");
    return;
  }

  const code = url.searchParams.get("code");
  if (!code) {
    res.writeHead(400);
    res.end("Missing authorization code");
    return;
  }

  try {
    // Exchange code for tokens
    const tokenResp = await fetch(
      "https://launchpad.37signals.com/authorization/token",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          grant_type: "authorization_code",
          client_id: CLIENT_ID,
          redirect_uri: REDIRECT_URI,
          client_secret: CLIENT_SECRET,
          code,
        }),
      }
    );

    if (!tokenResp.ok) {
      const errText = await tokenResp.text();
      throw new Error(`Token exchange failed: ${tokenResp.status} — ${errText}`);
    }

    const data = await tokenResp.json();
    const tokens = {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: Date.now() + data.expires_in * 1000,
    };

    await writeFile(TOKEN_PATH, JSON.stringify(tokens, null, 2));

    // Verify by fetching user info
    const authResp = await fetch(
      "https://launchpad.37signals.com/authorization.json",
      { headers: { Authorization: `Bearer ${tokens.access_token}` } }
    );
    const authInfo = await authResp.json();

    console.log("");
    console.log(`Authenticated as: ${authInfo.identity.first_name} ${authInfo.identity.last_name} (${authInfo.identity.email_address})`);
    console.log(`Accounts: ${authInfo.accounts.map((a: any) => `${a.name} [${a.product}]`).join(", ")}`);
    console.log(`Tokens saved to: ${TOKEN_PATH}`);

    res.writeHead(200, { "Content-Type": "text/html" });
    res.end(`
      <html><body style="font-family: system-ui; text-align: center; padding: 60px;">
        <h1>Authenticated!</h1>
        <p>Logged in as <strong>${authInfo.identity.first_name} ${authInfo.identity.last_name}</strong></p>
        <p>You can close this tab and return to your terminal.</p>
      </body></html>
    `);

    setTimeout(() => {
      server.close();
      process.exit(0);
    }, 1000);
  } catch (err: any) {
    console.error("Authentication failed:", err.message);
    res.writeHead(500);
    res.end(`Authentication failed: ${err.message}`);
    server.close();
    process.exit(1);
  }
});

server.listen(9292, () => {
  console.log("Waiting for Basecamp callback on http://localhost:9292/callback ...");
});
