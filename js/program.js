/**
 * Strength program. General coaching copy only.
 * Bell weight is never prescribed here — it is an optional setting.
 */

import { applyDifficulty } from "./engine.js";

const backChecks = [
  { id: "spine", label: "Back stays flat" },
  { id: "depth", label: "Hips go back" },
  { id: "lockout", label: "Stand all the way up" },
];

export const EXERCISES = {
  deadlift: {
    id: "deadlift",
    name: "Kettlebell Deadlift",
    detail: "Stand over the kettlebell, push your hips back, and stand up tall",
    pattern: "hinge",
    cameraAngle: "side",
    sets: 3,
    reps: 8,
    seconds: 0,
    rest: 40,
    perSide: false,
    timed: false,
    checks: backChecks,
    guide: {
      a: { kicker: "1. HIPS BACK", tag: "Push hips back, keep your back flat", image: "hinge" },
      b: { kicker: "2. STAND", tag: "Stand tall and squeeze your bottom", image: "lock" },
    },
    tutorial: {
      camera: "Put the phone to your side so your whole body is in view. About 4–6 ft away.",
      titles: ["Stand Over the Bell", "Push Hips Back", "Stand Up Tall", "Lower with Control"],
      steps: [
        "Grip and stance: Stand with the kettlebell on the floor between your feet, feet about shoulder-width apart. Soften your knees.",
        "Hips back: Push your hips back like closing a car door, keeping your back flat, until you can grab the handle with both hands.",
        "Stand: Hold the handle with both hands, keep the kettlebell close to your legs, and stand straight up. Squeeze your bottom at the top.",
        "Lower: Push your hips back again and set the kettlebell on the floor. Keep your back flat the whole way down.",
      ],
      watch: "A rounded back or turning this into a squat. Hips go back first, then you stand.",
    },
    cues: {
      good: "Back flat — push hips back, then stand tall",
      spine: "Keep your back flat",
      depth: "Push your hips farther back",
      knees: "Soft knees — don't tip onto your toes",
      lockout: "Stand all the way up",
      level: "Stay even — don't lean to one side",
    },
    howto: ["Stand over the bell", "Push hips back, back flat", "Stand up tall", "Lower with control"],
    doNow: "Push hips back with a flat back, then stand tall",
    phases: { down: "Push your hips back", bottom: "Grab the handle, back flat", up: "Stand up tall", top: "Push hips back with a flat back, then stand tall" },
  },
  squat: {
    id: "squat",
    name: "Goblet Squat",
    detail: "Hold the kettlebell at your chest and sit down like sitting in a chair",
    pattern: "squat",
    cameraAngle: "side",
    sets: 3,
    reps: 8,
    seconds: 0,
    rest: 40,
    perSide: false,
    timed: false,
    checks: [
      { id: "spine", label: "Chest stays up" },
      { id: "depth", label: "Sit low enough" },
      { id: "knees", label: "Knees follow toes" },
    ],
    guide: {
      a: { kicker: "1. SIT", tag: "Sit down between your heels", image: "hinge" },
      b: { kicker: "2. STAND", tag: "Stand tall, chest up", image: "lock" },
    },
    tutorial: {
      camera: "Put the phone to your side so your whole body is in view. About 4–6 ft away.",
      titles: ["Hold at Your Chest", "Start Sitting Down", "Sit Low", "Stand Tall"],
      steps: [
        "Grip: Hold both sides of the handle at your chest. Stand with feet shoulder-width apart, toes slightly turned out.",
        "Start: Sit your hips down and back. Keep your chest up as your knees bend.",
        "Bottom: Sit down between your heels, like sitting in a chair. Let your knees follow your toes.",
        "Stand: Push through your whole foot and stand all the way up.",
      ],
      watch: "Knees caving in or your chest dropping at the bottom.",
    },
    cues: {
      good: "Chest up, knees out — sit, then stand",
      spine: "Keep your chest up",
      depth: "Sit a little lower",
      knees: "Let your knees follow your toes",
      lockout: "Stand all the way up",
      level: "Keep weight even on both feet",
    },
    howto: ["Hold at your chest", "Start sitting down", "Sit low, chest up", "Stand all the way up"],
    doNow: "Hold the bell at your chest, sit down, then stand tall",
    phases: { down: "Sit your hips down", bottom: "Sit low, chest up", up: "Stand tall", top: "Hold the bell at your chest, sit down, then stand tall" },
  },
  row: {
    id: "row",
    name: "One-Arm Bent-Over Row",
    detail: "Lean forward with a flat back and pull the kettlebell to your hip",
    pattern: "row",
    cameraAngle: "side",
    sets: 3,
    reps: 8,
    seconds: 0,
    rest: 40,
    perSide: true,
    timed: false,
    checks: [
      { id: "spine", label: "Back stays flat" },
      { id: "depth", label: "Pull to your hip" },
      { id: "lockout", label: "Arm hangs long" },
    ],
    guide: {
      a: { kicker: "1. LEAN", tag: "Flat back, arm hangs down", image: "hinge" },
      b: { kicker: "2. PULL", tag: "Pull the bell to your hip", image: "lock" },
    },
    tutorial: {
      camera: "Put the phone to your side so your whole body is in view. About 4–6 ft away.",
      titles: ["Left Hand Setup", "Lean Forward", "Pull to Your Hip", "Lower, Then Switch"],
      steps: [
        "Grip: Hold the handle in your left hand. Step your right foot a little forward and rest your right forearm on your right thigh.",
        "Stance: Soften your knees, push your hips back, and lean forward with a flat back. Let the kettlebell hang straight down.",
        "Pull: Pull the kettlebell straight up toward your left hip. Keep that elbow close to your side.",
        "Lower: Lower the kettlebell until your arm is long again. Start on your left, then switch to your right for each set.",
      ],
      watch: "A rounded back or shrugging your shoulder to finish the pull.",
    },
    cues: {
      good: "Flat back — pull the bell to your hip",
      spine: "Keep your back flat",
      depth: "Finish the pull at your hip",
      knees: "Keep a soft bend in your knees",
      lockout: "Lower until your arm is long",
      level: "Keep your hips facing forward",
    },
    howto: ["Left hand, lean forward", "Flat back, arm hangs down", "Pull the bell to your hip", "Start on your left, then switch to your right for each set"],
    doNow: "Lean forward with a flat back and pull the bell to your hip",
    phases: { down: "Pull the bell to your hip", bottom: "Finish the pull at your hip", up: "Lower with a long arm", top: "Lean forward with a flat back and pull the bell to your hip" },
  },
  overheadPress: {
    id: "overheadPress",
    name: "Two-Hand Overhead Press",
    detail: "Hold the kettlebell at your chest and press it straight overhead",
    pattern: "press",
    cameraAngle: "front",
    demoId: "overheadPress",
    sets: 3,
    reps: 8,
    seconds: 0,
    rest: 40,
    perSide: false,
    timed: false,
    checks: [
      { id: "spine", label: "Stand tall" },
      { id: "depth", label: "Back to your chest" },
      { id: "lockout", label: "Arms straight up" },
    ],
    guide: {
      a: { kicker: "1. CHEST", tag: "Hold both sides of the handle at your chest", image: "lock" },
      b: { kicker: "2. PRESS", tag: "Press straight overhead", image: "hinge" },
    },
    tutorial: {
      camera: "Face the camera. About 4–6 ft away, with your whole body in view.",
      titles: ["Hold at Your Chest", "Press Straight Up", "Arms Straight Overhead", "Lower with Control"],
      steps: [
        "Grip: Stand tall. Hold both sides of the handle at your chest, elbows pointing down.",
        "Press: Keep your stomach gently tight and press the kettlebell straight up until your arms are straight.",
        "Top: Finish with the kettlebell just in front of your ears. Don't lean back to get it there.",
        "Lower: Bring the kettlebell back to your chest with control. Stay tall.",
      ],
      watch: "Leaning back or lifting your chest to finish the press.",
    },
    cues: {
      good: "Stand tall and press straight up",
      spine: "Stand tall — don't lean back",
      depth: "Bring the bell back to your chest",
      knees: "Soft knees, feet quiet",
      lockout: "Press until your arms are straight",
      level: "Press evenly — don't lean",
    },
    howto: ["Hold at your chest", "Press straight up", "Arms straight overhead", "Lower with control"],
    doNow: "Hold the bell at your chest, press straight up, then lower",
    phases: { down: "Lower the bell to your chest", bottom: "Bell at your chest", up: "Press straight up", lock: "Arms straight, stand tall", top: "Hold the bell at your chest, press straight up, then lower" },
  },
  march: {
    id: "march",
    name: "Suitcase Carry / March",
    detail: "Hold one kettlebell at your side and march in place, one knee at a time",
    pattern: "march",
    cameraAngle: "front",
    sets: 3,
    reps: 0,
    seconds: 30,
    rest: 45,
    perSide: true,
    timed: true,
    checks: [
      { id: "spine", label: "Stand tall" },
      { id: "level", label: "Shoulders level" },
      { id: "lockout", label: "Stay upright" },
    ],
    guide: {
      a: { kicker: "1. HOLD", tag: "One bell hanging at your side", image: "lock" },
      b: { kicker: "2. MARCH", tag: "Lift one knee at a time", image: "hinge" },
    },
    tutorial: {
      camera: "Face the camera. About 4–6 ft away, with your whole body in view.",
      titles: ["Hold in Left Hand", "Lift One Knee", "Set the Foot Down", "Keep Marching"],
      steps: [
        "Grip: Hold ONE kettlebell in your left hand, hanging down by your side like a suitcase. Let your free arm hang for balance.",
        "March: Stand tall with both shoulders level. Lift one knee up toward hip height, then set that foot down softly.",
        "Other knee: Lift the other knee the same way, then set it down. Keep marching in place, one knee at a time. The kettlebell stays in the same hand for the whole side.",
        "Switch hands: After this side is done, move the kettlebell to your other hand for the next side. Start on your left, then switch to your right for each set.",
      ],
      watch: "Leaning toward the kettlebell. Keep both shoulders level while you march.",
    },
    cues: {
      good: "Stand tall — don't let the bell lean you",
      spine: "Stand tall",
      depth: "March in place, one knee at a time",
      knees: "Lift the knee, stay tall",
      lockout: "Stay upright",
      level: "Keep your shoulders level",
    },
    howto: ["Hold one bell in your left hand", "Lift one knee at a time", "Set the foot down softly", "Start on your left, then switch to your right for each set"],
    doNow: "Hold the bell in one hand and march, one knee at a time",
    phases: { down: "March in place — one knee at a time", bottom: "Knee up, shoulders level", up: "Set the foot down softly", top: "Hold the bell in one hand and march, one knee at a time" },
  },
  halo: {
    id: "halo",
    name: "Halo",
    detail: "Hold the kettlebell upside down at your chest and circle it around your head",
    pattern: "halo",
    cameraAngle: "front",
    sets: 3,
    reps: 6,
    seconds: 0,
    rest: 35,
    perSide: true,
    timed: false,
    checks: [
      { id: "spine", label: "Stand tall" },
      { id: "level", label: "Even circle" },
      { id: "lockout", label: "Stay upright" },
    ],
    guide: {
      a: { kicker: "1. HOLD", tag: "Upside down at your chest", image: "lock" },
      b: { kicker: "2. CIRCLE", tag: "Circle the bell around your head", image: "hinge" },
    },
    tutorial: {
      camera: "Face the camera. About 4–6 ft away, with your whole body in view.",
      titles: ["Hold Upside Down", "Circle Past Your Ear", "Behind Your Head", "Back to Your Chest"],
      steps: [
        "Grip: Hold the kettlebell upside down at your chest with both hands on the sides of the handle, bottom of the bell facing up.",
        "Stance: Stand tall with your feet about shoulder-width apart. Keep your head still.",
        "Circle: Slowly circle the kettlebell around your head, starting toward your left. Keep it close to your head.",
        "Finish: Bring the kettlebell back to your chest. Start on your left, then switch to your right for each set.",
      ],
      watch: "Leaning or tipping your body to help the kettlebell around.",
    },
    cues: {
      good: "Stand tall — the bell circles, you stay still",
      spine: "Stand tall",
      depth: "Keep the circle close to your head",
      knees: "Soft knees, feet quiet",
      lockout: "Finish tall after each circle",
      level: "Don't lean to help the bell",
    },
    howto: ["Hold upside down at your chest", "Circle past your ear", "Circle behind your head", "Start on your left, then switch to your right for each set"],
    doNow: "Hold the bell upside down and circle it slowly around your head",
    phases: { down: "Circle the bell around your head", bottom: "Circle the bell around your head", up: "Circle the bell around your head", top: "Hold the bell upside down and circle it slowly around your head" },
  },
  plank: {
    id: "plank",
    name: "Plank Pull-Through",
    detail: "Hold a plank and pull the kettlebell under your body from side to side",
    pattern: "plank",
    cameraAngle: "side",
    sets: 3,
    reps: 8,
    seconds: 0,
    rest: 35,
    perSide: false,
    timed: false,
    checks: [
      { id: "spine", label: "Body in one line" },
      { id: "depth", label: "Reach all the way" },
      { id: "level", label: "Hips stay steady" },
    ],
    guide: {
      a: { kicker: "1. PLANK", tag: "Body in one long line", image: "hinge" },
      b: { kicker: "2. PULL", tag: "Pull through, hips steady", image: "lock" },
    },
    tutorial: {
      camera: "Put the phone to your side so your whole body is in view.",
      titles: ["Get in a Plank", "Reach Under", "Pull Across", "Pull Back the Other Way"],
      steps: [
        "Stance: Get into a push-up plank with your hands under your shoulders and your body in one long line from head to heels. The kettlebell starts on the floor just outside your hand.",
        "Reach: Keep your hips steady. Reach underneath your torso with the opposite hand, under the supporting arm, and grab the handle.",
        "Pull: Pull the kettlebell underneath your torso to the other side.",
        "Reset: Put that hand back down, then pull the kettlebell back the other way. Alternate hands each rep. Drop to your knees if you want an easier option.",
      ],
      watch: "Hips hiking up or sagging while you pull the kettlebell underneath your body.",
    },
    cues: {
      good: "Long line — pull under, then pull back",
      spine: "Keep your body in one long line",
      depth: "Reach all the way under",
      knees: "Drop to your knees if you want an easier option",
      lockout: "Reset the plank between pulls",
      level: "Keep your hips steady",
    },
    howto: ["Plank, bell just outside your hand", "Reach under the supporting arm", "Pull the bell under your torso", "Pull it back the other way"],
    doNow: "Hold a long plank, pull the bell under your torso, then pull it back",
    phases: { down: "Pull the bell under your torso", bottom: "Reach all the way under", up: "Reset the plank", top: "Hold a long plank, pull the bell under your torso, then pull it back" },
  },
  twoHandRow: {
    id: "twoHandRow",
    name: "Two-Hand Bent-Over Row",
    detail: "Lean forward with a flat back and pull the kettlebell to your belly",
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
      { id: "spine", label: "Back stays flat" },
      { id: "depth", label: "Pull to your belly" },
      { id: "lockout", label: "Arms hang long" },
    ],
    guide: {
      a: { kicker: "1. LEAN", tag: "Flat back, bell hangs down", image: "hinge" },
      b: { kicker: "2. PULL", tag: "Pull the bell to your belly", image: "lock" },
    },
    tutorial: {
      camera: "Put the phone to your side so your whole body is in view. About 4–6 ft away.",
      titles: ["Hold with Both Hands", "Lean Forward", "Pull to Your Belly", "Lower Slowly"],
      steps: [
        "Grip: Hold the kettlebell handle with both hands.",
        "Stance: Soften your knees, push your hips back, and lean forward with a flat back. Let the kettlebell hang under your shoulders.",
        "Pull: Pull the kettlebell straight up to your belly. Squeeze your shoulder blades together.",
        "Lower: Lower with long arms. Keep leaning forward with a flat back.",
      ],
      watch: "A rounded back or yanking the kettlebell with a shrug.",
    },
    cues: {
      good: "Flat back — pull the bell to your belly",
      spine: "Keep your back flat",
      depth: "Finish the pull at your belly",
      knees: "Keep a soft bend in your knees",
      lockout: "Lower until your arms are long",
      level: "Keep your hips facing forward",
    },
    howto: ["Hold with both hands", "Lean forward, back flat", "Pull to your belly", "Lower with long arms"],
    doNow: "Lean forward with a flat back, pull to your belly, lower slowly",
    phases: { down: "Pull the bell to your belly", bottom: "Bell meets your belly", up: "Lower with long arms", top: "Lean forward with a flat back, pull to your belly, lower slowly" },
  },
  pushup: {
    id: "pushup",
    name: "Close-Grip KB Push-Up",
    detail: "Hands on the kettlebell, lower your chest, then press back up. Drop to your knees if you want an easier option.",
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
      { id: "spine", label: "Body in one line" },
      { id: "depth", label: "Chest toward the bell" },
      { id: "lockout", label: "Arms straight" },
    ],
    guide: {
      a: { kicker: "1. PLANK", tag: "Hands on the bell, body long", image: "hinge" },
      b: { kicker: "2. PRESS", tag: "Chest toward the bell, then press up", image: "lock" },
    },
    tutorial: {
      camera: "Put the phone to your side so your whole body is in view.",
      titles: ["Hands on the Bell", "Lower as One Piece", "Chest Toward Bell", "Press Back Up"],
      steps: [
        "Grip: Place both hands firmly on the sides of the kettlebell handle on the floor.",
        "Stance: Step back into a straight plank. Body in one long line from head to heels.",
        "Lower: Bend your elbows and lower your chest toward the kettlebell. Keep your hips in line.",
        "Press: Press back up until your arms are straight. Drop to your knees if you want an easier option.",
      ],
      watch: "Hips sagging. Drop to your knees if you want an easier option.",
    },
    cues: {
      good: "Long plank — chest toward the bell, then press",
      spine: "Keep your body in one long line",
      depth: "Lower until your chest nears the bell",
      knees: "Drop to your knees if you want an easier option",
      lockout: "Press all the way up",
      level: "Keep your hips steady",
    },
    howto: ["Hands on the bell, plank long", "Lower as one piece", "Chest toward the bell", "Press back up"],
    doNow: "Plank on the bell, lower your chest, then press up",
    phases: { down: "Lower your chest toward the bell", bottom: "Chest toward the bell", up: "Press back up", top: "Plank on the bell, lower your chest, then press up" },
  },
  hornCurl: {
    id: "hornCurl",
    name: "Kettlebell Curl",
    detail: "Hold both sides of the handle and curl the kettlebell up without swinging",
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
      { id: "spine", label: "Body stays still" },
      { id: "depth", label: "Curl all the way up" },
      { id: "lockout", label: "Arms long at the bottom" },
    ],
    guide: {
      a: { kicker: "1. START", tag: "Arms long, elbows close", image: "hinge" },
      b: { kicker: "2. CURL", tag: "Curl up, no swinging", image: "lock" },
    },
    tutorial: {
      camera: "Put the phone to your side so your whole body is in view. About 4–6 ft away.",
      titles: ["Hold Both Sides", "Keep Elbows Close", "Curl to Your Chest", "Lower Slowly"],
      steps: [
        "Grip: Stand tall. Hold both sides of the handle with the kettlebell hanging down in front of you.",
        "Elbows: Keep your elbows tucked at your sides. Don't swing your body.",
        "Curl: Curl the kettlebell up toward your chest.",
        "Lower: Lower until your arms are long again. Keep your body still.",
      ],
      watch: "Swinging your hips or leaning back to finish the curl.",
    },
    cues: {
      good: "Elbows tucked — curl without swinging",
      spine: "Keep your body still",
      depth: "Finish the curl at your chest",
      knees: "Soft knees, feet quiet",
      lockout: "Lower until your arms are long",
      level: "Don't lean to help the bell",
    },
    howto: ["Hold both sides of the handle", "Keep elbows close", "Curl to your chest", "Lower slowly"],
    doNow: "Keep elbows tucked, curl the bell up, then lower",
    phases: { down: "Curl the bell up", bottom: "Finish the curl", up: "Lower until arms are long", top: "Keep elbows tucked, curl the bell up, then lower" },
  },
  thruster: {
    id: "thruster",
    name: "Kettlebell Thruster",
    detail: "Sit into a squat, then stand and press the kettlebell overhead",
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
      { id: "spine", label: "Stand tall" },
      { id: "depth", label: "Sit low enough" },
      { id: "lockout", label: "Arms straight up" },
    ],
    guide: {
      a: { kicker: "1. SQUAT", tag: "Sit down, chest up", image: "hinge" },
      b: { kicker: "2. PRESS", tag: "Stand and press overhead", image: "lock" },
    },
    tutorial: {
      camera: "Put the phone to your side so your whole body is in view. About 4–6 ft away.",
      titles: ["Hold at Your Chest", "Sit Down", "Stand and Press", "Lower with Control"],
      steps: [
        "Grip: Hold both sides of the handle at your chest. Feet about shoulder-width apart.",
        "Squat: Sit down between your heels. Keep your chest up.",
        "Drive: Stand up and use that upward motion to press the kettlebell straight overhead.",
        "Finish: Stand tall with arms straight. Lower the kettlebell back to your chest, then sit again.",
      ],
      watch: "Leaning back as you press, especially when you get tired.",
    },
    cues: {
      good: "Sit, stand, then press overhead",
      spine: "Stand tall — don't lean back",
      depth: "Sit a little lower",
      knees: "Let your knees follow your toes",
      lockout: "Press until your arms are straight",
      level: "Keep weight even on both feet",
    },
    howto: ["Hold at your chest", "Sit down", "Stand and press overhead", "Lower with control"],
    doNow: "Sit into a squat, stand, and press the bell overhead",
    phases: { down: "Sit into the squat", bottom: "Sit low, chest up", up: "Stand and press overhead", top: "Sit into a squat, stand, and press the bell overhead" },
  },
  trident: {
    id: "trident",
    name: "Iron Trident",
    detail: "Sit on the floor with legs open in a wide V and tap the kettlebell outside the right leg, between the legs, and outside the left leg",
    pattern: "trident",
    cameraAngle: "front",
    demoId: "trident",
    sets: 3,
    reps: 0,
    seconds: 30,
    rest: 8,
    perSide: false,
    timed: true,
    checks: [
      { id: "spine", label: "Sit tall" },
      { id: "depth", label: "Tap all three spots" },
      { id: "level", label: "Stay centered" },
    ],
    guide: {
      a: { kicker: "1. SIT TALL", tag: "Legs open wide, bell in both hands", image: "hinge" },
      b: { kicker: "2. TAP", tag: "Outside, middle, outside", image: "lock" },
    },
    tutorial: {
      camera: "Face the camera. Sit on the floor so your whole body and both legs are in view.",
      titles: ["Sit Tall, Legs Open", "Tap Outside Right Leg", "Tap Between Your Legs", "Tap Outside Left Leg"],
      steps: [
        "Grip: Sit upright on the floor. Hold the kettlebell handle with both hands.",
        "Stance: Straighten your legs and open them wide, like a V. Keep sitting tall.",
        "Tap: Touch the kettlebell down outside the right leg, then between the legs, then outside the left leg.",
        "Repeat: Reverse the path. Keep sitting tall as you tap each spot.",
      ],
      watch: "Slouching or dragging the kettlebell. Sit tall as you tap each spot.",
    },
    cues: {
      good: "Sit tall — tap outside, middle, outside",
      spine: "Sit tall — don't slouch",
      depth: "Touch the bell down at each spot",
      knees: "Keep your legs long and open wide",
      lockout: "Lift the bell over each thigh",
      level: "Stay centered — don't collapse to one side",
    },
    howto: ["Sit tall, legs open wide", "Tap outside the right leg", "Tap between the legs", "Tap outside the left leg"],
    doNow: "Sit tall with legs open, tap outside right, middle, outside left",
    phases: { down: "Tap the bell down", bottom: "Bell touches the floor", up: "Lift the bell over your leg", top: "Sit tall with legs open, tap outside right, middle, outside left" },
  },
  russianTwist: {
    id: "russianTwist",
    name: "Russian Twists",
    detail: "Sit with knees bent, lean back a little, and rotate the kettlebell from side to side",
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
      { id: "spine", label: "Sit tall while leaning" },
      { id: "depth", label: "Rotate both sides" },
      { id: "level", label: "Even turns" },
    ],
    guide: {
      a: { kicker: "1. SIT", tag: "Chest up, bell at your chest", image: "lock" },
      b: { kicker: "2. TWIST", tag: "Turn side to side, even", image: "hinge" },
    },
    tutorial: {
      camera: "Face the camera. Sit on the floor so your whole body is in view.",
      titles: ["Sit and Lean Back", "Turn Left", "Come Back to Middle", "Turn Right"],
      steps: [
        "Grip: Hold both sides of the handle at your chest.",
        "Stance: Sit on the floor with your knees bent and heels resting lightly. Lean back a little with a straight back.",
        "Turn: Rotate your upper body to the left, then back through the middle, then to the right. Keep both sides even.",
        "Repeat: Keep turning slowly. Your hips stay mostly still while your chest turns.",
      ],
      watch: "Swinging the kettlebell with your arms only. Turn your upper body.",
    },
    cues: {
      good: "Turn your upper body — even both sides",
      spine: "Keep your back straight",
      depth: "Finish the turn on each side",
      knees: "Heels can rest lightly on the floor",
      lockout: "Come back through the middle",
      level: "Don't lean to one side",
    },
    howto: ["Sit, lean back a little", "Turn left", "Come back to middle", "Turn right"],
    doNow: "Lean back a little and turn the bell from side to side",
    phases: { down: "Turn to one side", bottom: "Finish the turn", up: "Come back through the middle", top: "Lean back a little and turn the bell from side to side" },
  },
  woodchop: {
    id: "woodchop",
    name: "Kneeling Woodchoppers",
    detail: "Kneel tall with both knees down, hold the kettlebell with both hands, and chop from high to low. Start on your left, then switch to your right for each set",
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
      { id: "spine", label: "Kneel tall" },
      { id: "depth", label: "Full high-to-low chop" },
      { id: "level", label: "Hips stay quiet" },
    ],
    guide: {
      a: { kicker: "1. HIGH", tag: "Bell high outside the shoulder", image: "lock" },
      b: { kicker: "2. CHOP", tag: "Chop high to low across your body", image: "hinge" },
    },
    tutorial: {
      camera: "Face the camera. Kneel so your whole body is in view.",
      titles: ["Kneel Tall", "Bell Up High", "Chop Across", "Reset, Then Switch"],
      steps: [
        "Stance: Kneel tall with both knees on the floor.",
        "Grip: Hold the kettlebell with both hands, high over your left shoulder.",
        "Chop: Sweep the kettlebell diagonally down across your body toward your right hip. Keep your hips facing forward.",
        "Reset: Bring the kettlebell back up high. Start on your left, then switch to your right for each set.",
      ],
      watch: "Twisting your knees or dropping your chest to finish the chop.",
    },
    cues: {
      good: "Kneel tall — chop from high to low",
      spine: "Stay tall on your knees",
      depth: "Finish the high-to-low chop",
      knees: "Keep both knees on the floor",
      lockout: "Bring the bell back up high",
      level: "Keep your hips facing forward",
    },
    howto: ["Kneel tall, both knees down", "Hold with both hands, bell high", "Chop across your body", "Start on your left, then switch to your right for each set"],
    doNow: "Kneel tall, chop high to low, then switch sides",
    phases: { down: "Chop from high to low", bottom: "Finish the chop", up: "Bring the bell back up", top: "Kneel tall, chop high to low, then switch sides" },
  },
  handToHandCurl: {
    id: "handToHandCurl",
    name: "Hand-to-Hand Curl",
    detail: "Stand tall, curl the kettlebell up, pass it to the other hand at chest height, then lower",
    pattern: "curl",
    cameraAngle: "front",
    demoId: "handToHandCurl",
    sets: 3,
    reps: 0,
    seconds: 30,
    rest: 8,
    perSide: false,
    timed: true,
    checks: [
      { id: "spine", label: "Body stays still" },
      { id: "depth", label: "Curl all the way up" },
      { id: "lockout", label: "Clean hand pass" },
    ],
    guide: {
      a: { kicker: "1. CURL", tag: "Curl one side toward your chest", image: "lock" },
      b: { kicker: "2. PASS", tag: "Pass the bell at chest height", image: "hinge" },
    },
    tutorial: {
      camera: "Face the camera. About 4–6 ft away, with your whole body in view.",
      titles: ["Stand Tall", "Curl One Side", "Pass at Chest Height", "Lower and Repeat"],
      steps: [
        "Grip: Stand tall. Hold the kettlebell in one hand with your arm long.",
        "Curl: Curl that arm up toward your chest or shoulder. Keep your elbow close to your side. Don't swing your body.",
        "Pass: At the top of the curl, pass the kettlebell smoothly to your other hand in front of your chest.",
        "Repeat: Lower the kettlebell smoothly with the new hand, then curl the other side. Alternate hands each rep.",
      ],
      watch: "Swinging your hips to finish the curl.",
    },
    cues: {
      good: "Curl up, pass at chest height, then lower",
      spine: "Keep your body still",
      depth: "Finish the curl",
      knees: "Soft knees, feet quiet",
      lockout: "Pass at chest height, then lower slowly",
      level: "Don't lean to help the bell",
    },
    howto: ["Stand tall", "Curl one side", "Pass at chest height", "Lower and switch hands"],
    doNow: "Curl up, pass the bell at chest height, then lower and switch hands",
    phases: { down: "Curl the bell up", bottom: "Pass at chest height", up: "Lower with the other hand", top: "Curl up, pass at chest height, then lower and switch hands" },
  },
  kickback: {
    id: "kickback",
    name: "Single-Arm Triceps Kickback",
    detail: "Lean forward with a flat back, keep your upper arm still, and straighten your arm back",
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
      { id: "spine", label: "Back stays flat" },
      { id: "depth", label: "Straighten all the way" },
      { id: "lockout", label: "Arm long behind you" },
    ],
    guide: {
      a: { kicker: "1. LEAN", tag: "Flat back, elbow bent at your side", image: "hinge" },
      b: { kicker: "2. KICK", tag: "Straighten the arm straight back", image: "lock" },
    },
    tutorial: {
      camera: "Put the phone to your side so your whole body is in view. About 4–6 ft away.",
      titles: ["Left Hand Setup", "Elbow Bent at Your Side", "Straighten Back", "Return, Then Switch"],
      steps: [
        "Grip: Hold the kettlebell in your left hand. Lean forward with a flat back and rest your right hand on your right thigh.",
        "Start: Bend your left elbow so it sits at your side. Keep your upper arm still.",
        "Kick: Straighten your left arm straight back. Don't swing your shoulder.",
        "Return: Bend the elbow again with control. Start on your left, then switch to your right for each set.",
      ],
      watch: "A rounded back or dropping your elbow to finish the kickback.",
    },
    cues: {
      good: "Flat back — straighten the arm straight back",
      spine: "Keep your back flat",
      depth: "Straighten the arm all the way back",
      knees: "Keep a soft bend in your knees",
      lockout: "Arm long behind you",
      level: "Keep your hips facing forward",
    },
    howto: ["Left hand, lean forward", "Elbow bent at your side", "Straighten the arm straight back", "Start on your left, then switch to your right for each set"],
    doNow: "Lean forward, keep the upper arm still, straighten the arm back",
    phases: { down: "Straighten the arm back", bottom: "Arm long behind you", up: "Bend the elbow again", top: "Lean forward, keep the upper arm still, straighten the arm back" },
  },
  curlPullover: {
    id: "curlPullover",
    name: "Curl Pullover (Curl to Overhead Extension)",
    detail: "Kneel tall, curl the kettlebell to your chest, then lift it just behind your head and lower it back down",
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
      { id: "spine", label: "Kneel tall" },
      { id: "depth", label: "Curl, then lift behind" },
      { id: "lockout", label: "Lower with control" },
    ],
    guide: {
      a: { kicker: "1. CURL", tag: "Curl the bell to your chest", image: "hinge" },
      b: { kicker: "2. LIFT", tag: "Lift behind your head, then return", image: "lock" },
    },
    tutorial: {
      camera: "Put the phone to your side so your whole body is in view.",
      titles: ["Kneel Tall", "Curl to Your Chest", "Lift Behind Your Head", "Lower with Control"],
      steps: [
        "Stance: Kneel tall with both knees on the floor. Hold both sides of the handle with your arms long.",
        "Curl: Curl the kettlebell up to your chest.",
        "Lift: With bent elbows, lift the kettlebell up and just behind your head.",
        "Lower: Bring it back over your head and lower it down the same path. Stay tall.",
      ],
      watch: "Arching your lower back or dropping the kettlebell behind your head.",
    },
    cues: {
      good: "Curl, then lift — lower with control",
      spine: "Stay tall on your knees",
      depth: "Finish the curl before you lift",
      knees: "Stay tall on your knees",
      lockout: "Lower the bell with control",
      level: "Don't lean to help the bell",
    },
    howto: ["Kneel tall, arms long", "Curl to your chest", "Lift just behind your head", "Lower with control"],
    doNow: "Curl the bell up, lift just behind your head, then lower",
    phases: { down: "Curl the bell up", bottom: "Curl, then lift behind", up: "Lower with control", top: "Curl the bell up, lift just behind your head, then lower" },
  },
  gobletReverseLunge: {
    id: "gobletReverseLunge",
    name: "Goblet Reverse Lunge",
    detail: "Hold the kettlebell at your chest, step one foot back, then stand tall and switch sides",
    pattern: "lunge",
    cameraAngle: "side",
    demoId: "gobletReverseLunge",
    sets: 3,
    reps: 8,
    seconds: 0,
    rest: 40,
    perSide: false,
    timed: false,
    checks: [
      { id: "spine", label: "Chest stays up" },
      { id: "depth", label: "Back knee drops" },
      { id: "knees", label: "Front knee follows toes" },
    ],
    guide: {
      a: { kicker: "1. STEP BACK", tag: "Hold at your chest, step back", image: "hinge" },
      b: { kicker: "2. STAND", tag: "Drive up tall, then switch", image: "lock" },
    },
    tutorial: {
      camera: "Put the phone to your side so your whole body is in view. About 4–6 ft away.",
      titles: ["Hold at Your Chest", "Step One Foot Back", "Drop the Back Knee", "Stand and Switch"],
      steps: [
        "Grip: Hold both sides of the handle at your chest. Stand tall with your feet together.",
        "Step: Step one foot straight back. Keep your chest up.",
        "Lower: Drop the back knee toward the floor. Let the front knee follow your toes.",
        "Stand: Push through the front foot and stand tall. Alternate sides each rep.",
      ],
      watch: "Leaning forward or letting the front knee cave in.",
    },
    cues: {
      good: "Chest up — step back, then stand tall",
      spine: "Keep your chest up",
      depth: "Drop the back knee a little lower",
      knees: "Let the front knee follow your toes",
      lockout: "Stand all the way up",
      level: "Keep your hips facing forward",
    },
    howto: ["Hold at your chest", "Step one foot back", "Drop the back knee", "Stand tall and switch sides"],
    doNow: "Hold the bell at your chest, step back, then stand tall",
    phases: { down: "Step one foot back", bottom: "Drop the back knee", up: "Stand tall", top: "Hold the bell at your chest, step back, then stand tall" },
  },
  floorPress: {
    id: "floorPress",
    name: "Kettlebell Floor Press",
    detail: "Lie on your back, hold the kettlebell over your chest, press up, then lower with control",
    pattern: "floorPress",
    cameraAngle: "side",
    demoId: "floorPress",
    sets: 3,
    reps: 8,
    seconds: 0,
    rest: 40,
    perSide: false,
    timed: false,
    checks: [
      { id: "spine", label: "Back stays on the floor" },
      { id: "depth", label: "Elbows touch down" },
      { id: "lockout", label: "Arms straight up" },
    ],
    guide: {
      a: { kicker: "1. LOWER", tag: "Elbows rest on the floor", image: "hinge" },
      b: { kicker: "2. PRESS", tag: "Press straight up", image: "lock" },
    },
    tutorial: {
      camera: "Put the phone to your side so your whole body is in view.",
      titles: ["Lie Down, Knees Bent", "Hold Over Your Chest", "Press Straight Up", "Lower with Control"],
      steps: [
        "Stance: Lie on your back with knees bent and feet flat on the floor.",
        "Grip: Hold both sides of the handle over your chest. Rest your elbows gently on the floor.",
        "Press: Press the kettlebell straight up until your arms are straight.",
        "Lower: Lower with control until your elbows touch the floor again.",
      ],
      watch: "Bouncing the elbows or arching off the floor to finish the press.",
    },
    cues: {
      good: "Press straight up, then lower with control",
      spine: "Keep your back on the floor",
      depth: "Let your elbows touch the floor",
      knees: "Keep your feet planted",
      lockout: "Press until your arms are straight",
      level: "Press evenly with both arms",
    },
    howto: ["Lie down, knees bent", "Hold over your chest", "Press straight up", "Lower with control"],
    doNow: "Lie on your back, press the bell up, then lower",
    phases: { down: "Lower until elbows touch", bottom: "Elbows on the floor", up: "Press straight up", lock: "Arms straight up", top: "Lie on your back, press the bell up, then lower" },
  },
  cleanAndPress: {
    id: "cleanAndPress",
    name: "Single-Arm Clean & Press",
    detail: "Clean the kettlebell to your shoulder, press it overhead, then lower. Start on your left, then switch to your right for each set",
    pattern: "cleanPress",
    cameraAngle: "side",
    demoId: "cleanAndPress",
    sets: 3,
    reps: 5,
    seconds: 0,
    rest: 40,
    perSide: true,
    timed: false,
    checks: [
      { id: "spine", label: "Stand tall" },
      { id: "depth", label: "Clean to your shoulder" },
      { id: "lockout", label: "Arm straight up" },
    ],
    guide: {
      a: { kicker: "1. CLEAN", tag: "Bring the bell to your shoulder", image: "hinge" },
      b: { kicker: "2. PRESS", tag: "Press straight overhead", image: "lock" },
    },
    tutorial: {
      camera: "Put the phone to your side so your whole body is in view. About 4–6 ft away.",
      titles: ["Left Hand Setup", "Clean to Your Shoulder", "Press Overhead", "Lower, Then Switch"],
      steps: [
        "Grip: Hold the kettlebell in your left hand. Soften your knees and keep your back flat.",
        "Clean: Bring the kettlebell up to your left shoulder in one smooth path. Keep your wrist straight.",
        "Press: Press the kettlebell straight overhead until your arm is straight. Don't lean back.",
        "Lower: Lower to your shoulder, then down. Start on your left, then switch to your right for each set.",
      ],
      watch: "Banging the kettlebell on your wrist or leaning back to finish the press.",
    },
    cues: {
      good: "Clean to your shoulder, then press overhead",
      spine: "Stand tall — don't lean back",
      depth: "Finish the clean at your shoulder",
      knees: "Soft knees, then stand tall",
      lockout: "Press until your arm is straight",
      level: "Keep the bell close on the way up",
    },
    howto: ["Left hand, bell hanging", "Clean to your shoulder", "Press straight overhead", "Start on your left, then switch to your right for each set"],
    doNow: "Clean the bell to your shoulder, press overhead, then lower",
    phases: { down: "Clean the bell up", bottom: "Bell at your shoulder", up: "Press straight overhead", lock: "Arm straight overhead", top: "Clean the bell to your shoulder, press overhead, then lower" },
  },
  turkishGetUp: {
    id: "turkishGetUp",
    name: "Turkish Get-Up",
    detail: "Lie down with the kettlebell overhead, stand up tall, then reverse back down. Start on your left, then switch to your right for each set",
    pattern: "getup",
    cameraAngle: "side",
    demoId: "turkishGetUp",
    sets: 2,
    reps: 3,
    seconds: 0,
    rest: 45,
    perSide: true,
    timed: false,
    checks: [
      { id: "spine", label: "Eyes stay on the bell" },
      { id: "depth", label: "Stand all the way up" },
      { id: "lockout", label: "Arm stays straight up" },
    ],
    guide: {
      a: { kicker: "1. LIE DOWN", tag: "Arm straight up, eyes on the bell", image: "hinge" },
      b: { kicker: "2. STAND", tag: "Stand tall, then reverse down", image: "lock" },
    },
    tutorial: {
      camera: "Put the phone to your side so your whole body is in view.",
      titles: ["Lie Down, Arm Up", "Roll to Your Elbow", "Sweep and Kneel", "Stand, Then Reverse"],
      steps: [
        "Start: Lie on your back. Hold the kettlebell in your left hand with that arm straight up. Bend your left knee.",
        "Roll: Roll onto your right elbow, then press up to your right hand. Keep looking at the kettlebell.",
        "Sweep: Lift your hips, sweep your right leg under, and come to a tall kneel.",
        "Stand: Stand up tall, then reverse the same path back down. Start on your left, then switch to your right for each set.",
      ],
      watch: "Letting the kettlebell drift or looking away from it.",
    },
    cues: {
      good: "Eyes on the bell — stand tall, then reverse down",
      spine: "Keep looking at the kettlebell",
      depth: "Stand all the way up",
      knees: "Move slowly and stay steady",
      lockout: "Keep that arm straight up",
      level: "Don't rush the reverse",
    },
    howto: ["Lie down, arm straight up", "Roll to your elbow, then hand", "Sweep and kneel", "Start on your left, then switch to your right for each set"],
    doNow: "Keep the bell overhead, stand up tall, then reverse down",
    phases: { down: "Stand up tall", bottom: "Stand tall, arm up", up: "Reverse back down", top: "Keep the bell overhead, stand up tall, then reverse down" },
  },
};

