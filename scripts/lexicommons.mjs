// npm run lexicommons:check   checks every sentence with Lexicommons and keeps nothing
// npm run lexicommons:push    sends what changed: new sentences added, changed ones replaced (progress stays with
//                             each id), and the pack's name, words and patterns brought up to date
//   -- --dry-run              (push) says what it would send, and sends nothing
//
// Needs a personal token in .env as LEXICOMMONS_TOKEN (Lexicommons: AI → Connection → Personal tokens).
import { existsSync } from "node:fs";
import { checkCourse, lexicommonsPack, loadCourse, sameItem, samePattern } from "./course.mjs";

const BATCH = 100;
const envFile = new URL("../.env", import.meta.url).pathname;
if (existsSync(envFile)) process.loadEnvFile(envFile);
const URL_ = process.env.LEXICOMMONS_URL ?? "https://lexicommons.com/mcp";
const TOKEN = process.env.LEXICOMMONS_TOKEN;

// ── A small MCP client: JSON-RPC over HTTP, answered as JSON or as server-sent events ──────────────
let session = null;
let nextId = 1;

async function rpc(method, params, { notify = false } = {}) {
  const id = notify ? undefined : nextId++;
  const response = await fetch(URL_, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      "MCP-Protocol-Version": "2025-06-18",
      ...(session ? { "Mcp-Session-Id": session } : {}),
    },
    body: JSON.stringify({ jsonrpc: "2.0", method, params, ...(notify ? {} : { id }) }),
  });
  session = response.headers.get("mcp-session-id") ?? session;
  if (response.status === 401)
    throw new Error(
      "Lexicommons refused the token: make a new one (AI → Connection → Personal tokens) and put it in .env."
    );
  if (!response.ok && response.status !== 202)
    throw new Error(`${method}: HTTP ${response.status} ${await response.text()}`);
  if (notify) return null;

  const type = response.headers.get("content-type") ?? "";
  const text = await response.text();
  const messages = type.includes("text/event-stream")
    ? text
        .split("\n")
        .filter((line) => line.startsWith("data:"))
        .map((line) => JSON.parse(line.slice(5)))
    : [JSON.parse(text)];
  const message = messages.find((m) => m.id === id);
  if (!message) throw new Error(`${method}: no answer`);
  if (message.error) throw new Error(`${method}: ${message.error.message}`);
  return message.result;
}

async function connect() {
  if (!TOKEN) {
    console.error(
      "No LEXICOMMONS_TOKEN. Make a personal token in Lexicommons (AI → Connection → Personal tokens), then put it in .env:\n\n  LEXICOMMONS_TOKEN=…\n"
    );
    process.exit(1);
  }
  await rpc("initialize", {
    protocolVersion: "2025-06-18",
    capabilities: {},
    clientInfo: { name: "toki-pona-course", version: "1.0.0" },
  });
  await rpc("notifications/initialized", {}, { notify: true });
}

