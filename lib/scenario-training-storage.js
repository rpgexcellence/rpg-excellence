import "server-only";
import { createAdminClient } from "./supabase/admin";

export const SCENARIO_BUCKET = "rpg-paid-scenario-training";
export const SCENARIO_RELEASE_DIR = "scenario-training/release-1";
export const SCENARIO_DOCUMENTS = { lead: 113529, audit: 116542, inspect: 116843 };

export async function scenarioTrainingBucket(storage = createAdminClient().storage) {
  const { data, error } = await storage.getBucket(SCENARIO_BUCKET);
  return !error && data?.public === false ? storage.from(SCENARIO_BUCKET) : null;
}

export async function scenarioTrainingIsReady() {
  try {
    const bucket = await scenarioTrainingBucket();
    if (!bucket) return false;
    const { data, error } = await bucket.list(SCENARIO_RELEASE_DIR);
    return !error && Object.entries(SCENARIO_DOCUMENTS).every(([track, size]) =>
      data?.some(file => file.name === track + ".html" && Number(file.metadata?.size) === size)
    );
  } catch {
    return false;
  }
}

export async function downloadScenarioTraining(track) {
  const bucket = await scenarioTrainingBucket();
  if (!bucket) return null;
  const { data, error } = await bucket.download(SCENARIO_RELEASE_DIR + "/" + track + ".html");
  return !error && data?.size === SCENARIO_DOCUMENTS[track] ? data.text() : null;
}
