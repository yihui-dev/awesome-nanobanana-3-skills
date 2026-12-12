#!/usr/bin/env python3
import argparse, os
import numpy as np
from PIL import Image

def scrub(im, thresh=16):
    arr = np.array(im.convert('RGBA'))
    arr[arr[:, :, 3] < thresh] = [0, 0, 0, 0]
    return Image.fromarray(arr, 'RGBA')

def fit_cell(im, size=512, pad=0.06):
    bb = im.getbbox()
    if not bb:
        return Image.new('RGBA', (size, size), (0, 0, 0, 0))
    crop = im.crop(bb)
    s = min((size * (1 - 2 * pad)) / crop.width, (size * (1 - 2 * pad)) / crop.height)
    r = crop.resize((max(1, int(crop.width * s)), max(1, int(crop.height * s))), Image.Resampling.LANCZOS)
    out = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    out.paste(r, ((size - r.width) // 2, size - int(size * pad) - r.height), r)
    return out

def save_gif(frames, dest, duration=110):
    pal_frames = []
    for f in frames:
        a = np.array(f.split()[3])
        q = f.convert('RGB').quantize(colors=255, method=Image.Quantize.MEDIANCUT)
        arr = np.array(q)
        arr[a < 128] = 255
        p = Image.fromarray(arr, 'P')
        p.putpalette(q.getpalette()[:255 * 3] + [0, 0, 0])
        pal_frames.append(p)
    pal_frames[0].save(dest, save_all=True, append_images=pal_frames[1:], duration=duration, loop=0, transparency=255, disposal=2, optimize=True)

def main():
    ap = argparse.ArgumentParser(description='Slice 4x2 Nano Banana 3 transparent sticker & frame sheets and compile WeChat/Telegram GIFs.')
    ap.add_argument('--work', required=True)
    args = ap.parse_args()
    out_st = os.path.join(args.work, 'stickers')
    os.makedirs(out_st, exist_ok=True)
    st = scrub(Image.open(os.path.join(args.work, 'sticker_sheet_4x2.png')))
    cw, ch = st.width // 4, st.height // 2
    for r in range(2):
        for c in range(4):
            idx = r * 4 + c + 1
            fit_cell(st.crop((c * cw, r * ch, (c + 1) * cw, (r + 1) * ch)), 512).save(os.path.join(out_st, f'sticker_{idx}.png'))
    fr = scrub(Image.open(os.path.join(args.work, 'bounce_frames_4x2.png')))
    fcw, fch = fr.width // 4, fr.height // 2
    frames_512 = [fit_cell(fr.crop((c * fcw, r * fch, (c + 1) * fcw, (r + 1) * fch)), 512) for r in range(2) for c in range(4)]
    frames_240 = [f.resize((240, 240), Image.Resampling.LANCZOS) for f in frames_512]
    save_gif(frames_240, os.path.join(args.work, 'wechat-240.gif'))
    save_gif(frames_512, os.path.join(args.work, 'hd-512.gif'))
    print(f'Sliced 8 stickers and compiled transparent animated GIFs in {args.work}')

if __name__ == '__main__':
    main()
