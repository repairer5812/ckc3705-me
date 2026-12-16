// The facts this site publishes about TaskMandate, in one place.
//
// The page's own sections, /mcp/ and /llms.txt say the same things in HTML. tests/site.test.mjs
// compares this list with index.html, so a change on the page that is not made here fails a
// test instead of quietly reaching the assistant.
//
// Keep this file plain data: no wording that changes with a date, a visitor or a price.

export class TaskMandateFacts {
  /** What the product is, as the page's head and hero describe it. */
  static SITE = {
    name: "TaskMandate",
    version: "0.3.0",
    status: "research preview",
    license: "Apache-2.0",
    summary: "An open protocol and developer toolkit that delegates exactly one task on one website to an AI agent, bounded in time and action count, and lets the website verify that permission on its own on every request.",
    audience: "per-task, per-site authorization for AI agents",
    standards: "SD-JWT VC, RFC 9421 HTTP Message Signatures (Web Bot Auth), Ed25519",
    site: "https://ckc3705.me/",
    mcpDocs: "https://ckc3705.me/mcp/",
    privacy: "https://ckc3705.me/privacy/",
    llms: "https://ckc3705.me/llms.txt",
    repository: "https://github.com/repairer5812/task-mandate",
    spec: "https://github.com/repairer5812/task-mandate/blob/main/docs/SPEC.md",
    integration: "https://github.com/repairer5812/task-mandate/blob/main/docs/INTEGRATION.md",
    demo: "https://task-mandate-demo.repairer5812.workers.dev/sim",
    contact: "hello@ckc3705.me",
    publisher: "AI Future Education Lab (인공지능(AI)미래교육연구소), Seoul, Republic of Korea",
  };

  /** The three steps the page's "How it works" section shows. */
  static FLOW = [
    {
      who: "1 · Person",
      title: "Issue the mandate",
      text: "A compact SD-JWT VC naming the agent's public key, the site, the task, the expiry and an optional action limit.",
    },
    {
      who: "2 · Agent",
      title: "Sign every request",
      text: "HTTP Message Signatures (RFC 9421, Web Bot Auth tag) over the actual request, with the mandate in an Agent-Mandate header.",
    },
    {
      who: "3 · Website",
      title: "Verify locally",
      text: "Checks signatures, audience, task, clock and counters against its own store. No issuer call, no network check.",
    },
  ];

  /** What a mandate carries, against what an account credential carries. */
  static COMPARISON = {
    accountLevel: [
      "One key or token for every endpoint and every task",
      "Valid until someone remembers to revoke it",
      "No limit on how many times the agent acts",
      "The site either trusts the caller fully, or blocks it",
    ],
    taskLevel: [
      "Bound to one site origin and one task type",
      "Expires on its own — chunks of minutes, renewed while the task runs",
      "Optional action budget, for example maxActions: 1",
      "The site refuses out-of-scope requests with a reason code",
    ],
  };

  /** The six packages on npm at version 0.3.0. */
  static PACKAGES = [
    {
      name: "@task-mandate/core",
      description: "Issuing and verifying mandates, person attestations, renewal planning, the Store interface and an in-memory store. WebCrypto only.",
    },
    {
      name: "@task-mandate/agent",
      description: "signRequest, mandatedFetch and the long-task Renewer.",
    },
    {
      name: "@task-mandate/hono",
      description: "The taskMandate middleware for Hono, including action refunds on failure.",
    },
    {
      name: "@task-mandate/cli",
      description: "The tm command: keys, issuing, inspecting and renewing.",
    },
    {
      name: "@task-mandate/store-conformance",
      description: "A Vitest suite for checking your own Store implementation.",
    },
    {
      name: "@task-mandate/store-pg",
      description: "PostgreSQL Store and the pilot online store.",
    },
  ];

  /** The standards the profile builds on. */
  static STANDARDS = [
    {
      name: "SD-JWT VC",
      description: "The mandate is a verifiable credential the person signs. Claims are plain JSON; the signature is checked with the principal's own key.",
    },
    {
      name: "RFC 9421 · Web Bot Auth",
      description: "Each request carries an HTTP Message Signature using the Web Bot Auth tag, so the signature covers the request that was actually sent.",
    },
    {
      name: "Ed25519 & JWK thumbprints",
      description: "Keys are Ed25519 JWKs. Identifiers are RFC 7638 SHA-256 thumbprints, so nothing has to be registered anywhere to be named.",
    },
  ];

  /** What the website can check, as the page's Enforcement table lists it. */
  static ENFORCEMENT = [
    { check: "Audience", enforced: "The mandate is for this origin and no other", codes: ["AUD_MISMATCH"] },
    { check: "Task", enforced: "Type and resource match the route that requires them", codes: ["TASK_NOT_ALLOWED"] },
    { check: "Time window", enforced: "Not before, not expired, not longer than the site allows", codes: ["NOT_YET_VALID", "EXPIRED", "LIFETIME_TOO_LONG"] },
    { check: "Action budget", enforced: "No more than maxActions; refunded when the handler fails", codes: ["LIMIT_EXCEEDED"] },
    { check: "Request signature", enforced: "Signed by the key the mandate names", codes: ["SIG_MISSING", "SIG_INVALID", "KEY_MISMATCH"] },
    { check: "Replay", enforced: "Each signature nonce is used once", codes: ["REPLAY"] },
    { check: "Issuer trust", enforced: "Only mandates from issuers the site lists", codes: ["ISSUER_NOT_TRUSTED"] },
    { check: "Person attestation", enforced: "Optional binding of a person to the principal key", codes: ["PERSON_REQUIRED", "PERSON_INVALID"] },
    { check: "One active task", enforced: "One live task per person, when the site asks for it", codes: ["SUPERSEDED"] },
  ];

