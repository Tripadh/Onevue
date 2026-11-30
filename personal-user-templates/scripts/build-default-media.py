#!/usr/bin/env python3
"""
Builds the default background media each template ships with.

The sources are Mixkit items under the Mixkit Stock Video Free License and the
Mixkit Stock Music Free License. Every asset below was checked in a browser
session: the video items carry `copyrightNotice: "Free"` (items Mixkit marks
"Mixkit Restricted License" are deliberately excluded), and the track URLs come
from Mixkit's own `MusicRecording` JSON-LD.

    python3 scripts/build-default-media.py            # build what is missing
    python3 scripts/build-default-media.py --force    # rebuild everything

Output
------
    public/media/defaults/<template-id>/<slug>.mp4    seamless loop, muted
    public/media/defaults/<template-id>/<slug>.jpg    poster frame
    public/media/defaults/<template-id>/<slug>.mp3    the default track

Each video is trimmed to a chosen window, cross-faded into a seamless loop and
colour-graded to its template's palette. Each track is trimmed to a clean
stretch, faded at both ends so the player's loop point is inaudible.

ffmpeg is resolved from `imageio-ffmpeg` when it is not on PATH.
"""
from __future__ import annotations

import argparse
import os
import re
import shutil
import subprocess
import sys
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_ROOT = os.path.join(ROOT, "public", "media", "defaults")

USER_AGENT = (
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36"
)

# --------------------------------------------------------------------------- #
# The manifest.
#
# `window` is the slice of the source that carries the shot. `grade` is the
# template-specific contrast treatment. `loop_fade` is the cross-fade length
# used to close the loop.
# --------------------------------------------------------------------------- #

