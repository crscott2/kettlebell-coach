/**
 * Strength program. General coaching copy only.
 * Bell weight is never prescribed here — it is an optional setting.
 */

import { applyDifficulty } from "./engine.js";

const hingeChecks = [
  { id: "spine", label: "Neutral spine" },
  { id: "depth", label: "Hip hinge depth" },
  { id: "lockout", label: "Standing lockout" },
];

export const EXERCISES = {
  deadlift: {
    id: "deadlift",
    name: "Kettlebell Deadlift",
    detail: "Lift & posterior chain: flat back, drive through heels",
    pattern: "hinge",
    cameraAngle: "side",
    sets: 3,
    reps: 8,
    seconds: 0,
    rest: 40,
    perSide: false,
    timed: false,
    checks: hingeChecks,
    guide: {
      a: { kicker: "1. HINGE", tag: "Push hips back, chest up", image: "hinge" },
      b: { kicker: "2. STAND", tag: "Stand tall, squeeze glutes", image: "lock" },
    },
    tutorial: {
      camera: "Stand sideways to camera. 4–6 ft away, head to knees in frame.",
      titles: ["Setup & Hinge", "Brace & Mid-Pull", "Drive & Lockout", "Hinge Back Down"],
      steps: [
        "Setup: Bell between your feet. Soft knees, then push your hips back until you can grab the handle with a flat back.",
        "Brace: Pack your lats, brace your trunk, and start the pull with the bell close.",
        "Drive: Push the floor away and stand up. Keep the bell close to your legs the whole way.",
        "Finish: Stand tall with ribs down, then hinge the bell back to the floor.",
      ],
      watch: "Don't round your back or squat the weight up. Hips go back first, then you stand.",
    },
    cues: {
      good: "Neutral spine & strong hinge — drive hips",
      spine: "Neutral spine — keep chest proud",
      depth: "Hinge depth — sit the hips back",
      knees: "Soft knees — don't dive onto the toes",
      lockout: "Lockout — ribs down, glutes on",
      level: "Stay square — don't lean",
    },
    howto: ["Setup & hinge, bell close", "Brace and start the pull", "Stand tall, squeeze glutes", "Hinge the bell back down"],
    doNow: "Hinge hips back with a flat back → Drive the floor away and stand tall",
    phases: { down: "1. Push hips back", bottom: "1. Hinge — grab the bell", up: "2. Stand tall & squeeze glutes", top: "Hinge hips back with a flat back → Drive the floor away and stand tall" },
  },
  squat: {
    id: "squat",
    name: "Goblet Squat",
    detail: "Leg & core strength: chest tall, steady depth",
    pattern: "squat",
    cameraAngle: "side",
    sets: 3,
    reps: 8,
    seconds: 0,
    rest: 40,
    perSide: false,
    timed: false,
    checks: [
      { id: "spine", label: "Chest & spine" },
      { id: "depth", label: "Squat depth" },
      { id: "knees", label: "Knee tracking" },
    ],
    guide: {
      a: { kicker: "1. SIT", tag: "Sit between your heels", image: "hinge" },
      b: { kicker: "2. STAND", tag: "Stand tall, chest up", image: "lock" },
    },
    tutorial: {
      camera: "Stand sideways to camera. 4–6 ft away, head to knees in frame.",
      titles: ["Chest Rack", "Hips Back Halfway", "Deep Squat", "Stand Tall"],
      steps: [
        "Setup: Hold the bell at your chest. Feet about shoulder-width, toes slightly out.",
        "Halfway: Send your hips back and down. Chest stays tall as the knees bend.",
        "Depth: Sit down between your heels. Knees track over your toes.",
        "Finish: Drive through your whole foot and stand all the way up.",
      ],
      watch: "Don't let your knees cave in or your chest collapse at the bottom.",
    },
    cues: {
      good: "Chest tall, knees out — own the bottom",
      spine: "Neutral spine — keep chest proud",
      depth: "Sit in — depth without collapsing",
      knees: "Knees track over the midfoot",
      lockout: "Stand tall — glutes finish it",
      level: "Weight even through both feet",
    },
    howto: ["Chest rack, feet set", "Hips back halfway", "Sit down, chest tall", "Stand up, squeeze glutes"],
    doNow: "Hold bell at chest → Sit hips down between knees → Drive tall",
    phases: { down: "1. Sit hips down between knees", bottom: "1. Sit — chest tall", up: "2. Drive tall", top: "Hold bell at chest → Sit hips down between knees → Drive tall" },
  },
  row: {
    id: "row",
    name: "One-Arm Bent-Over Row",
    detail: "Pulling strength: braced core, pull to hip",
    pattern: "row",
    cameraAngle: "side",
    sets: 3,
    reps: 8,
    seconds: 0,
    rest: 40,
    perSide: true,
    timed: false,
    checks: [
      { id: "spine", label: "Neutral spine" },
      { id: "depth", label: "Pull to the hip" },
      { id: "lockout", label: "Long arm" },
    ],
    guide: {
      a: { kicker: "1. HINGE", tag: "Flat back, arm hangs long", image: "hinge" },
      b: { kicker: "2. PULL", tag: "Pull the bell to your hip", image: "lock" },
    },
    tutorial: {
      camera: "Stand sideways to camera. 4–6 ft away, head to knees in frame.",
      titles: ["Hinge & Hang", "Engage & Start Pull", "Pull to Hip", "Lower Slow"],
      steps: [
        "Setup: Hinge with a flat back. Rest your free hand on a bench or thigh. Let the bell hang long.",
        "Engage: Pack the shoulder and start the pull. Keep the elbow close.",
        "Move: Pull the bell to your hip. Keep that arm close to your side.",
        "Finish: Lower the bell with a long arm. Keep your hips square.",
      ],
      watch: "Don't yank with a rounded back or shrug the shoulder to finish the pull.",
    },
    cues: {
      good: "Braced hinge — pull the bell to the hip",
      spine: "Neutral spine — keep chest proud",
      depth: "Finish the pull at the hip",
      knees: "Soft knees in the hinge",
      lockout: "Reach long without rounding",
      level: "Hips stay square",
    },
    howto: ["Hinge, flat back", "Engage and start the pull", "Pull the bell to your hip", "Lower with a long arm"],
    doNow: "Hinge with a flat back → Pull the bell to your hip → Lower long",
    phases: { down: "1. Pull the bell to your hip", bottom: "1. Finish the pull at the hip", up: "2. Lower with a long arm", top: "Hinge with a flat back → Pull the bell to your hip → Lower long" },
  },
  swing: {
    id: "swing",
    name: "Two-Hand Swing",
    detail: "Hip drive & glutes: snap hips, tight core",
    pattern: "swing",
    cameraAngle: "side",
    sets: 3,
    reps: 10,
    seconds: 0,
    rest: 45,
    perSide: false,
    timed: false,
    checks: hingeChecks,
    guide: {
      a: { kicker: "1. HIKE", tag: "Hike the bell back, hips back", image: "hinge" },
      b: { kicker: "2. FLOAT", tag: "Snap hips, bell floats up", image: "lock" },
    },
    tutorial: {
      camera: "Stand sideways to camera. 4–6 ft away, head to knees in frame.",
      titles: ["Hike High & Back", "Snap Hips Forward", "Float at Chest", "Tame & Hinge"],
      steps: [
        "Setup: Hike the bell back between your legs like a football snap. Soft knees, flat back, chest proud.",
        "Snap: Drive your hips forward hard. The bell starts to float — your arms stay long.",
        "Float: Let the bell rise to about chest height. Stand tall and squeeze your glutes.",
        "Tame: Let the bell fall, then hinge again with a flat back.",
      ],
      watch: "Don't squat down or lift the bell with your arms — snap your hips forward to float it up.",
    },
    cues: {
      good: "Neutral spine & strong hinge — drive hips",
      spine: "Neutral spine — keep chest proud",
      depth: "Hips back — let the bell hike",
      knees: "Soft knees, not a squat",
      lockout: "Snap tall — float, don't heave",
      level: "Shoulders level at lockout",
    },
    howto: ["Hike high and back", "Snap hips forward", "Float at chest", "Tame the bell and hinge"],
    doNow: "Hike bell back between thighs → Snap hips forward to chest height",
    phases: { down: "1. Hinge hips back", bottom: "1. Hinge hips back", up: "2. Snap hips & squeeze glutes!", top: "Hike bell back between thighs → Snap hips forward to chest height" },
  },
  march: {
    id: "march",
    name: "Suitcase Carry / March",
    detail: "Hold one kettlebell at your side and march in place",
    pattern: "march",
    cameraAngle: "front",
    sets: 3,
    reps: 0,
    seconds: 30,
    rest: 45,
    perSide: true,
    timed: true,
    checks: [
      { id: "spine", label: "Neutral spine" },
      { id: "level", label: "Level shoulders" },
      { id: "lockout", label: "Tall stance" },
    ],
    guide: {
      a: { kicker: "1. HOLD", tag: "One bell hanging at your side", image: "lock" },
      b: { kicker: "2. MARCH", tag: "Knee up, shoulders level", image: "hinge" },
    },
    tutorial: {
      camera: "Face camera head-on. 4–6 ft away, head to knees in frame.",
      titles: ["Hold the Suitcase", "Lift Left Knee", "Set It Down Soft", "Lift Right Knee"],
      steps: [
        "Hold ONE kettlebell down at your side like a heavy suitcase. Let your free arm hang out slightly, or rest it at your side, for balance.",
        "Stand tall with your shoulders dead level — don't lean toward the weight. Slowly march your left knee up to hip height in place.",
        "Set that foot down softly. Stay tall. The bell keeps hanging at your side like a suitcase.",
        "Lift the other knee — right knee up to hip height — then set it down softly. Switch hands each set!",
      ],
      watch: "Don't lean toward the bell. Keep both shoulders level while you march in place.",
    },
    cues: {
      good: "Stay tall — the bell doesn't get to lean you",
      spine: "Neutral spine — keep chest proud",
      depth: "March in place, tall trunk",
      knees: "Knee lifts, not a collapse",
      lockout: "Ribs down, crown up",
      level: "Level shoulders — don't lean",
    },
    howto: ["Hold one bell like a suitcase", "March left knee to hip height", "Set it down softly, stay level", "March right knee — switch hands each set"],
    doNow: "Hold one bell at your side → March one knee up to hip height → Switch hands each set",
    phases: { down: "March in place — knee to hip height", bottom: "Knee up, shoulders level", up: "Set the foot down softly", top: "Hold one bell at your side → March one knee up to hip height → Switch hands each set" },
  },
  gorilla: {
    id: "gorilla",
    name: "Gorilla Row",
    detail: "Pull from a hinge: flat back, bell to the hip",
    pattern: "row",
    cameraAngle: "side",
    sets: 3,
    reps: 8,
    seconds: 0,
    rest: 40,
    perSide: true,
    timed: false,
    checks: [
      { id: "spine", label: "Neutral spine" },
      { id: "depth", label: "Bell to the hip" },
      { id: "lockout", label: "Long arm" },
    ],
    guide: {
      a: { kicker: "1. HINGE", tag: "Hips back, flat back", image: "hinge" },
      b: { kicker: "2. ROW", tag: "Row one bell to the hip", image: "lock" },
    },
    tutorial: {
      camera: "Stand sideways to camera. 4–6 ft away, head to knees in frame.",
      titles: ["Wide Flat Hinge", "Drive Elbow Back", "Pull to Ribcage", "Place & Switch"],
      steps: [
        "Setup: Two bells on the floor. Push your hips back, keep a flat back, and let both arms hang.",
        "Drive: Start the row by driving that elbow back. Keep the other bell planted.",
        "Move: Pull the bell to your ribcage. Hips stay square.",
        "Finish: Set that bell down with a long arm, then row the other side.",
      ],
      watch: "Don't twist or round your back to lift the bell.",
    },
    cues: {
      good: "Flat back — row to the hip, not the ego",
      spine: "Neutral spine — keep chest proud",
      depth: "Pull until the bell meets the hip",
      knees: "Knees soft under the hinge",
      lockout: "Set the bell down with a long arm",
      level: "Hips don't twist",
    },
    howto: ["Wide flat hinge over both bells", "Drive the elbow back", "Pull to the ribcage", "Place and switch sides"],
    doNow: "Hinge over both bells → Row one bell to your hip → Set it down",
    phases: { down: "1. Row the bell to your hip", bottom: "1. Bell meets the hip", up: "2. Set it down with a long arm", top: "Hinge over both bells → Row one bell to your hip → Set it down" },
  },
  halo: {
    id: "halo",
    name: "Halo",
    detail: "Shoulders & core: ribs down, circle the bell",
    pattern: "halo",
    cameraAngle: "front",
    sets: 3,
    reps: 6,
    seconds: 0,
    rest: 35,
    perSide: true,
    timed: false,
    checks: [
      { id: "spine", label: "Ribs down" },
      { id: "level", label: "Even circle" },
      { id: "lockout", label: "Tall stance" },
    ],
    guide: {
      a: { kicker: "1. TALL", tag: "Stand tall, ribs down", image: "lock" },
      b: { kicker: "2. CIRCLE", tag: "Circle the bell around your head", image: "hinge" },
    },
    tutorial: {
      camera: "Face camera head-on. 4–6 ft away, head to knees in frame.",
      titles: ["Chest Rack", "Wrap Past Ear", "Behind the Neck", "Return to Chest"],
      steps: [
        "Setup: Hold the bell upside down at your chest. Stand tall with ribs down.",
        "Wrap: Circle the bell past your ear. Keep it close to your skull.",
        "Orbit: Continue behind the neck. Ribs stay down, no leaning.",
        "Finish: Bring the bell back to your chest and stay tall. Switch direction on the next set.",
      ],
      watch: "Don't lean or flare your ribs to help the bell around.",
    },
    cues: {
      good: "Ribs down — the bell circles, you don't",
      spine: "Neutral spine — keep chest proud",
      depth: "Close circle, close to the head",
      knees: "Soft knees, quiet feet",
      lockout: "Finish tall between circles",
      level: "Don't side-bend to help the bell",
    },
    howto: ["Chest rack, ribs down", "Wrap past the ear", "Circle behind the neck", "Return to chest"],
    doNow: "Hold the bell at your chest → Circle it slowly around your head → Stay tall",
    phases: { down: "Circle the bell around your head", bottom: "Circle the bell around your head", up: "Circle the bell around your head", top: "Hold the bell at your chest → Circle it slowly around your head → Stay tall" },
  },
  plank: {
    id: "plank",
    name: "Plank Pull-Through",
    detail: "Anti-rotation core: hips quiet, long arms",
    pattern: "plank",
    cameraAngle: "side",
    sets: 3,
    reps: 8,
    seconds: 0,
    rest: 35,
    perSide: true,
    timed: false,
    checks: [
      { id: "spine", label: "Long plank line" },
      { id: "depth", label: "Full reach" },
      { id: "level", label: "Quiet hips" },
    ],
    guide: {
      a: { kicker: "1. PLANK", tag: "Body in one long line", image: "hinge" },
      b: { kicker: "2. PULL", tag: "Pull through, hips quiet", image: "lock" },
    },
    tutorial: {
      camera: "Stand sideways to camera. Fit the whole plank in frame.",
      titles: ["High Plank Brace", "Reach Under & Grip", "Pull Bell Across", "Plant & Hold Flat"],
      steps: [
        "Setup: High plank, hands under shoulders, body in one long line from head to heels.",
        "Reach: Reach under and grip the bell. Keep your hips quiet.",
        "Move: Pull the bell through to the other side.",
        "Finish: Plant the hand and hold the plank flat. No rocking.",
      ],
      watch: "Don't pike your hips up or let them sag while you pull the bell through.",
    },
    cues: {
      good: "Long line — pull through without rocking",
      spine: "Neutral spine — keep the ribs tucked",
      depth: "Reach all the way through",
      knees: "Knees down only if you need the scale",
      lockout: "Reset the plank between pulls",
      level: "Hips stay quiet",
    },
    howto: ["High plank brace", "Reach under and grip", "Pull the bell across", "Plant and hold flat"],
    doNow: "Hold a long plank → Pull the bell through → Keep hips quiet",
    phases: { down: "1. Pull the bell through", bottom: "1. Reach all the way through", up: "2. Reset the plank", top: "Hold a long plank → Pull the bell through → Keep hips quiet" },
  },
  twoHandRow: {
    id: "twoHandRow",
    name: "Two-Hand Bent-Over Row",
    detail: "Hinge flat back, pull bell to lower ribs, control down",
    pattern: "row",
    cameraAngle: "side",
    demoId: "row",
    sets: 1,
    reps: 10,
    seconds: 0,
    rest: 8,
    perSide: false,
    timed: false,
    checks: [
      { id: "spine", label: "Neutral spine" },
      { id: "depth", label: "Pull to lower ribs" },
      { id: "lockout", label: "Long arms" },
    ],
    guide: {
      a: { kicker: "1. HINGE", tag: "Flat back, bell hangs long", image: "hinge" },
      b: { kicker: "2. PULL", tag: "Pull the bell to the lower ribs", image: "lock" },
    },
    tutorial: {
      camera: "Stand sideways to camera. 4–6 ft away, head to knees in frame.",
      titles: ["Hinge & Hang", "Brace & Start Pull", "Pull to Ribs", "Lower Slow"],
      steps: [
        "Setup: Hinge with a flat back. Soft knees. Let the bell hang long under the shoulders.",
        "Brace: Pack the lats and start the pull with both hands. Keep the elbows close.",
        "Move: Pull the bell to the lower ribs. Chest stays proud.",
        "Finish: Lower with long arms. Keep the hinge and a flat back.",
      ],
      watch: "Don't round the back or yank the bell with a shrug.",
    },
    cues: {
      good: "Flat back — pull the bell to the lower ribs",
      spine: "Neutral spine — keep chest proud",
      depth: "Finish the pull at the lower ribs",
      knees: "Soft knees in the hinge",
      lockout: "Reach long without rounding",
      level: "Hips stay square",
    },
    howto: ["Hinge, flat back", "Brace and start the pull", "Pull to the lower ribs", "Lower with long arms"],
    doNow: "Hinge flat back → Pull bell to lower ribs → Control down",
    phases: { down: "1. Pull the bell to the ribs", bottom: "1. Bell meets the lower ribs", up: "2. Lower with long arms", top: "Hinge flat back → Pull bell to lower ribs → Control down" },
  },
  pushup: {
    id: "pushup",
    name: "Close-Grip KB Push-Up",
    detail: "Rigid plank line, chest to bell. Scale to flat floor push-ups if wrists or bell stability feel shaky",
    pattern: "pushup",
    cameraAngle: "side",
    demoId: "pushup",
    sets: 1,
    reps: 10,
    seconds: 0,
    rest: 8,
    perSide: false,
    timed: false,
    checks: [
      { id: "spine", label: "Long plank line" },
      { id: "depth", label: "Chest to the bell" },
      { id: "lockout", label: "Arms long" },
    ],
    guide: {
      a: { kicker: "1. PLANK", tag: "Hands on the bell, body long", image: "hinge" },
      b: { kicker: "2. PRESS", tag: "Chest to the bell, then press up", image: "lock" },
    },
    tutorial: {
      camera: "Stand sideways to camera. Fit the whole plank in frame.",
      titles: ["Hands on the Bell", "Lower as One Piece", "Chest to Bell", "Press Back Up"],
      steps: [
        "Setup: High plank with both hands on the kettlebell handle. Body in one long line.",
        "Lower: Bend the elbows and keep the ribs tucked. Hips stay in line.",
        "Depth: Bring the chest toward the bell. Don't dump the hips.",
        "Finish: Press the floor away and lock the arms. Scale to flat floor push-ups if wrists or bell stability feel shaky.",
      ],
      watch: "Scale to flat floor push-ups if wrists or bell stability feel shaky. Don't let the hips sag.",
    },
    cues: {
      good: "Long plank — chest to the bell, then press",
      spine: "Neutral spine — keep the ribs tucked",
      depth: "Lower until the chest meets the bell",
      knees: "Knees down only if you need the scale",
      lockout: "Press all the way up",
      level: "Hips stay quiet",
    },
    howto: ["Hands on the bell, plank long", "Lower as one piece", "Chest toward the bell", "Press back up"],
    doNow: "Plank on the bell → Lower chest to the bell → Press up. Scale to floor if needed",
    phases: { down: "1. Lower chest to the bell", bottom: "1. Chest to the bell", up: "2. Press back up", top: "Plank on the bell → Lower chest to the bell → Press up. Scale to floor if needed" },
  },
  hornCurl: {
    id: "hornCurl",
    name: "Kettlebell Horn Curl",
    detail: "Elbows pinned to ribs, full extension, no torso swing",
    pattern: "curl",
    cameraAngle: "side",
    demoId: "hornCurl",
    sets: 1,
    reps: 10,
    seconds: 0,
    rest: 8,
    perSide: false,
    timed: false,
    checks: [
      { id: "spine", label: "Quiet torso" },
      { id: "depth", label: "Full curl" },
      { id: "lockout", label: "Full extension" },
    ],
    guide: {
      a: { kicker: "1. LONG", tag: "Arms long, elbows pinned", image: "hinge" },
      b: { kicker: "2. CURL", tag: "Curl the horns, no swing", image: "lock" },
    },
    tutorial: {
      camera: "Stand sideways to camera. 4–6 ft away, head to knees in frame.",
      titles: ["Horns at the Sides", "Pin the Elbows", "Curl to Chest", "Lower to Long Arms"],
      steps: [
        "Setup: Stand tall. Hold the kettlebell by the horns, arms long.",
        "Pin: Keep the elbows glued to the ribs. Don't swing the torso.",
        "Move: Curl the bell toward the chest. Wrists stay stacked.",
        "Finish: Lower until the arms are long again. Same quiet trunk.",
      ],
      watch: "Don't swing the hips or lean back to finish the curl.",
    },
    cues: {
      good: "Elbows pinned — curl without swinging",
      spine: "Neutral spine — keep chest proud",
      depth: "Finish the curl at the chest",
      knees: "Soft knees, quiet feet",
      lockout: "Lower to long arms",
      level: "Don't lean to help the bell",
    },
    howto: ["Horns at the sides", "Pin the elbows", "Curl to the chest", "Lower to long arms"],
    doNow: "Elbows pinned → Curl the horns to the chest → Lower long",
    phases: { down: "1. Curl the horns up", bottom: "1. Finish the curl", up: "2. Lower to long arms", top: "Elbows pinned → Curl the horns to the chest → Lower long" },
  },
  thruster: {
    id: "thruster",
    name: "Kettlebell Thruster",
    detail: "Goblet squat into drive overhead to stacked lockout; brace ribs down so low back doesn't arch under fatigue",
    pattern: "thruster",
    cameraAngle: "side",
    demoId: "thruster",
    sets: 1,
    reps: 10,
    seconds: 0,
    rest: 8,
    perSide: false,
    timed: false,
    checks: [
      { id: "spine", label: "Ribs down" },
      { id: "depth", label: "Squat depth" },
      { id: "lockout", label: "Stacked lockout" },
    ],
    guide: {
      a: { kicker: "1. SQUAT", tag: "Goblet squat, chest tall", image: "hinge" },
      b: { kicker: "2. DRIVE", tag: "Drive overhead, ribs down", image: "lock" },
    },
    tutorial: {
      camera: "Stand sideways to camera. 4–6 ft away, head to knees in frame.",
      titles: ["Goblet Rack", "Sit to Depth", "Drive Overhead", "Stand Stacked"],
      steps: [
        "Setup: Hold the bell at the chest. Feet about shoulder-width.",
        "Squat: Sit down between the heels. Chest stays tall.",
        "Drive: Stand and drive the bell overhead in one motion.",
        "Finish: Lock out with the ribs down. Don't arch the low back under fatigue.",
      ],
      watch: "Brace ribs down so the low back doesn't arch under fatigue.",
    },
    cues: {
      good: "Squat, then drive — lock out with ribs down",
      spine: "Neutral spine — keep chest proud",
      depth: "Sit in — depth without collapsing",
      knees: "Knees track over the midfoot",
      lockout: "Stacked lockout — ribs down",
      level: "Weight even through both feet",
    },
    howto: ["Goblet rack", "Sit to depth", "Drive the bell overhead", "Stand stacked, ribs down"],
    doNow: "Goblet squat → Drive overhead to stacked lockout → Ribs down",
    phases: { down: "1. Sit into the squat", bottom: "1. Depth, chest tall", up: "2. Drive overhead", top: "Goblet squat → Drive overhead to stacked lockout → Ribs down" },
  },
  trident: {
    id: "trident",
    name: "KB Tridents",
    detail: "V-sit with legs lifted, press bell out from chest with controlled torso stability",
    pattern: "trident",
    cameraAngle: "side",
    demoId: "trident",
    sets: 3,
    reps: 0,
    seconds: 30,
    rest: 8,
    perSide: false,
    timed: true,
    checks: [
      { id: "spine", label: "Stacked torso" },
      { id: "depth", label: "Press the bell out" },
      { id: "level", label: "Quiet hips" },
    ],
    guide: {
      a: { kicker: "1. V-SIT", tag: "Legs lifted, bell at chest", image: "hinge" },
      b: { kicker: "2. PRESS", tag: "Press the bell out, torso quiet", image: "lock" },
    },
    tutorial: {
      camera: "Stand sideways to camera. Fit the seated V-sit in frame.",
      titles: ["V-Sit Setup", "Brace the Trunk", "Press the Bell Out", "Return to Chest"],
      steps: [
        "Setup: Sit in a V with the legs lifted. Hold the bell at the chest.",
        "Brace: Ribs down. Don't rock the torso to help the press.",
        "Move: Press the bell straight out from the chest.",
        "Finish: Bring the bell back to the chest with control.",
      ],
      watch: "Don't drop the legs or swing the torso to finish the press.",
    },
    cues: {
      good: "V-sit tall — press the bell, don't rock",
      spine: "Neutral spine — keep chest proud",
      depth: "Press the bell all the way out",
      knees: "Legs stay lifted",
      lockout: "Return the bell to the chest",
      level: "Hips stay quiet",
    },
    howto: ["V-sit, legs lifted", "Brace the trunk", "Press the bell out", "Return to the chest"],
    doNow: "Hold a V-sit → Press the bell out from the chest → Return with control",
    phases: { down: "Press the bell out", bottom: "Bell pressed out", up: "Return to the chest", top: "Hold a V-sit → Press the bell out from the chest → Return with control" },
  },
  russianTwist: {
    id: "russianTwist",
    name: "Russian Twists",
    detail: "V-sit, controlled side-to-side torso rotation, even both sides",
    pattern: "twist",
    cameraAngle: "front",
    demoId: "russianTwist",
    sets: 3,
    reps: 0,
    seconds: 30,
    rest: 8,
    perSide: false,
    timed: true,
    checks: [
      { id: "spine", label: "Tall V-sit" },
      { id: "depth", label: "Rotate both sides" },
      { id: "level", label: "Even rotation" },
    ],
    guide: {
      a: { kicker: "1. V-SIT", tag: "Chest tall, bell at the sternum", image: "lock" },
      b: { kicker: "2. TWIST", tag: "Rotate side to side, even", image: "hinge" },
    },
    tutorial: {
      camera: "Face camera head-on. 4–6 ft away, head to knees in frame.",
      titles: ["V-Sit Tall", "Rotate Left", "Center Reset", "Rotate Right"],
      steps: [
        "Setup: Sit in a V. Hold the bell at the sternum. Chest tall.",
        "Left: Rotate the torso to the left. Hips stay quiet.",
        "Center: Return through the middle without collapsing.",
        "Right: Rotate to the right. Keep both sides even.",
      ],
      watch: "Don't yank the bell with the arms only — rotate the torso.",
    },
    cues: {
      good: "Rotate the torso — even both sides",
      spine: "Neutral spine — keep chest proud",
      depth: "Finish the rotation on each side",
      knees: "Legs stay lifted if you can",
      lockout: "Return through center",
      level: "Don't lean to one side",
    },
    howto: ["V-sit tall", "Rotate left", "Reset through center", "Rotate right"],
    doNow: "Hold a V-sit → Rotate the torso side to side → Keep both sides even",
    phases: { down: "Rotate to one side", bottom: "Finish the twist", up: "Return through center", top: "Hold a V-sit → Rotate the torso side to side → Keep both sides even" },
  },
  seatedLegRaise: {
    id: "seatedLegRaise",
    name: "Seated Leg Raises",
    detail: "Bodyweight — lean back on hands, lift straight legs with braced core, no bell",
    pattern: "legraise",
    cameraAngle: "side",
    demoId: "seatedLegRaise",
    sets: 3,
    reps: 0,
    seconds: 30,
    rest: 8,
    perSide: false,
    timed: true,
    checks: [
      { id: "spine", label: "Braced trunk" },
      { id: "depth", label: "Legs lift" },
      { id: "lockout", label: "Control down" },
    ],
    guide: {
      a: { kicker: "1. LEAN", tag: "Hands behind, legs long", image: "hinge" },
      b: { kicker: "2. LIFT", tag: "Lift straight legs, core braced", image: "lock" },
    },
    tutorial: {
      camera: "Stand sideways to camera. Fit the seated body in frame.",
      titles: ["Lean on Hands", "Brace the Core", "Lift Straight Legs", "Lower with Control"],
      steps: [
        "Setup: Sit and lean back on the hands. Legs long. No kettlebell.",
        "Brace: Ribs down. Don't yank with momentum.",
        "Move: Lift the straight legs with a braced core.",
        "Finish: Lower the legs with control. Keep the trunk quiet.",
      ],
      watch: "Don't swing the legs or collapse the chest.",
    },
    cues: {
      good: "Brace, then lift the legs — no swing",
      spine: "Neutral spine — keep chest proud",
      depth: "Lift the legs with control",
      knees: "Legs stay long",
      lockout: "Lower without dropping",
      level: "Hips stay square",
    },
    howto: ["Lean back on the hands", "Brace the core", "Lift straight legs", "Lower with control"],
    doNow: "Lean back on hands → Lift straight legs → Lower with a braced core",
    phases: { down: "Lift the legs", bottom: "Legs lifted", up: "Lower with control", top: "Lean back on hands → Lift straight legs → Lower with a braced core" },
  },
  plankPass: {
    id: "plankPass",
    name: "Plank Pass-Throughs",
    detail: "High plank, drag bell under body side-to-side with minimal hip sway",
    pattern: "plank",
    cameraAngle: "front",
    demoId: "plank",
    sets: 3,
    reps: 0,
    seconds: 15,
    rest: 8,
    perSide: true,
    timed: true,
    checks: [
      { id: "spine", label: "Long plank line" },
      { id: "depth", label: "Full reach" },
      { id: "level", label: "Quiet hips" },
    ],
    guide: {
      a: { kicker: "1. PLANK", tag: "Body in one long line", image: "hinge" },
      b: { kicker: "2. PASS", tag: "Drag the bell across, hips quiet", image: "lock" },
    },
    tutorial: {
      camera: "Face camera head-on. Fit the whole plank in frame.",
      titles: ["High Plank Brace", "Reach Under & Grip", "Drag Bell Across", "Plant & Switch"],
      steps: [
        "Setup: High plank, hands under shoulders, body in one long line.",
        "Reach: Reach under and grip the bell. Keep the hips quiet.",
        "Move: Drag the bell through to the other side.",
        "Finish: Plant the hand. Switch sides halfway. Minimal hip sway.",
      ],
      watch: "Don't pike the hips or let them sag while you pass the bell.",
    },
    cues: {
      good: "Long line — pass the bell without rocking",
      spine: "Neutral spine — keep the ribs tucked",
      depth: "Reach all the way through",
      knees: "Knees down only if you need the scale",
      lockout: "Reset the plank between passes",
      level: "Hips stay quiet",
    },
    howto: ["High plank brace", "Reach under and grip", "Drag the bell across", "Plant and switch sides"],
    doNow: "Hold a long plank → Drag the bell under → Switch sides halfway",
    phases: { down: "Drag the bell through", bottom: "Reach all the way through", up: "Reset the plank", top: "Hold a long plank → Drag the bell under → Switch sides halfway" },
  },
  kneelingHalo: {
    id: "kneelingHalo",
    name: "Kneeling Halos",
    detail: "Tall kneeling, circle inverted bell tightly around head, ribcage stacked",
    pattern: "halo",
    cameraAngle: "front",
    demoId: "halo",
    sets: 3,
    reps: 0,
    seconds: 15,
    rest: 8,
    perSide: true,
    timed: true,
    checks: [
      { id: "spine", label: "Ribs down" },
      { id: "level", label: "Even circle" },
      { id: "lockout", label: "Tall kneel" },
    ],
    guide: {
      a: { kicker: "1. TALL", tag: "Tall kneel, ribs down", image: "lock" },
      b: { kicker: "2. CIRCLE", tag: "Circle the bell around the head", image: "hinge" },
    },
    tutorial: {
      camera: "Face camera head-on. 4–6 ft away, head to knees in frame.",
      titles: ["Tall Kneel", "Wrap Past Ear", "Behind the Neck", "Return & Switch"],
      steps: [
        "Setup: Tall kneeling. Hold the bell upside down at the chest. Ribs stacked.",
        "Wrap: Circle the bell past the ear. Keep it close to the skull.",
        "Orbit: Continue behind the neck. Don't lean.",
        "Finish: Return to the chest. Switch direction halfway.",
      ],
      watch: "Don't lean or flare the ribs to help the bell around.",
    },
    cues: {
      good: "Ribs down — the bell circles, you don't",
      spine: "Neutral spine — keep chest proud",
      depth: "Close circle, close to the head",
      knees: "Tall kneel, quiet hips",
      lockout: "Finish tall between circles",
      level: "Don't side-bend to help the bell",
    },
    howto: ["Tall kneel, ribs down", "Wrap past the ear", "Circle behind the neck", "Return and switch"],
    doNow: "Tall kneel → Circle the inverted bell around the head → Switch sides halfway",
    phases: { down: "Circle the bell around the head", bottom: "Circle the bell around the head", up: "Circle the bell around the head", top: "Tall kneel → Circle the inverted bell around the head → Switch sides halfway" },
  },
  woodchop: {
    id: "woodchop",
    name: "Kneeling Woodchoppers",
    detail: "Tall kneeling, diagonal high-to-low chop across torso, switch sides halfway",
    pattern: "chop",
    cameraAngle: "front",
    demoId: "woodchop",
    sets: 3,
    reps: 0,
    seconds: 15,
    rest: 8,
    perSide: true,
    timed: true,
    checks: [
      { id: "spine", label: "Tall kneel" },
      { id: "depth", label: "Full diagonal chop" },
      { id: "level", label: "Hips quiet" },
    ],
    guide: {
      a: { kicker: "1. HIGH", tag: "Bell high outside the shoulder", image: "lock" },
      b: { kicker: "2. CHOP", tag: "Chop high to low across the torso", image: "hinge" },
    },
    tutorial: {
      camera: "Face camera head-on. 4–6 ft away, head to knees in frame.",
      titles: ["Tall Kneel", "Bell High", "Chop Across", "Reset & Switch"],
      steps: [
        "Setup: Tall kneeling. Hold the bell high outside one shoulder.",
        "Brace: Ribs down. Hips stay square.",
        "Move: Chop the bell diagonally down across the torso.",
        "Finish: Reset high. Switch sides halfway.",
      ],
      watch: "Don't twist the knees or collapse the chest to finish the chop.",
    },
    cues: {
      good: "Tall kneel — chop high to low",
      spine: "Neutral spine — keep chest proud",
      depth: "Finish the diagonal chop",
      knees: "Knees stay planted",
      lockout: "Reset the bell high",
      level: "Hips stay square",
    },
    howto: ["Tall kneel", "Bell high outside the shoulder", "Chop across the torso", "Reset and switch sides"],
    doNow: "Tall kneel → Chop high to low across the torso → Switch sides halfway",
    phases: { down: "Chop high to low", bottom: "Finish the chop", up: "Reset the bell high", top: "Tall kneel → Chop high to low across the torso → Switch sides halfway" },
  },
  handToHandCurl: {
    id: "handToHandCurl",
    name: "Hand-to-Hand Curl",
    detail: "Standing, alternate curling and passing bell cleanly at bottom",
    pattern: "curl",
    cameraAngle: "front",
    demoId: "handToHandCurl",
    sets: 3,
    reps: 0,
    seconds: 15,
    rest: 8,
    perSide: true,
    timed: true,
    checks: [
      { id: "spine", label: "Quiet torso" },
      { id: "depth", label: "Full curl" },
      { id: "lockout", label: "Clean pass" },
    ],
    guide: {
      a: { kicker: "1. CURL", tag: "Curl one side, elbow pinned", image: "lock" },
      b: { kicker: "2. PASS", tag: "Pass the bell at the bottom", image: "hinge" },
    },
    tutorial: {
      camera: "Face camera head-on. 4–6 ft away, head to knees in frame.",
      titles: ["Stand Tall", "Curl One Side", "Lower & Pass", "Curl the Other Side"],
      steps: [
        "Setup: Stand tall. Hold the bell in one hand, arm long.",
        "Curl: Curl that side. Elbow stays close. No torso swing.",
        "Pass: Lower fully, then pass the bell cleanly at the bottom.",
        "Finish: Curl the other side. Switch the working hand halfway.",
      ],
      watch: "Don't swing the hips to finish the curl.",
    },
    cues: {
      good: "Curl, lower, pass — no swing",
      spine: "Neutral spine — keep chest proud",
      depth: "Finish the curl",
      knees: "Soft knees, quiet feet",
      lockout: "Lower fully before the pass",
      level: "Don't lean to help the bell",
    },
    howto: ["Stand tall", "Curl one side", "Lower and pass the bell", "Curl the other side"],
    doNow: "Curl one side → Pass the bell at the bottom → Switch sides halfway",
    phases: { down: "Curl the bell", bottom: "Finish the curl", up: "Lower and pass", top: "Curl one side → Pass the bell at the bottom → Switch sides halfway" },
  },
  kneelingHornCurl: {
    id: "kneelingHornCurl",
    name: "Kneeling Horn Curl",
    detail: "Tall kneeling, two hands on horns, elbows pinned, full range",
    pattern: "curl",
    cameraAngle: "side",
    demoId: "kneelingHornCurl",
    sets: 3,
    reps: 0,
    seconds: 30,
    rest: 8,
    perSide: false,
    timed: true,
    checks: [
      { id: "spine", label: "Tall kneel" },
      { id: "depth", label: "Full curl" },
      { id: "lockout", label: "Full extension" },
    ],
    guide: {
      a: { kicker: "1. LONG", tag: "Tall kneel, arms long", image: "hinge" },
      b: { kicker: "2. CURL", tag: "Curl the horns, elbows pinned", image: "lock" },
    },
    tutorial: {
      camera: "Stand sideways to camera. 4–6 ft away, head to knees in frame.",
      titles: ["Tall Kneel", "Pin the Elbows", "Curl the Horns", "Lower Long"],
      steps: [
        "Setup: Tall kneeling. Hold the bell by the horns, arms long.",
        "Pin: Elbows stay glued to the ribs.",
        "Move: Curl the bell toward the chest through a full range.",
        "Finish: Lower until the arms are long. Stay tall.",
      ],
      watch: "Don't sit the hips back or swing the torso.",
    },
    cues: {
      good: "Tall kneel — curl with pinned elbows",
      spine: "Neutral spine — keep chest proud",
      depth: "Finish the curl at the chest",
      knees: "Stay tall on the knees",
      lockout: "Lower to long arms",
      level: "Don't lean to help the bell",
    },
    howto: ["Tall kneel, arms long", "Pin the elbows", "Curl the horns", "Lower long"],
    doNow: "Tall kneel → Curl the horns with pinned elbows → Lower long",
    phases: { down: "Curl the horns up", bottom: "Finish the curl", up: "Lower to long arms", top: "Tall kneel → Curl the horns with pinned elbows → Lower long" },
  },
  kickback: {
    id: "kickback",
    name: "Single-Arm Triceps Kickback",
    detail: "Flat bent-over hinge, non-working hand on knee, extend arm straight back",
    pattern: "kickback",
    cameraAngle: "side",
    demoId: "kickback",
    sets: 3,
    reps: 0,
    seconds: 15,
    rest: 8,
    perSide: true,
    timed: true,
    checks: [
      { id: "spine", label: "Flat hinge" },
      { id: "depth", label: "Full kickback" },
      { id: "lockout", label: "Arm long back" },
    ],
    guide: {
      a: { kicker: "1. HINGE", tag: "Flat back, elbow high", image: "hinge" },
      b: { kicker: "2. KICK", tag: "Extend the arm straight back", image: "lock" },
    },
    tutorial: {
      camera: "Stand sideways to camera. 4–6 ft away, head to knees in frame.",
      titles: ["Hinge & Brace", "Elbow High", "Kick Straight Back", "Return & Switch"],
      steps: [
        "Setup: Hinge with a flat back. Rest the free hand on the knee.",
        "Set: Pin the working elbow high beside the ribs.",
        "Move: Extend the arm straight back. Don't swing the torso.",
        "Finish: Return with control. Switch sides halfway.",
      ],
      watch: "Don't round the back or drop the elbow to finish the kickback.",
    },
    cues: {
      good: "Flat hinge — kick the arm straight back",
      spine: "Neutral spine — keep chest proud",
      depth: "Finish the kickback long",
      knees: "Soft knees in the hinge",
      lockout: "Arm long behind you",
      level: "Hips stay square",
    },
    howto: ["Hinge, free hand on knee", "Pin the elbow high", "Kick the arm straight back", "Return and switch"],
    doNow: "Hinge flat → Kick the arm straight back → Switch sides halfway",
    phases: { down: "Kick the arm back", bottom: "Arm long behind", up: "Return with control", top: "Hinge flat → Kick the arm straight back → Switch sides halfway" },
  },
  offsetPushup: {
    id: "offsetPushup",
    name: "Offset KB Push-Up",
    detail: "Plank with one hand on bell handle, one on floor. Keep bell flat and wrist neutral, or use flat floor push-ups",
    pattern: "pushup",
    cameraAngle: "side",
    demoId: "offsetPushup",
    sets: 3,
    reps: 0,
    seconds: 15,
    rest: 8,
    perSide: true,
    timed: true,
    checks: [
      { id: "spine", label: "Long plank line" },
      { id: "depth", label: "Chest lowers" },
      { id: "lockout", label: "Arms long" },
    ],
    guide: {
      a: { kicker: "1. OFFSET", tag: "One hand on the bell, one on the floor", image: "hinge" },
      b: { kicker: "2. PRESS", tag: "Lower as one piece, then press", image: "lock" },
    },
    tutorial: {
      camera: "Stand sideways to camera. Fit the whole plank in frame.",
      titles: ["Offset Plank", "Lower as One Piece", "Chest Toward Floor", "Press & Switch"],
      steps: [
        "Setup: High plank. One hand on the kettlebell handle, one on the floor.",
        "Brace: Keep the bell flat and the wrist neutral.",
        "Move: Lower the chest as one piece. Hips stay quiet.",
        "Finish: Press up. Switch sides halfway. Use flat floor push-ups if the bell feels shaky.",
      ],
      watch: "Keep bell flat and wrist neutral, or use flat floor push-ups.",
    },
    cues: {
      good: "Bell flat, wrist neutral — press as one piece",
      spine: "Neutral spine — keep the ribs tucked",
      depth: "Lower the chest with control",
      knees: "Knees down only if you need the scale",
      lockout: "Press all the way up",
      level: "Hips stay quiet",
    },
    howto: ["Offset plank on the bell", "Lower as one piece", "Chest toward the floor", "Press up and switch"],
    doNow: "One hand on the bell → Lower as one piece → Switch sides halfway",
    phases: { down: "Lower as one piece", bottom: "Chest toward the floor", up: "Press back up", top: "One hand on the bell → Lower as one piece → Switch sides halfway" },
  },
  curlPullover: {
    id: "curlPullover",
    name: "Curl Pullover (Curl to Overhead Extension)",
    detail: "Kneeling, two-handed curl up into controlled behind-the-head triceps extension and back down",
    pattern: "pullover",
    cameraAngle: "side",
    demoId: "curlPullover",
    sets: 3,
    reps: 0,
    seconds: 30,
    rest: 8,
    perSide: false,
    timed: true,
    checks: [
      { id: "spine", label: "Tall kneel" },
      { id: "depth", label: "Curl then extend" },
      { id: "lockout", label: "Control the return" },
    ],
    guide: {
      a: { kicker: "1. CURL", tag: "Curl the bell to the chest", image: "hinge" },
      b: { kicker: "2. EXTEND", tag: "Extend behind the head, then return", image: "lock" },
    },
    tutorial: {
      camera: "Stand sideways to camera. 4–6 ft away, head to knees in frame.",
      titles: ["Tall Kneel", "Curl to Chest", "Extend Behind Head", "Return Down"],
      steps: [
        "Setup: Tall kneeling. Hold the bell with both hands, arms long.",
        "Curl: Curl the bell up to the chest.",
        "Extend: Press into a controlled behind-the-head triceps extension.",
        "Finish: Return the bell down the same path. Stay tall.",
      ],
      watch: "Don't arch the low back or drop the bell behind the head.",
    },
    cues: {
      good: "Curl, then extend — control the return",
      spine: "Neutral spine — keep chest proud",
      depth: "Finish the curl before you extend",
      knees: "Stay tall on the knees",
      lockout: "Control the bell back down",
      level: "Don't lean to help the bell",
    },
    howto: ["Tall kneel, arms long", "Curl to the chest", "Extend behind the head", "Return down with control"],
    doNow: "Curl the bell up → Extend behind the head → Return down tall",
    phases: { down: "Curl the bell up", bottom: "Curl then extend", up: "Return down", top: "Curl the bell up → Extend behind the head → Return down tall" },
  },
};

