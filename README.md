# Kettlebell Coach

Static progressive web app for iPhone Safari, including a 16:9 TV mirror layout. Pose tracking, rep counting, and form cues run on the device. Video is never uploaded.

## Preview

From this folder:

```bash
python3 -m http.server 4173
```

Open `http://localhost:4173`. On a phone, add it to the Home Screen once so Safari’s bars stay hidden, rotate sideways, and turn on **Full-Screen TV** in Camera Setup before you mirror to Apple TV. Choose **Back (Wide)** and stand about 4–6 ft away in side view, with head through knees in frame. Ankles can sit below the bottom edge. **Start Workout** uses the live camera by default. The live stage shows the camera feed at full brightness with a 2D body-point overlay. The side panel loops a real-time studio flipbook of the current exercise with glowing form arrows. The full How to do it guide still holds 4 clear steps. The screen stays awake during a workout.

GitHub Pages: serve the repository root. A `.nojekyll` file is included. Paths are relative, so a project site works as well as a root site.

## Ara clips

The spoken catalog lives in `scripts/ara-catalog.mjs` (140 short lines). The Ara MP3s ship in `assets/audio/<category>/<id>.mp3`, and `assets/audio/manifest.json` points at those files. The app cycles a shuffle bag in `localStorage` so a line in a pool is not repeated until the rest of that pool has played. If a clip cannot play, the coach falls back to the Web Speech API plus a soft chime. iPhone Safari needs one tap (Start, Voice, Got it, or Test Voice) to unlock the reusable audio player silently before later cues can speak. The full How to do it guide opens automatically at the start of a workout and at each new exercise, then Ara talks through the four steps. Microphone commands are off by default. Turn on **Mic commands (“help” / “done”)** in Settings if you want to say **help** for a reminder or **done** to leave the workout. iOS Safari can hold the microphone open while that listener is enabled. If the Ring/Silent switch is on mute, raise volume or flip the switch. How-to and Practice demos use the 38 studio key-frames in `assets/demos/`. The full guide holds each of the 4 steps for 4 seconds; the live side guide flipbook cycles at each exercise’s real-world rep speed with preloaded frames and a smooth cross-dissolve. Warm-Up runs the four moves stepwise, with the same current-move HUD as the main workout. Form checks sit in a compact HUD strip along the bottom of the live camera feed. Pose tracking still uses on-device camera landmarks.

Generate the MP3s once, after you have saved an xAI key in your own shell. The script reads `process.env.XAI_API_KEY` and does not print it.

```bash
XAI_API_KEY=your_key node scripts/generate-ara-clips.mjs
```

Useful flags:

```bash
node scripts/generate-ara-clips.mjs --dry-run
XAI_API_KEY=your_key node scripts/generate-ara-clips.mjs --only=form-spine-01
XAI_API_KEY=your_key node scripts/generate-ara-clips.mjs --force --concurrency=2
```

Clips land in `assets/audio/<category>/`. Re-running skips files that are already listed in the manifest. Audio modes in the app are **Full Coach**, **Short Cues**, and **Chimes Only**.

## Private workout log

Settings can store `owner/repo` and a fine-grained GitHub token in `localStorage` on this device only. The token is not part of the JSON backup. **Auto-sync workouts** is on by default: when a token is set, a finished session is appended to `workouts.json` through the GitHub Contents API. Turn auto-sync off to keep workouts on this device until you tap **Sync Now**. Each saved session can include form recap fields (`topFormLeak`, cleanest exercise, per-exercise summary), `programId` / `programName`, AMRAP `roundsCompleted` for the 20-Min Complex, and optional `bellWeightLb` when a kettlebell weight is set in Settings. **Copy Summary for Ara** is always available. Home starts on **Foundation** and can switch to the 20-Min Complex, Core circuit, or Big Arms finisher. **10-Min Express** stays available.

## Checks

```bash
node scripts/self-check.mjs
```
