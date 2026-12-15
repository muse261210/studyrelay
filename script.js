// StudyRelay page logic: learner profile + rule-based plan builder.
// The assistant's site actions call the same methods as the manual UI.

const LEVELS = ["A2", "B1", "B2"];
const MATERIALS = {
  A2: { listening: "TED-Ed animated video, 4-5 min, subtitles on second pass", reading: "600-word graded article with word lookup" },
  B1: { listening: "TED-Ed / BBC 6 Minute English, no subtitles first pass", reading: "800-word BBC article, unknown words under 5%" },
  B2: { listening: "Full TED talk at normal speed, note 5 key points", reading: "Long-form article, summarise in your own words" },
};

class StudyPage {
  constructor() {
    this.profile = { level: "A2", minutesPerDay: 30, goal: "Watch English videos and read English articles independently" };
    this.plan = null;
    this.version = 0;
  }

  getState() {
    return {
      site: "StudyRelay",
      profile: { ...this.profile },
      levels: LEVELS,
      materials: MATERIALS,
      currentPlan: this.plan,
      version: this.version,
      partner: { name: "Vocab Lab", page: "https://muse261210.github.io/vocab-lab/", note: "A partner agentic website that supplies vocabulary sets; StudyRelay asks it as a peer site." },
      cannotDo: ["sell courses", "take payment", "certify a CEFR level", "book a human tutor"],
    };
  }

  // Rule engine: works with no LLM at all (the zero-cost demo path).
  // Accepts explicit fields from a real model, or parses them from request text.
  savePlan(args = {}) {
    const text = String(args.request || "");
    const level = LEVELS.includes(args.level) ? args.level
      : (LEVELS.find((l) => new RegExp(`\\b${l}\\b`, "i").test(text)) || this.profile.level);
    const minutesMatch = text.match(/(\d{1,3})\s*(min|minutes|分钟)/i);
    const minutes = Number.isInteger(args.minutesPerDay) ? args.minutesPerDay
      : minutesMatch ? Math.min(180, Math.max(5, parseInt(minutesMatch[1], 10))) : this.profile.minutesPerDay;
    this.profile = { ...this.profile, level, minutesPerDay: minutes };
    const listen = Math.round(minutes * 0.45), read = Math.round(minutes * 0.35);
    const vocab = Math.max(5, minutes - listen - read);
    this.plan = {
      level, minutesPerDay: minutes,
      blocks: [
        { skill: "listening", minutes: listen, material: MATERIALS[level].listening, check: "Answer 5 comprehension questions, first attempt counts" },
        { skill: "reading", minutes: read, material: MATERIALS[level].reading, check: "Answer 3 questions and list unknown words" },
        { skill: "vocabulary", minutes: vocab, material: "Word set supplied by the Vocab Lab partner site", check: "Review yesterday's missed words first" },
      ],
      rule: "Advance only after a reply; a silent day counts as leave. Blind test every 10 lessons.",
    };
    this.version += 1;
    this.render();
    return { ok: true, savedPlan: this.plan, version: this.version };
  }

  render() {
    if (typeof document === "undefined") return;
    const el = document.querySelector("#plan");
    if (!el) return;
    if (!this.plan) { el.innerHTML = "<p>No plan yet. Ask the assistant, or press Build my plan.</p>"; return; }
    el.innerHTML = `<h3>Today's plan — ${this.plan.level}, ${this.plan.minutesPerDay} minutes</h3>` +
      this.plan.blocks.map((b) => `<div class="block"><strong>${b.skill}</strong> · ${b.minutes} min<br>${b.material}<br><em>${b.check}</em></div>`).join("") +
      `<p class="rule">${this.plan.rule}</p>`;
    const lvl = document.querySelector("#level"); if (lvl) lvl.value = this.plan.level;
    const min = document.querySelector("#minutes"); if (min) min.value = this.plan.minutesPerDay;
  }
}

export const App = { page: new StudyPage() };

if (typeof document !== "undefined") {
  document.querySelector("#build")?.addEventListener("click", () => {
    App.page.savePlan({
      level: document.querySelector("#level").value,
      minutesPerDay: parseInt(document.querySelector("#minutes").value, 10),
    });
  });
  App.page.render();
}
