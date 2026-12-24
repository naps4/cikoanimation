#!/usr/bin/env bash
set -euo pipefail

SKILL_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TARGET_DIR="${1:-remotion-studio}"

if [ ! -d "$TARGET_DIR" ]; then
  echo "[1/4] Initializing Remotion project in $TARGET_DIR..."
  npx create-video@latest "$TARGET_DIR" --template blank --yes
  (cd "$TARGET_DIR" && npm install @remotion/transitions @remotion/google-fonts @remotion/lottie lottie-web)
else
  echo "[1/4] $TARGET_DIR already exists, skipping create-video..."
fi

echo "[2/4] Copying Remotion templates..."
mkdir -p "$TARGET_DIR/src/components"
cp "$SKILL_DIR/templates/MainStory.tsx" "$TARGET_DIR/src/MainStory.tsx"
cp "$SKILL_DIR/templates/Root.tsx" "$TARGET_DIR/src/Root.tsx"
cp "$SKILL_DIR/templates/components/"*.tsx "$TARGET_DIR/src/components/"
if ls "$SKILL_DIR/templates/components/"*.ts >/dev/null 2>&1; then
  cp "$SKILL_DIR/templates/components/"*.ts "$TARGET_DIR/src/components/"
fi

echo "[3/4] Copying SFX, BGM, Lottie & built-in vector image assets..."
mkdir -p "$TARGET_DIR/public/sfx" "$TARGET_DIR/public/images" "$TARGET_DIR/public/bgm" "$TARGET_DIR/public/lottie"
cp -r "$SKILL_DIR/templates/public/sfx/"* "$TARGET_DIR/public/sfx/"
if [ -d "$SKILL_DIR/templates/public/bgm" ]; then
  cp -r "$SKILL_DIR/templates/public/bgm/"* "$TARGET_DIR/public/bgm/" 2>/dev/null || true
fi
if [ -d "$SKILL_DIR/templates/public/lottie" ]; then
  cp -r "$SKILL_DIR/templates/public/lottie/"* "$TARGET_DIR/public/lottie/" 2>/dev/null || true
fi
if [ -d "$SKILL_DIR/templates/public/images" ]; then
  cp -rn "$SKILL_DIR/templates/public/images/"* "$TARGET_DIR/public/images/" 2>/dev/null || cp -r "$SKILL_DIR/templates/public/images/"* "$TARGET_DIR/public/images/"
fi

echo "[4/4] Syncing project audio (if available)..."
if [ -f "project/audio/voiceover.mp3" ]; then
  mkdir -p "$TARGET_DIR/public/audio"
  cp "project/audio/voiceover.mp3" "$TARGET_DIR/public/audio/voiceover.mp3"
fi

echo "Setup complete! Ready to preview or render in $TARGET_DIR"
