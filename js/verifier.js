// The verifier's check order, as a rules-only preview the page can run in the browser.
//
// This is not a verifier. It compares the values a mandate carries with the values a request
// carries, in the order @task-mandate/core 0.3.0 checks them, and returns the first check that
// fails as the reason code the site would return. It performs no cryptography, keeps no store
// and contacts nothing, so a decision here is a statement about the rules, never about a
// signature. Every code it can return is one the published table already names.
import { ReasonCodes } from "./reason-codes.js";

export class VerifierPreview {
  /**
   * The checks this preview runs, in the verifier's order. Each one names the code it returns
   * when it fails. Checks that need a signature, a store or an issuer list are left out,
   * because a preview in a page has none of them.
   */
  static ORDER = [
    { check: "mandate present", code: "NO_MANDATE" },
    { check: "audience", code: "AUD_MISMATCH" },
    { check: "time window", code: "EXPIRED" },
    { check: "request signature", code: "SIG_MISSING" },
    { check: "task", code: "TASK_NOT_ALLOWED" },
    { check: "action budget", code: "LIMIT_EXCEEDED" },
  ];

  /** The task types a mandate or a route can name here. */
  static TASKS = ["read", "reserve"];

  /** The task options for a route: a route may require no task at all. */
  static ROUTE_TASKS = ["read", "reserve", "none"];

  /** Most minutes a short mandate may have left in this preview. */
  static MAX_MINUTES = 60;

  /** Most actions a demo budget may allow. */
  static MAX_ACTIONS = 10;

  /** The scenario a visitor starts from: a mandate for this site, ten minutes left, one action. */
  static DEFAULTS = {
    mandatePresent: true,
    mandateAudience: "https://ckc3705.me",
    requestOrigin: "https://ckc3705.me",
    minutesLeft: 10,
    mandateTask: "read",
    routeTask: "read",
    signaturePresent: true,
    maxActions: 1,
    actionsUsed: 0,
  };

  /**
   * Describe an origin argument.
   *
   * :param description: What the origin is.
   * :return: The schema.
   */
  static originField(description) {
    return {
      type: "string",
      minLength: 8,
      maxLength: 200,
      description: description,
    };
  }

  /**
   * Describe the whole scenario, for a tool's input schema. Every field is optional: a
   * missing one takes its value from DEFAULTS, so a visitor can ask about one thing.
   *
   * :return: The schema's properties.
   */
  static scenarioProperties() {
    return {
      mandatePresent: {
        type: "boolean",
        description: "Whether the request carried an Agent-Mandate header. Default true.",
      },
      mandateAudience: VerifierPreview.originField("The origin the mandate's audience names, such as https://court.example. Default https://ckc3705.me."),
      requestOrigin: VerifierPreview.originField("The origin the request actually goes to, such as https://ckc3705.me. Default https://ckc3705.me."),
      minutesLeft: {
        type: "integer",
        minimum: 0,
        maximum: VerifierPreview.MAX_MINUTES,
        description: "Whole minutes until the mandate expires; 0 means it has expired. Default 10.",
      },
      mandateTask: {
        type: "string",
        enum: VerifierPreview.TASKS.slice(),
        description: "The task type the mandate names. Default read.",
      },
      routeTask: {
        type: "string",
        enum: VerifierPreview.ROUTE_TASKS.slice(),
        description: "The task type the route requires; none when the route requires no task. Default read.",
      },
      signaturePresent: {
        type: "boolean",
        description: "Whether the request carried Signature and Signature-Input. Default true.",
      },
      maxActions: {
        type: "integer",
        minimum: 1,
        maximum: VerifierPreview.MAX_ACTIONS,
        description: "The mandate's action budget, maxActions. Default 1.",
      },
      actionsUsed: {
        type: "integer",
        minimum: 0,
        maximum: VerifierPreview.MAX_ACTIONS,
        description: "How many actions the mandate has already spent. Default 0.",
      },
    };
  }