export const EXERCISE_GUIDES = {
  deadlift: {
    cues: [
      { icon: "│", title: "Back stays flat", detail: "Keep a long line from head to hips" },
      { icon: "↘", title: "Hips go back", detail: "Reach the bell by sitting the hips" },
      { icon: "↑", title: "Stand all the way up", detail: "Finish tall, squeeze your bottom" },
      { icon: "↔", title: "Stay even", detail: "Press through both feet" },
    ],
    easier: {
      name: "Elevated Deadlift",
      steps: [
        "Set the bell on a low box or plates",
        "Stand over it with a flat back",
        "Grip the handle and stand tall",
        "Lower it back to the box with control",
      ],
    },
  },
  squat: {
    cues: [
      { icon: "↑", title: "Chest stays up", detail: "Look straight ahead" },
      { icon: "↗", title: "Knees follow toes", detail: "Keep knees in line" },
      { icon: "↓", title: "Sit low enough", detail: "Bend hips and knees" },
      { icon: "↔", title: "Even footing", detail: "Press through both feet" },
    ],
    easier: {
      name: "Box Squat",
      steps: [
        "Stand in front of a sturdy box",
        "Hold the bell close to your chest",
        "Sit back until you touch the box",
        "Stand up without rocking",
      ],
    },
  },
  row: {
    cues: [
      { icon: "│", title: "Back stays flat", detail: "Keep your chest long" },
      { icon: "↑", title: "Pull to your hip", detail: "Finish the pull beside you" },
      { icon: "↓", title: "Arm hangs long", detail: "Lower until the arm is straight" },
      { icon: "↔", title: "Hips face forward", detail: "Do not twist to finish" },
    ],
    easier: {
      name: "Supported One-Arm Row",
      steps: [
        "Rest one hand on a bench or chair",
        "Keep your back flat and long",
        "Pull the bell to your hip",
        "Lower slowly, then switch sides",
      ],
    },
  },
  overheadPress: {
    cues: [
      { icon: "↑", title: "Stand tall", detail: "Do not lean back" },
      { icon: "↓", title: "Back to your chest", detail: "Lower with control" },
      { icon: "⤒", title: "Arms straight up", detail: "Finish just in front of your ears" },
      { icon: "↔", title: "Press evenly", detail: "Keep both sides together" },
    ],
    easier: {
      name: "Seated Overhead Press",
      steps: [
        "Sit tall on a sturdy chair",
        "Hold the bell at your chest",
        "Press straight up without leaning",
        "Lower back to your chest",
      ],
    },
  },
  march: {
    cues: [
      { icon: "↑", title: "Stand tall", detail: "Stay stacked over your feet" },
      { icon: "↔", title: "Shoulders level", detail: "Do not lean into the bell" },
      { icon: "│", title: "Stay upright", detail: "Keep your body quiet" },
      { icon: "↕", title: "One knee at a time", detail: "Set each foot down softly" },
    ],
    easier: {
      name: "Suitcase Hold",
      steps: [
        "Hold one bell at your side",
        "Stand tall with shoulders level",
        "Keep the bell from leaning you",
        "Breathe, then switch hands",
      ],
    },
  },
  halo: {
    cues: [
      { icon: "↑", title: "Stand tall", detail: "Keep your head still" },
      { icon: "○", title: "Even circle", detail: "Keep the bell close" },
      { icon: "│", title: "Stay upright", detail: "Do not lean to help" },
      { icon: "↺", title: "Slow and close", detail: "Circle past each ear" },
    ],
    easier: {
      name: "Seated Halo",
      steps: [
        "Sit tall on a sturdy chair",
        "Hold the bell upside down at your chest",
        "Circle it slowly around your head",
        "Bring it back to your chest",
      ],
    },
  },
  plank: {
    cues: [
      { icon: "─", title: "Body in one line", detail: "Head to heels stay long" },
      { icon: "↔", title: "Reach all the way", detail: "Grab the handle under you" },
      { icon: "│", title: "Hips stay steady", detail: "Do not hike or sag" },
      { icon: "↺", title: "Pull, then reset", detail: "Alternate hands each rep" },
    ],
    easier: {
      name: "Knee Plank Pull-Through",
      steps: [
        "Kneel in a plank with a long back",
        "Set the bell just outside one hand",
        "Reach under and pull it across",
        "Reset, then pull it back",
      ],
    },
  },
  twoHandRow: {
    cues: [
      { icon: "│", title: "Back stays flat", detail: "Keep your chest long" },
      { icon: "↑", title: "Pull to your belly", detail: "Finish the pull close in" },
      { icon: "↓", title: "Arms hang long", detail: "Lower until arms are straight" },
      { icon: "↔", title: "Hips face forward", detail: "Stay square as you pull" },
    ],
    easier: {
      name: "Supported Two-Hand Row",
      steps: [
        "Rest one hand on a bench or chair",
        "Hold the bell in the other hand",
        "Keep a flat back and pull to your hip",
        "Lower slowly, then switch sides",
      ],
    },
  },
  pushup: {
    cues: [
      { icon: "─", title: "Body in one line", detail: "Head to heels stay long" },
      { icon: "↓", title: "Chest toward the bell", detail: "Lower as one piece" },
      { icon: "↑", title: "Arms straight", detail: "Press all the way up" },
      { icon: "│", title: "Hips stay steady", detail: "Do not sag in the middle" },
    ],
    easier: {
      name: "Knee Push-Up",
      steps: [
        "Place both hands on the bell",
        "Kneel with a long line from head to knees",
        "Lower your chest toward the bell",
        "Press back up until your arms are straight",
      ],
    },
  },
  hornCurl: {
    cues: [
      { icon: "│", title: "Body stays still", detail: "Do not swing to finish" },
      { icon: "↑", title: "Curl all the way up", detail: "Finish near your chest" },
      { icon: "↓", title: "Arms long at the bottom", detail: "Lower with control" },
      { icon: "↔", title: "Elbows stay close", detail: "Keep them tucked at your sides" },
    ],
    easier: {
      name: "Seated Curl",
      steps: [
        "Sit tall on a sturdy chair",
        "Hold both sides of the handle",
        "Curl the bell up without swinging",
        "Lower until your arms are long",
      ],
    },
  },
  thruster: {
    cues: [
      { icon: "↑", title: "Stand tall", detail: "Do not lean back on the press" },
      { icon: "↓", title: "Sit low enough", detail: "Chest stays up in the squat" },
      { icon: "⤒", title: "Arms straight up", detail: "Finish the press overhead" },
      { icon: "↔", title: "Even footing", detail: "Press through both feet" },
    ],
    easier: {
      name: "Box Squat to Press",
      steps: [
        "Stand in front of a sturdy box",
        "Hold the bell at your chest and sit to the box",
        "Stand up and press the bell overhead",
        "Lower the bell, then sit again",
      ],
    },
  },
  trident: {
    cues: [
      { icon: "↑", title: "Sit tall", detail: "Do not slouch" },
      { icon: "●", title: "Tap all three spots", detail: "Outside, middle, outside" },
      { icon: "↔", title: "Stay centered", detail: "Do not collapse to one side" },
      { icon: "↕", title: "Lift over each leg", detail: "Clear the thigh each time" },
    ],
    easier: {
      name: "Bent-Knee Trident",
      steps: [
        "Sit tall with knees bent and feet down",
        "Hold the bell in both hands",
        "Tap outside one knee, middle, then the other",
        "Keep sitting tall as you reverse",
      ],
    },
  },
  russianTwist: {
    cues: [
      { icon: "↑", title: "Sit tall while leaning", detail: "Keep a straight back" },
      { icon: "↔", title: "Rotate both sides", detail: "Finish the turn each way" },
      { icon: "│", title: "Even turns", detail: "Match left and right" },
      { icon: "○", title: "Turn your chest", detail: "Do not swing only your arms" },
    ],
    easier: {
      name: "Feet-Down Twist",
      steps: [
        "Sit with knees bent and feet on the floor",
        "Hold the bell at your chest",
        "Turn a little to one side, then the other",
        "Keep the turns small and even",
      ],
    },
  },
  woodchop: {
    cues: [
      { icon: "↑", title: "Kneel tall", detail: "Stay long through your body" },
      { icon: "↘", title: "Full high-to-low chop", detail: "Finish beside the opposite hip" },
      { icon: "│", title: "Hips stay quiet", detail: "Keep them facing forward" },
      { icon: "●", title: "Both knees down", detail: "Do not twist the knees" },
    ],
    easier: {
      name: "Half-Kneeling Woodchop",
      steps: [
        "Kneel on one knee with the other foot down",
        "Hold the bell high over one shoulder",
        "Chop down across your body",
        "Return high, then switch sides",
      ],
    },
  },
  handToHandCurl: {
    cues: [
      { icon: "│", title: "Body stays still", detail: "Do not swing your hips" },
      { icon: "↑", title: "Curl all the way up", detail: "Finish near your chest" },
      { icon: "↔", title: "Clean hand pass", detail: "Pass at chest height" },
      { icon: "↓", title: "Lower slowly", detail: "Control the bell on the way down" },
    ],
    easier: {
      name: "Single-Arm Curl",
      steps: [
        "Stand tall with the bell in one hand",
        "Curl that arm up toward your chest",
        "Lower until the arm is long",
        "Finish the reps, then switch hands",
      ],
    },
  },
  kickback: {
    cues: [
      { icon: "│", title: "Back stays flat", detail: "Keep your chest long" },
      { icon: "→", title: "Straighten all the way", detail: "Finish with a long arm" },
      { icon: "●", title: "Upper arm stays still", detail: "Only the elbow moves" },
      { icon: "↔", title: "Hips face forward", detail: "Do not twist to finish" },
    ],
    easier: {
      name: "Supported Kickback",
      steps: [
        "Rest one hand on a bench or chair",
        "Keep a flat back and elbow at your side",
        "Straighten the other arm back",
        "Bend the elbow again with control",
      ],
    },
  },
  curlPullover: {
    cues: [
      { icon: "↑", title: "Kneel tall", detail: "Stay long through your body" },
      { icon: "↑", title: "Curl, then lift behind", detail: "Finish the curl first" },
      { icon: "↓", title: "Lower with control", detail: "Do not drop the bell" },
      { icon: "│", title: "Stay tall", detail: "Do not arch to finish" },
    ],
    easier: {
      name: "Kneeling Curl",
      steps: [
        "Kneel tall with the bell in both hands",
        "Curl the bell up to your chest",
        "Pause, then lower with control",
        "Skip the overhead lift for now",
      ],
    },
  },
  gobletReverseLunge: {
    cues: [
      { icon: "↑", title: "Chest stays up", detail: "Look straight ahead" },
      { icon: "↓", title: "Back knee drops", detail: "Lower with control" },
      { icon: "↗", title: "Front knee follows toes", detail: "Keep the front knee in line" },
      { icon: "↔", title: "Hips face forward", detail: "Do not twist as you step" },
    ],
    easier: {
      name: "Split Squat",
      steps: [
        "Hold the bell at your chest",
        "Take a staggered stance and stay there",
        "Lower until the back knee nears the floor",
        "Stand tall, then switch sides",
      ],
    },
  },
  floorPress: {
    cues: [
      { icon: "─", title: "Back stays on the floor", detail: "Do not arch to finish" },
      { icon: "↓", title: "Elbows touch down", detail: "Rest them gently each rep" },
      { icon: "↑", title: "Arms straight up", detail: "Press all the way" },
      { icon: "↔", title: "Press evenly", detail: "Keep both arms together" },
    ],
    easier: {
      name: "Seated Press",
      steps: [
        "Sit tall on a sturdy chair",
        "Hold the bell at your chest",
        "Press straight up without leaning",
        "Lower back to your chest",
      ],
    },
  },
  cleanAndPress: {
    cues: [
      { icon: "↑", title: "Stand tall", detail: "Do not lean back" },
      { icon: "↑", title: "Clean to your shoulder", detail: "Keep the bell close" },
      { icon: "⤒", title: "Arm straight up", detail: "Finish the press overhead" },
      { icon: "↓", title: "Lower with control", detail: "Return to the shoulder, then down" },
    ],
    easier: {
      name: "Deadlift then Press",
      steps: [
        "Deadlift the bell to standing",
        "Bring it to your shoulder in two counts",
        "Press it overhead without leaning",
        "Lower it down the same path",
      ],
    },
  },
  turkishGetUp: {
    cues: [
      { icon: "◉", title: "Eyes stay on the bell", detail: "Keep looking at it" },
      { icon: "↑", title: "Stand all the way up", detail: "Finish tall" },
      { icon: "│", title: "Arm stays straight up", detail: "Do not let the bell drift" },
      { icon: "↓", title: "Reverse slowly", detail: "Retrace the same path" },
    ],
    easier: {
      name: "Half Get-Up",
      steps: [
        "Lie down with the bell straight up",
        "Roll to your elbow, then your hand",
        "Keep looking at the bell",
        "Lower back down the same path",
      ],
    },
  },
};