export const WARMUP = [
  {
    id: "hinges",
    name: "Hip Hinges",
    cue: "Push hips straight back, soft knees, stand tall",
    seconds: 30,
    image: "hinge",
    block: "1/4 · Hip Hinges",
    cameraAngle: "side",
    pattern: "hinge",
    exerciseId: "deadlift",
  },
  {
    id: "shoulders",
    name: "Arm Circles",
    cue: "Big slow shoulder circles forward, then back",
    seconds: 30,
    image: "lock",
    block: "2/4 · Arm Circles",
    cameraAngle: "front",
    pattern: "halo",
    exerciseId: "halo",
  },
  {
    id: "sweeps",
    name: "Hamstring Sweeps",
    cue: "Long flat back, sweep hands down your legs and stand tall",
    seconds: 30,
    image: "hinge",
    block: "3/4 · Hamstring Sweeps",
    cameraAngle: "front",
    pattern: "hinge",
    exerciseId: "deadlift",
  },
  {
    id: "pry",
    name: "Deep Squat Pry",
    cue: "Sit deep, chest tall, gently pry the knees out. Heels stay down.",
    seconds: 30,
    image: "lock",
    block: "4/4 · Deep Squat Pry",
    cameraAngle: "front",
    pattern: "squat",
    exerciseId: "squat",
  },
];

