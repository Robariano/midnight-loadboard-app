// node --test test/load-reviews.test.mjs — pure checks for lib/loadReviews.js
import test from "node:test";
import assert from "node:assert/strict";
import { normalizeReview, youtubeId, reviewTripLink, fmtReviewDate } from "../lib/loadReviews.js";

const base = {
  origin_city: "Highlands Ranch", origin_state: "co", dest_city: "North Bergen", dest_state: "NJ",
  miles: "1774", pay_usd: "422", weight_lbs: "2500", equipment: "ltl_share", verdict: "pass",
  note: "  About 24 cents a mile.  ", video_url: "https://youtu.be/oSv-NawLl0M", review_date: "2026-12-21",
};

test("youtube links", () => {
  assert.equal(youtubeId("https://youtu.be/oSv-NawLl0M"), "oSv-NawLl0M");
  assert.equal(youtubeId("https://www.youtube.com/watch?v=BhiUFPPHRDM&t=4"), "BhiUFPPHRDM");
  assert.equal(youtubeId("https://youtube.com/shorts/abcDEF12345"), "abcDEF12345");
  assert.equal(youtubeId("https://vimeo.com/123"), null);
  assert.equal(youtubeId("not a link"), null);
});

test("normalizes a review and its Lane Rate Log row", () => {
  const r = normalizeReview(base);
  assert.equal(r.ok, true);
  assert.equal(r.review.origin_state, "CO");
  assert.equal(r.review.miles, 1774);
  assert.equal(r.review.note, "About 24 cents a mile.");
  assert.equal(r.review.video_url, "https://youtu.be/oSv-NawLl0M");
  assert.equal(r.review.counter_usd, null);
  assert.equal(r.review.published, true);
  assert.equal(r.laneRow.seen_date, "2026-12-21");
  assert.equal(r.laneRow.source, "Load review video");
  assert.equal(r.laneRow.status, "seen");
  assert.match(r.laneRow.notes, /^Load review: About 24/);
});

test("rejects bad input", () => {
  assert.equal(normalizeReview({ ...base, origin_state: "Colorado" }).ok, false);
  assert.equal(normalizeReview({ ...base, video_url: "https://example.com/x" }).ok, false);
  assert.equal(normalizeReview({ ...base, verdict: "counter", counter_usd: "" }).ok, false);
  const c = normalizeReview({ ...base, verdict: "counter", counter_usd: "650" });
  assert.equal(c.ok, true);
  assert.equal(c.review.counter_usd, 650);
  assert.equal(normalizeReview({ ...base, video_url: "" }).review.video_url, null);
});

test("trip link and date", () => {
  const link = reviewTripLink({ origin_city: "Denver", origin_state: "CO", dest_city: "Dallas", dest_state: "TX", pay_usd: "1200.00", equipment: "cargo_van" });
  assert.equal(link, "/trip?pickup=Denver%2C+CO&delivery=Dallas%2C+TX&pay=1200");
  assert.equal(fmtReviewDate("2026-12-21"), "Dec 21, 2026");
});
