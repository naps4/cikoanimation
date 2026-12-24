# Storytelling Animator Skill

An end-to-end **Antigravity / AI Agent Skill** for automating vertical (`9:16`, `1080×1920`, `60 fps`) whiteboard & developer-notebook motion-graphics storytelling videos—rendered directly to upload-ready H.264 MP4 files using **Remotion**, **SVG rigging**, **AI Voiceover**, **true 60fps audio-envelope lip-sync**, and **SFX**, without relying on AI video generators.

---

## What It's Used For

- Creating modern explainer **YouTube Shorts, Instagram Reels, and TikTok** videos from a topic or script.
- Turning technical, educational, or storytelling scripts into structured `storyboard.json` scenes with consistent branding, kinetic typography, UI mockups, and an animated mascot.
- Automatically syncing narration audio, word-level captions, scene transitions, and mascot mouth movements.

---

## What's Included

### Core Components (`templates/components/`)
| Component | Description |
| --- | --- |
| `TopBar.tsx` | Persistent macOS-style top header bar (`••• < > 📁 Title \| @TheEngineer`) with a mini pixel-cat mascot avatar. |
| `ParallaxStage.tsx` | Multi-layer parallax canvas with 9 themes (`paper_dot`, `paper_grid`, `sage`, `dark`, `pastel_blue`, `pastel_peach`, `pastel_lavender`, `pastel_mint`, `pastel_sand`), cubic camera easing, optional camera shake, and exit-blur depth. |
| `TypewriterCaptions.tsx` | Monospace typewriter captions (`JetBrains Mono`) supporting per-scene `"top"` or `"bottom"` positioning, blinking cursor (`▊`), and **5 selective kinetic emphasis styles** (`sage_pill`, `outlined_sticker`, `marker_highlight`, `selection_box`, `underline_brush`) triggered only on key points. |
| `ShowcaseCard.tsx` | Interactive whiteboard UI cards (`comment_hook`, `terminal`, `doc_card`, `checklist`, `stat_card`) with staggered pop-up callout pills, floating micro-motion, and `sfx/pop.mp3`. |
| `CharacterRig.tsx` | Expressive mascot system (`pixel_cat` default, `chibi_head`, `chibi_full`) with **60fps audio-envelope lip-sync**, emotions (`happy`, `laughing`, `excited`, `shocked`, `pointing`, `sad`, `thinking`), `glassesMode` (`on`/`off`/`lowered`/`toggle`), `pawAction` (`point_up`/`cheer`), and contrast-aware dotted leader lines (white on `dark`/`sage`). |
| `AnimatedProp.tsx` | 20+ contextual animated props (`stars_moon`, `rocket`, `space_shuttle`, `satellite`, `computer`, `cyberpunk_robot`, `gadgets`, `radio_wave`, `radar_dish`, `lightbulb`, `chart_up`, etc.) plus `stat_card` and `custom_image` support—used selectively (max 1–2 per scene) only when matching scene context. |
| `DynamicCaptions.tsx` | Optional bottom-centered bold word-by-word captions (`Montserrat`). |

### Composition & Entrypoints (`templates/`)
- `MainStory.tsx`: Main Remotion composition using `<TransitionSeries>` with `springTiming` horizontal slide transitions, per-scene theme awareness, audio/BGM layering, and frame-exact lip-sync wiring.
- `Root.tsx`: Automatically reads `totalFrames`, `fps`, `width`, and `height` from `project/storyboard.json`.
- `public/sfx/pop.mp3`: Built-in pop sound effect for card callouts and props.

### Automation Scripts (`scripts/`)
- `generate_tts_and_subs.py`:
  - **Gemini AI Studio TTS (`--provider gemini --voice Orus --single-call`):** Human-like narration with conversational style prompts (requires `GEMINI_API_KEY`).
  - **External Audio Import (`--from-audio <file.wav>`):** Import recordings from [Google AI Studio Generate Speech](https://aistudio.google.com/generate-speech) or your own voice, with automatic `ffmpeg silencedetect` scene snapping and word alignment.
  - **Edge TTS (`--provider edge`):** Free fallback with multilingual neural voices (`en-US-AndrewMultilingualNeural` / `id-ID-GadisNeural`) and `WordBoundary` timestamps.
  - Automatically outputs `voiceover.mp3`, `captions.json`, `audio_levels.json` (60fps RMS amplitude for lip-sync), and syncs `duration_sec` & `totalFrames` in `storyboard.json`.
- `init_studio.sh`: One-command setup that scaffolds `remotion-studio/`, installs `@remotion/transitions` and `@remotion/google-fonts`, and copies all templates, SFX, and voiceover audio.

---

## Prerequisites

- **Node.js** `18+` & `npm` / `npx`
- **Python** `3.10+`
- **FFmpeg & FFprobe** installed and available in `PATH` (`ffmpeg`, `ffprobe`)

---

## Installation

1. **Clone this repository into your Antigravity skills directory:**
   ```bash
   git clone https://github.com/luqmanulhakimdev/storytelling-animator.git \
     ~/.gemini/config/skills/storytelling-animator
   ```

2. **Create the Python virtual environment and install dependencies:**
   ```bash
   cd ~/.gemini/config/skills/storytelling-animator
   python3 -m venv .venv
   .venv/bin/pip install -r requirements.txt
   chmod +x scripts/init_studio.sh
   ```

3. **(Optional) Configure `GEMINI_API_KEY` for Gemini AI Studio TTS:**
   Generate a key at [Google AI Studio API Keys](https://aistudio.google.com/apikey), then export it in your shell:
   ```bash
   export GEMINI_API_KEY="AIza..."
   ```

---

## Quick Start

### Using with Antigravity Agent
Invoke the skill directly in chat:
```text
/storytelling-animator create a 90-second animated video about how Starlink works, rendered to MP4
```

### Running the Pipeline Manually
From your video project folder (containing `project/storyboard.json`):

```bash
# 1. Generate voiceover, captions.json, audio_levels.json & sync storyboard.json
#    (Option A: Gemini TTS, Option B: --from-audio path/to/audio.wav, Option C: --provider edge)
~/.gemini/config/skills/storytelling-animator/.venv/bin/python \
  ~/.gemini/config/skills/storytelling-animator/scripts/generate_tts_and_subs.py \
  --storyboard project/storyboard.json \
  --out project/audio \
  --provider edge

# 2. Initialize Remotion studio and copy templates + assets
bash ~/.gemini/config/skills/storytelling-animator/scripts/init_studio.sh remotion-studio

# 3. Preview still frames and render final 1080x1920 60fps MP4
cd remotion-studio
npx remotion still src/index.ts MainStory out/preview_hook.png --frame=55
npx remotion render src/index.ts MainStory out/final_story.mp4 --codec=h264 --crf=18 --pixel-format=yuv420p
```

---

## Directory Structure

```text
storytelling-animator/
├── README.md
├── SKILL.md
├── requirements.txt
├── .gitignore
├── scripts/
│   ├── generate_tts_and_subs.py
│   └── init_studio.sh
└── templates/
    ├── MainStory.tsx
    ├── Root.tsx
    ├── components/
    │   ├── AnimatedProp.tsx
    │   ├── CharacterRig.tsx
    │   ├── DynamicCaptions.tsx
    │   ├── ParallaxStage.tsx
    │   ├── ShowcaseCard.tsx
    │   ├── TopBar.tsx
    │   └── TypewriterCaptions.tsx
    └── public/
        └── sfx/
            └── pop.mp3
```
