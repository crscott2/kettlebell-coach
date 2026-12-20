# Kettlebell Coach

Static progressive web app for iPhone Safari, including a 16:9 TV mirror layout. Pose tracking, rep counting, and form cues run on the device. Video is never uploaded.

## Preview

From this folder:

```bash
python3 -m http.server 4173
```

Open `http://localhost:4173`. On a phone, add it to the Home Screen once so Safari’s bars stay hidden, rotate sideways, and turn on **Full-Screen TV** in Camera Setup before you mirror to Apple TV. Choose **Back (Wide)** and stand about 4–6 ft away in side view, with head through knees in frame. Ankles can sit below the bottom edge. **Start Workout** uses the live camera by default. The live stage shows the camera feed at full brightness with a 2D body-point overlay. The side panel loops a compact ivory skeleton of the current exercise. Demo Mode is opt-in from the camera card and uses the local Three.js ivory anatomical skeleton, which also appears in the How to do it guide. The screen stays awake during a workout.

GitHub Pages: serve the repository root. A `.nojekyll` file is included. Paths are relative, so a project site works as well as a root site.

## Ara clips

The spoken catalog lives in `scripts/ara-catalog.mjs` (140 short lines). The Ara MP3s ship in `assets/audio/<category>/<id>.mp3`, and `assets/audio/manifest.json` points at those files. The app cycles a shuffle bag in `localStorage` so a line in a pool is not repeated until the rest of that pool has played. If a clip cannot play, the coach falls back to the Web Speech API plus a soft chime. iPhone Safari needs one tap (Start, Voice, Got it, or Test Voice) to unlock the reusable audio player silently before later cues can speak. Ara stays quiet until you are in frame and raise a hand, then talks through the How to do it tutorial. Microphone commands are off by default. Turn on **Mic commands (“help” / “done”)** in Settings if you want to say **help** for a reminder or **done** to leave the workout. iOS Safari can hold the microphone open while that listener is enabled. If the Ring/Silent switch is on mute, raise volume or flip the switch. Demo motion comes from `assets/data/motion-curves.json`, a lean distillation of the coach pose curves.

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

Settings can store `owner/repo` and a fine-grained GitHub token in `localStorage` on this device only. The token is not part of the JSON backup. When it is set, a finished session is appended to `workouts.json` through the GitHub Contents API. **Copy Summary for Ara** is always available.

## Checks

```bash
node scripts/self-check.mjs
```
