# Natural narration and timing

The script is the spoken source; editor directions belong in shot metadata. Preserve exact user text unless rewriting/shortening is requested. Derive timing from measured generated voice, not estimated word counts or an arbitrary scene length.

## Local Chatterbox workflow

Inspect the installed narration runtime and Python environment first. If the runtime allows it, load the model once and generate approved paragraphs sequentially. Keep the chosen model, device, parameters, and any seed in project metadata; verify output and do not assume deterministic audio across devices.

Use the local pronunciation dictionary for product names/acronyms. Do not edit a global pronunciation dictionary for one clip without that scope; apply project-specific overrides locally when needed. Voice cloning requires user authorization and an appropriate reference; do not introduce it for this workflow by default.

## Processing and pacing

Generate new/changed paragraphs separately and retain unchanged WAVs. Track script/parameter fingerprints so a stale cached raw WAV cannot be silently reused after its script changes. Treat a preexisting raw file as reusable only when its provenance matches; otherwise create a new filename.

Validate WAV sample rate, channel count, duration, non-silence and clipping. Trim only leading/trailing silence, keeping short breathing room. Do not remove internal dramatic pauses or alter time scale. Detect an all-silent result before trimming.

Normalize source narration conservatively. Example starting point:

```sh
ffmpeg -y -i trimmed.wav -af loudnorm=I=-16:TP=-2:LRA=7 -ar 48000 voice.wav
```

Use explicit input/output files; never overwrite approved voice. Rendered audio loudness depends on voice gain, score, ducking and master gain, so inspect the composition mix and exported AAC again.

Set scene duration from measured voice, actual UI actions and reading holds. Round to the timeline frame rate. If the result needs more reading time, add a visual hold.

When duration is too long, shorten redundant narration within the user's editing authorization. Maintain the natural voice settings and content intent. Do not use `atempo`, pitch shifts, overly tight sentence segmentation or reduced pauses just to meet a target. Exact-script requests that cannot fit the desired duration require explaining the conflict before making unauthorized cuts.

## Speech verification

Check pronunciation and naturalness using a representative audio preview, then verify revised paragraphs against the final script. ASR/transcription can catch skipped/repeated phrases, but cannot establish that a voice sounds natural. Distinguish ASR punctuation/inflection differences from actual omissions. Keep transcription provenance for reused approved audio.

Do not run transcription during browser takes. Verify that the transcription environment has the required dependencies and model before processing.

Record paragraph IDs, exact narration, voice file, voice duration, global voice start, scene start/end/frame count and all voice-generation parameters in the project manifest.