/** Calls a tool; its answer is JSON in a text block. A refusal throws with what Lexicommons said. */
async function tool(name, args) {
  const result = await rpc("tools/call", { name, arguments: args });
  const text = (result.content ?? []).map((block) => block.text ?? "").join("\n");
  if (result.isError) throw new Error(`${name}: ${text}`);
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

// ── What's there now ─────────────────────────────────────────────────────────────────────────────
async function remotePack(packId) {
  const listed = await tool("list_packs", {});
  if (!Array.isArray(listed?.yours))
    throw new Error(`list_packs answered in a shape this script doesn't know: ${JSON.stringify(listed).slice(0, 200)}`);
  if (!listed.yours.some((pack) => (pack.pack_id ?? pack.id) === packId)) return null;
  let first = null;
  const items = [];
  for (let offset = 0; ; offset += 200) {
    const page = await tool("get_pack", { pack_id: packId, offset, limit: 200 });
    if (!Array.isArray(page?.items))
      throw new Error(`get_pack answered in a shape this script doesn't know: ${JSON.stringify(page).slice(0, 200)}`);
    first ??= page;
    items.push(...page.items);
    if (page.items.length < 200) break;
  }
  const strip = (id) => id.replace(`${packId}.`, "");
  const patterns = Object.fromEntries(
    Object.entries(first.patterns ?? {}).map(([id, p]) => [strip(id), { ...p, after: p.after?.map(strip) }])
  );
  return { ...first, patterns, items };
}

const batches = (list) =>
  Array.from({ length: Math.ceil(list.length / BATCH) }, (_, i) => list.slice(i * BATCH, (i + 1) * BATCH));
const say = (lines) => lines.forEach((line) => console.log(line));

// ── check ───────────────────────────────────────────────────────────────────────────────────────
async function check(pack, remote) {
  const where = remote ? { pack_id: pack.pack_id } : { language: pack.language, language_def: pack.language_def };
  let ok = true;
  for (const items of batches(pack.items)) {
    const answer = await tool("check_items", { ...where, words: pack.words, patterns: pack.patterns, items });
    for (const error of answer.errors ?? [])
      console.error(`  ✗ ${typeof error === "string" ? error : JSON.stringify(error)}`);
    for (const warning of answer.warnings ?? [])
      console.warn(`  ! ${typeof warning === "string" ? warning : JSON.stringify(warning)}`);
    ok &&= answer.ok;
  }
  console.log(
    ok
      ? `✓ Lexicommons takes all ${pack.items.length} sentences.`
      : "✗ Lexicommons refused some: fix them and check again."
  );
  if (!ok) process.exit(1);
}

// ── push ────────────────────────────────────────────────────────────────────────────────────────
async function push(pack, remote, { dryRun }) {
  if (!remote) {
    const [first, ...rest] = batches(pack.items);
    say([`New pack "${pack.name}": ${pack.items.length} sentences.`]);
    if (dryRun) return;
    const { pack_id, language, language_def, name, about, words, patterns } = pack;
    console.log(
      `  ${(await tool("create_pack", { pack_id, language, language_def, name, about, words, patterns, items: first })).did}`
    );
    for (const items of rest) console.log(`  ${(await tool("add_items", { pack_id, items })).did ?? "added"}`);
    return;
  }

  const theirs = new Map(remote.items.map((item) => [item.id, item]));
  const added = pack.items.filter((item) => !theirs.has(item.id));
  const changed = pack.items.filter(
    (item) => theirs.has(item.id) && !sameItem(item, theirs.get(item.id), pack.pack_id)
  );
  const ours = new Set(pack.items.map((item) => item.id));
  const onlyTheirs = remote.items.filter((item) => !ours.has(item.id)).map((item) => item.id);

  const words = Object.fromEntries(
    Object.entries(pack.words).filter(([word, gloss]) => remote.words?.[word] !== gloss)
  );
  const patterns = Object.fromEntries(
    Object.entries(pack.patterns).filter(
      ([id, pattern]) => !remote.patterns[id] || !samePattern(pattern, remote.patterns[id])
    )
  );
  const details = {
    ...(remote.name !== pack.name ? { name: pack.name } : {}),
    ...(remote.about !== pack.about ? { about: pack.about } : {}),
  };
  const packChanges = Object.keys(words).length || Object.keys(patterns).length || Object.keys(details).length;

  say([
    `${pack.name}: ${added.length} new, ${changed.length} changed, ${pack.items.length - added.length - changed.length} the same.`,
    ...added.map((item) => `  + ${item.sentence}`),
    ...changed.map((item) => `  ~ ${item.sentence}`),
    ...Object.keys(words).map((word) => `  word ${word}: ${pack.words[word]}`),
    ...Object.keys(patterns).map((id) => `  pattern ${id}: ${pack.patterns[id].name}`),
    ...Object.entries(details).map(([key, value]) => `  ${key}: ${value}`),
    ...(onlyTheirs.length ? [`  Only in Lexicommons, left as they are: ${onlyTheirs.join(", ")}`] : []),
  ]);
  if (dryRun || (!added.length && !changed.length && !packChanges)) return;

  // The pack's words and patterns go first, so the sentences that need them pass.
  if (packChanges)
    console.log(
      `  ${(await tool("update_pack", { pack_id: pack.pack_id, ...details, words, patterns })).did ?? "updated the pack"}`
    );
  for (const items of batches(changed))
    console.log(`  ${(await tool("update_items", { pack_id: pack.pack_id, items })).did ?? "updated"}`);
  for (const items of batches(added))
    console.log(`  ${(await tool("add_items", { pack_id: pack.pack_id, items })).did ?? "added"}`);
}

// ── main ────────────────────────────────────────────────────────────────────────────────────────
const [command, ...flags] = process.argv.slice(2);
const course = loadCourse();
const problems = checkCourse(course);
if (problems.length) {
  console.error("Fix the course first (npm run build lists the problems).");
  process.exit(1);
}
const pack = lexicommonsPack(course);

try {
  await connect();
  const remote = await remotePack(pack.pack_id);
  if (command === "check") await check(pack, remote);
  else if (command === "push") await push(pack, remote, { dryRun: flags.includes("--dry-run") });
  else throw new Error("Use check or push.");
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
