// Registers this website's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
//
// Every action wraps a method of the page object in js/app.js, so the assistant and the page's
// own sandbox controls share one set of rules. The facts come from js/taskmandate-data.js and
// js/reason-codes.js, which the page itself publishes. A method that refuses input returns
// {ok: false, reason, field, errors} before changing anything; only an unexpected failure
// throws, which the runtime reports as "unknown".
// js/app.js is imported by the URL index.html loads it from, so there is one page state.
import { App } from "./js/app.js";
import { ReasonCodes } from "./js/reason-codes.js";
import { VerifierPreview } from "./js/verifier.js";

/**
 * Describes this site's operations as actions the agents can call.
 *
 * The runtime validates arguments against inputSchema before execute runs, and asks the
 * visitor to confirm "irreversible" actions first.
 */
class SiteActions {
  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.overviewAction());
    actions.register(SiteActions.reasonCodeListAction());
    actions.register(SiteActions.reasonCodeLookupAction());
    actions.register(SiteActions.mcpSetupAction());
    actions.register(SiteActions.sandboxStateAction());
    actions.register(SiteActions.checkScenarioAction());
    actions.register(SiteActions.explainVerdictAction());
    actions.register(SiteActions.setScenarioAction());
    actions.register(SiteActions.submitRequestAction());
  }

  /**
   * Describe the read action that returns what this site publishes about TaskMandate.
   *
   * :return: The action definition.
   */
  static overviewAction() {
    return {
      name: "get_taskmandate_overview",
      description: "Read what this site publishes about TaskMandate: what it is, its version, license and status, the three steps of a mandated request, the six npm packages, the standards it uses, the checks a website enforces with their reason codes, what version 0.3 does and deliberately leaves out, the FAQ, the links to the spec, repository, MCP docs, privacy policy and demo, and what this site cannot do. Changes nothing. Call it before answering what TaskMandate is, how it works or whether it is ready, and again in each turn that needs it.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.overview,
    };
  }

  /**
   * Return the site's published facts.
   *
   * :return: The facts as plain JSON data.
   */
  static overview() {
    return App.page.getOverview();
  }

  /**
   * Describe the read action that lists the verifier's reason codes.
   *
   * :return: The action definition.
   */
  static reasonCodeListAction() {
    return {
      name: "list_reason_codes",
      description: "Read the verifier's 22 reason codes in the order it checks them, each with the check it names, the condition that triggers it, the profile (v0 or v1), whether the site challenges or denies, and what to change so the request is not refused again. Optional filters narrow it. Changes nothing. Call it when the visitor asks which codes exist, or wants the codes for one check or profile.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {
          profile: {
            type: "string",
            enum: ["v0", "v1"],
            description: "Keep only the codes one profile can produce. Leave out for both.",
          },
          decision: {
            type: "string",
            enum: ["challenge", "deny"],
            description: "Keep only the codes the site answers this way. Leave out for both.",
          },
        },
        additionalProperties: false,
      },
      execute: SiteActions.reasonCodeList,
    };
  }

  /**
   * List the reason codes through the page object.
   *
   * :param args: The validated filters.
   * :return: The codes, or the site's refusal.
   */
  static reasonCodeList(args) {
    return App.page.listReasonCodes(args);
  }

  /**
   * Describe the read action that returns one reason code.
   *
   * :return: The action definition.
   */
  static reasonCodeLookupAction() {
    return {
      name: "lookup_reason_code",
      description: "Read one reason code by name, with the check it belongs to, the exact condition that returns it, its profile, whether the site challenges or denies, and what an agent or site changes so the request is not refused again. Changes nothing. Call it when the visitor names a code or asks why a refusal happened.",
      effect: "read",
      inputSchema: {
        type: "object",
        required: ["code"],
        properties: {
          code: {
            type: "string",
            enum: ReasonCodes.ALL.map((entry) => entry.code),
            description: "The reason code, such as AUD_MISMATCH.",
          },
        },
        additionalProperties: false,
      },
      execute: SiteActions.reasonCodeLookup,
    };
  }

  /**
   * Look up one code through the page object.
   *
   * :param args: The validated code.
   * :return: The code, or the site's refusal.
   */
  static reasonCodeLookup(args) {
    return App.page.lookupReasonCode(args);
  }

  /**
   * Describe the read action that returns the MCP server's public facts.
   *
   * :return: The action definition.
   */
  static mcpSetupAction() {
    return {
      name: "get_mcp_setup",
      description: "Read the public remote MCP server's endpoint, transport, authentication, rate limit and data retention, its five tools with what each returns, the steps that add it in Claude, ChatGPT and Perplexity, and what the server does not do. Changes nothing. Call it when the visitor asks how to connect the MCP server or what its tools are.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.mcpSetup,
    };
  }

  /**
   * Return the MCP server's facts.
   *
   * :return: The endpoint, tools and client steps.
   */
  static mcpSetup() {
    return App.page.getMcpSetup();
  }

  /**
   * Describe the read action that returns the sandbox's current state.
   *
   * :return: The action definition.
   */
  static sandboxStateAction() {
    return {
      name: "get_sandbox_state",
      description: "Read the verifier sandbox below the chat: the scenario it holds, the decision the preview's checks give for it, the action budget (maxActions, actionsUsed, remaining) and the last sandbox request's synthetic receipt or refusal. Call it before answering what the sandbox holds, and again in every turn that runs a request: the budget count is needed then, and results from earlier turns are not kept.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.sandboxState,
    };
  }

  /**
   * Return the sandbox state.
   *
   * :return: The scenario, decision, budget and last request.
   */
  static sandboxState() {
    return App.page.getSandboxState();
  }

  /**
   * Describe the read action that evaluates a case without changing the page.
   *
   * :return: The action definition.
   */
  static checkScenarioAction() {
    return {
      name: "check_demo_scenario",
      description: "Run the verifier preview's checks on a case you describe, without changing the page: it answers allow or deny, the first reason code that fails, and each check with its result. Use it when the visitor describes a case and asks what the verifier would say. Leave out a field to take its default, but pass every value the visitor gave.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: VerifierPreview.scenarioProperties(),
        additionalProperties: false,
      },
      execute: SiteActions.checkScenario,
    };
  }

  /**
   * Evaluate a case through the page object.
   *
   * :param args: The validated scenario.
   * :return: The decision and its checks, or the site's refusal.
   */
  static checkScenario(args) {
    return App.page.checkScenario(args);
  }

  /**
   * Describe the read action that explains a code or an allow.
   *
   * :return: The action definition.
   */
  static explainVerdictAction() {
    return {
      name: "explain_verdict",
      description: "Explain a decision from the published table: give a reason code to learn the check it belongs to, the condition, the profile, whether the site challenges or denies, and what to change; or give decision \"allow\" to learn what every check passing means. Changes nothing. Call it when the visitor asks what a code or an allow means for their case.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {
          code: {
            type: "string",
            enum: ReasonCodes.ALL.map((entry) => entry.code),
            description: "The reason code to explain. Leave out when asking about an allow.",
          },
          decision: {
            type: "string",
            enum: ["allow"],
            description: "Use allow to explain what passing every check means.",
          },
        },
        additionalProperties: false,
      },
      execute: SiteActions.explainVerdict,
    };
  }

  /**
   * Explain a decision through the page object.
   *
   * :param args: The validated code or decision.
   * :return: The explanation, or the site's refusal.
   */
  static explainVerdict(args) {
    return VerifierPreview.explain(args);
  }

  /**
   * Describe the reversible write that puts a case in the sandbox.
   *
   * :return: The action definition.
   */
  static setScenarioAction() {
    return {
      name: "set_demo_scenario",
      description: "Call it only when the visitor asks to put a case in the verifier sandbox below the chat, or to see one there. It sets the scenario the page's form shows, clears the last receipt, gives the budget a fresh start and shows the preview's decision. Returns the new sandbox. It runs nothing and files nothing.",
      // "write" runs immediately: the visitor can change the form and reset the sandbox on the page.
      effect: "write",
      inputSchema: {
        type: "object",
        properties: VerifierPreview.scenarioProperties(),
        additionalProperties: false,
      },
      execute: SiteActions.setScenario,
    };
  }

  /**
   * Put a scenario through the page object.
   *
   * :param args: The validated scenario.
   * :return: The new sandbox, or the site's refusal.
   */
  static setScenario(args) {
    return App.page.setScenario(args);
  }

  /**
   * Describe the irreversible action that spends one sandbox action.
   *
   * :return: The action definition.
   */
  static submitRequestAction() {
    return {
      name: "submit_demo_request",
      description: "Play one request against the in-page mock counter with the sandbox's scenario: it spends one action of the budget and returns a synthetic receipt marked not filed, or the reason code the counter refuses with. Nothing is sent anywhere. Ask nothing first: the browser asks the visitor to confirm. In the turn you call it, first call website_get_sandbox_state and wait for its result: this needs its actionsUsed, and results from earlier turns are not kept. The site refuses a stale expectedActionsUsed.",
      // "irreversible" makes the runtime open a confirmation dialog before execute runs.
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["expectedActionsUsed"],
        properties: {
          expectedActionsUsed: {
            type: "integer",
            minimum: 0,
            maximum: VerifierPreview.MAX_ACTIONS,
            description: "actionsUsed from website_get_sandbox_state in this turn. The site refuses any other count.",
          },
        },
      },
      execute: SiteActions.submitRequest,
    };
  }

  /**
   * Run one sandbox request through the page object.
   *
   * :param args: The validated, visitor-confirmed arguments.
   * :return: The synthetic receipt, or the site's refusal.
   * :raises Error: Only on an unexpected failure; the runtime then reports "unknown".
   */
  static submitRequest(args) {
    return App.page.runSandboxRequest(args);
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
