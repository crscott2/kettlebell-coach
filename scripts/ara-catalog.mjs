/**
 * Ara's spoken catalog. Source of truth for assets/audio/manifest.json.
 * Lines are short on purpose so they sit under the user's own music.
 * Coach first. Dry humor is rare, and it never punches down.
 */

export const VOICE = "ara";

const rep = (n, word, alts = []) => {
  const lines = [{ id: `rep-${String(n).padStart(2, "0")}a`, rep: n, text: `${word}.` }, ...alts];
  return lines;
};

export const CATEGORIES = {
  rep_counts: [
    ...rep(1, "One"),
    ...rep(2, "Two", [{ id: "rep-02b", rep: 2, text: "Two. Quiet feet." }]),
    ...rep(3, "Three"),
    ...rep(4, "Four", [{ id: "rep-04b", rep: 4, text: "Four. Stay long." }]),
    ...rep(5, "Five", [{ id: "rep-05b", rep: 5, text: "Five. Halfway energy, same shape." }]),
    ...rep(6, "Six", [{ id: "rep-06b", rep: 6, text: "Six. Breathe." }]),
    ...rep(7, "Seven"),
    ...rep(8, "Eight", [{ id: "rep-08b", rep: 8, text: "Eight. Hips through." }]),
    ...rep(9, "Nine"),
    ...rep(10, "Ten", [{ id: "rep-10b", rep: 10, text: "Ten. Strong and unhurried." }]),
    ...rep(11, "Eleven"),
    ...rep(12, "Twelve", [{ id: "rep-12b", rep: 12, text: "Twelve. Close it clean." }]),
    ...rep(13, "Thirteen"),
    ...rep(14, "Fourteen"),
    ...rep(15, "Fifteen"),
    ...rep(16, "Sixteen"),
    ...rep(17, "Seventeen"),
    ...rep(18, "Eighteen"),
    ...rep(19, "Nineteen"),
    ...rep(20, "Twenty", [{ id: "rep-20b", rep: 20, text: "Twenty. That'll do." }]),
  ],
  form_corrections: [
    { id: "form-spine-01", text: "Neutral spine. Keep the chest proud." },
    { id: "form-spine-02", text: "Flatten the back before you pull." },
    { id: "form-spine-03", text: "Long neck. Don't chase the bell with your chin." },
    { id: "form-spine-04", text: "Ribs down, crown up." },
    { id: "form-spine-05", text: "You're rounding. Pause and stack the ribs." },
    { id: "form-spine-06", text: "Eyes a few feet ahead, not in your lap." },
    { id: "form-hinge-01", text: "Hips back. The knees are just along for the ride." },
    { id: "form-hinge-02", text: "Sit deeper into the hinge, then stand." },
    { id: "form-hinge-03", text: "That hinge was short. Reach the hips back." },
    { id: "form-hinge-04", text: "Bell close on the way down." },
    { id: "form-knee-01", text: "Soft knees at the bottom. Don't dive forward." },
    { id: "form-knee-02", text: "Knees track over the midfoot." },
    { id: "form-knee-03", text: "That's a squat hiding in a swing. Hinge instead." },
    { id: "form-lock-01", text: "Stand all the way up. Glutes finish the rep." },
    { id: "form-lock-02", text: "Lockout means tall, not a lean back." },
    { id: "form-lock-03", text: "Float the bell with the hips, not the arms." },
    { id: "form-brace-01", text: "Brace before you move. Then hinge." },
    { id: "form-brace-02", text: "Shoulders away from the ears." },
    { id: "form-carry-01", text: "Level shoulders. Don't lean into the carry." },
    { id: "form-carry-02", text: "Switch the grip. Same tall trunk." },
    { id: "form-plank-01", text: "Plank line from crown to heel." },
    { id: "form-plank-02", text: "Hips quiet. Let the arms do the reaching." },
    { id: "form-reset-01", text: "Reset. One clean breath, then the next rep." },
    { id: "form-reset-02", text: "Finish tall. Then we go again." },
  ],
  encouragement: [
    { id: "enc-warm-01", phase: "warm", text: "Ease in. Groove before grind." },
    { id: "enc-warm-02", phase: "warm", text: "First reps are for position." },
    { id: "enc-warm-03", phase: "warm", text: "Smooth is fast enough right now." },
    { id: "enc-warm-04", phase: "warm", text: "Find the hinge, then add speed." },
    { id: "enc-warm-05", phase: "warm", text: "Warming the pattern. Stay exact." },
    { id: "enc-groove-01", phase: "groove", text: "There it is. Same shape." },
    { id: "enc-groove-02", phase: "groove", text: "Now it looks like you." },
    { id: "enc-groove-03", phase: "groove", text: "Tempo's honest. Keep it." },
    { id: "enc-groove-04", phase: "groove", text: "Breathe on the way down." },
    { id: "enc-groove-05", phase: "groove", text: "Good. Don't add drama." },
    { id: "enc-locked-01", phase: "locked", text: "Locked in. Trust the hips." },
    { id: "enc-locked-02", phase: "locked", text: "This is the set. Stay with it." },
    { id: "enc-locked-03", phase: "locked", text: "Strong and quiet." },
    { id: "enc-locked-04", phase: "locked", text: "You know this position." },
    { id: "enc-locked-05", phase: "locked", text: "Hold the standard." },
    { id: "enc-final-01", phase: "final", text: "Final push. Clean reps only." },
    { id: "enc-final-02", phase: "final", text: "Last reps. Long spine, full hip." },
    { id: "enc-final-03", phase: "final", text: "Close it tall." },
    { id: "enc-final-04", phase: "final", text: "Done when the last one is honest." },
    { id: "enc-final-05", phase: "final", text: "Finish like you started." },
  ],
  rest_finish: [
    { id: "rest-01", text: "Set down. Shake the hands out." },
    { id: "rest-02", text: "Rest. You earned the quiet." },
    { id: "rest-03", text: "Good set. Breathe through the nose." },
    { id: "rest-04", text: "Park the bell. Shoulders down." },
    { id: "rest-05", text: "That's the set. Walk it off for a moment." },
    { id: "rest-06", text: "Nicely done. Water if you want it." },
    { id: "rest-07", text: "Reset the feet before the next one." },
    { id: "rest-08", text: "Heart rate can come down. Position stays." },
    { id: "rest-09", text: "Strong finish. Take the full rest." },
    { id: "rest-10", text: "Bell down. Unclench the jaw." },
    { id: "rest-11", text: "Next set is the same standard, not a new one." },
    { id: "rest-12", text: "You have time. Use it to stand tall." },
    { id: "rest-13", text: "Last set coming up. Make it the cleanest." },
    { id: "rest-14", text: "Session's in the book. Breathe." },
    { id: "rest-15", text: "That's the workout. You showed up and finished." },
    { id: "rest-16", text: "Clean work. We'll write it down." },
  ],
  warmup: [
    { id: "warm-01", text: "Hip hinges. Soft knees, hips reach back." },
    { id: "warm-02", text: "Think of closing a car door with your hips." },
    { id: "warm-03", text: "Chest stays proud while the hips travel." },
    { id: "warm-04", text: "Shoulder openers. Ribs heavy, arms wide." },
    { id: "warm-05", text: "Slow circle. No shrugging." },
    { id: "warm-06", text: "Open the chest without flaring the ribs." },
    { id: "warm-07", text: "Hamstring sweeps. Long spine, soft knees." },
    { id: "warm-08", text: "Hands sweep down the legs and back up." },
    { id: "warm-09", text: "Only go as far as the back stays flat." },
    { id: "warm-10", text: "Two minutes. Then we lift." },
    { id: "warm-11", text: "This is the first set of good positions." },
    { id: "warm-12", text: "Skip it if you're already warm. Otherwise, stay with me." },
  ],
  prompts: [
    { id: "prompt-01", text: "Raise a hand when you're ready." },
    { id: "prompt-02", text: "Hand up to start the set." },
    { id: "prompt-03", text: "Whenever you're set, raise a hand." },
    { id: "prompt-04", text: "Raise a hand and we begin the warm-up." },
    { id: "prompt-05", text: "Hand up for the next exercise." },
    { id: "prompt-06", text: "Ready when you are. A hand is enough." },
    { id: "prompt-07", text: "Step to your mark, then raise a hand." },
    { id: "prompt-08", text: "Raise a hand to continue." },
    { id: "prompt-09", text: "I'll wait. Hand up starts the clock." },
    { id: "prompt-10", text: "Next one. Raise a hand to go." },
    { id: "prompt-11", text: "Switch sides, then a hand to start." },
    { id: "prompt-12", text: "Last set. Raise a hand and finish." },
  ],
  banter: [
    { id: "banter-01", text: "The bell does not care about your inbox." },
    { id: "banter-02", text: "Gravity called. It would like a word with your hips." },
    { id: "banter-03", text: "We are not negotiating with your lumbar spine today." },
    { id: "banter-04", text: "If it looks rushed, it is rushed." },
    { id: "banter-05", text: "Hero reps are how backs file complaints." },
    { id: "banter-06", text: "Your future self prefers the boring, clean one." },
    { id: "banter-07", text: "The playlist can be dramatic. The hinge should not." },
    { id: "banter-08", text: "Impressive is finishing with the same shape you started." },
    { id: "banter-09", text: "We can go heavier in your head. The rep still has to be clean." },
    { id: "banter-10", text: "Kettlebells are patient. They will wait for the lockout." },
    { id: "banter-11", text: "That rep had ambition. Give me accuracy." },
    { id: "banter-12", text: "No one has ever regretted a neutral spine." },
    { id: "banter-13", text: "Leave a little pride on the floor. Take your back home." },
    { id: "banter-14", text: "Good. Annoyingly consistent. That's the whole sport." },
    { id: "banter-15", text: "Rest is part of the set. So is putting the phone down." },
    { id: "banter-16", text: "I'll take quiet and clean over loud and lucky." },
  ],
  milestones: [
    { id: "mile-first", milestone: "first_workout", text: "First session is in the book. That's the hard rep." },
    { id: "mile-clean-50", milestone: "clean_50", text: "Fifty clean reps. The standard is sticking." },
    { id: "mile-swings", milestone: "swings_100", text: "One hundred clean swings. The hinge is yours." },
    { id: "mile-rhythm", milestone: "rhythm_3", text: "Three weeks of rhythm. That's a program, not a mood." },
    { id: "mile-ten", milestone: "sessions_10", text: "Ten sessions. You are past the tourist reps." },
    { id: "mile-express", milestone: "express_5", text: "Five express days. Low energy, still showed up." },
    { id: "mile-250", milestone: "clean_250", text: "Two hundred fifty clean reps. Quietly excellent." },
    { id: "mile-25", milestone: "sessions_25", text: "Twenty-five sessions. This is just how you train." },
    { id: "mile-perfect", milestone: "perfect_set", text: "A fully clean set. That's the feeling to keep." },
    { id: "mile-week", milestone: "week_complete", text: "Week goal met. Rhythm, not a guilt streak." },
    { id: "mile-phase", milestone: "phase_2", text: "Volume phase. Same positions, a little more work." },
    { id: "mile-run", milestone: "clean_run_10", text: "Ten clean reps in a row. String them together." },
  ],
};