export function exerciseGuide(exerciseId) {
  return EXERCISE_GUIDES[exerciseId] || EXERCISE_GUIDES.deadlift;
}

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

export const DAYS = [
  {
    id: "A",
    name: "Core, Pull, Lift & Legs",
    ids: ["deadlift", "squat", "row", "overheadPress", "march"],
  },
  {
    id: "B",
    name: "Press, Pull & Core",
    ids: ["overheadPress", "row", "halo", "squat", "plank"],
  },
  {
    id: "C",
    name: "Legs, Carry & Strength",
    ids: ["deadlift", "squat", "row", "march", "halo"],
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
      pick("overheadPress", { sets: 3, reps: 8, rest: 15, perSide: false }),
      pick("squat", { sets: 3, reps: 8, rest: 15, perSide: false }),
      pick("march", { sets: 2, seconds: 20, rest: 15, perSide: true, timed: true }),
      pick("row", { sets: 2, reps: 6, rest: 15, perSide: true }),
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
    name: "Full-Body KB Complex (20 min)",
    short: "Complex",
    badge: "Stage 2 · Conditioning · 20 min",
    note: "Best once Foundation deadlifts and squats feel familiar — keep going for 20 minutes and collect as many clean rounds as you can.",
  },
  {
    id: "core",
    name: "Core Circuit",
    short: "Core",
    badge: "Finisher / Off-Day · 3 Rounds · Core",
    note: "Do this after lifting or on off-days, not before the heavier standing lifts, so your middle stays fresh.",
  },
  {
    id: "arms",
    name: "Big Arms Finisher",
    short: "Arms",
    badge: "Finisher · 3 Rounds · 30s Arms",
    note: "Optional extra work after the main session, so your grip stays fresh for the curls and kickbacks.",
  },
];

