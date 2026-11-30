import { isPlatformOwner } from "./portal-admin-access.js";
import { loadScenarioTracks, SCENARIO_TRACK_NAMES } from "./scenario-training.mjs";

export function hasComplimentaryScenarioAccess(user) {
  return Boolean(user?.id && user.email_confirmed_at && isPlatformOwner(user));
}

export function resolveScenarioTrainingTracks(user, getStripe, sessionId) {
  if (!user?.id) return new Set();
  if (hasComplimentaryScenarioAccess(user)) {
    return new Set(Object.keys(SCENARIO_TRACK_NAMES));
  }

  return loadScenarioTracks(getStripe(), user.id, sessionId);
}