export const WARMUP_GUIDE = {
  a: { kicker: "1. HINGE", tag: "Hips back, chest proud", image: "hinge" },
  b: { kicker: "2. STAND", tag: "Stand tall and easy", image: "lock" },
};

export const WARMUP_HOWTO = ["Push hips back, stand tall", "Slow shoulder circles", "Sweep hands down, stand tall", "Sit deep and pry the knees"];

export const WARMUP_TUTORIAL = {
  name: "Warm-Up",
  pattern: "hinge",
  exerciseId: "deadlift",
  cameraAngle: "side",
  camera: "Stand sideways to camera. 4–6 ft away, head to knees in frame.",
  titles: ["Hip Hinges", "Arm Circles", "Hamstring Sweeps", "Deep Squat Pry"],
  steps: [
    "Hip hinges: Soft knees, push your hips back like closing a car door with your butt, chest stays proud.",
    "Arm circles: Ribs heavy, arms wide, slow circles forward, then back. Don't shrug.",
    "Hamstring sweeps: Long spine. Hands sweep down your legs and back up.",
    "Deep squat pry: Sit deep, chest tall, and gently pry the knees out. Heels stay down.",
  ],
  watch: "Don't rush or bounce. If anything pinches, make the move smaller.",
  moves: [
    { pattern: "hinge", exerciseId: "deadlift", cameraAngle: "side", warmupMove: "hinges" },
    { pattern: "halo", exerciseId: "halo", cameraAngle: "front", warmupMove: "shoulders" },
    { pattern: "hinge", exerciseId: "deadlift", cameraAngle: "front", warmupMove: "sweeps" },
    { pattern: "squat", exerciseId: "squat", cameraAngle: "front", warmupMove: "pry" },
  ],
};