  /**
   * Read a value that may be left out, taking the default when it is missing.
   *
   * :param input: The arguments.
   * :param key: The field name.
   * :return: The value, or the default.
   */
  static value(input, key) {
    return input[key] === undefined || input[key] === null ? VerifierPreview.DEFAULTS[key] : input[key];
  }

  /**
   * Check an origin string: a full origin, no path, no spaces.
   *
   * :param value: The value to check.
   * :return: True when it is an origin.
   */
  static isOrigin(value) {
    const text = String(value).trim();
    if (!/^https?:\/\/[^\s/?#]+$/i.test(text)) {
      return false;
    }
    try {
      const url = new URL(text);
      return Boolean(url.host) && !url.pathname.replace(/\/$/, "") && !url.search && !url.hash;
    } catch (error) {
      return false;
    }
  }

  /**
   * Turn arguments into a complete scenario, refusing anything the site will not accept.
   *
   * :param input: The arguments, possibly partial.
   * :return: {ok: true, scenario} or {ok: false, reason, field, errors}.
   */
  static normalize(input = {}) {
    const errors = {};
    const scenario = {};

    for (const key of ["mandatePresent", "signaturePresent"]) {
      const value = VerifierPreview.value(input, key);
      if (typeof value !== "boolean") {
        errors[key] = `${key} must be true or false.`;
      } else {
        scenario[key] = value;
      }
    }

    for (const key of ["mandateAudience", "requestOrigin"]) {
      const value = String(VerifierPreview.value(input, key)).trim();
      if (!VerifierPreview.isOrigin(value)) {
        errors[key] = `${key} must be a full origin such as https://court.example, with no path and no spaces.`;
      } else {
        scenario[key] = value;
      }
    }

    const minutes = VerifierPreview.value(input, "minutesLeft");
    if (!Number.isInteger(minutes) || minutes < 0 || minutes > VerifierPreview.MAX_MINUTES) {
      errors.minutesLeft = `minutesLeft must be a whole number of minutes from 0 to ${VerifierPreview.MAX_MINUTES}.`;
    } else {
      scenario.minutesLeft = minutes;
    }

    for (const [key, allowed] of [["mandateTask", VerifierPreview.TASKS], ["routeTask", VerifierPreview.ROUTE_TASKS]]) {
      const value = VerifierPreview.value(input, key);
      if (!allowed.includes(value)) {
        errors[key] = `${key} must be one of ${allowed.join(", ")}.`;
      } else {
        scenario[key] = value;
      }
    }

    for (const key of ["maxActions", "actionsUsed"]) {
      const value = VerifierPreview.value(input, key);
      const low = key === "maxActions" ? 1 : 0;
      if (!Number.isInteger(value) || value < low || value > VerifierPreview.MAX_ACTIONS) {
        errors[key] = `${key} must be a whole number from ${low} to ${VerifierPreview.MAX_ACTIONS}.`;
      } else {
        scenario[key] = value;
      }
    }

    const fields = Object.keys(errors);
    if (fields.length) {
      return {
        ok: false,
        reason: Object.values(errors).join(" "),
        field: fields[0],
        errors: errors,
      };
    }
    return { ok: true, scenario: scenario };
  }

  /**
   * Run the checks on a complete scenario and return the first failure, as the verifier does.
   *
   * :param scenario: A scenario from normalize().
   * :return: The decision, its code, and each check with its result.
   */
  static evaluate(scenario) {
    const checks = [];
    const fail = (check, code, detail) => {
      checks.push({ check: check, result: "fail", detail: detail });
      return {
        decision: "deny",
        code: code,
        check: check,
        checks: checks,
        summary: `Refused with ${code}: ${detail}`,
        note: VerifierPreview.NOTE,
      };
    };
    const pass = (check, detail) => {
      checks.push({ check: check, result: "pass", detail: detail });
    };

    if (!scenario.mandatePresent) {
      return fail("mandate present", "NO_MANDATE", "the request carried no Agent-Mandate header, so the site has nothing to check");
    }
    pass("mandate present", "the request carried an Agent-Mandate header");

    if (scenario.mandateAudience !== scenario.requestOrigin) {
      return fail("audience", "AUD_MISMATCH", `the mandate names ${scenario.mandateAudience} and the request goes to ${scenario.requestOrigin}`);
    }
    pass("audience", `the mandate names ${scenario.requestOrigin}`);

    if (scenario.minutesLeft <= 0) {
      return fail("time window", "EXPIRED", "the mandate's expiry has passed");
    }
    pass("time window", `${scenario.minutesLeft} minute(s) left`);

    if (!scenario.signaturePresent) {
      return fail("request signature", "SIG_MISSING", "the request carried no Signature and Signature-Input");
    }
    pass("request signature", "a signature came with the request (this preview does not check it)");

    if (scenario.routeTask !== "none" && scenario.mandateTask !== scenario.routeTask) {
      return fail("task", "TASK_NOT_ALLOWED", `the route requires the task ${scenario.routeTask} and the mandate names ${scenario.mandateTask}`);
    }
    pass("task", scenario.routeTask === "none" ? "the route requires no task" : `the mandate names the route's task, ${scenario.routeTask}`);

    if (scenario.actionsUsed >= scenario.maxActions) {
      return fail("action budget", "LIMIT_EXCEEDED", `the mandate allows ${scenario.maxActions} action(s) and has spent ${scenario.actionsUsed}`);
    }
    pass("action budget", `${scenario.actionsUsed} of ${scenario.maxActions} action(s) spent`);

    return {
      decision: "allow",
      code: null,
      check: null,
      checks: checks,
      summary: "Allowed: every check in this preview passed",
      note: VerifierPreview.NOTE,
    };
  }

  /** What every preview result says about itself. */
  static NOTE = "Rules only: the preview compares claim values in the verifier's order. It checks no signature cryptographically and keeps no store.";

  /**
   * Explain one code, or what an allow means, from the published table.
   *
   * :param input: {code} for a reason code, or {decision: "allow"} for an allowed request.
   * :return: {ok: true, ...} or a refusal with the reason.
   */
  static explain(input = {}) {
    const code = input.code === undefined || input.code === null ? "" : String(input.code).trim();
    const decision = input.decision === undefined || input.decision === null ? "" : String(input.decision).trim().toLowerCase();

    if (!code && !decision) {
      return {
        ok: false,
        reason: "Give a reason code such as AUD_MISMATCH, or the decision allow.",
        field: "code",
      };
    }
    if (code) {
      const entry = ReasonCodes.find(code);
      if (!entry) {
        return {
          ok: false,
          reason: `There is no reason code ${code}. The verifier returns: ${ReasonCodes.names()}.`,
          field: "code",
        };
      }
      let position = null;
      for (let index = 0; index < VerifierPreview.ORDER.length; index += 1) {
        if (VerifierPreview.ORDER[index].code === entry.code) {
          position = index + 1;
        }
      }
      return {
        ok: true,
        code: entry.code,
        check: entry.check,
        condition: entry.condition,
        profile: entry.profile,
        decision: entry.decision,
        fix: entry.fix,
        inPreviewOrder: position,
        note: position
          ? `The preview below the chat runs this check, as step ${position} of ${VerifierPreview.ORDER.length}.`
          : "This check needs a signature, a store or an issuer list, so the preview below the chat leaves it out.",
      };
    }
    if (["allow", "challenge", "deny"].includes(decision)) {
      if (decision !== "allow") {
        return {
          ok: false,
          reason: `A ${decision} always comes with a reason code, so ask for one of the codes instead: ${ReasonCodes.names()}.`,
          field: "code",
        };
      }
      return {
        ok: true,
        code: null,
        decision: "allow",
        meaning: "Every check passed, so the site runs the request. The action budget is spent only when the request runs.",
        checks: VerifierPreview.ORDER.map((step) => step.check),
        note: VerifierPreview.NOTE,
      };
    }
    return {
      ok: false,
      reason: `The verifier answers allow, challenge or deny. ${decision} is none of them.`,
      field: "decision",
    };
  }
}
