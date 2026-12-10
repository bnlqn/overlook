// What the smoke test does when a visit is slow, apart from what it does when
// a page is wrong.

// The browser did not answer in time: the load event, or the page drawing.
// Only this is worth trying again, as a busy machine causes it and a defect
// in the page does not.
export class TimedOut extends Error {}

// Runs visit; if it timed out, runs it once more (it opens a fresh tab each
// time). Any other failure, or a second timeout, fails the visit.
export async function visitWithOneRetry(label, visit) {
  try {
    return await visit();
  } catch (err) {
    if (!(err instanceof TimedOut)) throw err;
  }
  try {
    return await visit();
  } catch (err) {
    if (!(err instanceof TimedOut)) throw err;
    throw new Error(`${label} timed out twice: ${err.message}`, { cause: err });
  }
}
