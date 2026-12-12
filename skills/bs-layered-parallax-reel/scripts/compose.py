#!/usr/bin/env python3
"""
Step 2: User-Guided 2.5D Depth Parallax Assembly Engine.

Reads layers/composition-plan.json (produced in Step 1 and optionally edited by the user)
and renders an 8s, 12s, or 15s 1080p 2.5D parallax MP4 using exact 3D camera projection,
perspective-compensated overscan, inter-layer atmospheric particles, optional 3D glass-stack
layer reveal, and optional stereo audio mixing.
"""
import argparse
import json
import math
import os
import subprocess
import sys
import time
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

VALID_DURATIONS = (8, 12, 15)
DEPTH_MULTIPLIERS = {
    "subtle": 0.65,
    "cinematic": 1.0,
    "dramatic": 1.35,
}


# ---------- Math, Easing & 3D Camera Projection ----------

def clamp(x, lo=0.0, hi=1.0):
    return lo if x < lo else (hi if x > hi else x)

def smoothstep(t):
    t = clamp(t)
    return t * t * (3.0 - 2.0 * t)

def ease_in_out_cubic(t):
    t = clamp(t)
    return 4.0 * t * t * t if t < 0.5 else 1.0 - pow(-2.0 * t + 2.0, 3) / 2.0

def ease_out_expo(t):
    t = clamp(t)
    return 1.0 if t >= 1.0 else 1.0 - pow(2.0, -10.0 * t)

def spring_progress(t_sec, stiffness=180.0, damping=16.5):
    if t_sec <= 0.0:
        return 0.0
    wn = math.sqrt(stiffness)
    zeta = damping / (2.0 * wn)
    if zeta < 1.0:
        wd = wn * math.sqrt(1.0 - zeta * zeta)
        env = math.exp(-zeta * wn * t_sec)
        val = 1.0 - env * (
            math.cos(wd * t_sec) + (zeta / math.sqrt(1.0 - zeta * zeta)) * math.sin(wd * t_sec)
        )
    else:
        env = math.exp(-wn * t_sec)
        val = 1.0 - env * (1.0 + wn * t_sec)
    return 1.0 if t_sec > 2.4 else val

def seg_t(t, t0, t1):
    if t1 <= t0:
        return 1.0 if t >= t1 else 0.0
    return clamp((t - t0) / (t1 - t0))

def rot_x(deg):
    a = math.radians(deg)
    c, s = math.cos(a), math.sin(a)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]], dtype=np.float64)

def rot_y(deg):
    a = math.radians(deg)
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]], dtype=np.float64)

def rot_z(deg):
    a = math.radians(deg)
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]], dtype=np.float64)

def find_perspective_coeffs(src_pts, dst_pts):
    matrix, rhs = [], []
    for (X, Y), (x, y) in zip(src_pts, dst_pts):
        matrix.append([x, y, 1, 0, 0, 0, -X * x, -X * y])
        matrix.append([0, 0, 0, x, y, 1, -Y * x, -Y * y])
        rhs.append(X)
        rhs.append(Y)
    return tuple(np.linalg.solve(np.array(matrix, dtype=np.float64), np.array(rhs, dtype=np.float64)).tolist())

def project_plane_corners(
    out_w, out_h,
    tx=0.0, ty=0.0, tz=0.0,
    rx=0.0, ry=0.0, rz=0.0,
    scale=1.0,
    cam_yaw=0.0, cam_pitch=0.0, cam_roll=0.0,
    cam_x=0.0, cam_y=0.0, cam_zoom=1.0,
    focal=2.8,
):
    aspect = out_h / float(out_w)
    hw = 0.5 * scale
    hh = 0.5 * aspect * scale
    local = np.array([
        [-hw, -hh, 0.0],
        [ hw, -hh, 0.0],
        [ hw,  hh, 0.0],
        [-hw,  hh, 0.0],
    ], dtype=np.float64)
    R_loc = rot_z(rz) @ rot_y(ry) @ rot_x(rx)
    world = (local @ R_loc.T) + np.array([tx, ty, tz], dtype=np.float64)

    R_cam = rot_z(cam_roll) @ rot_x(cam_pitch) @ rot_y(cam_yaw)
    cam_pts = world @ R_cam.T
    cam_pts[:, 0] -= cam_x
    cam_pts[:, 1] -= cam_y

    depth = np.maximum(focal - cam_pts[:, 2], 0.15)
    f_eff = focal * cam_zoom
    sx = (cam_pts[:, 0] * f_eff / depth) * out_w + (out_w * 0.5)
    sy = (cam_pts[:, 1] * f_eff / depth) * out_w + (out_h * 0.5)
    return [(float(sx[i]), float(sy[i])) for i in range(4)]