TEMPLATES = {
    "identity-archive": {
        "video": {
            "slug": "amber-glow",
            "source_url": "https://assets.mixkit.co/kqvbvuandf7qkjj5bohp7f3upc2b",
            "page_url": (
                "https://mixkit.co/free-stock-video/abstract-orange-glow-101440/"
            ),
            "title": "Abstract Orange Glow",
            "creator": "Mixkit contributor",
            "license": "Mixkit Stock Video Free License",
            "license_url": "https://mixkit.co/license/#videoFree",
            "window": (0.0, 12.0),
            "loop_fade": 1.0,
            "grade": "eq=brightness=-0.04:saturation=1.06:contrast=1.04",
        },
        "audio": {
            "slug": "lo-fi-02",
            "source_url": "https://assets.mixkit.co/music/764/764.mp3",
            "page_url": "https://mixkit.co/free-stock-music/lo-fi-02/",
            "title": "Lo-Fi 02",
            "artist": "Lily J",
            "genre": "Chillout",
            "license": "Mixkit Stock Music Free License",
            "license_url": "https://mixkit.co/license/#musicFree",
            "window": (18.0, 84.0),
        },
    },
    "night-shift": {
        "video": {
            "slug": "rainy-traffic",
            "source_url": "https://assets.mixkit.co/videos/4331/4331-720.mp4",
            "page_url": "https://mixkit.co/free-stock-video/traffic-on-a-rainy-night-4331/",
            "title": "Traffic on a rainy night",
            "creator": "Mixkit contributor",
            "license": "Mixkit Stock Video Free License",
            "license_url": "https://mixkit.co/license/#videoFree",
            "window": (1.0, 13.0),
            "loop_fade": 0.9,
            # Rain is the noisiest shot in the set and the hardest to encode.
            # It is the most heavily scrimmed of the six, so it can afford to
            # be the most compressed.
            "crf": "34",
            # A night shot is genuinely near-black. The shadows are lifted so
            # the wet road and its reflections are visible at all.
            "grade": "eq=brightness=0.09:contrast=1.14:saturation=1.15",
        },
        "audio": {
            "slug": "feedback-dreams",
            "source_url": "https://assets.mixkit.co/music/588/588.mp3",
            "page_url": "https://mixkit.co/free-stock-music/feedback-dreams/",
            "title": "Feedback Dreams",
            "artist": "Eugenio Mininni",
            "genre": "Ambient",
            "license": "Mixkit Stock Music Free License",
            "license_url": "https://mixkit.co/license/#musicFree",
            "window": (24.0, 104.0),
        },
    },
    "open-canvas": {
        "video": {
            "slug": "cloud-tops",
            "source_url": "https://assets.mixkit.co/videos/2408/2408-720.mp4",
            "page_url": "https://mixkit.co/free-stock-video/clouds-and-blue-sky-background-2408/",
            "title": "Clouds and blue sky background",
            "creator": "Mixkit contributor",
            "license": "Mixkit Stock Video Free License",
            "license_url": "https://mixkit.co/license/#videoFree",
            "window": (2.0, 15.0),
            "loop_fade": 1.1,
            "grade": "eq=brightness=0.02:saturation=1.04:contrast=1.02",
        },
        "audio": {
            "slug": "slow-pop",
            "source_url": "https://assets.mixkit.co/music/351/351.mp3",
            "page_url": "https://mixkit.co/free-stock-music/slow-pop/",
            "title": "Slow Pop",
            "artist": "Arulo",
            "genre": "Dream Pop",
            "license": "Mixkit Stock Music Free License",
            "license_url": "https://mixkit.co/license/#musicFree",
            "window": (14.0, 82.0),
        },
    },
    "terminal": {
        "video": {
            "slug": "green-screens",
            "source_url": "https://assets.mixkit.co/videos/50749/50749-720.mp4",
            "page_url": (
                "https://mixkit.co/free-stock-video/"
                "a-laptop-and-four-screens-running-green-text-scripts-50749/"
            ),
            "title": "A laptop and four screens running green text scripts",
            "creator": "Mixkit contributor",
            "license": "Mixkit Stock Video Free License",
            "license_url": "https://mixkit.co/license/#videoFree",
            "window": (0.0, 6.5),
            "loop_fade": 0.8,
            # Pulls the room's blue cast down to a muted green/black palette and
            # crushes the blacks, so the code reads as phosphor rather than as
            # a busy screen.
            "grade": (
                "eq=brightness=-0.10:contrast=1.05:saturation=0.5,"
                "colorbalance=rs=.10:gs=.04:bs=-.22,"
                "curves=all='0/0 0.45/0.36 1/1'"
            ),
        },
        "audio": {
            "slug": "deep-techno-ambience",
            "source_url": "https://assets.mixkit.co/music/134/134.mp3",
            "page_url": "https://mixkit.co/free-stock-music/deep-techno-ambience/",
            "title": "Deep Techno Ambience",
            "artist": "Alejandro Magaña (A. M.)",
            "genre": "Techno",
            "license": "Mixkit Stock Music Free License",
            "license_url": "https://mixkit.co/license/#musicFree",
            "window": (20.0, 96.0),
        },
    },
    "scrapbook": {
        "video": {
            "slug": "sunset-palms",
            "source_url": "https://assets.mixkit.co/videos/2168/2168-720.mp4",
            "page_url": "https://mixkit.co/free-stock-video/bright-orange-sunset-on-beach-2168/",
            "title": "Bright orange sunset on beach",
            "creator": "Mixkit contributor",
            "license": "Mixkit Stock Video Free License",
            "license_url": "https://mixkit.co/license/#videoFree",
            "window": (0.5, 12.0),
            "loop_fade": 1.0,
            # A warm grade, so the sunset reads like an old print rather than
            # a photograph from this morning.
            "grade": "eq=brightness=-0.02:saturation=1.04:contrast=1.04,colorbalance=rs=.04",
        },
        "audio": {
            "slug": "long-gone",
            "source_url": "https://assets.mixkit.co/music/1186/1186.mp3",
            "page_url": "https://mixkit.co/free-stock-music/long-gone/",
            "title": "Long Gone",
            "artist": "Michael Ramir C.",
            "genre": "Indie Folk",
            "license": "Mixkit Stock Music Free License",
            "license_url": "https://mixkit.co/license/#musicFree",
            "window": (22.0, 94.0),
        },
    },
    "brutalist": {
        "video": {
            "slug": "concrete-plain",
            "source_url": "https://assets.mixkit.co/videos/52022/52022-720.mp4",
            "page_url": (
                "https://mixkit.co/free-stock-video/"
                "a-vast-concrete-road-with-vehicles-moving-through-its-lanes-52022/"
            ),
            "title": "A vast concrete road with vehicles moving through its lanes",
            "creator": "Mixkit contributor",
            "license": "Mixkit Stock Video Free License",
            "license_url": "https://mixkit.co/license/#videoFree",
            "window": (0.0, 8.0),
            "loop_fade": 0.8,
            # Brutalist is monochrome. The road's beige is drained to grey so it
            # sits behind black type rather than fighting it.
            "grade": "eq=saturation=0.16:contrast=1.10:brightness=0.01,colorbalance=bs=.05",
        },
        "audio": {
            "slug": "new-bass-01",
            "source_url": "https://assets.mixkit.co/music/720/720.mp3",
            "page_url": "https://mixkit.co/free-stock-music/new-bass-01/",
            "title": "New Bass 01",
            "artist": "Lily J",
            "genre": "Underscore",
            "license": "Mixkit Stock Music Free License",
            "license_url": "https://mixkit.co/license/#musicFree",
            "window": (8.0, 74.0),
        },
    },
}

