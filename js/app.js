// The page's own object: the facts the page publishes, and the verifier sandbox below it.
//
// index.html's buttons and forms call the same methods the assistant calls through
// site-actions.js, so there is one set of rules. A method that refuses input changes nothing
// and returns {ok: false, reason, field, errors}; only an unexpected failure throws, which the
// runtime reports as "unknown".
//
// The sandbox is an in-page simulation. It holds one scenario, runs the preview's checks, and
// when the visitor runs a request it spends one action of the scenario's budget and returns a
// synthetic receipt. Nothing is sent anywhere and nothing is filed.
import { TaskMandateFacts } from "./taskmandate-data.js";
import { ReasonCodes } from "./reason-codes.js";
import { VerifierPreview } from "./verifier.js";

/**
 * The page state, with the sandbox the assistant and the page's buttons work on.
 */
export class TaskMandatePage {
  /**
   * Start from the default scenario and wire the page's own controls.
   */
  constructor() {
    this.sandbox = {
      scenario: { ...VerifierPreview.DEFAULTS },
      lastRequest: null,
      note: VerifierPreview.NOTE,
    };
    this.controls = {
      form: document.getElementById("sandbox-form"),
      mandateAudience: document.getElementById("sandbox-mandate-audience"),
      requestOrigin: document.getElementById("sandbox-request-origin"),
      minutesLeft: document.getElementById("sandbox-minutes"),
      mandateTask: document.getElementById("sandbox-mandate-task"),
      routeTask: document.getElementById("sandbox-route-task"),
      signaturePresent: document.getElementById("sandbox-signature"),
      maxActions: document.getElementById("sandbox-max-actions"),
      runButton: document.getElementById("sandbox-request"),
      resetButton: document.getElementById("sandbox-reset"),
      decision: document.getElementById("sandbox-decision"),
      code: document.getElementById("sandbox-code"),
      checks: document.getElementById("sandbox-checks"),
      budget: document.getElementById("sandbox-budget"),
      receipt: document.getElementById("sandbox-receipt"),
      note: document.getElementById("sandbox-note"),
    };
    this.bindPage();
    this.renderForm();
    this.renderResult();
  }

  /**
   * Let the page's own controls call the same methods the assistant calls.
   */
  bindPage() {
    const c = this.controls;
    c.form.addEventListener("submit", (event) => {
      event.preventDefault();
      this.applyForm();
    });
    c.runButton.addEventListener("click", (event) => {
      if (event.preventDefault) {
        event.preventDefault();
      }
      // Spend one action of the case the sandbox holds: Run the check applies an edited case.
      this.runSandboxRequest({ expectedActionsUsed: this.sandbox.scenario.actionsUsed });
    });
    c.resetButton.addEventListener("click", (event) => {
      if (event.preventDefault) {
        event.preventDefault();
      }
      this.resetSandbox();
    });
  }

  /**
   * Read the page's form into a scenario and put the result on the page, as its Run the check
   * button does.
   *
   * :return: {ok: true, sandbox} or the site's refusal.
   */
  applyForm() {
    const scenario = this.formScenario();
    const result = this.setScenario(scenario);
    if (!result.ok) {
      // The page's own button says why it refused; a tool call returns the reason instead and
      // leaves the page as it was.
      this.sandbox.note = result.reason;
      this.renderResult();
    }
    return result;
  }

  /**
   * Read the page's form as a partial scenario, without changing anything.
   *
   * :return: The fields as the form shows them.
   */
  formScenario() {
    const c = this.controls;
    return {
      mandateAudience: String(c.mandateAudience.value).trim(),
      requestOrigin: String(c.requestOrigin.value).trim(),
      minutesLeft: Number(c.minutesLeft.value),
      mandateTask: String(c.mandateTask.value),
      routeTask: String(c.routeTask.value),
      signaturePresent: Boolean(c.signaturePresent.checked),
      maxActions: Number(c.maxActions.value),
    };
  }

