"""Read-only timing and size checks, or one new JPEG from an existing still."""
import argparse
import csv
from fractions import Fraction
import json
import math
from pathlib import Path
import subprocess
import sys


def rows(path, required):
    with path.open(encoding='utf-8-sig', newline='') as data:
        reader = csv.DictReader(data)
        missing = set(required.split()) - set(reader.fieldnames or ())
        if missing:
            raise ValueError('Missing columns: ' + ', '.join(sorted(missing)))
        seen = set()
        for row in reader:
            if None in row or any(value is None for value in row.values()):
                raise ValueError(f'Incomplete row {reader.line_num}')
            key = (row.get('id', row.get('subject', '')).strip(),
                   int(row['frame']) if 'frame' in row and 'subject' in row else None)
            if not key[0] or key in seen:
                raise ValueError(f'Empty or duplicate key on line {reader.line_num}')
            seen.add(key)
            yield row
        if not seen:
            raise ValueError('No samples')


def num(value):
    x = float(value)
    if not math.isfinite(x):
        raise ValueError('Expected a finite number')
    return x


def sync(args):
    fps = float(Fraction(args.fps))
    tolerance = num(args.tolerance_frames)
    if not math.isfinite(fps) or fps <= 0 or tolerance < 0:
        raise ValueError('Invalid timebase or tolerance')
    offsets = []
    for row in rows(args.input, 'id contact_s cue_s'):
        delta = 1000*(num(row['cue_s']) - num(row['contact_s']))
        delta -= num(row.get('expected_delay_ms') or 0)
        frames = delta*fps/1000
        offsets.append(dict(id=row['id'], delta_ms=round(delta, 3),
                            frames=round(frames, 4), flag=abs(frames) > tolerance+1e-9))
    flagged = sum(item['flag'] for item in offsets)
    return dict(pairs=len(offsets), flagged=flagged, offsets=offsets), int(flagged > 0)


def extent(args):
    width, height = args.size
    if min(width, height) < 1:
        raise ValueError('Size must be positive')
    out = {}
    for row in rows(args.input, 'frame subject x0 y0 x1 y1'):
        frame, name = int(row['frame']), row['subject'].strip()
        a,b,c,d = (num(row[k]) for k in ('x0','y0','x1','y1'))
        if c < a or d < b:
            raise ValueError(f'Inverted rectangle for {name} at {frame}')
        subject = out.setdefault(name, dict(samples=0, visible=0, max_side_px=0,
                                             max_area_px2=0, clipped=0))
        subject['samples'] += 1
        w = min(width,c)-max(0,a)
        h = min(height,d)-max(0,b)
        if min(w,h) <= 0:
            continue
        subject['visible'] += 1
        subject['clipped'] += int(a < 0 or b < 0 or c > width or d > height)
        if max(w,h) > subject['max_side_px']:
            subject.update(max_side_px=max(w,h), side_frame=frame)
        if w*h > subject['max_area_px2']:
            subject.update(max_area_px2=w*h, area_frame=frame)
    return out, 0


def crop(args):
    x,y,w,h = args.rect
    if min(x,y) < 0 or min(w,h) < 1 or max(w,h) > 1000:
        raise ValueError('Use a positive rectangle of at most 1000 px per side')
    image = args.input.resolve(strict=True)
    if image.suffix.lower() not in ('.png','.jpg','.jpeg','.webp') or not image.is_file():
        raise ValueError('Expected a local PNG, JPEG or WebP still')
    if args.dest.suffix.lower() not in ('.jpg','.jpeg') or args.dest.exists() or args.dest.is_symlink():
        raise ValueError('Choose a new JPEG path')
    source = ['-protocol_whitelist','file','-f','image2','-pattern_type','none','-i',str(image)]
    info = subprocess.check_output(['ffprobe','-v','error',*source,'-show_entries',
                                    'stream=width,height','-of','json'])
    stream = json.loads(info)['streams'][0]
    if x+w > stream['width'] or y+h > stream['height']:
        raise ValueError('The rectangle goes outside the source')
    content = subprocess.check_output(['ffmpeg','-nostdin','-v','error','-threads','1',
            *source,'-filter_threads','1','-vf',f'crop={w}:{h}:{x}:{y}:exact=1,format=yuvj444p',
            '-frames:v','1','-threads','1','-q:v','2','-c:v','mjpeg','-f','image2pipe','-'])
    if not (content.startswith(b'\xff\xd8') and content.endswith(b'\xff\xd9')):
        raise ValueError('No complete JPEG was returned')
    with args.dest.open('xb') as file:
        file.write(content)
    return dict(path=str(args.dest),rect=args.rect), 0


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    modes = parser.add_subparsers(required=True)
    for fn in (sync,extent,crop):
        cmd = modes.add_parser(fn.__name__)
        cmd.add_argument('input',type=Path)
        cmd.set_defaults(run=fn)
        if fn is sync:
            cmd.add_argument('--fps',required=True)
            cmd.add_argument('--tolerance-frames',default='1')
        elif fn is extent:
            cmd.add_argument('--size',required=True,nargs=2,type=int)
        else:
            cmd.add_argument('dest',type=Path)
            cmd.add_argument('--rect',required=True,nargs=4,type=int)
    args = parser.parse_args()
    try:
        report,status = args.run(args)
    except (OSError,ValueError,ZeroDivisionError,OverflowError,subprocess.CalledProcessError) as exc:
        parser.error(str(exc))
    print(json.dumps(report,indent=2,ensure_ascii=False,allow_nan=False))
    return status


if __name__ == '__main__':
    sys.exit(main())