# ---------- Visual Helpers ----------

def load_font(size, mono=False):
    candidates = (
        ["/System/Library/Fonts/SFNSMono.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"]
        if mono
        else ["/System/Library/Fonts/SFNS.ttf", "/System/Library/Fonts/HelveticaNeue.ttc", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"]
    )
    for fp in candidates:
        if os.path.exists(fp):
            try:
                return ImageFont.truetype(fp, size)
            except Exception:
                pass
    return ImageFont.load_default()

def make_studio_backdrop(w, h, top_rgb=(24, 28, 38), bot_rgb=(9, 11, 16), seed=42):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    nx = (xx / w - 0.5) * 2.0
    ny = (yy / h - 0.45) * 2.0
    rad = np.clip(np.sqrt(nx * nx * 0.85 + ny * ny * 0.75), 0.0, 1.35) / 1.35
    t = rad ** 1.35
    r = top_rgb[0] * (1 - t) + bot_rgb[0] * t
    g = top_rgb[1] * (1 - t) + bot_rgb[1] * t
    b = top_rgb[2] * (1 - t) + bot_rgb[2] * t
    rng = np.random.default_rng(seed)
    grain = rng.normal(0, 1.2, (h, w, 1)).astype(np.float32)
    rgb = np.clip(np.stack([r, g, b], axis=-1) + grain, 0, 255).astype(np.uint8)
    alpha = np.full((h, w, 1), 255, dtype=np.uint8)
    return Image.fromarray(np.concatenate([rgb, alpha], axis=-1), "RGBA")

def prebuild_glass_card(img_rgba):
    iw, ih = img_rgba.size
    card = Image.new("RGBA", (iw, ih), (255, 255, 255, 16))
    cd = ImageDraw.Draw(card)
    bw = max(2, int(min(iw, ih) * 0.004))
    cd.rectangle([bw // 2, bw // 2, iw - bw // 2 - 1, ih - bw // 2 - 1],
                 outline=(255, 255, 255, 130), width=bw)
    cl = int(min(iw, ih) * 0.045)
    for (x0, y0, dx, dy) in [
        (bw, bw, 1, 1), (iw - bw - 1, bw, -1, 1),
        (bw, ih - bw - 1, 1, -1), (iw - bw - 1, ih - bw - 1, -1, -1),
    ]:
        cd.line([(x0, y0), (x0 + dx * cl, y0)], fill=(255, 255, 255, 225), width=bw + 1)
        cd.line([(x0, y0), (x0, y0 + dy * cl)], fill=(255, 255, 255, 225), width=bw + 1)
    return Image.alpha_composite(card, img_rgba)

def prebuild_shadow(img_rgba, blur_radius=18, strength=0.38):
    alpha = img_rgba.getchannel("A")
    sh = alpha.point(lambda p: int(p * strength)).filter(ImageFilter.GaussianBlur(radius=blur_radius))
    out = Image.new("RGBA", img_rgba.size, (5, 7, 12, 255))
    out.putalpha(sh)
    return out

def composite_3d(
    canvas, img_rgba, dst_pts, opacity=1.0,
    glass_img=None, glass_mix=0.0,
    shadow_img=None, shadow_alpha=0.0, shadow_shift=(22, 26),
):
    if opacity <= 0.005:
        return canvas
    out_w, out_h = canvas.size
    iw, ih = img_rgba.size
    src_pts = [(0.0, 0.0), (float(iw), 0.0), (float(iw), float(ih)), (0.0, float(ih))]

    if shadow_img is not None and shadow_alpha > 0.01:
        sh_pts = [(x + shadow_shift[0] * shadow_alpha, y + shadow_shift[1] * shadow_alpha) for (x, y) in dst_pts]
        sh_coeffs = find_perspective_coeffs(src_pts, sh_pts)
        sh_w = shadow_img.transform((out_w, out_h), Image.Transform.PERSPECTIVE, sh_coeffs, resample=Image.Resampling.BILINEAR)
        eff = shadow_alpha * opacity
        if eff < 0.99:
            arr = np.array(sh_w, dtype=np.uint8)
            arr[:, :, 3] = (arr[:, :, 3].astype(np.float32) * eff).astype(np.uint8)
            sh_w = Image.fromarray(arr, "RGBA")
        canvas = Image.alpha_composite(canvas, sh_w)

    src = img_rgba
    if glass_img is not None and glass_mix > 0.01:
        src = glass_img if glass_mix >= 0.99 else Image.blend(img_rgba, glass_img, glass_mix)

    coeffs = find_perspective_coeffs(src_pts, dst_pts)
    warped = src.transform((out_w, out_h), Image.Transform.PERSPECTIVE, coeffs, resample=Image.Resampling.BICUBIC)
    if opacity < 0.995:
        arr = np.array(warped, dtype=np.uint8)
        arr[:, :, 3] = (arr[:, :, 3].astype(np.float32) * opacity).astype(np.uint8)
        warped = Image.fromarray(arr, "RGBA")
    return Image.alpha_composite(canvas, warped)

def draw_layer_tag(canvas, text, anchor_xy, alpha=1.0):
    if alpha <= 0.01:
        return canvas
    ov = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    font = load_font(22, mono=True)
    bbox = d.textbbox((0, 0), text, font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    px, py = 14, 9
    pw, ph = tw + px * 2, th + py * 2
    ax, ay = int(anchor_xy[0]), int(anchor_xy[1])
    bx0 = min(canvas.size[0] - pw - 18, ax + 28)
    by0 = max(18, min(canvas.size[1] - ph - 18, ay - ph // 2))
    d.line([(ax, ay), (bx0, by0 + ph // 2)], fill=(255, 255, 255, int(190 * alpha)), width=2)
    d.ellipse([ax - 4, ay - 4, ax + 4, ay + 4], fill=(255, 255, 255, int(235 * alpha)))
    d.rounded_rectangle(
        [bx0, by0, bx0 + pw, by0 + ph], radius=9,
        fill=(14, 17, 24, int(225 * alpha)),
        outline=(255, 255, 255, int(105 * alpha)), width=2,
    )
    d.text((bx0 + px, by0 + py - bbox[1]), text, font=font, fill=(246, 248, 252, int(255 * alpha)))
    return Image.alpha_composite(canvas, ov)

def draw_hud_pill(canvas, text, cx, cy, alpha=1.0, dot_rgb=(251, 191, 36)):
    if alpha <= 0.01 or not text:
        return canvas
    ov = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    font = load_font(25, mono=False)
    bbox = d.textbbox((0, 0), text, font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    px, py, dot_gap = 24, 13, 20
    pw, ph = tw + px * 2 + dot_gap, th + py * 2
    x0, y0 = int(cx - pw / 2), int(cy - ph / 2)
    d.rounded_rectangle(
        [x0, y0, x0 + pw, y0 + ph], radius=ph // 2,
        fill=(14, 17, 24, int(205 * alpha)),
        outline=(255, 255, 255, int(75 * alpha)), width=2,
    )
    r = 5
    dx, dy = x0 + px + r, y0 + ph // 2
    d.ellipse([dx - r, dy - r, dx + r, dy + r], fill=(*dot_rgb, int(255 * alpha)))
    d.text((x0 + px + dot_gap, y0 + py - bbox[1]), text, font=font, fill=(246, 248, 252, int(255 * alpha)))
    return Image.alpha_composite(canvas, ov)


# ---------- Atmospheric Inter-Layer Particles ----------

def build_particle_field(kind, w, h, seed=2026):
    if kind == "none":
        return []
    rng = np.random.default_rng(seed)
    items = []
    if kind == "sakura":
        for _ in range(22):
            items.append(("mote", 0, rng.uniform(0, w), rng.uniform(0.1 * h, 0.95 * h), rng.uniform(18, 45), rng.uniform(-14, 16), rng.uniform(3.5, 8.5), rng.uniform(0, 6.28), (255, 228, 178)))
        for _ in range(22):
            items.append(("petal", 1, rng.uniform(-80, w), rng.uniform(-80, h), rng.uniform(45, 105), rng.uniform(34, 80), rng.uniform(6.5, 13.0), rng.uniform(0, 6.28), (255, 192, 212)))
    elif kind == "embers":
        for _ in range(26):
            items.append(("mote", 0, rng.uniform(0, w), rng.uniform(0, h), rng.uniform(-25, 35), rng.uniform(-95, -40), rng.uniform(3.0, 7.5), rng.uniform(0, 6.28), (255, 148, 48)))
        for _ in range(24):
            col = (255, 210, 90) if rng.random() > 0.4 else (255, 92, 62)
            items.append(("spark", 1, rng.uniform(0, w), rng.uniform(0, h), rng.uniform(-45, 65), rng.uniform(-140, -65), rng.uniform(4.0, 9.5), rng.uniform(0, 6.28), col))
    elif kind == "rain-sparks":
        for _ in range(36):
            col = (120, 232, 255) if rng.random() > 0.45 else (255, 128, 212)
            items.append(("rain", 0, rng.uniform(0, w), rng.uniform(0, h), rng.uniform(-70, -45), rng.uniform(420, 640), rng.uniform(16.0, 34.0), rng.uniform(0, 6.28), col))
        for _ in range(34):
            col = (170, 245, 255) if rng.random() > 0.35 else (255, 170, 228)
            items.append(("rain", 1, rng.uniform(0, w), rng.uniform(0, h), rng.uniform(-110, -75), rng.uniform(640, 920), rng.uniform(24.0, 48.0), rng.uniform(0, 6.28), col))
    else:  # dust
        for _ in range(26):
            items.append(("mote", 0, rng.uniform(0, w), rng.uniform(0, h), rng.uniform(14, 38), rng.uniform(-16, 14), rng.uniform(3.0, 7.5), rng.uniform(0, 6.28), (255, 238, 198)))
        for _ in range(20):
            items.append(("mote", 1, rng.uniform(0, w), rng.uniform(0, h), rng.uniform(28, 62), rng.uniform(-22, 18), rng.uniform(4.5, 9.5), rng.uniform(0, 6.28), (255, 244, 214)))
    return items

def draw_particles(canvas, field, slot, t_sec, cam_x, cam_y, alpha_mult):
    if not field or alpha_mult <= 0.01:
        return canvas
    w, h = canvas.size
    ov = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    par = 420.0 if slot == 0 else 780.0
    drawn = False
    for (ptype, sl, x0, y0, vx, vy, size, ph, col) in field:
        if sl != slot:
            continue
        drawn = True
        px = (x0 + vx * t_sec + (16.0 * math.sin(t_sec * 1.4 + ph) if ptype != "rain" else 0.0) - cam_x * par) % (w + 140) - 70
        py = (y0 + vy * t_sec + (11.0 * math.cos(t_sec * 1.1 + ph) if ptype != "rain" else 0.0) - cam_y * par) % (h + 140) - 70
        twinkle = 0.55 + 0.45 * math.sin(t_sec * 2.9 + ph)
        a = int(185 * twinkle * alpha_mult)
        if ptype == "petal":
            ang = t_sec * 1.4 + ph
            rx = size * (0.62 + 0.38 * abs(math.cos(ang)))
            ry = size * 0.52
            d.ellipse([px - rx, py - ry, px + rx, py + ry], fill=(*col, a))
        elif ptype == "rain":
            dx = -size * 0.16
            dy = size
            d.line([(px, py), (px + dx, py + dy)], fill=(*col, int(a * 0.65)), width=2 if slot == 1 else 1)
        elif ptype == "spark":
            d.ellipse([px - size * 0.65, py - size * 0.65, px + size * 0.65, py + size * 0.65], fill=(*col, a))
        else:
            d.ellipse([px - size, py - size, px + size, py + size], fill=(*col, int(a * 0.70)))
    if not drawn:
        return canvas
    if slot == 0:
        ov = ov.filter(ImageFilter.GaussianBlur(radius=1.4))
    return Image.alpha_composite(canvas, ov)


# ---------- Video Writer & QA Storyboard ----------

class VideoWriter:
    def __init__(self, out_path, width, height, fps=60):
        os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
        cmd = [
            "ffmpeg", "-y",
            "-f", "rawvideo", "-vcodec", "rawvideo", "-pix_fmt", "rgb24",
            "-s", f"{width}x{height}", "-r", str(fps), "-i", "-",
            "-c:v", "libx264", "-preset", "medium", "-crf", "17",
            "-pix_fmt", "yuv420p", "-movflags", "+faststart",
            out_path,
        ]
        self.proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)

    def write(self, pil_img):
        if pil_img.mode != "RGB":
            pil_img = pil_img.convert("RGB")
        self.proc.stdin.write(pil_img.tobytes())

    def close(self):
        self.proc.stdin.close()
        err = self.proc.stderr.read().decode("utf-8", errors="ignore")
        if self.proc.wait() != 0:
            raise RuntimeError(f"FFmpeg encode failed: {err[-600:]}")

def mux_audio(video_silent, out_mp4, audio_path, duration, volume=0.85):
    fade_out_start = max(0.0, duration - 1.4)
    fc = (
        f"[1:a]aloop=loop=-1:size=2e+09,aformat=sample_rates=48000:channel_layouts=stereo,"
        f"atrim=0:{duration:.3f},volume={volume:.3f},"
        f"afade=t=in:st=0:d=0.45,afade=t=out:st={fade_out_start:.3f}:d=1.4,"
        f"alimiter=limit=0.92[aout]"
    )
    cmd = [
        "ffmpeg", "-y", "-i", video_silent, "-i", audio_path,
        "-filter_complex", fc,
        "-map", "0:v:0", "-map", "[aout]",
        "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
        "-shortest", "-movflags", "+faststart", out_mp4,
    ]
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        raise RuntimeError(f"FFmpeg audio mux failed: {res.stderr[-600:]}")

def write_qa_storyboard(mp4_path, qa_path, duration):
    os.makedirs(os.path.dirname(os.path.abspath(qa_path)), exist_ok=True)
    times = [round(duration * (i + 0.4) / 8.0, 2) for i in range(8)]
    thumbs = []
    for idx, ts in enumerate(times):
        tmp = f"{qa_path}.tmp_{idx}.png"
        subprocess.run(
            ["ffmpeg", "-y", "-ss", f"{ts:.2f}", "-i", mp4_path, "-frames:v", "1", "-q:v", "2", tmp],
            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True,
        )
        im = Image.open(tmp).convert("RGB")
        tw = 340
        th = int(tw * im.height / im.width)
        thumbs.append((f"t={ts:.1f}s", im.resize((tw, th), Image.Resampling.LANCZOS)))
        os.remove(tmp)
    tw, th = thumbs[0][1].size
    pad, hdr = 14, 30
    grid = Image.new("RGB", (4 * (tw + pad) + pad, 2 * (th + hdr + pad) + pad), (18, 20, 25))
    draw = ImageDraw.Draw(grid)
    font = load_font(17, mono=True)
    for idx, (lbl, im) in enumerate(thumbs):
        r, c = divmod(idx, 4)
        x = pad + c * (tw + pad)
        y = pad + r * (th + hdr + pad)
        grid.paste(im, (x, y + hdr))
        draw.text((x + 6, y + 5), lbl, fill=(240, 244, 248), font=font)
    grid.save(qa_path)


# ---------- Camera Motion Presets ----------

def camera_at(preset, t, duration, intro_end):
    """Returns (motion_env, cam_yaw, cam_pitch, cam_roll, cam_x, cam_y, cam_zoom)."""
    u = max(0.0, t - intro_end)
    active_dur = max(1.0, duration - intro_end)
    p = clamp(u / active_dur)
    env = smoothstep(seg_t(t, intro_end, intro_end + 1.15))

    if preset == "push-pan":
        # Continuous widescreen lateral glide + smooth cinema push-in
        pan = math.sin(p * math.pi - math.pi * 0.5)  # -1 -> +1 smoothly
        dolly = 1.00 + 0.105 * smoothstep(p)
        return env, pan * 3.4 * env, math.sin(p * math.pi) * 1.1 * env, 0.0, pan * 0.036 * env, -0.008 * math.sin(p * math.pi) * env, dolly

    if preset == "dramatic-tilt":
        # Energetic comic-book spring lunge + bold perspective yaw/roll
        lunge = spring_progress(u, stiffness=95.0, damping=13.5)
        sway = math.sin(u * 0.85)
        dolly = 1.00 + 0.09 * lunge + 0.035 * smoothstep(p)
        yaw = (-4.2 * lunge + 2.4 * sway) * env
        pitch = (2.2 * math.sin(p * math.pi)) * env
        roll = (-1.4 * math.sin(p * math.pi * 1.2)) * env
        cx = (-0.024 * lunge + 0.018 * sway) * env
        cy = (-0.012 * math.sin(p * math.pi)) * env
        return env, yaw, pitch, roll, cx, cy, dolly

    # Default: dolly-orbit (also used after explode-to-parallax intro finishes)
    freq = 0.78 if duration <= 8 else (0.62 if duration <= 12 else 0.52)
    dolly = 1.00 + 0.115 * smoothstep(p)
    yaw = math.sin(u * freq) * 3.6 * env
    pitch = math.sin(u * freq * 0.75 + 0.5) * 1.5 * env
    cx = math.sin(u * freq) * 0.034 * env
    cy = math.sin(u * freq * 1.45) * 0.010 * env
    return env, yaw, pitch, 0.0, cx, cy, dolly


# ---------- Main Render Loop ----------

def main():
    ap = argparse.ArgumentParser(description="Step 2: Render a 2.5D Parallax Reel from decomposed layers.")
    ap.add_argument("--plan", required=True, help="Path to layers/composition-plan.json")
    ap.add_argument("--out", required=True, help="Output MP4 path")
    ap.add_argument("--duration", type=int, choices=VALID_DURATIONS, default=None, help="Duration: 8, 12, or 15 seconds")
    ap.add_argument("--preset", choices=["dolly-orbit", "push-pan", "dramatic-tilt", "explode-to-parallax"], default=None)
    ap.add_argument("--depth-strength", choices=list(DEPTH_MULTIPLIERS.keys()), default=None)
    ap.add_argument("--particles", choices=["sakura", "embers", "rain-sparks", "dust", "none"], default=None)
    ap.add_argument("--fps", type=int, choices=[30, 60], default=None)
    ap.add_argument("--audio", default=None, help="Optional audio track path")
    ap.add_argument("--audio-volume", type=float, default=None)
    ap.add_argument("--intro-reveal", action="store_true", help="Enable 3D glass-stack layer split reveal intro")
    ap.add_argument("--hud-label", default=None, help="Optional subtle pill label at outro")
    ap.add_argument("--no-hud", action="store_true", help="Disable all overlay HUD labels")
    ap.add_argument("--disable-layer", type=int, action="append", default=[], help="Layer index to disable")
    ap.add_argument("--order", default=None, help="Comma-separated custom layer indices back-to-front (e.g. 0,1,2,3)")
    ap.add_argument("--qa-out", default=None, help="Optional 4x2 QA storyboard PNG path")
    args = ap.parse_args()

    t0 = time.time()
    plan_path = os.path.abspath(args.plan)
    plan_dir = os.path.dirname(plan_path)
    with open(plan_path, "r", encoding="utf-8") as f:
        plan = json.load(f)

    W = int(plan.get("outputWidth", 1080))
    H = int(plan.get("outputHeight", 1920))
    duration = int(args.duration or plan.get("duration", 12))
    if duration not in VALID_DURATIONS:
        raise ValueError(f"Duration must be one of {VALID_DURATIONS}, got {duration}")
    fps = int(args.fps or plan.get("fps", 60))
    preset = args.preset or plan.get("cameraPreset", "dolly-orbit")
    depth_strength = args.depth_strength or plan.get("depthStrength", "cinematic")
    depth_mult = DEPTH_MULTIPLIERS[depth_strength]
    particles_kind = args.particles or plan.get("particles", "dust")
    if particles_kind == "auto":
        particles_kind = "dust"
    intro_reveal = bool(args.intro_reveal or preset == "explode-to-parallax" or plan.get("introReveal", False))
    show_hud = False if args.no_hud else bool(args.hud_label is not None or plan.get("showHud", False))
    hud_label = args.hud_label if args.hud_label is not None else plan.get("hudLabel", "")

    audio_path = args.audio
    if audio_path is None and plan.get("audioPath"):
        cand = os.path.normpath(os.path.join(plan_dir, plan["audioPath"]))
        if os.path.exists(cand):
            audio_path = cand
    audio_vol = float(args.audio_volume if args.audio_volume is not None else plan.get("audioVolume", 0.85))

    # Resolve layer stack with user overrides
    layer_specs = list(plan["layers"])
    if args.order:
        idxs = [int(x.strip()) for x in args.order.split(",") if x.strip() != ""]
        by_idx = {int(l["index"]): l for l in layer_specs}
        layer_specs = [by_idx[i] for i in idxs if i in by_idx]

    disabled = set(args.disable_layer or [])
    active_layers = []
    for spec in layer_specs:
        if not spec.get("enabled", True) or int(spec["index"]) in disabled:
            continue
        lp = os.path.normpath(os.path.join(plan_dir, spec["file"]))
        im = Image.open(lp).convert("RGBA").resize((W, H), Image.Resampling.LANCZOS)
        blur_r = float(spec.get("blur", 0.0))
        blurred = im.filter(ImageFilter.GaussianBlur(radius=blur_r)) if blur_r > 0.1 else None
        active_layers.append({
            "spec": spec,
            "img": im,
            "blurred": blurred,
            "glass": prebuild_glass_card(im) if intro_reveal else None,
            "shadow": prebuild_shadow(im) if intro_reveal else None,
        })

    if not active_layers:
        raise RuntimeError("No enabled layers left to compose.")

    n_layers = len(active_layers)
    focal = 2.8
    backdrop = make_studio_backdrop(W, H, top_rgb=(24, 28, 38), bot_rgb=(9, 11, 16), seed=42)
    particle_field = build_particle_field(particles_kind, W, H, seed=2026)

    # Explode intro timing (for 15s / explode-to-parallax)
    intro_end = 4.40 if intro_reveal else (0.65 if duration == 8 else 0.95)
    total_frames = int(duration * fps)
    out_mp4 = os.path.abspath(args.out)
    silent_mp4 = f"{out_mp4}.silent.mp4" if audio_path else out_mp4
    writer = VideoWriter(silent_mp4, W, H, fps)

    mid_slot_after = max(0, n_layers - 3)
    hero_slot_after = max(0, n_layers - 2)

    for fi in range(total_frames):
        t = fi / float(fps)

        # Optional 3D Glass-Stack Explode Reveal (0.0 -> 4.4s) before 2.5D flight
        if intro_reveal and t < intro_end:
            if t < 0.85:
                p0 = smoothstep(seg_t(t, 0.0, 0.85))
                pts = project_plane_corners(W, H, cam_zoom=1.0 + 0.02 * p0, focal=focal)
                frame = backdrop.copy()
                for item in active_layers:
                    frame = composite_3d(frame, item["img"], pts, opacity=float(item["spec"].get("opacity", 1.0)))
            else:
                exp_in = ease_out_expo(seg_t(t, 0.90, 2.15))
                exp_out = ease_in_out_cubic(seg_t(t, 3.55, intro_end))
                orbit_p = seg_t(t, 1.35, 3.65)
                is_wide = W > H
                yaw_base = -34.0 if is_wide else -38.0
                cam_yaw = (yaw_base * exp_in + 12.0 * smoothstep(orbit_p)) * (1.0 - exp_out)
                cam_pitch = (10.5 * exp_in - 3.0 * smoothstep(orbit_p)) * (1.0 - exp_out)
                cam_x = (0.08 * exp_in) * (1.0 - exp_out)
                zoom_exp = 0.56 if is_wide else 0.52
                cam_zoom = (1.02 * (1.0 - exp_in) + zoom_exp * exp_in) * (1.0 - exp_out) + 1.0 * exp_out

                frame = backdrop.copy()
                tag_a = smoothstep(seg_t(t, 1.60, 2.05)) * (1.0 - smoothstep(seg_t(t, 3.30, 3.65)))
                tag_anchors = []

                for i, item in enumerate(active_layers):
                    st = ease_out_expo(seg_t(t, 0.92 + i * 0.08, 2.05 + i * 0.08)) * (1.0 - exp_out)
                    frac_z = (i / max(1, n_layers - 1)) * 2.0 - 1.0
                    tz = frac_z * 0.42 * st
                    tx = frac_z * (0.18 if is_wide else 0.21) * st
                    ty = 0.008 * math.sin(t * 2.2 + i * 0.9) * st
                    pts = project_plane_corners(
                        W, H, tx=tx, ty=ty, tz=tz,
                        cam_yaw=cam_yaw, cam_pitch=cam_pitch, cam_x=cam_x, cam_zoom=cam_zoom, focal=focal,
                    )
                    frame = composite_3d(
                        frame, item["img"], pts,
                        opacity=float(item["spec"].get("opacity", 1.0)),
                        glass_img=item["glass"], glass_mix=st,
                        shadow_img=item["shadow"] if i > 0 else None,
                        shadow_alpha=st * 0.88,
                    )
                    tr, br = pts[1], pts[2]
                    f_y = 0.16 + i * (0.68 / max(1, n_layers - 1))
                    tag_anchors.append((item["spec"].get("label", f"L{i}"), (tr[0] * (1 - f_y) + br[0] * f_y, tr[1] * (1 - f_y) + br[1] * f_y)))

                if tag_a > 0.01:
                    for lbl, anch in tag_anchors:
                        frame = draw_layer_tag(frame, lbl, anch, alpha=tag_a)

            writer.write(frame)
            continue

        # Fullscreen 2.5D Multi-Plane Camera Flight
        env, cam_yaw, cam_pitch, cam_roll, cam_x, cam_y, cam_zoom = camera_at(preset, t, duration, intro_end)
        frame = backdrop.copy()
        for i, item in enumerate(active_layers):
            spec = item["spec"]
            tz = float(spec.get("zDepth", 0.0)) * depth_mult * env
            overscan = float(spec.get("overscan", 1.13))
            # Scale up slightly more when dramatic depth is active to guarantee zero border gaps
            safe_os = 1.0 + (overscan - 1.0) * max(1.0, depth_mult)
            comp_scale = ((focal - tz) / focal) * (1.0 + (safe_os - 1.0) * env)
            sway_deg = float(spec.get("swayDeg", 0.0))
            rz = math.sin(t * 1.45 + i * 0.7) * sway_deg * env if sway_deg else 0.0
            tx = math.sin(t * 1.05 + i) * 0.006 * env if sway_deg else 0.0

            pts = project_plane_corners(
                W, H, tx=tx, ty=0.0, tz=tz, rz=rz, scale=comp_scale,
                cam_yaw=cam_yaw, cam_pitch=cam_pitch, cam_roll=cam_roll,
                cam_x=cam_x, cam_y=cam_y, cam_zoom=cam_zoom, focal=focal,
            )
            src = item["blurred"] if (item["blurred"] is not None and env > 0.35) else item["img"]
            frame = composite_3d(frame, src, pts, opacity=float(spec.get("opacity", 1.0)))

            if i == mid_slot_after:
                frame = draw_particles(frame, particle_field, 0, t, cam_x, cam_y, env * 0.85)
            if i == hero_slot_after:
                frame = draw_particles(frame, particle_field, 1, t, cam_x, cam_y, env * 0.95)

        if show_hud and hud_label:
            outro_a = smoothstep(seg_t(t, duration - 2.4, duration - 1.7))
            frame = draw_hud_pill(frame, hud_label, W // 2, H - 96, alpha=outro_a)

        writer.write(frame)

    writer.close()

    if audio_path:
        mux_audio(silent_mp4, out_mp4, audio_path, float(duration), volume=audio_vol)
        os.remove(silent_mp4)

    if args.qa_out:
        write_qa_storyboard(out_mp4, args.qa_out, float(duration))

    print(json.dumps({
        "output": out_mp4,
        "width": W,
        "height": H,
        "fps": fps,
        "duration": duration,
        "preset": preset,
        "particles": particles_kind,
        "layersUsed": n_layers,
        "audio": audio_path or None,
        "qaStoryboard": args.qa_out or None,
        "elapsedSec": round(time.time() - t0, 1),
    }, indent=2))


if __name__ == "__main__":
    main()