  /**
   * Put the page's form back on the sandbox scenario.
   */
  renderForm() {
    const c = this.controls;
    const scenario = this.sandbox.scenario;
    c.mandateAudience.value = scenario.mandateAudience;
    c.requestOrigin.value = scenario.requestOrigin;
    c.minutesLeft.value = String(scenario.minutesLeft);
    c.mandateTask.value = scenario.mandateTask;
    c.routeTask.value = scenario.routeTask;
    c.signaturePresent.checked = scenario.signaturePresent;
    c.maxActions.value = String(scenario.maxActions);
  }

  /**
   * Show the current scenario's decision, its checks, the budget and the last receipt.
   */
  renderResult() {
    const c = this.controls;
    const verdict = VerifierPreview.evaluate(this.sandbox.scenario);
    const used = this.sandbox.scenario.actionsUsed;
    const max = this.sandbox.scenario.maxActions;

    c.decision.textContent = verdict.decision === "allow" ? "Allowed" : "Refused";
    c.decision.setAttribute("data-decision", verdict.decision);
    c.code.textContent = verdict.code || "no reason code";
    const lines = [];
    for (const entry of verdict.checks) {
      lines.push(`${entry.check}: ${entry.result} — ${entry.detail}`);
    }
    c.checks.textContent = lines.join("\n");
    c.budget.textContent = `${used} of ${max} action(s) used`;
    const last = this.sandbox.lastRequest;
    if (!last) {
      c.receipt.textContent = "No sandbox request has run.";
    } else if (last.refused) {
      c.receipt.textContent = `Not filed: the mock counter returned ${last.code}.`;
    } else {
      c.receipt.textContent = `${last.receiptNo} · synthetic, not filed`;
    }
    c.note.textContent = this.sandbox.note;
  }

  /**
   * Return the site's published facts about TaskMandate, and today's date.
   *
   * :return: The facts as plain JSON data.
   */
  getOverview() {
    return {
      site: { ...TaskMandateFacts.SITE },
      flow: TaskMandateFacts.FLOW.map((step) => ({ ...step })),
      comparison: {
        accountLevel: TaskMandateFacts.COMPARISON.accountLevel.slice(),
        taskLevel: TaskMandateFacts.COMPARISON.taskLevel.slice(),
      },
      packages: TaskMandateFacts.PACKAGES.map((item) => ({ ...item })),
      standards: TaskMandateFacts.STANDARDS.map((item) => ({ ...item })),
      enforcement: TaskMandateFacts.ENFORCEMENT.map((item) => ({ ...item, codes: item.codes.slice() })),
      capabilities: {
        does: TaskMandateFacts.CAPABILITIES.does.slice(),
        leavesOut: TaskMandateFacts.CAPABILITIES.leavesOut.slice(),
        deploymentNote: TaskMandateFacts.CAPABILITIES.deploymentNote,
      },
      faq: TaskMandateFacts.FAQ.map((item) => ({ ...item })),
      cannot: TaskMandateFacts.CANNOT.slice(),
      today: TaskMandateFacts.today(),
    };
  }

  /**
   * Return the MCP server's public facts and how to connect it.
   *
   * :return: The endpoint, its tools, and the steps for each client.
   */
  getMcpSetup() {
    return {
      endpoint: TaskMandateFacts.MCP.endpoint,
      transport: TaskMandateFacts.MCP.transport,
      authentication: TaskMandateFacts.MCP.authentication,
      rateLimit: TaskMandateFacts.MCP.rateLimit,
      dataRetention: TaskMandateFacts.MCP.dataRetention,
      tools: TaskMandateFacts.MCP.tools.map((tool) => ({ ...tool })),
      clients: TaskMandateFacts.MCP.clients.map((client) => ({ name: client.name, steps: client.steps.slice() })),
      limits: TaskMandateFacts.MCP.limits.slice(),
      docs: TaskMandateFacts.SITE.mcpDocs,
      privacy: TaskMandateFacts.SITE.privacy,
    };
  }