export const CAMERA_STANCE = {
  side: "Stand sideways to camera",
  front: "Face camera head-on",
};

export function cameraStanceCopy(angle) {
  return angle === "front" ? CAMERA_STANCE.front : CAMERA_STANCE.side;
}

export function cameraAngleForExercise(exercise) {
  if (!exercise) return "side";
  if (exercise.cameraAngle === "front" || exercise.cameraAngle === "side") return exercise.cameraAngle;
  const id = typeof exercise === "string" ? exercise : exercise.id;
  if (EXERCISES[id] && (EXERCISES[id].cameraAngle === "front" || EXERCISES[id].cameraAngle === "side")) {
    return EXERCISES[id].cameraAngle;
  }
  if (id === "press" || id === "halo" || id === "march") return "front";
  return "side";
}

export function demoIdForExercise(exercise) {
  if (!exercise) return "deadlift";
  if (typeof exercise === "string") return (EXERCISES[exercise] && EXERCISES[exercise].demoId) || exercise;
  return exercise.demoId || exercise.id || "deadlift";
}

export function warmupPlan() {
  return {
    id: "warmup",
    name: "Warm-Up",
    programId: "warmup",
    programName: "Warm-Up",
    express: false,
    warmupOnly: true,
    exercises: [
      resolveExercise({
        ...EXERCISES.deadlift,
        id: "deadlift",
        name: "Warm-Up",
        sets: 1,
        reps: 8,
        rest: 10,
      }, {}),
    ],
  };
}