export const DEFAULT_PROGRAM_ID = "foundation";
export const FOUNDATION_UNLOCK_COUNT = 6;
export const SOFT_LOCK_COPY = "Unlocks after 6 Foundation workouts · Tap to try anyway";
export const PRACTICE_IDS = [
  "deadlift", "squat", "row", "overheadPress", "march", "halo", "plank",
  "twoHandRow", "pushup", "hornCurl", "thruster", "trident", "russianTwist",
  "woodchop", "handToHandCurl", "kickback", "curlPullover",
  "gobletReverseLunge", "floorPress", "cleanAndPress", "turkishGetUp",
];
export const SOFT_LOCK_EXERCISES = new Set(["turkishGetUp", "cleanAndPress"]);
export const SOFT_LOCK_PROGRAMS = new Set(["complex"]);

export function foundationWorkoutCount(stats) {
  return Math.max(0, Number(stats && stats.daySessions) || 0);
}

export function isSoftLocked({ programId, exerciseId, stats } = {}) {
  if (foundationWorkoutCount(stats) >= FOUNDATION_UNLOCK_COUNT) return false;
  if (programId && SOFT_LOCK_PROGRAMS.has(programId)) return true;
  if (exerciseId && SOFT_LOCK_EXERCISES.has(exerciseId)) return true;
  return false;
}