  /**
   * Return the sandbox as it stands.
   *
   * :return: The scenario, its decision, the budget and the last request.
   */
  getSandboxState() {
    const verdict = VerifierPreview.evaluate(this.sandbox.scenario);
    return {
      scenario: { ...this.sandbox.scenario },
      verdict: {
        decision: verdict.decision,
        code: verdict.code,
        check: verdict.check,
        summary: verdict.summary,
        checks: verdict.checks.map((entry) => ({ ...entry })),
      },
      budget: {
        maxActions: this.sandbox.scenario.maxActions,
        actionsUsed: this.sandbox.scenario.actionsUsed,
        remaining: Math.max(0, this.sandbox.scenario.maxActions - this.sandbox.scenario.actionsUsed),
      },
      lastRequest: this.sandbox.lastRequest ? { ...this.sandbox.lastRequest } : null,
      counter: "in-page sandbox",
      note: VerifierPreview.NOTE,
    };
  }

  /**
   * Evaluate a scenario without touching the page, for a question about a case.
   *
   * :param args: The scenario, possibly partial.
   * :return: The decision with its checks, or the site's refusal.
   */
  checkScenario(args) {
    const normalized = VerifierPreview.normalize(args || {});
    if (!normalized.ok) {
      return normalized;
    }
    const verdict = VerifierPreview.evaluate(normalized.scenario);
    return {
      ok: true,
      scenario: normalized.scenario,
      decision: verdict.decision,
      code: verdict.code,
      check: verdict.check,
      summary: verdict.summary,
      checks: verdict.checks.map((entry) => ({ ...entry })),
      note: verdict.note,
    };
  }

  /**
   * Put a scenario in the sandbox and show its decision on the page. A new scenario starts
   * with a fresh budget, so the last receipt no longer describes what the page holds.
   *
   * :param args: The scenario, possibly partial.
   * :return: {ok: true, sandbox} or the site's refusal.
   */
  setScenario(args) {
    const normalized = VerifierPreview.normalize(args || {});
    if (!normalized.ok) {
      return normalized;
    }
    this.sandbox.scenario = { ...normalized.scenario, actionsUsed: 0 };
    this.sandbox.lastRequest = null;
    this.sandbox.note = VerifierPreview.NOTE;
    this.renderForm();
    this.renderResult();
    return { ok: true, sandbox: this.getSandboxState() };
  }

  /**
   * Check a sandbox request without running it: what the confirmation dialog needs, and what
   * the site refuses before a dialog opens.
   *
   * :param args: {expectedActionsUsed}: the budget count the caller read in this turn.
   * :return: {ok: true, details} or the site's refusal.
   */
  checkSandboxRequest(args = {}) {
    const expected = args.expectedActionsUsed;
    const scenario = this.sandbox.scenario;
    if (!Number.isInteger(expected) || expected !== scenario.actionsUsed) {
      return {
        ok: false,
        reason: `The sandbox budget changed: it now shows ${scenario.actionsUsed} action(s) used. Read the sandbox state again and run the request with that count.`,
        field: "expectedActionsUsed",
      };
    }
    const verdict = VerifierPreview.evaluate(scenario);
    if (verdict.decision !== "allow") {
      return {
        ok: false,
        reason: `The mock counter would refuse this request with ${verdict.code}. Nothing was filed.`,
        field: "expectedActionsUsed",
        code: verdict.code,
      };
    }
    return {
      ok: true,
      details: {
        "Mandate audience": scenario.mandateAudience,
        "Request origin": scenario.requestOrigin,
        "Task on the route": scenario.routeTask === "none" ? "no task required" : scenario.routeTask,
        "Minutes left": String(scenario.minutesLeft),
        "Action budget": `${scenario.actionsUsed} of ${scenario.maxActions} used`,
        "Decision": "Allowed by the preview's checks",
      },
    };
  }

