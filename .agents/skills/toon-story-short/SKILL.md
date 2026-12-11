---
name: toon-story-short
description: "Make a viral ~45-60 s vertical YouTube Short in the user's channel style: flat 2D cartoon characters (bean heads, stick limbs, plum ink) living in a bright toon three.js world inside Remotion, synced to the user's ElevenLabs voice-over, with burned-in word-highlight subtitles, 2D inserts, a synthesized SFX + music mix, a 2K and 1080p delivery and a download page. Proven on \"The Wrong Number\" and \"The Invisible Robber\". Use whenever the user asks for a new video / видео / идея / сценарий for their Shorts channel, uploads an ElevenLabs voice for a new short, or names this skill."
---

# Toon story short (the channel style)

Finished examples, all in this repo (`erboltorebai/remotion`, branch work under `shorts/`):
- `shorts/the-invisible-robber/`: comedy, dumb-but-true crime (McArthur Wheeler, lemon juice, Dunning–Kruger). 59.5 s. **Newest: copy this one.**
- `shorts/the-wrong-number/`: emotional story (mother texts her late son's number). 47.5 s.
- `shorts/the-same-order-every-friday/`: emotional story.

Each holds `SCRIPT-ELEVENLABS.md`, `voiceover/`, `audio/` (Python sound design) and `video/` (Remotion project).

## The user's rules (always)
- **Reply in Kazakh.** The video itself is English, for a US audience. Faceless channel.
- **The voice-over is the user's ElevenLabs file. Never speed up, trim, denoise or otherwise process it.** The user said so explicitly ("Звукти озгертпей"). Only resample it and apply one master gain in the mix. It starts at `VOICE_OFFSET_S = 0.2`.
- Story must be **true** and researched; facts with sources go at the top of the script file.
- Ideas: when asked "Идея", offer 3-5 concrete story ideas with a one-line hook each. If the user rejects a niche, offer other niches as a numbered list and let them pick a number. Dumb-but-true crime/comedy was picked; emotional stories were done before.
- Always make **both** versions: with music and without music (voice + SFX only). Do not ask.
- The user can't save videos from chat by default: attach files with SendUserFile **and** publish an artifact page with "Save video" buttons (downloads capability).
- Deliver 2K (1440x2560) and 1080p. Give the YouTube title, description with hashtags, and a pinned-comment question.
- "Use all agents, make it beautiful so it gets lots of views": parallel background agents are authorized for world, characters and sound.
- Commit and push to the session branch after each big step; never open a PR unless asked.

## Pipeline

### 1. Idea and script → `shorts/<slug>/SCRIPT-ELEVENLABS.md`
Headings in Kazakh, script in English. Structure (see the robber file):
- `## Фактілер (дереккөз)`: the facts and sources.
- `## Бір дауыспен (Text to Speech), жылдам`: one code block for ElevenLabs v3, ~130-150 words for ~55 s, with audio tags `[excited] [curious] [whispers] [short pause] [laughs] [dramatic] [sighs] [confused] [serious] [softly]`, "..." for beats.
- Beats: absurd hook in line 1 → name + "he had a theory" → the logic → the "test" → escalation → the twist/consequence → the punchline quote → the bigger idea/lesson → callback ending.
- `## Соңғы экран`: end-card text (e.g. "Follow for more dumb-but-true stories 🍋").
- `## YouTube`: title (with emoji, a number if possible), description (2 sentences + `#shorts #truestory ...`), pinned comment question.
Then wait for the user's voice file (they generate it in ElevenLabs, voice "Jesse - Animation Character").

### 2. Voice timing
- Copy the upload unchanged to `shorts/<slug>/voiceover/voiceover.mp3` and `video/public/audio/voice.mp3`.
- `python scripts/transcribe.py voice.mp3 words.json 0.2` (this skill's folder; needs a venv with `faster-whisper numpy`, model `small.en` downloads from Hugging Face on first run).
- Hand-fix `words.json`: names (McArthur), merge "11 o'clock", hyphenated terms ("Dunning-Kruger"), keep "..." on words before pauses.
- Video length = voice end + ~3 s for the end card, rounded to a frame count (`TOTAL_FRAMES`).

### 3. Project setup
```bash
cd shorts && cp -r the-invisible-robber/video <slug>/video   # or cp -al for node_modules hard links if present
cd <slug>/video && rm -rf out && (ls node_modules >/dev/null 2>&1 || npm i)
git mv / mv src/robber src/<short>   # rename, update imports in Root.tsx
```
Stack: Remotion 4.0.549, `@remotion/three` ThreeCanvas, three 0.169, @react-three/fiber 9, React 19. Root registers `<Name>Short` (`music:true`), `<Name>ShortNoMusic` (`music:false`) and preview comps in a `Previews` folder.

### 4. Lock timing → `src/<short>/timing.ts`
`FPS 30, WIDTH 1080, HEIGHT 1920, VOICE_OFFSET_S 0.2, TOTAL_FRAMES`, plus
- `SHOTS`: `{id, from, to, set, note}`, a cut every 1.2-3 s, cut on phrase starts, ~25 shots per minute.
- `PHRASES` (from words.json) and `EVENTS` (`name: frame`): every visual hit and SFX lands on these frames, 0-3 frames before the word.
Lock it before agents start; any later change means re-running the sound.

### 5. Brief and agents → `video/BRIEF.md`
Write one shared brief (copy `the-invisible-robber/video/BRIEF.md` and rewrite): the story, tone, tech rules, an **ownership table** (one owner per file) and a contract per agent. Launch background agents in parallel, each owning files:
- **World A / World B**: sets in `src/<short>/world/` as React components `{variant, frame, ...}`, plus named **anchors** (floor points where characters stand/sit, hero props) and recommended cameras in the README. Exports through `world/index.ts`; tints via `setTint(set, variant)`. Reuse the toolkit: `toon.tsx` (toon ramp, ink hull), `paint.ts` (Canvas2D textures), `props.tsx`.
- **Characters**: `src/<short>/chars/` keeps the `Character` API (`char pose expr position frame facing talking tint carry seatHeight mirror frontOffset res opacity sheen ...`), adds new characters, poses (pure functions of frame, cycles or one-shots), expressions and carried props. Card = 760x1000 design px = 1.617 x 2.128 m. `res={3}` for face close-ups. `_entry.tsx` lets it render previews alone.
- **Sound**: `shorts/<slug>/audio/` (copy the robber one: `common.py`, `sfx.py`, `music.py`, `mix.py`, `check.py`; numpy + scipy + soundfile venv). Synthesized SFX on `EVENTS`, an original score that **stops dead on comic beats** and resolves at the end, ducked under the voice. Outputs `video/public/audio/mix_music.wav` and `mix_nomusic.wav`: 48 kHz stereo, exact video length, -14 LUFS, true peak ≤ -1 dBTP, SFX ~6 dB under voice, `cues.md`, `check.py` passes.
- **Lead (you)**: `timing.ts`, `Root.tsx`, `Video.tsx`, cameras, 2D inserts, subtitles, end card, post.
Rules for every agent: rendering is a pure function of the Remotion frame (no `useFrame` animation, no `Date.now()`, no unseeded random); Canvas2D → CanvasTexture in `useMemo`; no external assets; units metres, Y up; few stills at scale 0.5 (4 CPUs shared); `npx tsc --noEmit` passes; edit only owned files; no commits; final message ≤ 200 words also written to their README. If an agent stops on a rate limit, resume it later with SendMessage (it keeps its context).

### 6. Lead integration → `Video.tsx`
Pattern from the robber:
- `type ShotRender = {scene, cast, cam, kicks, creep, tint, bloom}`; one `shotNN(f)` function per shot returning the set, the cast (Character props), and camera keys (`CameraRig`/`camAt`, `kickAt` for impact shakes).
- `DEFS: {from, to, render, cctv?}[]` for 3D shots; `LAYERS: {from, to, el, subsTop}[]` for full-screen 2D inserts.
- `BloomPass` for HDR glows. Every hold creeps (slow push-in or drift), kicks on punch words.
- 2D inserts (`Inserts2D.tsx`): per-frame Canvas2D (`FrameCanvas`, waits for fonts) — e.g. `CctvOverlay` (green-grey, noise, scanlines, REC, timestamp), document/paper reveal, Polaroid developing, CRT TV with breaking-news lower third, chalk graph. Inserts make the facts readable; use 3-5 per short.
- `Subtitles` (`hideAfter`, `top`): Nunito 1000 at 104 px, white with a thick dark stroke, 2-4 words, current word #FFD84A, at top ≈1230 px (mid-lower band), moved per insert via `subsTop` so they never cover the insert's text or faces.
- `EndCard` from the end-card frame: big line at the top (≈330 px), follow line below (≈700 px), dark gradient at the top so it never clashes with the hero prop.
- Audio: `<Audio>` from `@remotion/media`: `<Audio src={staticFile(music ? "audio/mix_music.wav" : "audio/mix_nomusic.wav")} />`.

### 7. Look checks (do not skip)
`scripts/stills.sh <video dir> $SCRATCH/x_ 30,130,440,... 0.4 <Comp>` renders stills; tile them into one sheet and look at it with Read. Check every shot once. Typical faults found and fixed:
- Face close-ups too close (face cut off): pull the camera back, fov 36-40.
- Characters overlapping in depth (a cop's cap landed on the suspect's head): spread them ≥0.6 m sideways and use a side camera.
- Character out of frame after it walks: retarget the camera `look` along the walk.
- Wide shots cutting off a character: widen fov to 44-47 and move the camera.
- "Invisible"/ghost effects: opacity ~0.22-0.25 plus sparkles; make sure the camera still frames him.
- Subtitles over insert text; end-card text over the hero prop.

### 8. Render, mux, QA
```bash
cd shorts/<slug>/video
npx remotion render src/index.ts <Name>Short out/video-2k.mp4 --codec h264 --crf 16 \
  --scale=1.3333333333333333 --gl=angle --browser-executable=/opt/pw-browsers/chromium_headless_shell --concurrency=4
bash ../../../.agents/skills/toon-story-short/scripts/finish.sh . <slug> out/video-2k.mp4
```
Run the render in the background (≈20-30 min for 60 s at 2K on 4 CPUs); wait with a Monitor/until-loop, don't poll. Render only the music comp: the no-music file reuses the same picture with the other mix (`-map 0:v:0 -map 1:a:0`, Remotion's own audio track is dropped).
`finish.sh` makes both 2K files, both 1080p copies (crf 23, < 32 MiB each), prints loudness (expect -14.0 LUFS, peak ≈ -1.1), black/freeze detection (expect nothing) and writes `out/qa_sheet.jpg`. Look at the sheet.

### 9. Deliver
1. Download page: fill `templates/download-page.html` placeholders (`{{TITLE}} {{EMOJI}} {{SECONDS}} {{SLUG}} {{MUSIC_STYLE}} {{ONE_LINE_STORY}} {{MB}}`) into `out/page/index.html` next to the two 1080p files. Publish with `publish_files` (title = video title, icon "video"), then `declare_capabilities` `{"downloads": {}}`. Files over 32 MiB are refused, hence the 1080p copies.
2. SendUserFile the two 1080p files and the two 2K files (`display: attach`).
3. Commit (`out/` is gitignored) and push.
4. Reply in Kazakh: artifact link, what each file is, QA numbers, any known issue honestly, then the YouTube title, description and pinned comment.

## Gotchas
- `--gl=angle` and the headless-shell browser path are required for three.js renders here.
- `npx remotion still` resolves output paths from the project dir: pass absolute paths (stills.sh does).
- Bundle once (`remotion bundle`) and render stills from the bundle; each fresh bundle costs ~40 s.
- Keep `timing.ts` locked once sound is built; if you must move events, rerun `audio/mix.py` and `check.py`.
- The audio venv is gitignored: recreate with `python3 -m venv venv && venv/bin/pip install numpy scipy soundfile`.
- Respectful depiction of real people: lovable goof, never a caricature; no guns/violence on screen.
- Never put model names in commits.