WIDTH = 1280
HEIGHT = 720
FPS = 30
VIDEO_CRF = "30"
AUDIO_BITRATE = "80k"


# --------------------------------------------------------------------------- #
# Helpers
# --------------------------------------------------------------------------- #


def ffmpeg_path() -> str:
    """Find ffmpeg: on PATH, or bundled with imageio-ffmpeg."""
    found = shutil.which("ffmpeg")
    if found:
        return found
    try:
        import imageio_ffmpeg

        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception as exc:  # pragma: no cover - environment dependent
        raise SystemExit(
            "ffmpeg is required. Install it, or `pip install imageio-ffmpeg`."
        ) from exc


def run(args: list[str]) -> None:
    result = subprocess.run(args, capture_output=True, text=True)
    if result.returncode != 0:
        raise RuntimeError(
            f"{os.path.basename(args[0])} failed:\n{result.stderr[-2500:]}"
        )


def download(url: str, dest: str) -> None:
    if os.path.exists(dest) and os.path.getsize(dest) > 0:
        return
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=180) as response:
        data = response.read()
    if len(data) < 1024:
        raise RuntimeError(f"suspiciously small download from {url}: {len(data)} bytes")
    with open(dest, "wb") as handle:
        handle.write(data)


def probe_duration(path: str, ffmpeg: str) -> float:
    """Duration in seconds. ffprobe is not always installed, so ffmpeg's own
    banner is parsed instead."""
    result = subprocess.run(
        [ffmpeg, "-hide_banner", "-i", path],
        capture_output=True,
        text=True,
    )
    match = re.search(r"Duration: (\d+):(\d+):([\d.]+)", result.stderr)
    if not match:
        return 0.0
    hours, minutes, seconds = match.groups()
    return int(hours) * 3600 + int(minutes) * 60 + float(seconds)


# --------------------------------------------------------------------------- #
# Video
# --------------------------------------------------------------------------- #


