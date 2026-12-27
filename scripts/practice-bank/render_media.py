#!/usr/bin/env python3
"""Render original practice images and Korean audio. Does not copy official exam files."""

from __future__ import annotations

import asyncio
import json
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

FONT = "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc"
FONT_INDEX = 1
EDGE = Path("/tmp/opencode/tts-venv/bin/edge-tts")
VOICES = {"female": "ko-KR-SunHiNeural", "male": "ko-KR-InJoonNeural"}


def font(size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(FONT, size, index=FONT_INDEX)


def new_card(tone: str = "info") -> tuple[Image.Image, ImageDraw.ImageDraw]:
    colors = {"danger": (180, 48, 42), "info": (14, 116, 144), "ok": (22, 128, 74)}
    image = Image.new("RGB", (960, 640), (248, 250, 252))
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((36, 36, 924, 604), radius=28, fill=(255, 255, 255), outline=colors.get(tone, colors["info"]), width=8)
    return image, draw


def save_png(image: Image.Image, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, "PNG")


def draw_icon(name: str, path: Path) -> None:
    image, draw = new_card("info")
    if name == "helmet":
        draw.chord((330, 150, 630, 450), 180, 360, fill=(245, 180, 35))
        draw.polygon([(250, 340), (710, 340), (670, 400), (290, 400)], fill=(245, 180, 35))
        draw.rectangle((400, 250, 560, 330), fill=(253, 224, 71))
    elif name == "gloves":
        draw.rounded_rectangle((300, 220, 430, 470), radius=40, fill=(37, 99, 168))
        draw.rounded_rectangle((530, 220, 660, 470), radius=40, fill=(37, 99, 168))
    elif name == "boots":
        draw.polygon([(360, 200), (450, 200), (470, 470), (320, 470)], fill=(92, 58, 34))
        draw.polygon([(520, 200), (610, 200), (650, 470), (500, 470)], fill=(92, 58, 34))
    elif name == "mask":
        draw.rounded_rectangle((330, 230, 630, 430), radius=80, fill=(226, 232, 240))
        draw.line((330, 300, 230, 250), fill=(71, 85, 105), width=10)
        draw.line((630, 300, 730, 250), fill=(71, 85, 105), width=10)
    elif name == "vest":
        draw.polygon([(360, 180), (600, 180), (680, 500), (280, 500)], fill=(249, 115, 22))
        draw.polygon([(430, 180), (530, 180), (500, 320), (460, 320)], fill=(248, 250, 252))
    elif name == "ear":
        draw.ellipse((300, 200, 450, 470), outline=(14, 116, 144), width=18)
        draw.ellipse((510, 200, 660, 470), outline=(14, 116, 144), width=18)
        draw.arc((360, 250, 600, 430), 200, 340, fill=(14, 116, 144), width=16)
    elif name == "glasses":
        draw.rounded_rectangle((250, 250, 450, 390), radius=20, outline=(15, 23, 42), width=14)
        draw.rounded_rectangle((510, 250, 710, 390), radius=20, outline=(15, 23, 42), width=14)
        draw.line((450, 310, 510, 310), fill=(15, 23, 42), width=12)
    elif name == "extinguisher":
        draw.rounded_rectangle((400, 180, 560, 500), radius=30, fill=(220, 38, 38))
        draw.rectangle((450, 130, 510, 190), fill=(30, 41, 59))
        draw.line((510, 150, 620, 120), fill=(30, 41, 59), width=12)
    elif name == "aid":
        draw.rounded_rectangle((320, 190, 640, 490), radius=24, fill=(255, 255, 255), outline=(220, 38, 38), width=12)
        draw.rectangle((450, 250, 510, 430), fill=(220, 38, 38))
        draw.rectangle((380, 310, 580, 370), fill=(220, 38, 38))
    elif name == "ladder":
        draw.line((390, 150, 390, 520), fill=(180, 83, 9), width=16)
        draw.line((560, 150, 560, 520), fill=(180, 83, 9), width=16)
        for y in (200, 280, 360, 440):
            draw.line((390, y, 560, y), fill=(180, 83, 9), width=12)
    elif name == "hammer":
        draw.rectangle((300, 210, 620, 290), fill=(71, 85, 105))
        draw.rectangle((430, 290, 490, 500), fill=(146, 64, 14))
    elif name == "box":
        draw.polygon([(300, 250), (480, 180), (660, 250), (480, 320)], fill=(217, 166, 92))
        draw.polygon([(300, 250), (300, 460), (480, 530), (480, 320)], fill=(180, 124, 52))
        draw.polygon([(660, 250), (660, 460), (480, 530), (480, 320)], fill=(146, 96, 40))
    elif name == "bus":
        draw.rounded_rectangle((220, 230, 740, 470), radius=24, fill=(234, 179, 8))
        for x in (280, 400, 520):
            draw.rectangle((x, 280, x + 80, 360), fill=(186, 230, 253))
        draw.ellipse((300, 450, 370, 520), fill=(30, 41, 59))
        draw.ellipse((590, 450, 660, 520), fill=(30, 41, 59))
    elif name == "train":
        draw.rounded_rectangle((180, 250, 780, 460), radius=20, fill=(37, 99, 235))
        draw.rectangle((250, 290, 390, 380), fill=(224, 242, 254))
        draw.rectangle((430, 290, 570, 380), fill=(224, 242, 254))
        draw.rectangle((610, 290, 730, 380), fill=(224, 242, 254))
    elif name == "rice":
        draw.ellipse((300, 280, 660, 500), fill=(255, 255, 255), outline=(148, 163, 184), width=8)
        draw.arc((390, 180, 450, 280), 200, 20, fill=(148, 163, 184), width=6)
        draw.arc((500, 170, 560, 280), 200, 20, fill=(148, 163, 184), width=6)
    elif name == "fish":
        draw.ellipse((280, 250, 680, 430), fill=(14, 165, 233))
        draw.polygon([(250, 340), (180, 250), (180, 430)], fill=(2, 132, 199))
        draw.ellipse((560, 310, 590, 340), fill=(15, 23, 42))
    elif name == "apple":
        draw.ellipse((340, 220, 620, 500), fill=(220, 38, 38))
        draw.polygon([(470, 220), (500, 150), (530, 220)], fill=(22, 163, 74))
    elif name == "water":
        draw.polygon([(480, 150), (620, 390), (480, 500), (340, 390)], fill=(14, 165, 233))
    elif name == "clock":
        draw.ellipse((310, 170, 650, 510), outline=(15, 23, 42), width=16)
        draw.line((480, 340, 480, 230), fill=(220, 38, 38), width=8)
        draw.line((480, 340, 580, 380), fill=(15, 23, 42), width=10)
    elif name == "phone":
        draw.rounded_rectangle((390, 150, 570, 510), radius=28, fill=(30, 41, 59))
        draw.rounded_rectangle((410, 190, 550, 450), radius=8, fill=(125, 211, 252))
    elif name == "fire":
        draw.polygon([(480, 140), (620, 470), (340, 470)], fill=(249, 115, 22))
        draw.polygon([(480, 230), (560, 470), (400, 470)], fill=(250, 204, 21))
    elif name == "exit":
        draw.rectangle((340, 180, 620, 500), outline=(22, 163, 74), width=16)
        draw.polygon([(430, 300), (560, 300), (500, 250), (500, 350)], fill=(22, 163, 74))
    elif name == "nosmoke":
        draw.ellipse((300, 180, 660, 500), outline=(220, 38, 38), width=16)
        draw.line((360, 450, 600, 230), fill=(220, 38, 38), width=16)
        draw.rectangle((400, 330, 560, 360), fill=(100, 116, 139))
    elif name == "wet":
        draw.ellipse((280, 360, 680, 470), fill=(56, 189, 248))
        draw.polygon([(480, 160), (540, 300), (420, 300)], fill=(234, 179, 8))
    else:
        draw.ellipse((340, 200, 620, 480), fill=(148, 163, 184))
    save_png(image, path)


def wrap(draw: ImageDraw.ImageDraw, text: str, size: int, width: int) -> list[str]:
    face = font(size)
    lines: list[str] = []
    for raw in text.split("\n"):
        current = ""
        for ch in raw:
            trial = current + ch
            if draw.textlength(trial, font=face) <= width and current:
                current = trial
            elif draw.textlength(ch if not current else trial, font=face) <= width:
                current = trial
            else:
                if current:
                    lines.append(current)
                current = ch
        lines.append(current)
    return lines or [""]


def draw_sign(spec: dict, path: Path) -> None:
    image, draw = new_card(spec.get("tone", "info"))
    title_font = font(64)
    body_font = font(40)
    draw.text((80, 80), spec["title"], font=title_font, fill=(15, 23, 42))
    y = 190
    for line in spec["lines"]:
        for wrapped in wrap(draw, line, 40, 760):
            draw.text((80, y), wrapped, font=body_font, fill=(51, 65, 85))
            y += 62
    save_png(image, path)


def draw_table(spec: dict, path: Path) -> None:
    image, draw = new_card("info")
    draw.text((80, 70), spec["title"], font=font(52), fill=(15, 23, 42))
    headers = spec["headers"]
    rows = spec["rows"]
    top = 180
    row_h = 78
    col_w = 380
    left = 90
    face = font(32)
    for r, row in enumerate([headers, *rows]):
        y = top + r * row_h
        for c, cell in enumerate(row):
            x = left + c * col_w
            fill = (226, 232, 240) if r == 0 else (255, 255, 255)
            draw.rectangle((x, y, x + col_w - 12, y + row_h - 10), fill=fill, outline=(148, 163, 184))
            draw.text((x + 18, y + 18), str(cell), font=face, fill=(15, 23, 42))
    save_png(image, path)


async def speak(text: str, voice: str, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    proc = await asyncio.create_subprocess_exec(
        str(EDGE),
        "--voice",
        VOICES[voice],
        "--text",
        text,
        "--write-media",
        str(path),
        stdout=asyncio.subprocess.DEVNULL,
        stderr=asyncio.subprocess.PIPE,
    )
    _, err = await proc.communicate()
    if proc.returncode != 0:
        raise RuntimeError(err.decode("utf-8", "replace")[:400] or f"edge-tts failed for {path.name}")


async def render_audio(turns: list[dict], path: Path, temp: Path, sem: asyncio.Semaphore) -> None:
    async with sem:
        path.parent.mkdir(parents=True, exist_ok=True)
        if len(turns) == 1:
            await speak(turns[0]["text"], turns[0]["voice"], path)
            return
        parts: list[Path] = []
        for index, turn in enumerate(turns):
            part = temp / f"{path.stem}-{index}.mp3"
            await speak(turn["text"], turn["voice"], part)
            parts.append(part)
        silence = temp / f"{path.stem}-gap.mp3"
        if not silence.exists():
            subprocess.run(
                ["ffmpeg", "-y", "-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono", "-t", "0.35", "-q:a", "7", str(silence)],
                check=True,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
        listing = temp / f"{path.stem}.txt"
        lines = []
        for index, part in enumerate(parts):
            if index:
                lines.append(f"file '{silence}'")
            lines.append(f"file '{part}'")
        listing.write_text("\n".join(lines) + "\n", encoding="utf-8")
        subprocess.run(
            ["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(listing), "-c", "copy", str(path)],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )


async def render_all(manifest: dict) -> dict:
    storage = Path(manifest["storage"])
    temp = Path(manifest["temp"])
    temp.mkdir(parents=True, exist_ok=True)
    result = {"files": {}}
    for icon in manifest["icons"]:
        relative = f"image/practice-{icon}.png"
        draw_icon(icon, storage / relative)
        result["files"][f"icon:{icon}"] = relative
    for sign in manifest["signs"]:
        relative = f"image/practice-sign-{sign['key']}.png"
        draw_sign(sign, storage / relative)
        result["files"][f"sign:{sign['key']}"] = relative
    for table in manifest["tables"]:
        relative = f"image/practice-table-{table['key']}.png"
        draw_table(table, storage / relative)
        result["files"][f"table:{table['key']}"] = relative
    sem = asyncio.Semaphore(6)
    jobs = []
    for audio in manifest["audios"]:
        relative = f"audio/practice-{audio['key']}.mp3"
        result["files"][f"audio:{audio['key']}"] = relative
        jobs.append(render_audio(audio["turns"], storage / relative, temp, sem))
    await asyncio.gather(*jobs)
    return result


def main() -> None:
    manifest = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    result = asyncio.run(render_all(manifest))
    Path(sys.argv[2]).write_text(json.dumps(result), encoding="utf-8")
    print(f"rendered {len(result['files'])} files")


if __name__ == "__main__":
    main()
