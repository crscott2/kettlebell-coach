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
    { id: "form-spine-01", text: "Chest up, stay long." },
    { id: "form-spine-02", text: "Flat back, then pull." },
    { id: "form-spine-03", text: "Keep your neck long." },
    { id: "form-spine-04", text: "Stand tall and proud." },
    { id: "form-spine-05", text: "Pause. Flatten your back." },
    { id: "form-spine-06", text: "Eyes forward, not down." },
    { id: "form-hinge-01", text: "Push your hips back." },
    { id: "form-hinge-02", text: "Hips back, then stand." },
    { id: "form-hinge-03", text: "Reach hips farther back." },
    { id: "form-hinge-04", text: "Bell close on the way down." },
    { id: "form-knee-01", text: "Soft knees, chest up." },
    { id: "form-knee-02", text: "Knees follow your toes." },
    { id: "form-knee-03", text: "Hinge, don't squat." },
    { id: "form-lock-01", text: "Stand all the way up." },
    { id: "form-lock-02", text: "Finish tall, don't lean." },
    { id: "form-lock-03", text: "Let the hips lift it." },
    { id: "form-brace-01", text: "Brace, then move." },
    { id: "form-brace-02", text: "Shoulders away from the ears." },
    { id: "form-carry-01", text: "Shoulders level, stand tall." },
    { id: "form-carry-02", text: "Switch hands, stay tall." },
    { id: "form-plank-01", text: "Make one long line." },
    { id: "form-plank-02", text: "Keep those hips quiet." },
    { id: "form-reset-01", text: "Reset, then next rep." },
    { id: "form-reset-02", text: "Finish tall. Nice." },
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
  howto: [
    { id: "howto-deadlift", text: "Alright, let's start with the Kettlebell Deadlift! Stand with the kettlebell on the floor between your feet. Keep your back flat, push your hips back like you're closing a car door, grab the handle with both hands, and stand straight up. Strong and steady, you've got this!" },
    { id: "howto-squat", text: "Goblet Squat time, let's go! Hold the kettlebell at your chest with both hands on the sides of the handle. Stand with your feet shoulder-width apart, sit your hips straight down like sitting in a chair, and stand back up. Nice and smooth!" },
    { id: "howto-row", text: "One-Arm Bent-Over Row, here we go! Start with the kettlebell in your left hand. Step your right foot forward, rest your right forearm on your thigh, keep your back flat, and pull the kettlebell straight up toward your hip. Strong pull, you've got this!" },
    { id: "howto-overheadPress", text: "Two-Hand Overhead Press, let's reach for the sky! Hold the kettlebell at your chest with both hands on the sides of the handle. Keep your stomach tight, press the kettlebell straight up overhead until your arms are straight, then lower it back to your chest with control. You're doing great!" },
    { id: "howto-march", text: "Suitcase Carry March, nice and easy! Start with the kettlebell hanging by your side in your left hand. Stand tall without leaning, and march slowly in place, lifting one knee at a time. Stay tall and proud!" },
    { id: "howto-halo", text: "Time for the Halo, nice and smooth! Hold the kettlebell upside down at your chest with both hands on the sides of the handle. Keep your head still and slowly circle the kettlebell around your head, starting toward your left. Slow and steady wins here!" },
    { id: "howto-plank", text: "Plank Pull-Through, let's get strong! Get into a push-up plank with the kettlebell on the floor just outside your hand. Keep your hips steady, reach underneath with your opposite hand, and drag the kettlebell across to the other side. Alternate hands each rep. You've got this!" },
    { id: "howto-twoHandRow", text: "Two-Hand Bent-Over Row, here we go! Hold the kettlebell handle with both hands. Push your hips back so your torso leans forward with a flat back, and pull the kettlebell straight up to your belly, squeezing your shoulder blades together. Nice strong pull!" },
    { id: "howto-pushup", text: "Close-Grip Push-Up, let's do this! Place both hands firmly on the sides of the kettlebell on the floor and step back into a straight plank. Lower your chest toward the kettlebell with your elbows close to your sides, then press back up. Drop to your knees if you need an easier option. Every rep counts!" },
    { id: "howto-hornCurl", text: "Kettlebell Curl, let's build those arms! Stand tall holding the sides of the handle with both hands, bell hanging down in front of you. Keep your elbows tucked at your sides and curl the kettlebell up to your chest without swinging your body. Smooth and strong!" },
    { id: "howto-thruster", text: "Kettlebell Thruster, this one's a power move! Hold the kettlebell at your chest with both hands on the sides of the handle. Squat down, then stand up smoothly and use that momentum to press the kettlebell straight overhead. Let's go, you've got this!" },
    { id: "howto-trident", text: "Iron Trident, this one's fun! Sit on the floor with your legs open in a wide V and the kettlebell on the floor in front of you. Lift both legs together up and over the kettlebell to one side, then back to the middle, then over to the other side. Nice and controlled!" },
    { id: "howto-russianTwist", text: "Russian Twist, let's twist it out! Sit on the floor with your knees bent and heels resting lightly on the ground. Lean back slightly with a straight back, hold the kettlebell at your chest with both hands, and rotate your torso slowly from side to side. Slow and steady, you're doing great!" },
    { id: "howto-woodchop", text: "Kneeling Woodchop, here we go! Kneel tall with both knees on the floor, holding the kettlebell with both hands. Start high over your left shoulder, then sweep it diagonally down across your body to your right hip, and return under control. Smooth and strong!" },
    { id: "howto-handToHandCurl", text: "Hand-to-Hand Curl, let's go! Stand tall holding the kettlebell in one hand. Curl it up toward your shoulder, pass it smoothly to your other hand in front of your chest, and lower it down. Keep alternating hands. Nice and easy does it!" },
    { id: "howto-kickback", text: "Single-Arm Triceps Kickback, let's fire up those arms! Start with the kettlebell in your left hand. Lean forward with a flat back, rest your right hand on your thigh, bend your left elbow to your side, and straighten your arm straight back without swinging your shoulder. You've got this!" },
    { id: "howto-curlPullover", text: "Curl Pullover, here we go! Stand tall holding the sides of the handle with both hands. Curl the kettlebell up to your chest, lift it smoothly up and just behind your head with bent elbows, then bring it back over and lower it down. Smooth all the way, nice work!" },
    { id: "howto-gobletReverseLunge", text: "Goblet reverse lunge! Hold the bell tight at your chest by the horns. Step one foot straight back, drop your back knee toward the floor with a tall chest, then drive back up to standing. Alternate sides smoothly." },
    { id: "howto-floorPress", text: "Kettlebell floor press! Lie flat on your back with knees bent and feet planted. Hold the bell by the horns over your chest, elbows resting gently on the floor, then press straight up to lockout and lower with control." },
    { id: "howto-cleanAndPress", text: "Single-arm clean and press! Start on your left hand. Hinge slightly, zip the bell smoothly up into the front rack with a straight wrist, then press straight overhead to lockout. Lower back to the rack, then hinge down cleanly. Switch hands halfway." },
    { id: "howto-turkishGetUp", text: "Turkish get-up! Lie back with one arm locked straight toward the ceiling. Roll onto your elbow, press to a tall hand, sweep your back leg under to half-kneeling, and stand up tall — eyes on the bell the whole way. Reverse smoothly back down." },
  ],
};