  /**
   * Spend one action of the sandbox budget and return the mock counter's synthetic receipt, as
   * the page's own button and the assistant's irreversible action both do.
   *
   * :param args: {expectedActionsUsed}: the budget count the caller read in this turn.
   * :return: {ok: true, receipt, sandbox} or the site's refusal.
   */
  runSandboxRequest(args = {}) {
    const check = this.checkSandboxRequest(args);
    if (!check.ok) {
      if (check.code) {
        // The counter itself refused: the page shows it, as the counter's answer.
        this.sandbox.lastRequest = { refused: true, code: check.code };
        this.sandbox.note = check.reason;
        this.renderResult();
      }
      // A stale budget count never reached the counter, so the page keeps what it showed.
      return check;
    }
    const scenario = this.sandbox.scenario;
    scenario.actionsUsed += 1;
    const receiptNo = `MOCK-SANDBOX-${scenario.actionsUsed}`;
    this.sandbox.lastRequest = {
      refused: false,
      receiptNo: receiptNo,
      filed: false,
      counter: "in-page sandbox",
      request: {
        origin: scenario.requestOrigin,
        task: scenario.routeTask === "none" ? "none" : scenario.routeTask,
      },
    };
    const verdict = VerifierPreview.evaluate(scenario);
    this.sandbox.note = scenario.actionsUsed >= scenario.maxActions
      ? `The budget is spent. One more request is refused with ${verdict.code || "LIMIT_EXCEEDED"}.`
      : `One action was spent. ${scenario.maxActions - scenario.actionsUsed} left.`;
    this.renderResult();
    return {
      ok: true,
      receipt: { ...this.sandbox.lastRequest },
      budget: {
        maxActions: scenario.maxActions,
        actionsUsed: scenario.actionsUsed,
        remaining: Math.max(0, scenario.maxActions - scenario.actionsUsed),
      },
      sandbox: this.getSandboxState(),
    };
  }

  /**
   * Put the sandbox budget back and forget the last request.
   *
   * :return: The sandbox as it stands.
   */
  resetSandbox() {
    this.sandbox.scenario.actionsUsed = 0;
    this.sandbox.lastRequest = null;
    this.sandbox.note = VerifierPreview.NOTE;
    this.renderResult();
    return this.getSandboxState();
  }

  /**
   * Return every reason code the verifier can produce, in check order.
   *
   * :param args: {profile} ("v0" or "v1") or {decision} ("challenge" or "deny") to narrow it.
   * :return: {ok: true, codes, count} or the site's refusal.
   */
  listReasonCodes(args = {}) {
    const options = {};
    const errors = {};
    if (args.profile !== undefined && args.profile !== null) {
      if (!["v0", "v1"].includes(args.profile)) {
        errors.profile = "profile must be v0 or v1.";
      } else {
        options.profile = args.profile;
      }
    }
    if (args.decision !== undefined && args.decision !== null) {
      if (!["challenge", "deny"].includes(args.decision)) {
        errors.decision = "decision must be challenge or deny. An allowed request has no code.";
      } else {
        options.decision = args.decision;
      }
    }
    if (Object.keys(errors).length) {
      return {
        ok: false,
        reason: Object.values(errors).join(" "),
        field: Object.keys(errors)[0],
        errors: errors,
      };
    }
    const codes = ReasonCodes.list(options);
    return {
      ok: true,
      count: codes.length,
      total: ReasonCodes.ALL.length,
      order: "The verifier stops at the first check that fails, so a refusal carries exactly one code.",
      codes: codes,
    };
  }

  /**
   * Return one reason code and what it means.
   *
   * :param args: {code}: the code, such as AUD_MISMATCH.
   * :return: {ok: true, code} or the site's refusal.
   */
  lookupReasonCode(args = {}) {
    const code = args.code === undefined || args.code === null ? "" : String(args.code).trim();
    if (!code) {
      return { ok: false, reason: "Give a reason code such as EXPIRED.", field: "code" };
    }
    const entry = ReasonCodes.find(code);
    if (!entry) {
      return {
        ok: false,
        reason: `There is no reason code ${code}. The verifier returns: ${ReasonCodes.names()}.`,
        field: "code",
      };
    }
    return { ok: true, code: entry };
  }
}

export class App {
  /** The one page object, shared by the page and the actions module. */
  static page = new TaskMandatePage();
}