export const DAYS = [
  {
    id: "A",
    name: "Core, Pull, Lift & Legs",
    ids: ["deadlift", "squat", "row", "swing", "march"],
  },
  {
    id: "B",
    name: "Pull, Hinge & Core",
    ids: ["swing", "gorilla", "halo", "squat", "plank"],
  },
  {
    id: "C",
    name: "Legs, Carry & Strength",
    ids: ["deadlift", "squat", "gorilla", "march", "halo"],
  },
];

export function resolveExercise(base, modifiers = {}) {
  const reps = base.timed ? base.reps : Math.max(3, base.reps + (modifiers.repDelta || 0));
  const seconds = base.timed ? Math.max(15, base.seconds + (modifiers.timeDelta || 0)) : base.seconds;
  const rest = Math.max(10, base.rest + (modifiers.restDelta || 0));
  return { ...base, reps, seconds, rest };
}

export function dayPlan(dayId, modifiers) {
  const day = DAYS.find((item) => item.id === dayId) || DAYS[0];
  return {
    id: day.id,
    name: day.name,
    programId: "foundation",
    programName: "Foundation",
    express: false,
    exercises: day.ids.map((id) => resolveExercise(EXERCISES[id], modifiers)),
  };
}

export function singleExercisePlan(exerciseId, modifiers) {
  const base = EXERCISES[exerciseId] || EXERCISES.deadlift;
  return {
    id: `single-${base.id}`,
    name: base.name,
    programId: "single",
    programName: base.name,
    express: false,
    single: true,
    exercises: [resolveExercise(base, modifiers)],
  };
}

