#!/usr/bin/env python3
"""
Pre-render Visual Overlap & Safe-Zone QC Checker for /storytelling-animator.
Reads project/storyboard.json and checks for bounding-box collisions between
cards, props, characters, and caption safe zones.

Usage:
  python qc_overlap.py <path/to/storyboard.json>
"""
import json
import sys
from pathlib import Path


def rect_overlap_area(a, b):
    x1 = max(a[0], b[0])
    y1 = max(a[1], b[1])
    x2 = min(a[2], b[2])
    y2 = min(a[3], b[3])
    if x2 <= x1 or y2 <= y1:
        return 0.0
    return (x2 - x1) * (y2 - y1)


def check_storyboard(sb_path: str) -> int:
    sb = json.loads(Path(sb_path).read_text())
    warnings = 0
    print(f"=== Visual QC Overlap Report: {sb.get('title', 'Untitled')} ({len(sb.get('scenes', []))} scenes) ===")

    for sc in sb.get("scenes", []):
        sid = sc.get("id", "?")
        boxes = []

        # Caption safe zone
        cpos = sc.get("captionPosition", "top")
        if cpos == "top":
            boxes.append(("caption[top]", (72, 215, 1008, 360)))
        elif cpos == "middle":
            boxes.append(("caption[middle]", (72, 910, 1008, 1090)))
        elif cpos == "bottom":
            boxes.append(("caption[bottom]", (72, 1560, 1008, 1730)))

        # Cards
        for idx, c in enumerate(sc.get("cards", [])):
            cx, cy = c.get("x", 540), c.get("y", 860)
            cw = c.get("width", 820)
            ctype = c.get("type", "doc_card")
            ch = 520 if ctype in ("mind_map", "erd_diagram", "slider_deck", "alert_stack", "world_route_map") else 320
            boxes.append((f"card:{ctype}[{idx}]", (cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2)))

        # Props
        for idx, p in enumerate(sc.get("props", [])):
            px, py = p.get("x", 540), p.get("y", 650)
            sc_val = p.get("scale", 1.0)
            ptype = p.get("type", "prop")
            pw = (320 if ptype in ("before_after_chart", "radial_gauge", "sparkline_card", "donut_metric_card") else 240) * sc_val
            ph = (200 if ptype in ("before_after_chart", "radial_gauge", "sparkline_card", "donut_metric_card") else 240) * sc_val
            boxes.append((f"prop:{ptype}[{idx}]", (px - pw / 2, py - ph / 2, px + pw / 2, py + ph / 2)))

        # Characters
        for idx, ch in enumerate(sc.get("characters", [])):
            mx, my = ch.get("x", 820), ch.get("y", 1560)
            ms = ch.get("scale", 0.85)
            boxes.append((f"mascot[{idx}]", (mx - 125 * ms, my - 135 * ms, mx + 125 * ms, my + 125 * ms)))

        scene_warns = []
        for i in range(len(boxes)):
            for j in range(i + 1, len(boxes)):
                n1, b1 = boxes[i]
                n2, b2 = boxes[j]
                area = rect_overlap_area(b1, b2)
                # Ignore intentional decorative lottie_fx overlaps or tiny edge grazing (< 4500 px^2)
                if "lottie_fx" in n1 or "lottie_fx" in n2:
                    continue
                if area > 4500:
                    scene_warns.append(f"  [WARN] {sid}: {n1} overlaps {n2} (area={int(area)} px^2)")

        if scene_warns:
            warnings += len(scene_warns)
            for w in scene_warns:
                print(w)
        else:
            print(f"  [PASS] {sid}: zero significant overlaps ({len(boxes)} elements checked)")

    # Anti-repetition & pacing checks across scenes
    scenes = sb.get("scenes", [])
    for i in range(2, len(scenes)):
        c_types = [
            ",".join(c.get("type", "") for c in scenes[k].get("cards", []))
            for k in (i - 2, i - 1, i)
        ]
        if c_types[0] and c_types[0] == c_types[1] == c_types[2]:
            warnings += 1
            print(f"  [WARN] {scenes[i].get('id', '?')}: 3 consecutive scenes share identical card layout ({c_types[0]}). Vary layout!")

        trans = [scenes[k].get("transition", "slide") for k in (i - 2, i - 1, i)]
        if trans[0] == trans[1] == trans[2]:
            warnings += 1
            print(f"  [WARN] {scenes[i].get('id', '?')}: 3 consecutive scenes use identical transition ({trans[0]}). Mix spatial_pan/overlapping/zoom_punch!")

    if not sb.get("audio", {}).get("bgm"):
        print("  [TIP] No audio.bgm configured in storyboard.json; adding background music with auto-ducking improves pacing.")

    print(f"\nQC Summary: {warnings} warning(s).")
    return warnings


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python qc_overlap.py <storyboard.json>")
        sys.exit(1)
    check_storyboard(sys.argv[1])
