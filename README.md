# Heart biofeedback

**This is version 2, the calmer one.** After feedback from users it has no audible heartbeat unless you turn it on, a softer and lower voice, guided relaxation, and a breathing sound of two soft bells, high for the in-breath and low for the out-breath. Version 1 is on the `main` branch and at the addresses below.

Two small web apps for relaxation practice. They run in the phone's browser and use only the phone's own sensors.
They are not medical devices.

**Camera app** — https://heart-biofeedback.vercel.app
The front camera reads the pulse from the face. A turning 3D glass heart beats with it, a ring, a sound and a soft voice guide the breath, and the heart's colour and a number show how strongly the pulse follows the breath (resonance). A session lasts 5, 10 or 15 minutes, and afterwards it can be saved or shared as a CSV file.

**Chest app** — https://heart-biofeedback.vercel.app/wave/
The phone lies on the chest and its motion sensors feel each heartbeat. Two soft bells (in and out), timed by the heartbeats, and a soft voice guide the breath. A session lasts 5, 10 or 15 minutes. The heart turns and takes the colour of the live resonance. At the end there is a report with the score, minute by minute.

**Research version of the chest app** — https://heart-biofeedback-research.vercel.app/research/
Compares four kinds of session in random order (natural breathing, a fixed pace, a personal pace, a heart-timed pace), with the same length, voice and sound. It adds a measure of how closely heartbeats keep step with the breath (CRPS), always shown next to what chance alone would give. The plan, and a trap in the measurement, are in [RESEARCH.md](RESEARCH.md#10-the-research-version).

It also holds a separate **sound test**: a beat that slides from 10 to 7 a second, as a binaural beat, a plain beat, or no beat at all, picked at random and not named until the end. It needs stereo headphones. See [the studies and the plan](RESEARCH.md#11-the-sound-test).

## Folders

- `site/` is exactly what is live. To publish, deploy this folder as a static site (on Vercel: project `heart-biofeedback`, root directory `site`).
  - files at its top: the camera app, built and made small
  - `site/wave/`: the chest app, plain source (no build step)
  - `site/research/`: the research version, plain source. `app.js` runs the sessions, `study.js` keeps the random plan and the results, `measure.js` holds the measurements. `slide.js` makes the sounds of the sound test. It uses `site/wave/session.js` for the heartbeat
  - `site/about/`: the longer explanation that both apps link to
  - `site/chest/`: a 30-second check of whether the phone can feel the heart, and a helper the chest app uses
- `camera-source/` is the readable source of the camera app.
- `tools/build.py` builds `camera-source/` into `site/`. It needs Python 3 and Node. Run `python3 tools/build.py`.

## How the readings work

- **The heart.** Both apps show the same 3D heart, drawn by `heart3d.js` with WebGL. It turns by itself, and a finger or the mouse can turn it. Its shape and surface are `site/heart3d.bin` and `site/heart3d.webp`, made from the original model by `tools/heart3d/pack.mjs`. Without WebGL, the picture `heart.webp` stays.
- **Sound.** Both apps share `calm.js`: the two recorded voices, the breathing sound, the bowls, the optional 7 Hz binaural background (146.5 Hz left, 153.5 Hz right; off by default, needs stereo headphones), the order in which the voice speaks, and the "Sound and voice" window. The recordings are loaded from the address in that file. Without them, the phone's own voice speaks the same words.
- **Report.** After a session both apps show a quiet closing screen, and "See your session" opens a report drawn by `report.js` from the record kept by `history.js`. Its link, `#report-<time>`, works only in the browser that made it. Set `OPEN_AT_ONCE` in `report.js` to open it without a tap. The chest app's breath match (`Session.match`) is the share of the phone's slow tilt that repeats with every guided breath.
- **Camera app.** `engine.js` turns the colour of the face, frame by frame, into a pulse wave and a heart rate. `resonance.js` reads how far the heart rate rises and falls at the pace of the breathing ring, turns that into a score from 0 to 100 (sudden jumps in the reading are given little or no weight), and writes the one line of guidance. `config.js` chooses the camera (`mode: 'face'` or `'finger'`).
- **Chest app.** `session.js` follows the heartbeat from the gyroscope and accelerometer, counts each breath in heartbeats (about eight seconds a breath at first, ten after two minutes), makes the optional sea sound, and scores the session. The live colour and the end score use the same fine timing of the beats. HRV at rest (RMSSD) comes from the half minute before the waves: beats are timed by both sensors, and gaps on which they disagree are left out. `app.js` runs the session and the screen. `wave.js` holds the experimental reading of the fine body wave described by Itzhak Bentov.

Resonance here means: the pulse speeds up on the in-breath and slows down on the out-breath, in step with the guide. The score grows with the size of that swing and with how steadily it keeps to the breath.

The studies behind the apps, what remains unproven, and what we found while building are in [RESEARCH.md](RESEARCH.md).

## Privacy and safety

- Camera pictures and sensor readings stay on the phone. A session file is made only when the person taps "Save data" (chest app), or "Save file" or "Share" (camera app).
- "Your sessions" (`history.js`) keeps a short list of past sessions, with the numbers for their reports and the answers given in the chest app, only in the browser's own storage. It can be saved as a file or deleted there.
- The research version keeps its plan, answers and results only in the browser's own storage. Files are made only when the person taps.
- Do not use the chest app with a pacemaker or another implanted heart device: the phone lies on the chest.
- For relaxation only. If you feel dizzy, breathe normally.

The 3D heart model was made with Tripo. The heart picture and the guiding voices were made with Higgsfield.

## License and credit

Copyright (C) 2026 Arnon Katz. Licensed under the GNU Affero General Public License, version 3 (see `LICENSE`).
You may use, change and share this code, also commercially. If you share a changed version, or run one as a website or service for others, you must offer them its full source code under the same license. Keep the credit in `NOTICE`.
