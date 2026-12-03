export const insightsTopics = [
  "Quality management", "Environment & sustainability", "Health & safety",
  "Auditing & assurance", "Information security", "Business continuity",
  "Leadership & governance", "RPG Intelligence",
];

const hints = [
  /9001|17025|17024|as9100|quality|laborator/i,
  /14001|environment|sustainability|esg/i,
  /45001|health and safety|workplace inspection|occupational|incident/i,
  /19011|audit|accreditation|assurance/i,
  /27001|information security|cyber|isms/i,
  /22301|business continuity|emergency|resilience/i,
  /leadership|governance|strateg|enterprise risk|performance/i,
  /rpg intelligence|platform|software|module/i,
];

export function suggestInsightsTopics(text) {
  return insightsTopics.filter((_, index) => hints[index].test(text));
}