export function recommendedFoundationDay(daySessions) {
  return suggestedDayId(daySessions);
}

const COMPLEX_IDS = ["twoHandRow", "squat", "pushup", "hornCurl", "thruster"];
const CORE_IDS = ["trident", "russianTwist", "halo", "woodchop"];
const ARMS_IDS = ["handToHandCurl", "hornCurl", "kickback", "curlPullover"];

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
      name: EXERCISES[id].name,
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

export function estimateMinutes(plan) {
  let seconds = 0;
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
  return kind === "lock" ? "assets/demos/deadlift-2.webp" : "assets/demos/deadlift-1.webp";
}

export function howtoClipId(exerciseId) {
  const id = exerciseId || "deadlift";
  return `howto-${id}`;
}

export function sideSwitchClipId(exerciseId) {
  if (exerciseId === "halo") return "switch-halo-right";
  if (exerciseId === "woodchop") return "switch-woodchop-right";
  if (exerciseId === "row" || exerciseId === "march" || exerciseId === "kickback" || exerciseId === "cleanAndPress" || exerciseId === "turkishGetUp") return "switch-right-hand";
  return "prompt-11";
}

export function leftHandReadyClipId(exerciseId, block, { afterGuide = false } = {}) {
  if (exerciseId !== "row" && exerciseId !== "march" && exerciseId !== "kickback" && exerciseId !== "cleanAndPress" && exerciseId !== "turkishGetUp") return "";
  const sideBlock = Number(block) || 0;
  if (sideBlock % 2 === 1) return "";
  const setIndex = Math.floor(sideBlock / 2);
  if (setIndex >= 1) return "switch-left-hand";
  if (!afterGuide) return "start-left-hand";
  return "";
}
