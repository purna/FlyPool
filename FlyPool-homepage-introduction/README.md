# FlyPool: homepage introduction video

A 42-second illustrated explainer for the existing Vite homepage, narrated with a selected UK English voice from ChatGPT Sound and using generated aviation concept artwork. The animated typography, route matching diagram, and original FlyPool route mark explain the idea and invite passengers, aircraft owners and licensed operators to register interest. The aircraft shown is illustrative rather than a verified FlyPool aircraft.

## Install on the Mac

Unzip this package, then in Terminal run:

```bash
bash /path/to/unzipped/FlyPool-homepage-introduction/apply-flypool-intro.sh "$HOME/AndroidStudioProjects/FlyPool"
```

The installer checks the current source before making changes and leaves conflicting files untouched. It copies the MP4, poster image and English (UK) caption track to `web/public/media`, then applies the homepage player changes to `web/src/main.mjs` and `web/src/styles.css`. It does not commit, push, deploy, or alter Firebase or payment code.

Run:

```bash
cd "$HOME/AndroidStudioProjects/FlyPool"
npm --prefix web test
npm --prefix web run build
npm --prefix web run dev
```

Review the home page on desktop and a phone in both day and night mode. Check playback, captions, transcript disclosure, and that the two registration buttons jump to the existing passenger and aircraft forms. Playback is never automatic; leaving the homepage pauses any playing introduction. Commit and push through the existing Netlify deployment workflow after approval.

## Media and scope

- `flypool-intro.mp4`: H.264/AAC, 1280×720, 24 fps, 42 seconds, approximately 2.3 MB.
- `flypool-intro-poster.jpg`: branded static preview.
- `flypool-intro.en.vtt`: UK English captions, timed to the planned narration and measured pauses.
- No actual flight offers, purchases or confirmed prices are implied. Future commercial flights require approved operators.
- Native video controls, `playsinline`, no autoplay, and `preload="none"` keep the home page touch-friendly and reduce unnecessary downloads.
- The transcript is included in accessible HTML with the video player.

## Verification

The rendered MP4 was decoded end-to-end; resolution, duration, audio stream, and peak level were inspected. Representative frames have been visually reviewed. The patch applied cleanly against the retrieved GitHub main source and the revised module passed `node --check`. Audio playback was not available to the authoring model, so the voice accent, precise words, and caption synchronisation still need a listening check. The complete Vite build, browser testing and deployment remain to be run in the actual FlyPool checkout. GitHub write permissions were unavailable.
