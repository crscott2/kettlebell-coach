# Kettlebell Coach

Static progressive web app for iPhone Safari, including a 16:9 TV mirror layout. Pose tracking, rep counting, and form cues run on the device. Video is never uploaded.

## Preview

From this folder:

```bash
python3 -m http.server 4173
```

Open `http://localhost:4173`. On a phone, add it to the Home Screen once so Safari’s bars stay hidden, rotate sideways, and turn on **Full-Screen TV** in Camera Setup before you mirror to Apple TV. Choose **Back (Wide)** and stand about 4–6 ft away in side view, with head through knees in frame. Ankles can sit below the bottom edge. **Full** uses the live camera by default. The live stage shows the camera feed at full brightness with a 2D body-point overlay. The side panel loops a silent 3D anatomical skeleton clip for every active Foundation, Complex, Core, and Arms move, and falls back to the studio flipbook with glowing form arrows if a clip cannot load. Per-side moves (`row`, `march`, `kickback`, `woodchop`, `halo`) load left and right clips (`assets/videos/<id>-left.mp4` and `<id>-right.mp4`) and fall back to the base `<id>.mp4` if a side clip cannot load. The full How to do it guide still holds 4 clear steps. The screen stays awake during a workout.

GitHub Pages: serve the repository root. A `.nojekyll` file is included. Paths are relative, so a project site works as well as a root site.

## Ara clips

The spoken catalog lives in `scripts/ara-catalog.mjs` (166 lines, including a dedicated How to do it clip for every exercise). The Ara MP3s ship in `assets/audio/<category>/<id>.mp3`, and `assets/audio/manifest.json` points at those files. The app cycles a shuffle bag in `localStorage` so a line in a pool is not repeated until the rest of that pool has played. If a clip cannot play, the coach falls back to the Web Speech API plus a soft chime. iPhone Safari needs one tap (Start, Voice, Got it, or Test Voice) to unlock the reusable audio player silently before later cues can speak. The full How to do it guide opens automatically at the start of a workout and at each new exercise. The skeleton demo starts as soon as that screen opens, while Ara plays that exercise's dedicated how-to clip. Microphone commands are off by default. Turn on **Mic commands (“help” / “done”)** in Settings if you want to say **help** for a reminder or **done** to leave the workout. iOS Safari can hold the microphone open while that listener is enabled. If the Ring/Silent switch is on mute, raise volume or flip the switch. How-to and Practice demos play silent looping MP4s from `assets/videos/` when the exercise `id` is in the active set (`deadlift`, `squat`, `row`, `overheadPress`, `march`, `halo`, `plank`, `twoHandRow`, `pushup`, `hornCurl`, `thruster`, `trident`, `russianTwist`, `woodchop`, `handToHandCurl`, `kickback`, `curlPullover`, `gobletReverseLunge`, `floorPress`, `cleanAndPress`, `turkishGetUp`). Matching is by exact exercise `id`. Per-side exercises load `${id}-left.mp4` or `${id}-right.mp4` for the active hand or direction, then fall back to the base clip. If a clip fails to load, the app falls back to the studio key-frames in `assets/demos/` or the anatomical canvas. The full guide holds each of the 4 steps for 4 seconds. Remaining flipbook demos cycle at each exercise’s real-world rep speed with preloaded frames and a smooth cross-dissolve. Home is a 2-step flow: choose a workout, then review and tap **START WORKOUT**. The six Home cards show static ivory skeleton thumbnails from `assets/thumbs/` so iPhone Safari can paint every preview without decoding six videos at once. Rest, preview, and how-to videos use those same stills as `poster` images while a clip loads. Form checks sit in a compact HUD strip along the bottom of the live camera feed. Pose tracking still uses on-device camera landmarks.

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

Settings can store `owner/repo` and a fine-grained GitHub token in `localStorage` on this device only. The token is not part of the JSON backup. **Auto-sync workouts** is on by default: when a token is set, a finished session is appended to `workouts.json` through the GitHub Contents API. Turn auto-sync off to keep workouts on this device until you tap **Sync Now**. Each saved session can include form recap fields (`topFormLeak`, cleanest exercise, per-exercise summary), `programId` / `programName`, AMRAP `roundsCompleted` for the 20-Min Complex, and optional `bellWeightLb` when a kettlebell weight is set in Settings. **Copy Summary for Ara** is always available. Home starts on **Foundation** and can switch to the 20-Min Complex, Core circuit, or Big Arms finisher. **Full** starts the selected program. **Short** starts the 10-Min Express session.

## Attribution

The 3D anatomical skeleton used in the looping guidance clips is derived from [`Charleeh/ecorche`](https://github.com/Charleeh/ecorche), based on **BodyParts3D** by The Database Center for Life Science and **Z-Anatomy**. Those source models are licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The rendered demo clips in `assets/videos/` are shared under the same license.

## Checks

```bash
node scripts/self-check.mjs
node scripts/live-check.mjs
node scripts/ui-check.mjs
```
