"""A compact adaptation of Skyfleet's numerical terrain workflow. NumPy required.

Use a local big-endian HGT or HGT.GZ grid. Load height in metres, select a
window, remove the broad slope, then sample connected channels into your mesh.
Run without arguments to exercise the method on a synthetic valley.
"""
from pathlib import Path
from math import isqrt
import argparse
import gzip
import numpy as np


def read_hgt(path):
    path = Path(path)
    opener = gzip.open if path.suffix.lower() == ".gz" else open
    with opener(path, "rb") as stream:
        raw = stream.read(2 * 3601**2 + 1)
    side = isqrt(len(raw) // 2)
    if side not in (1201, 3601) or len(raw) != 2 * side**2:
        raise ValueError("Expected a 1201 or 3601 square signed HGT grid")
    return np.frombuffer(raw, dtype=">i2").reshape(side, side)


def crop(grid, row, col, height, width):
    if min(row, col) < 0 or min(height, width) < 2:
        raise ValueError("Invalid origin or extent")
    window = grid[row:row+height, col:col+width]
    if window.shape != (height, width) or not np.isfinite(window).all() or (window == -32768).any():
        raise ValueError("Window contains missing data or crosses the tile boundary")
    return window.astype(np.float32)


def _box(a, radius):
    """Separable local average with reflected edges."""
    for dim in (0, 1):
        b = np.moveaxis(a, dim, 0)
        n = radius * 2 + 1
        full = np.pad(b, ((radius + 1, radius), (0, 0)), mode="reflect")
        total = np.cumsum(full, axis=0, dtype="d")
        a = np.moveaxis((total[n:] - total[:-n]) / n, 0, dim)
    return a


def drainage(heights, radius=29):
    """A signed relief cue, not a hydrological simulation. Radius is in grid cells."""
    if radius < 1 or radius >= min(heights.shape):
        raise ValueError("Use a positive radius smaller than the height window")
    residual = heights - _box(_box(heights, radius), radius)
    return (residual / max(14., float(np.std(residual)))).astype("f")


def sample(grid, u, v):
    """Bilinear lookup in column/row space. Avoid visible repetitions at the margins."""
    def pair(coord, size):
        cell = (size - 1) - np.abs(np.remainder(coord, (size - 1) * 2) - (size - 1))
        lower = np.minimum(cell.astype(int), size - 2)
        return lower, cell - lower
    i, s = pair(np.asarray(u), grid.shape[1])
    j, t = pair(np.asarray(v), grid.shape[0])
    return ((1 - t) * ((1 - s) * grid[j, i] + s * grid[j, i+1])
            + t * ((1 - s) * grid[j+1, i] + s * grid[j+1, i+1]))


def example():
    y, x = np.mgrid[:180, :240]
    bend = x - 115. - 16. * np.sin(y / 31.)
    valley = 720. + .3 * y - 63. * np.exp(-(bend / 9.)**2)
    field = drainage(crop(valley, 0, 0, 180, 240), 16)
    assert np.isclose(sample(field, 115, 0), field[0, 115])
    assert sample(field, 115, 0) < sample(field, 76, 0)
    assert np.allclose(sample(field, [-.4, .4], [50., 50.]), sample(field, .4, 50.))
    assert np.allclose(drainage(np.ones((80, 80))), 0)
    print("OK | synthetic valley, continuous sampling, slope removal")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("tile", type=Path, nargs="?")
    parser.add_argument("--crop", nargs=4, type=int, metavar=("ROW", "COL", "HEIGHT", "WIDTH"))
    parser.add_argument("--radius", type=int, default=29)
    parser.add_argument("--out", type=Path, help="Optional fresh .npz with metres and a relief cue")
    args = parser.parse_args()
    if args.tile is None and not args.crop and not args.out:
        example()
    elif args.tile is None or not args.crop:
        parser.error("Choose a tile and --crop together")
    else:
        metres = crop(read_hgt(args.tile), *args.crop)
        detail = drainage(metres, args.radius)
        print("Metres", metres.shape, float(metres.min()), float(metres.max()))
        if args.out:
            with args.out.open("xb") as stream:
                np.savez_compressed(stream, metres=metres, detail=detail)