export function expressPlan(modifiers) {
  const pick = (id, overrides) => resolveExercise({ ...EXERCISES[id], ...overrides }, modifiers);
  return {
    id: "express",
    name: "10-Min Express",
    programId: "express",
    programName: "10-Min Express",
    express: true,
    exercises: [
      pick("swing", { sets: 3, reps: 10, rest: 15, perSide: false }),
      pick("squat", { sets: 3, reps: 8, rest: 15, perSide: false }),
      pick("march", { sets: 2, seconds: 20, rest: 15, perSide: true, timed: true }),
      pick("gorilla", { sets: 2, reps: 6, rest: 15, perSide: true }),
    ],
  };
}

export const PROGRAMS = [
  {
    id: "foundation",
    name: "Foundation",
    short: "Foundation",
    badge: "Stage 1 · Full Body · Form First",
    note: "",
  },
  {
    id: "complex",
    name: "Full-Body KB Complex (20-Min AMRAP)",
    short: "Complex",
    badge: "Stage 2 · Conditioning · 20-Min AMRAP",
    note: "Best once Foundation hinges & squats feel automatic — 20-minute AMRAP density progression.",
  },
  {
    id: "core",
    name: "Core & Anti-Rotation Circuit",
    short: "Core",
    badge: "Finisher / Off-Day · 3 Rounds · Core",
    note: "Run after lifting or on off-days — never before heavy hinges or swings so spinal stabilizers stay fresh.",
  },
  {
    id: "arms",
    name: "Big Arms Finisher",
    short: "Arms",
    badge: "Finisher · 3 Rounds · 30s Arms",
    note: "Optional post-workout or accessory finisher — run after main pulls/swings so grip stays fresh.",
  },
];