def build_video(ffmpeg: str, spec: dict, out_dir: str) -> dict:
    """Trim, cross-fade into a loop, grade and encode one clip."""
    slug = spec["slug"]
    source = os.path.join(out_dir, f".source-{slug}.mp4")
    target = os.path.join(out_dir, f"{slug}.mp4")
    poster = os.path.join(out_dir, f"{slug}.jpg")

    download(spec["source_url"], source)
    total = probe_duration(source, ffmpeg)
    start, end = spec["window"]
    length = min(end - start, max(0.0, total - start))
    if length <= 0:
        raise RuntimeError(f"{slug}: source is shorter than the requested window")
    fade = min(spec["loop_fade"], length / 3.0)

    # The loop is built as: a cross-fade from the clip's tail into its head,
    # followed by the clip's middle. The output therefore starts one frame
    # after the frame it ends on, and the player's loop point is invisible.
    graph = (
        f"[0:v]fps={FPS},scale={WIDTH}:{HEIGHT}:force_original_aspect_ratio=increase,"
        f"crop={WIDTH}:{HEIGHT},trim=0:{length:.3f},setpts=PTS-STARTPTS[full];"
        f"[full]split=3[head][body][tail];"
        f"[head]trim=0:{fade:.3f},setpts=PTS-STARTPTS[h];"
        f"[body]trim={fade:.3f}:{length - fade:.3f},setpts=PTS-STARTPTS[b];"
        f"[tail]trim={length - fade:.3f}:{length:.3f},setpts=PTS-STARTPTS[t];"
        f"[t][h]xfade=transition=fade:duration={fade:.3f}:offset=0[xf];"
        f"[xf][b]concat=n=2:v=1:a=0[loop];"
        f"[loop]{spec['grade']},format=yuv420p[v]"
    )

    run([
        ffmpeg, "-y", "-v", "error",
        "-ss", f"{start:.3f}", "-t", f"{length:.3f}", "-i", source,
        "-filter_complex", graph,
        "-map", "[v]",
        "-an",
        "-c:v", "libx264", "-preset", "slow",
        "-crf", spec.get("crf", VIDEO_CRF),
        "-profile:v", "high", "-level", "4.0",
        "-pix_fmt", "yuv420p", "-g", str(FPS * 2),
        "-movflags", "+faststart",
        target,
    ])

    # The poster is the frame the loop starts on, so the still and the first
    # painted frame are the same image.
    run([
        ffmpeg, "-y", "-v", "error",
        "-i", target, "-frames:v", "1",
        "-vf", "scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720",
        "-q:v", "5", poster,
    ])

    os.remove(source)
    return {
        "path": target,
        "poster": poster,
        "bytes": os.path.getsize(target),
        "duration": probe_duration(target, ffmpeg),
    }


# --------------------------------------------------------------------------- #
# Audio
# --------------------------------------------------------------------------- #


def build_audio(ffmpeg: str, spec: dict, out_dir: str) -> dict:
    slug = spec["slug"]
    source = os.path.join(out_dir, f".source-{slug}.mp3")
    target = os.path.join(out_dir, f"{slug}.mp3")

    download(spec["source_url"], source)
    total = probe_duration(source, ffmpeg)
    start, end = spec["window"]
    end = min(end, total)
    length = max(0.0, end - start)
    if length < 10:
        raise RuntimeError(f"{slug}: source is shorter than the requested window")
    fade = min(2.5, length / 6.0)

    run([
        ffmpeg, "-y", "-v", "error",
        "-ss", f"{start:.3f}", "-t", f"{length:.3f}", "-i", source,
        "-af", f"afade=t=in:st=0:d={fade:.2f},"
              f"afade=t=out:st={length - fade:.2f}:d={fade:.2f},"
              f"loudnorm=I=-18:TP=-2:LRA=11",
        "-ac", "1", "-ar", "44100",
        "-c:a", "libmp3lame", "-b:a", AUDIO_BITRATE,
        target,
    ])

    os.remove(source)
    return {
        "path": target,
        "bytes": os.path.getsize(target),
        "duration": probe_duration(target, ffmpeg),
    }


# --------------------------------------------------------------------------- #
# Attribution
# --------------------------------------------------------------------------- #


