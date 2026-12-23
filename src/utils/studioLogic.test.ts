import test from 'node:test';
import assert from 'node:assert/strict';
import {
  adjustBpmMultiplier,
  calculateEffectiveRoundTripMs,
  calculatePollPercentages,
  formatTimecode,
  runGlobalSearch,
  validateSplitPercentages,
} from './studioLogic';
import {
  SEED_FEED_POSTS,
  SEED_NOTES,
  SEED_SESSIONS,
  SEED_SPLITS,
  SEED_VAULT_ITEMS,
  SEED_VOICENOTES,
} from '../data/seedData';

test('formatTimecode formats seconds into mm:ss reliably', () => {
  assert.equal(formatTimecode(0), '00:00');
  assert.equal(formatTimecode(42), '00:42');
  assert.equal(formatTimecode(135), '02:15');
  assert.equal(formatTimecode(-5), '00:00');
});

test('adjustBpmMultiplier clamps half and double tempo safely', () => {
  assert.equal(adjustBpmMultiplier(126, 'half'), 63);
  assert.equal(adjustBpmMultiplier(63, 'double'), 126);
  assert.equal(adjustBpmMultiplier(80, 'half'), 50);
  assert.equal(adjustBpmMultiplier(150, 'double'), 220);
});

test('calculatePollPercentages totals 100 percent', () => {
  const res = calculatePollPercentages(34, 16);
  assert.equal(res.percentA, 68);
  assert.equal(res.percentB, 32);
  assert.equal(res.total, 50);
  const empty = calculatePollPercentages(0, 0);
  assert.equal(empty.percentA, 50);
  assert.equal(empty.percentB, 50);
});

test('validateSplitPercentages enforces exact 100 percent sum', () => {
  assert.equal(validateSplitPercentages([50, 50]).valid, true);
  assert.equal(validateSplitPercentages([60, 25, 15]).valid, true);
  assert.equal(validateSplitPercentages([60, 30]).valid, false);
  assert.equal(validateSplitPercentages([100]).valid, false);
  assert.equal(validateSplitPercentages([0, 100]).valid, false);
});

test('calculateEffectiveRoundTripMs scales with buffer size and sample rate', () => {
  const lowBuf = calculateEffectiveRoundTripMs(64, '48 kHz', 0);
  const highBuf = calculateEffectiveRoundTripMs(256, '48 kHz', 0);
  assert.ok(lowBuf.dspRenderMs < highBuf.dspRenderMs);
  assert.ok(lowBuf.roundTripMs < highBuf.roundTripMs);
});

test('runGlobalSearch matches across sessions, feed, notes, voicenotes and vault', () => {
  const matches = runGlobalSearch('Midnight Drive', {
    sessions: SEED_SESSIONS,
    posts: SEED_FEED_POSTS,
    notes: SEED_NOTES,
    voiceNotes: SEED_VOICENOTES,
    vaultItems: SEED_VAULT_ITEMS,
    splits: SEED_SPLITS,
  });
  const kinds = new Set(matches.map((m) => m.kind));
  assert.ok(kinds.has('Sessie'));
  assert.ok(kinds.has('Notitie'));
  assert.ok(kinds.has('VoiceNote'));
  assert.ok(kinds.has('Split'));
});