export const DEFAULT_PROGRAM_ID = "foundation";

const COMPLEX_IDS = ["twoHandRow", "squat", "pushup", "hornCurl", "swing", "thruster"];
const CORE_IDS = ["trident", "russianTwist", "seatedLegRaise", "plankPass", "kneelingHalo", "woodchop"];
const ARMS_IDS = ["handToHandCurl", "kneelingHornCurl", "kickback", "offsetPushup", "curlPullover"];

function circuitSequence(ids, rounds, modifiers, { workRest = 8, roundRest = 30 } = {}) {
  const sequence = [];
  for (let round = 1; round <= rounds; round += 1) {
    ids.forEach((id, index) => {
      const lastInRound = index === ids.length - 1;
      const lastOverall = lastInRound && round === rounds;
      const rest = lastOverall ? 8 : lastInRound ? roundRest : workRest;
      sequence.push(resolveExercise({
        ...EXERCISES[id],
        sets: 1,
        rest,
        round,
      }, modifiers));
    });
  }
  return sequence;
}

export function programById(programId) {
  return PROGRAMS.find((item) => item.id === programId) || PROGRAMS[0];
}

export function programPlan(programId, modifiers, dayId = "A") {
  const program = programById(programId);
  if (program.id === "foundation") {
    const plan = dayPlan(dayId, modifiers);
    return { ...plan, badge: program.badge, note: program.note, homeExercises: plan.exercises };
  }
  if (program.id === "complex") {
    const exercises = COMPLEX_IDS.map((id) => resolveExercise({
      ...EXERCISES[id],
      name: id === "swing" ? "Kettlebell Swing" : EXERCISES[id].name,
      sets: 1,
      reps: 10,
      rest: 8,
      perSide: false,
      timed: false,
    }, modifiers));
    return {
      id: "complex",
      name: program.name,
      programId: program.id,
      programName: program.name,
      badge: program.badge,
      note: program.note,
      express: false,
      amrap: true,
      durationSec: 20 * 60,
      exercises,
      homeExercises: exercises,
    };
  }
  const ids = program.id === "core" ? CORE_IDS : ARMS_IDS;
  const homeExercises = ids.map((id) => resolveExercise({
    ...EXERCISES[id],
    sets: 3,
    rest: 8,
  }, modifiers));
  const sequence = circuitSequence(ids, 3, modifiers);
  return {
    id: program.id,
    name: program.name,
    programId: program.id,
    programName: program.name,
    badge: program.badge,
    note: program.note,
    express: false,
    circuit: true,
    rounds: 3,
    roundRest: 30,
    exercises: sequence,
    homeExercises,
  };
}

export function formatDose(exercise) {
  if (exercise && exercise.dose) return exercise.dose;
  if (exercise && exercise.amrapDose) return exercise.amrapDose;
  if (exercise.timed) {
    return `${exercise.sets} × ${exercise.seconds}s${exercise.perSide ? "/side" : ""}`;
  }
  if (exercise.sets === 1 && !exercise.perSide) return `${exercise.reps} reps`;
  return `${exercise.sets} × ${exercise.reps}${exercise.perSide ? "/side" : ""}`;
}

export function estimateMinutes(plan, { warmup = false } = {}) {
  let seconds = warmup ? 120 : 0;
  if (plan && plan.warmupOnly) return 2;
  if (plan && plan.amrap) return 20;
  const list = (plan && (plan.homeExercises && plan.circuit ? plan.exercises : plan.exercises)) || [];
  list.forEach((exercise, index) => {
    const blocks = exercise.perSide ? exercise.sets * 2 : exercise.sets;
    const work = exercise.timed ? exercise.seconds : exercise.reps * 3.4;
    seconds += blocks * work;
    seconds += Math.max(0, blocks - 1) * exercise.rest;
    if (index < list.length - 1) seconds += 12;
  });
  return Math.max(8, Math.round(seconds / 60));
}

export function suggestedDayId(daySessions) {
  return DAYS[daySessions % DAYS.length].id;
}

export function nextAdjustment(modifiers, choice) {
  return applyDifficulty(modifiers, choice);
}

export function figureSrc(kind) {
  return kind === "lock" ? "assets/demos/deadlift-2.webp" : "assets/demos/swing-2.webp";
}

export function warmupMoveAt(index) {
  return WARMUP[Math.max(0, Math.min(WARMUP.length - 1, index || 0))] || WARMUP[0];
}

