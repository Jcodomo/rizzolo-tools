// Local bridge: lets the Rizzolo tools use YOUR Claude Code login (no API key).
// Run:  node claude-bridge.mjs     (needs Node 18+ and `claude` logged in)
// Listens on 127.0.0.1 only and accepts requests only from the allowed origins below.
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

const PORT = Number(process.env.BRIDGE_PORT || 8799);
const ALLOWED = (process.env.BRIDGE_ORIGINS || "https://jcodomo.github.io").split(",");
const isLocal = o => /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o || "");
const EXT = { "application/pdf": "pdf", "image/png": "png", "image/jpeg": "jpg", "image/gif": "gif", "image/webp": "webp" };
const TIMEOUT_MS = 180000;

function cors(req, res) {
  const o = req.headers.origin;
  if (o && (ALLOWED.includes(o) || isLocal(o))) {
    res.setHeader("Access-Control-Allow-Origin", o);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Headers", "content-type");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Private-Network", "true");
    return true;
  }
  return !o; // no Origin (curl) is fine; a foreign Origin is not
}
const send = (res, code, obj) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(obj)); };

function runClaude({ system, user, history, file, model }) {
  return new Promise((resolve, reject) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rzbridge-"));
    const clean = () => fs.rm(dir, { recursive: true, force: true }, () => {});
    const sysFile = path.join(dir, "system.txt");
    fs.writeFileSync(sysFile, system || "You are a helpful assistant.");
    const args = ["-p", "--output-format", "text", "--no-session-persistence", "--disable-slash-commands",
      "--setting-sources", "local", "--system-prompt-file", sysFile];
    if (model && /^claude-[a-z0-9-]+$/.test(model)) args.push("--model", model);
    let prompt = "";
    for (const m of history || []) prompt += (m.role === "assistant" ? "Assistant: " : "User: ") + m.content + "\n\n";
    if (file && file.base64 && EXT[file.mediaType]) {
      const fp = path.join(dir, "attachment." + EXT[file.mediaType]);
      fs.writeFileSync(fp, Buffer.from(file.base64, "base64"));
      args.push("--add-dir", dir);
      prompt += "The attached document is at: " + fp + "\nRead it fully (all pages) with the Read tool before answering.\n\n";
    }
    args.push("--tools", "Read", "--allowedTools", "Read"); // Read only; nothing else can run
    prompt += user || "";
    const child = spawn("claude", args, { cwd: dir, shell: process.platform === "win32", windowsHide: true });
    let out = "", err = "";
    const t = setTimeout(() => { child.kill(); reject(new Error("Claude took too long (3 min)")); }, TIMEOUT_MS);
    child.stdout.on("data", d => out += d);
    child.stderr.on("data", d => err += d);
    child.on("error", e => { clearTimeout(t); clean(); reject(e); });
    child.on("close", code => { clearTimeout(t); clean(); code === 0 && out.trim() ? resolve(out.trim()) : reject(new Error((err || out || "claude exited " + code).slice(0, 400))); });
    child.stdin.end(prompt);
  });
}

http.createServer(async (req, res) => {
  if (!cors(req, res)) return send(res, 403, { error: "origin not allowed" });
  if (req.method === "OPTIONS") { res.writeHead(204); return res.end(); }
  if (req.method === "GET" && req.url === "/health") return send(res, 200, { ok: true, bridge: "claude-code" });
  if (req.method === "POST" && req.url === "/ask") {
    let body = "";
    for await (const c of req) { body += c; if (body.length > 60e6) return send(res, 413, { error: "too large" }); }
    try { send(res, 200, { text: await runClaude(JSON.parse(body)) }); }
    catch (e) { send(res, 500, { error: String(e.message || e) }); }
    return;
  }
  send(res, 404, { error: "not found" });
}).listen(PORT, "127.0.0.1", () => console.log("Claude bridge ready on http://127.0.0.1:" + PORT + "  (Ctrl+C to stop)"));