def write_attribution(records: list[dict]) -> None:
    lines = [
        "# Default media — sources and licences",
        "",
        "Every asset the templates ship with is bundled locally under",
        "`public/media/defaults/`. Nothing is hotlinked.",
        "",
        "All of them come from [Mixkit](https://mixkit.co) (an Envato property) and are",
        "used under Mixkit's free licences: the **Stock Video Free License** for the",
        "background clips and the **Stock Music Free License** for the tracks. Both",
        "permit personal and commercial use without attribution; the credits below",
        "are kept because the licences ask that the source be recorded, and because a",
        "template that a stranger will look at should be able to say where its media",
        "came from.",
        "",
        "Items Mixkit marks *Restricted License* were excluded deliberately.",
        "",
        "| Template | Asset | Creator | Source | Licence |",
        "|---|---|---|---|---|",
    ]
    for record in records:
        lines.append(
            f"| {record['template']} | {record['title']} | {record['creator']} "
            f"| [{record['page_url']}]({record['page_url']}) | {record['license']} "
            f"([terms]({record['license_url']})) |"
        )
    lines += [
        "",
        "## Rebuilding",
        "",
        "```bash",
        "python3 scripts/build-default-media.py --force",
        "```",
        "",
        "The script downloads the sources from Mixkit's asset CDN, trims each one to",
        "the window that carries the shot, cross-fades the clips into seamless loops,",
        "grades them to each template's palette and re-encodes the tracks with a fade",
        "at both ends.",
        "",
    ]
    os.makedirs(OUT_ROOT, exist_ok=True)
    with open(os.path.join(OUT_ROOT, "ATTRIBUTION.md"), "w", encoding="utf-8") as handle:
        handle.write("\n".join(lines))


# --------------------------------------------------------------------------- #


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--force", action="store_true", help="rebuild assets that already exist"
    )
    parser.add_argument(
        "--only", action="append", default=[], help="build only these template ids"
    )
    args = parser.parse_args()

    ffmpeg = ffmpeg_path()
    records: list[dict] = []
    for template_id, config in TEMPLATES.items():
        if args.only and template_id not in args.only:
            continue
        out_dir = os.path.join(OUT_ROOT, template_id)
        os.makedirs(out_dir, exist_ok=True)

        video_spec = config["video"]
        video_target = os.path.join(out_dir, f"{video_spec['slug']}.mp4")
        if args.force or not os.path.exists(video_target):
            print(f"  video  {template_id}/{video_spec['slug']}", flush=True)
            result = build_video(ffmpeg, video_spec, out_dir)
            print(
                f"         {result['bytes'] / 1024:.0f} KB · "
                f"{result['duration']:.1f}s loop",
                flush=True,
            )
        else:
            print(f"  video  {template_id}/{video_spec['slug']} (cached)", flush=True)

        audio_spec = config["audio"]
        audio_target = os.path.join(out_dir, f"{audio_spec['slug']}.mp3")
        if args.force or not os.path.exists(audio_target):
            print(f"  audio  {template_id}/{audio_spec['slug']}", flush=True)
            result = build_audio(ffmpeg, audio_spec, out_dir)
            print(
                f"         {result['bytes'] / 1024:.0f} KB · "
                f"{result['duration']:.1f}s track",
                flush=True,
            )
        else:
            print(f"  audio  {template_id}/{audio_spec['slug']} (cached)", flush=True)

        records.append({
            "template": template_id,
            "title": video_spec["title"],
            "creator": video_spec["creator"],
            "page_url": video_spec["page_url"],
            "license": video_spec["license"],
            "license_url": video_spec["license_url"],
        })
        records.append({
            "template": template_id,
            "title": audio_spec["title"],
            "creator": audio_spec["artist"],
            "page_url": audio_spec["page_url"],
            "license": audio_spec["license"],
            "license_url": audio_spec["license_url"],
        })

    all_records: list[dict] = []
    for template_id, config in TEMPLATES.items():
        video_spec = config["video"]
        audio_spec = config["audio"]
        all_records.append({
            "template": template_id,
            "title": video_spec["title"],
            "creator": video_spec["creator"],
            "page_url": video_spec["page_url"],
            "license": video_spec["license"],
            "license_url": video_spec["license_url"],
        })
        all_records.append({
            "template": template_id,
            "title": audio_spec["title"],
            "creator": audio_spec["artist"],
            "page_url": audio_spec["page_url"],
            "license": audio_spec["license"],
            "license_url": audio_spec["license_url"],
        })

    write_attribution(all_records)
    print("done")
    return 0


if __name__ == "__main__":
    sys.exit(main())