export const TUTORIAL_CLIPS = {
  warmup: {
    setup: "warm-01",
    move: "warm-04",
    watch: "warm-09",
    help: "warm-01",
    setupText: "Hip hinges. Soft knees, hips reach back.",
    moveText: "Shoulder openers. Ribs heavy, arms wide.",
    watchText: "Only go as far as the back stays flat.",
    helpText: "Hip hinges, arm circles, then hamstring sweeps. Easy pace.",
  },
  deadlift: {
    setup: "form-knee-01",
    move: "form-hinge-01",
    watch: "form-spine-01",
    help: "form-hinge-04",
    setupText: "Soft knees at the bottom. Don't dive forward.",
    moveText: "Hips back. The knees are just along for the ride.",
    watchText: "Neutral spine. Keep the chest proud.",
    helpText: "Bell close on the way down.",
  },
  squat: {
    setup: "form-knee-02",
    move: "form-brace-01",
    watch: "form-spine-05",
    help: "form-knee-02",
    setupText: "Knees track over the midfoot.",
    moveText: "Brace before you move. Then hinge.",
    watchText: "You're rounding. Pause and stack the ribs.",
    helpText: "Knees track over the midfoot.",
  },
  row: {
    setup: "form-spine-02",
    move: "form-hinge-01",
    watch: "form-spine-05",
    help: "form-spine-02",
    setupText: "Flatten the back before you pull.",
    moveText: "Hips back. The knees are just along for the ride.",
    watchText: "You're rounding. Pause and stack the ribs.",
    helpText: "Flatten the back before you pull.",
  },
  swing: {
    setup: "form-knee-03",
    move: "form-lock-03",
    watch: "form-hinge-01",
    help: "form-lock-03",
    setupText: "That's a squat hiding in a swing. Hinge instead.",
    moveText: "Float the bell with the hips, not the arms.",
    watchText: "Hips back. The knees are just along for the ride.",
    helpText: "Float the bell with the hips, not the arms.",
  },
  march: {
    setup: "form-carry-01",
    move: "form-carry-02",
    watch: "form-spine-04",
    help: "form-carry-01",
    setupText: "Level shoulders. Don't lean into the carry.",
    moveText: "Switch the grip. Same tall trunk.",
    watchText: "Ribs down, crown up.",
    helpText: "Level shoulders. Don't lean into the carry.",
  },
  gorilla: {
    setup: "form-spine-02",
    move: "form-hinge-01",
    watch: "form-spine-05",
    help: "form-spine-02",
    setupText: "Flatten the back before you pull.",
    moveText: "Hips back. The knees are just along for the ride.",
    watchText: "You're rounding. Pause and stack the ribs.",
    helpText: "Flatten the back before you pull.",
  },
  halo: {
    setup: "form-brace-02",
    move: "form-spine-04",
    watch: "form-carry-01",
    help: "form-brace-02",
    setupText: "Shoulders away from the ears.",
    moveText: "Ribs down, crown up.",
    watchText: "Level shoulders. Don't lean into the carry.",
    helpText: "Shoulders away from the ears.",
  },
  plank: {
    setup: "form-plank-01",
    move: "form-plank-02",
    watch: "form-reset-01",
    help: "form-plank-01",
    setupText: "Plank line from crown to heel.",
    moveText: "Hips quiet. Let the arms do the reaching.",
    watchText: "Reset. One clean breath, then the next rep.",
    helpText: "Plank line from crown to heel.",
  },
  twoHandRow: {
    setup: "form-spine-02",
    move: "form-hinge-01",
    watch: "form-spine-05",
    help: "form-spine-02",
    setupText: "Flatten the back before you pull.",
    moveText: "Hips back. The knees are just along for the ride.",
    watchText: "You're rounding. Pause and stack the ribs.",
    helpText: "Flatten the back before you pull.",
  },
  pushup: {
    setup: "form-plank-01",
    move: "form-plank-02",
    watch: "form-reset-01",
    help: "form-plank-01",
    setupText: "Plank line from crown to heel.",
    moveText: "Hips quiet. Let the arms do the reaching.",
    watchText: "Reset. One clean breath, then the next rep.",
    helpText: "Scale to flat floor push-ups if wrists or bell stability feel shaky.",
  },
  hornCurl: {
    setup: "form-brace-02",
    move: "form-spine-04",
    watch: "form-reset-01",
    help: "form-brace-02",
    setupText: "Shoulders away from the ears.",
    moveText: "Ribs down, crown up.",
    watchText: "Reset. One clean breath, then the next rep.",
    helpText: "Elbows pinned. No torso swing.",
  },
  thruster: {
    setup: "form-knee-02",
    move: "form-lock-01",
    watch: "form-spine-05",
    help: "form-lock-01",
    setupText: "Knees track over the midfoot.",
    moveText: "Stand tall with the ribs down.",
    watchText: "You're rounding. Pause and stack the ribs.",
    helpText: "Brace ribs down so the low back doesn't arch.",
  },
  trident: {
    setup: "form-brace-01",
    move: "form-spine-04",
    watch: "form-reset-01",
    help: "form-brace-01",
    setupText: "Brace before you move. Then hinge.",
    moveText: "Ribs down, crown up.",
    watchText: "Reset. One clean breath, then the next rep.",
    helpText: "Press the bell out. Don't rock the torso.",
  },
  russianTwist: {
    setup: "form-brace-01",
    move: "form-carry-01",
    watch: "form-spine-04",
    help: "form-brace-01",
    setupText: "Brace before you move. Then hinge.",
    moveText: "Level shoulders. Don't lean into the carry.",
    watchText: "Ribs down, crown up.",
    helpText: "Rotate the torso. Keep both sides even.",
  },
  seatedLegRaise: {
    setup: "form-brace-01",
    move: "form-spine-04",
    watch: "form-reset-01",
    help: "form-brace-01",
    setupText: "Brace before you move. Then hinge.",
    moveText: "Ribs down, crown up.",
    watchText: "Reset. One clean breath, then the next rep.",
    helpText: "Lift the legs with a braced core.",
  },
  plankPass: {
    setup: "form-plank-01",
    move: "form-plank-02",
    watch: "form-reset-01",
    help: "form-plank-01",
    setupText: "Plank line from crown to heel.",
    moveText: "Hips quiet. Let the arms do the reaching.",
    watchText: "Reset. One clean breath, then the next rep.",
    helpText: "Plank line from crown to heel.",
  },
  kneelingHalo: {
    setup: "form-brace-02",
    move: "form-spine-04",
    watch: "form-carry-01",
    help: "form-brace-02",
    setupText: "Shoulders away from the ears.",
    moveText: "Ribs down, crown up.",
    watchText: "Level shoulders. Don't lean into the carry.",
    helpText: "Shoulders away from the ears.",
  },
  woodchop: {
    setup: "form-brace-01",
    move: "form-spine-04",
    watch: "form-carry-01",
    help: "form-brace-01",
    setupText: "Brace before you move. Then hinge.",
    moveText: "Ribs down, crown up.",
    watchText: "Level shoulders. Don't lean into the carry.",
    helpText: "Chop high to low. Switch sides halfway.",
  },
  handToHandCurl: {
    setup: "form-brace-02",
    move: "form-spine-04",
    watch: "form-reset-01",
    help: "form-brace-02",
    setupText: "Shoulders away from the ears.",
    moveText: "Ribs down, crown up.",
    watchText: "Reset. One clean breath, then the next rep.",
    helpText: "Curl, then pass the bell at the bottom.",
  },
  kneelingHornCurl: {
    setup: "form-brace-02",
    move: "form-spine-04",
    watch: "form-reset-01",
    help: "form-brace-02",
    setupText: "Shoulders away from the ears.",
    moveText: "Ribs down, crown up.",
    watchText: "Reset. One clean breath, then the next rep.",
    helpText: "Tall kneel. Elbows pinned.",
  },
  kickback: {
    setup: "form-spine-02",
    move: "form-hinge-01",
    watch: "form-spine-05",
    help: "form-spine-02",
    setupText: "Flatten the back before you pull.",
    moveText: "Hips back. The knees are just along for the ride.",
    watchText: "You're rounding. Pause and stack the ribs.",
    helpText: "Flat hinge. Kick the arm straight back.",
  },
  offsetPushup: {
    setup: "form-plank-01",
    move: "form-plank-02",
    watch: "form-reset-01",
    help: "form-plank-01",
    setupText: "Plank line from crown to heel.",
    moveText: "Hips quiet. Let the arms do the reaching.",
    watchText: "Reset. One clean breath, then the next rep.",
    helpText: "Keep bell flat and wrist neutral, or use flat floor push-ups.",
  },
  curlPullover: {
    setup: "form-brace-02",
    move: "form-lock-01",
    watch: "form-spine-04",
    help: "form-brace-02",
    setupText: "Shoulders away from the ears.",
    moveText: "Stand tall with the ribs down.",
    watchText: "Ribs down, crown up.",
    helpText: "Curl, then extend behind the head.",
  },
};
