/**
 * Engineering notes: limits and next steps, written from a reviewer's point of view.
 *
 * These are engineering critique reasoned from each project's real stack and stated
 * trade-off (Phase-1 audit), NOT measured results. They are phrased as limits to
 * address, never as claims about features. Owner review is required before `main`.
 */
export interface EngineeringNote {
  basis: 'inferred';
  text: string;
}

const n = (text: string): EngineeringNote => ({ basis: 'inferred', text });

export const ENGINEERING_NOTES: Record<string, EngineeringNote[]> = {
  mylawatan: [
    n('Row locks serialise redemptions on hot rows; a rush-hour queue at one stall should be load-tested before a large event.'),
    n('Validation is server-only by design, so scanning needs connectivity; an outdoor venue with weak signal has no offline fallback yet.'),
    n('Stripe webhooks can arrive out of order; idempotency covers duplicates, but ordering assumptions deserve their own tests.'),
  ],
  'hripcb-lab': [
    n('Every run used seed 42, so there are no confidence intervals; the F1 lift should be re-checked across several seeds.'),
    n('At 55.54 dB PSNR the Gaussian output barely changes the image, so part of the gain may sit within run-to-run noise.'),
    n('The 179 runs were shared across a 4-member team; my scope was the Gaussian + BBHE module and the Streamlit app.'),
  ],
  mysumber: [
    n('Reference CSVs ship inside the app, so updating national baselines needs a new release rather than a data refresh.'),
    n('The Groq root-cause text is advisory: an LLM can be wrong, so an admin still confirms a leak before acting.'),
    n('Routing every write through Edge Functions adds cold-start latency and makes Groq rate limits a runtime dependency.'),
  ],
  'ecosec-constructguard': [
    n('Telemetry comes from scenario JSON, not live cloud APIs: it demonstrates the scoring logic, not production ingestion.'),
    n('State lives in memory and the flood limiter is per process, so a restart resets state and scaling out needs a shared store.'),
    n('The 0.6 / 0.4 weights were set by hand for the hackathon, not calibrated against real incident data.'),
  ],
  truebites: [
    n('A single admin review queue caps publishing speed at how fast one person can verify coordinates.'),
    n('yt-dlp breaks when platforms change their pages, so ingestion needs monitoring and has terms-of-service limits.'),
    n('Haversine sorts by straight-line distance; only the Directions call reflects real road distance.'),
  ],
  'tarumt-chatbot': [
    n('Out-of-scope questions need a confidence threshold and a fallback reply, otherwise they map to the nearest of the 50 intents.'),
    n('Campus facts live inside the training data, so answers go stale when facilities change.'),
    n('Cross-validation on a small hand-curated set can be optimistic when paraphrases of one question land in different folds.'),
  ],
  'obesity-prediction': [
    n('Gender, age and family history stay in the model, so not every input is a habit a user can change.'),
    n('Accuracy is measured on one public survey dataset and should not be read as clinical performance.'),
    n('Predictions near 50% confidence deserve explicit uncertainty messaging and a health disclaimer.'),
  ],
  'tarumt-library': [
    n('Binary .dat files give no transactions or concurrent access; a crash mid-write can corrupt a file.'),
    n('Hash lookups are O(1) on average but O(n) in the worst case, so hashCode quality and resizing matter.'),
    n('Serialized .dat files are tied to class versions, so changing a model class needs a migration step.'),
  ],
  'homez-ecommerce': [
    n('Without a framework, security controls are hand-wired; CSRF tokens, session-ID rotation and login rate limits are the next audit items.'),
    n('Reset links are only as safe as their tokens: hashed at rest, single-use and short-lived deserve a focused review.'),
    n('There is no live deployment, so the storefront is shown through recorded demo media.'),
  ],
};
