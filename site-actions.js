// Registers StudyRelay's operations with the agent runtime.
// Only names in agent-manifest.json actions.agentTools become model tools.
import { App } from "./script.js";

class SiteActions {
  static registerActions(actions) {
    actions.register({
      name: "get_study_state",
      description: "Read the learner profile, available levels and materials, the current saved plan, and the Vocab Lab partner link. Call before answering about levels, materials or the plan.",
      effect: "read",
      inputSchema: { type: "object", properties: { request: { type: "string" } }, additionalProperties: false },
      execute: () => App.page.getState(),
    });
    actions.register({
      name: "save_plan",
      description: "Build and save today's study plan on the visible page. Pass level (A2, B1 or B2) and minutesPerDay when the visitor gave them; otherwise pass their request text and the site's rules parse it. Reversible: the visitor can rebuild the plan any time.",
      effect: "write",
      inputSchema: {
        type: "object", additionalProperties: false, required: ["request"],
        properties: {
          request: { type: "string", description: "The visitor's request in plain language." },
          level: { type: "string", enum: ["A2", "B1", "B2"] },
          minutesPerDay: { type: "integer", minimum: 5, maximum: 180 },
        },
      },
      execute: (args) => App.page.savePlan(args),
    });
  }
}

export const registerActions = SiteActions.registerActions;