const SIDE_PROMPTS = [
  { id: "start-left-hand", text: "Let's go! Start with the kettlebell in your left hand, then raise a hand when you're ready." },
  { id: "switch-right-hand", text: "Nice work! Switch hands. Move the kettlebell to your right hand, then raise a hand to start." },
  { id: "switch-left-hand", text: "Great job! Next set starts with the kettlebell in your left hand." },
  { id: "switch-halo-right", text: "Nice and smooth! Switch direction. Circle the kettlebell toward your right, then raise a hand to start." },
  { id: "switch-woodchop-right", text: "Great work! Switch sides. Start high over your right shoulder, then raise a hand to start." },
];

CATEGORIES.prompts.push(...SIDE_PROMPTS);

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
  if (clips.length < 160 || clips.length > 180) {
    errors.push(`Expected 160–180 clips, found ${clips.length}`);
  }
  for (const clip of clips) {
    if (!clip.id || !clip.text) errors.push(`Missing id or text in ${clip.category}`);
    if (ids.has(clip.id)) errors.push(`Duplicate id ${clip.id}`);
    ids.add(clip.id);
    const maxLen = clip.category === "howto" ? 360 : 140;
    if (clip.text.length > maxLen) errors.push(`${clip.id} is too long (${clip.text.length})`);
    if (/20\s?lb|road to june/i.test(clip.text)) errors.push(`${clip.id} has banned copy`);
  }
  const required = ["rep_counts", "form_corrections", "encouragement", "rest_finish", "warmup", "prompts", "banter", "milestones", "howto"];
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
        file: prevFiles.get(item.id) || `${category}/${item.id}.mp3`,
      };
      if (item.phase) next.phase = item.phase;
      if (item.rep) next.rep = item.rep;
      if (item.milestone) next.milestone = item.milestone;
      return next;
    });
  }
  return { version: 1, voice: VOICE, clipCount, categories };
}