  /** What version 0.3 does today, and what it leaves out. */
  static CAPABILITIES = {
    does: [
      "Offline mandate and request verification",
      "Hard time windows and action budgets",
      "Replay protection and optional one-task-per-person",
      "Long tasks through renewed short mandates",
    ],
    leavesOut: [
      "Real identity enrolment and payments",
      "No online revocation in v0 — a stopped delegation stays usable until it expires",
      "General browser automation",
      "Automated review only; no independent security audit yet",
    ],
    deploymentNote: "Action limits and task checks apply only on routes that set requireTask, and trustedIssuers is empty by default.",
  };

  /** The site's FAQ, as its questions and answers are written on the page. */
  static FAQ = [
    {
      question: "What is TaskMandate?",
      answer: "TaskMandate is an open protocol and developer toolkit that delegates exactly one task on one website to an AI agent. The mandate names one origin, one task, one time window and an optional action budget, and the website verifies it on every request by itself — offline, without calling anyone.",
    },
    {
      question: "How is TaskMandate different from OAuth scopes?",
      answer: "An OAuth token is granted per app and per account, carries broad scopes and stays valid until someone revokes it. A mandate is granted per task: it is bound to one origin and one task type, expires on its own after minutes, and can be capped with maxActions. The rest of the account never becomes reachable, and the site learns what the agent was actually hired to do.",
    },
    {
      question: "Does the website need to call an auth server?",
      answer: "No. Verification is local and deterministic: the site checks both signatures, the audience, the task, the time window and the action counter against its own store, then allows the request or returns one reason code. There is no issuer call and no network round trip.",
    },
    {
      question: "Which standards does it use?",
      answer: "The mandate is an SD-JWT VC signed by the person's own key. Each request carries an HTTP Message Signature (RFC 9421) under the Web Bot Auth tag, with the mandate in an Agent-Mandate header. Keys are Ed25519 JWKs identified by RFC 7638 SHA-256 thumbprints.",
    },
    {
      question: "Is it ready for production?",
      answer: "Not yet. TaskMandate is version 0.3, a research preview published under Apache-2.0. It deliberately leaves out real identity enrolment and payments, online revocation (a stopped delegation stays usable until it expires), general browser automation, and an independent security audit.",
    },
  ];

  /** The public remote MCP server, as /mcp/ documents it. */
  static MCP = {
    endpoint: "https://mcp.ckc3705.me/mcp",
    transport: "Streamable HTTP",
    authentication: "None. Public, unauthenticated, no account, no API key, nothing stored.",
    rateLimit: "Per client IP; above the limit the server returns a JSON-RPC error with a retry hint.",
    dataRetention: "Mandates, requests and results are handled in memory for the call and not stored.",
    tools: [
      { name: "inspect_mandate", kind: "read-only", returns: "Origin, task, time window, action budget and agent key of a mandate" },
      { name: "verify_mandate", kind: "read-only", returns: "Allow, challenge or deny, plus a reason code and the per-check result" },
      { name: "list_reason_codes", kind: "read-only", returns: "The verifier's reason codes with a description of each check" },
      { name: "issue_demo_mandate", kind: "sandbox action", returns: "A short-lived demo mandate and a pre-signed sample request" },
      { name: "simulate_counter_call", kind: "sandbox action", returns: "The mock counter's receipt, or the reason code it refused with" },
    ],
    clients: [
      {
        name: "Claude",
        steps: [
          "Open Settings → Connectors and choose Add custom connector (paid plans).",
          "Name it TaskMandate and paste the endpoint URL.",
          "Leave the OAuth client fields empty — the server takes no authentication.",
          "Start a new chat, enable the connector in the tools menu, and ask what the server can do.",
        ],
      },
      {
        name: "ChatGPT",
        steps: [
          "In ChatGPT settings, turn on Developer mode under Connectors.",
          "Choose Add custom connector and paste the endpoint URL.",
          "Set authentication to None.",
          "In a chat, pick the connector from the tools menu and run one of the test prompts.",
        ],
      },
      {
        name: "Perplexity",
        steps: [
          "In Perplexity Pro or Max, open Settings → Connectors.",
          "Add a custom MCP server and paste the endpoint URL.",
          "Choose no authentication and save.",
          "Ask a question that needs one of the tools, such as the reason-code list.",
        ],
      },
    ],
    limits: [
      "Reaches no real website, portal or payment",
      "Stores no mandates, results or personal data",
      "Enrols no identity and vouches for no person",
      "Offers no uptime commitment and no security audit",
    ],
  };

  /** What this website and its assistant cannot do, said plainly. */
  static CANNOT = [
    "file anything with a real authority, or reach a government portal, a bank or a payment",
    "issue a mandate signed by a real identity provider, or vouch for a person",
    "show mandates or history for an account, because the site has no accounts and no server-side store",
    "run the TaskMandate packages or the CLI for you",
    "verify a signature cryptographically in the browser sandbox below — the sandbox compares claim values only",
    "host the MCP server here: it runs at mcp.ckc3705.me and is not part of this page",
  ];

  /**
   * Today's date and weekday, as the page reads it each time, so a visitor can work out how
   * long a short mandate lasts.
   *
   * :param now: The clock to read, for tests.
   * :return: The date as YYYY-MM-DD and with its weekday.
   */
  static today(now = new Date()) {
    const iso = now.toISOString().slice(0, 10);
    const weekday = new Intl.DateTimeFormat("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(now);
    return { date: iso, written: weekday };
  }
}
