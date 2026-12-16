// The verifier's reason codes, in the order it checks them.
//
// These are the codes published on the MCP documentation page (/mcp/#codes) for
// @task-mandate/core 0.3.0, with the same conditions. tests/site.test.mjs compares this list
// with the table in mcp/index.html, so the two cannot drift apart unnoticed.
//
// A refusal returns exactly one code: the verifier stops at the first check that fails, so an
// agent can be told what went wrong without learning anything else about the account.

export class ReasonCodes {
  /**
   * Every code with its check, the condition that triggers it, its profile and its decision.
   * "fix" is what an agent or a site changes so the same request is not refused again; it
   * follows from the check itself and states nothing about a particular deployment.
   */
  static ALL = [
    {
      code: "NO_MANDATE",
      check: "mandate present",
      condition: "The Agent-Mandate header is absent",
      profile: "v0",
      decision: "challenge",
      fix: "Send the request with an Agent-Mandate header holding the person's mandate.",
    },
    {
      code: "BODY_TOO_LARGE",
      check: "body size",
      condition: "The declared or streamed body exceeds the size cap (1 MiB by default)",
      profile: "v0",
      decision: "deny",
      fix: "Send a smaller body, or send the large part another way.",
    },
    {
      code: "MANDATE_MALFORMED",
      check: "mandate shape",
      condition: "Size, typ, claim shape, claim values or timestamp ordering fail",
      profile: "v0",
      decision: "deny",
      fix: "Issue the mandate again with the claims the specification fixes, and the timestamps in order.",
    },
    {
      code: "MANDATE_SIG_INVALID",
      check: "mandate signature",
      condition: "Principal key missing or invalid, thumbprint URI differs from iss, alg is not EdDSA, or the signature fails",
      profile: "v0",
      decision: "deny",
      fix: "Have the person sign the mandate with their own Ed25519 key, and keep the principal key in the header.",
    },
    {
      code: "ISSUER_NOT_TRUSTED",
      check: "issuer trust",
      condition: "The site lists trusted issuers and this iss is not among them",
      profile: "v0",
      decision: "deny",
      fix: "Use a mandate from an issuer this site lists, or ask the site to list this one.",
    },
    {
      code: "PERSON_REQUIRED",
      check: "person attestation",
      condition: "The site requires a person attestation and pa is absent",
      profile: "v0",
      decision: "deny",
      fix: "Attach the person attestation the site asks for, bound to this mandate.",
    },
    {
      code: "PERSON_INVALID",
      check: "person attestation",
      condition: "A supplied attestation fails format, key, signature, audience, time or mandate binding",
      profile: "v0",
      decision: "deny",
      fix: "Ask the person for a fresh attestation bound to this mandate and this audience.",
    },
    {
      code: "AUD_MISMATCH",
      check: "audience",
      condition: "The mandate's aud or the request origin is not the site's origin",
      profile: "v0",
      decision: "deny",
      fix: "Ask the person for a mandate whose audience is the origin the request goes to. A mandate for one site never works on another.",
    },
    {
      code: "NOT_YET_VALID",
      check: "time window",
      condition: "nbf is in the future beyond the allowed clock skew",
      profile: "v0",
      decision: "deny",
      fix: "Wait until the mandate's nbf, or issue it with an nbf at or before now.",
    },
    {
      code: "EXPIRED",
      check: "time window",
      condition: "exp or tend has passed",
      profile: "v0",
      decision: "deny",
      fix: "Ask the person for a new mandate: a chunk that expired cannot be revived, and a long task renews chunks while it runs.",
    },
    {
      code: "LIFETIME_TOO_LONG",
      check: "time window",
      condition: "The chunk or the task is longer than the site allows",
      profile: "v0",
      decision: "deny",
      fix: "Use a shorter chunk and renew it, as the site's own limit requires.",
    },
    {
      code: "SIG_MISSING",
      check: "request signature",
      condition: "Both Signature and Signature-Input are absent",
      profile: "v0",
      decision: "deny",
      fix: "Sign the request with the agent's own key and send Signature and Signature-Input.",
    },
    {
      code: "SIG_INVALID",
      check: "request signature",
      condition: "One field missing, key id unreadable, wrong tag, missing component, digest mismatch, stale window or bad nonce",
      profile: "v0",
      decision: "deny",
      fix: "Sign the request that is actually sent, with the Web Bot Auth tag, a fresh nonce and the components the verifier expects.",
    },
    {
      code: "KEY_MISMATCH",
      check: "request signature",
      condition: "The signing key differs from the agent key the mandate names",
      profile: "v0",
      decision: "deny",
      fix: "Sign with the key the mandate names, or ask for a mandate that names this agent's key.",
    },
    {
      code: "REPLAY",
      check: "replay",
      condition: "This signature nonce was already used",
      profile: "v0",
      decision: "deny",
      fix: "Sign again with a new nonce. Each signature is usable once.",
    },
    {
      code: "TASK_NOT_ALLOWED",
      check: "task",
      condition: "The task type or resource differs from what the route requires, or checkParams rejected the parameters",
      profile: "v0",
      decision: "deny",
      fix: "Ask for a mandate for the task the route requires, with the same resource, or call the route the mandate names.",
    },
    {
      code: "LIMIT_EXCEEDED",
      check: "action budget",
      condition: "maxActions has already been consumed",
      profile: "v0",
      decision: "deny",
      fix: "Stop and ask the person for a mandate with a budget for what is left. The site refunds an action only when its handler fails.",
    },
    {
      code: "SUPERSEDED",
      check: "one active task",
      condition: "Another task replaced this person's live task on a one-task-per-person site",
      profile: "v0",
      decision: "deny",
      fix: "Ask the person whether the newer task is the one they want, and work with that mandate instead.",
    },
    {
      code: "PROFILE_MISMATCH",
      check: "profile",
      condition: "The mandate's profile is not the one the route requires",
      profile: "v1",
      decision: "deny",
      fix: "Issue the mandate in the profile the route requires (a site turns this on with requireProfile).",
    },
    {
      code: "LIMITS_UNBOUND",
      check: "profile limits",
      condition: "A v1 mandate carries a budget and the route names no required task, so the limit is never bound to one",
      profile: "v1",
      decision: "deny",
      fix: "Call a route that names the required task, so the budget is bound to it.",
    },
    {
      code: "RESOURCE_UNCHECKED",
      check: "profile limits",
      condition: "A v1 mandate names a resource and the route does not pin it",
      profile: "v1",
      decision: "deny",
      fix: "Call a route that pins the resource the mandate names.",
    },
    {
      code: "PARAMS_UNCHECKED",
      check: "profile limits",
      condition: "A v1 mandate carries params and the route provides no check for them",
      profile: "v1",
      decision: "deny",
      fix: "Call a route that checks the parameters, or drop them from the mandate.",
    },
  ];

  /**
   * Return the codes, in check order, optionally filtered.
   *
   * :param options: {profile, decision}, each an exact value to keep, such as "v1" or "challenge".
   * :return: The matching entries.
   */
  static list(options = {}) {
    const entries = [];
    for (const entry of ReasonCodes.ALL) {
      if (options.profile && entry.profile !== options.profile) {
        continue;
      }
      if (options.decision && entry.decision !== options.decision) {
        continue;
      }
      entries.push({ ...entry });
    }
    return entries;
  }

  /**
   * Find one code, whatever its case.
   *
   * :param code: The code, such as AUD_MISMATCH.
   * :return: The entry, or null.
   */
  static find(code) {
    const wanted = String(code || "").trim().toUpperCase();
    for (const entry of ReasonCodes.ALL) {
      if (entry.code === wanted) {
        return { ...entry };
      }
    }
    return null;
  }

  /**
   * List the codes as one string, for a refusal message.
   *
   * :return: Every code, in check order, comma separated.
   */
  static names() {
    const names = [];
    for (const entry of ReasonCodes.ALL) {
      names.push(entry.code);
    }
    return names.join(", ");
  }
}