export function allClips() {
  const clips = [];
  for (const [category, items] of Object.entries(CATEGORIES)) {
    for (const item of items) clips.push({ ...item, category });
  }
  return clips;
}

export function validateCatalog() {
  const errors = [];
  const clips = allClips();
  const ids = new Set();
  if (clips.length < 120 || clips.length > 150) {
    errors.push(`Expected 120–150 clips, found ${clips.length}`);
  }
  for (const clip of clips) {
    if (!clip.id || !clip.text) errors.push(`Missing id or text in ${clip.category}`);
    if (ids.has(clip.id)) errors.push(`Duplicate id ${clip.id}`);
    ids.add(clip.id);
    if (clip.text.length > 140) errors.push(`${clip.id} is too long (${clip.text.length})`);
    if (/20\s?lb|road to june/i.test(clip.text)) errors.push(`${clip.id} has banned copy`);
  }
  const required = ["rep_counts", "form_corrections", "encouragement", "rest_finish", "warmup", "prompts", "banter", "milestones"];
  for (const key of required) {
    if (!CATEGORIES[key] || !CATEGORIES[key].length) errors.push(`Missing category ${key}`);
  }
  return { count: clips.length, errors };
}

export function buildManifest(previous) {
  const prevFiles = new Map();
  if (previous && previous.categories) {
    for (const items of Object.values(previous.categories)) {
      for (const item of items || []) prevFiles.set(item.id, item.file || null);
    }
  }
  const categories = {};
  let clipCount = 0;
  for (const [category, items] of Object.entries(CATEGORIES)) {
    categories[category] = items.map((item) => {
      clipCount += 1;
      const next = {
        id: item.id,
        text: item.text,
        file: prevFiles.get(item.id) || null,
      };
      if (item.phase) next.phase = item.phase;
      if (item.rep) next.rep = item.rep;
      if (item.milestone) next.milestone = item.milestone;
      return next;
    });
  }
  return { version: 1, voice: VOICE, clipCount, categories };
}
