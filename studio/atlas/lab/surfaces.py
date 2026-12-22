"""Small, seekable studies derived from the studio's shape and motion work.

All arguments use metres, seconds and radians unless specified. These functions
are for blocking, shading experiments and reference checks. Their constants are
art direction choices for these studies. See the adjacent frames for final looks.
Run with Python 3.10+ and no packages. Import individual functions into a scene.
"""
from math import atan2, cos, exp, hypot, pi, radians, sin, sqrt, tau


def ease(a, b, x):
    """Cubic transition, including a descending range."""
    q = max(0., min(1., (x - a) / (b - a)))
    return q * q * (3. - 2. * q)


def skiff(x, height, side, proud=0.):
    """Jade Passage section in boat space. Return a point on the actual hull.

    X increases towards the stem. Z = 0 is loaded draft. Reuse each station for
    the frame and the plank. Keep longitudinal UVs in the unbent timber frame.
    """
    half = 2.90
    if not (-half <= x <= half and 0 <= height <= 1 and side in (-1, 1)):
        raise ValueError("Expected a hull station, fraction and port/starboard sign")
    fore = max(0., (x - .56) / (half - .56))
    aft = max(0., (-x - .73) / (half - .73))
    sheer = .405 + .545 * fore ** 3.38 + .195 * aft ** 2.8
    u = x / half
    sole = -.16 + (.46 * u**6 if x > 0 else .178 * u**4)
    beam = .521 - (.094 * u**2 + .407 * u**3.65 if x > 0 else .186 * u**2 + .121 * u**4)
    rake = (.49 if x > 0 else .27) * u**5
    z = sole + (sheer - .039 - sole) * height
    breadth = beam * (.495 + .505 * (1 - (1 - height) ** 2.36))
    return x - rake * (1 - height), side * (breadth + proud), z


def fastener(dx, below, seed, age):
    """A stain in plank coordinates. Reset below at the next overhanging board."""
    age = max(0., min(1., age))
    halo = exp(-((dx / .009)**2 + (below / .008)**2))
    wander = .0018 * sin(149 * below + seed)
    tail = exp(-((dx - wander) / .0026)**2)
    length = .020 + .028 * age
    return age * max(halo, .72 * tail * ease(0., .004, below) * ease(length, .007, below))


def paint(edge_m, wear, grit, exposure):
    """Separate primer and metal. Pass distance to a real panel boundary.

    wear is a slowly varying object-space field, grit a finer field, exposure
    a part-specific mask. Each is in [0,1]. Apply these weights to colour,
    roughness and relief together. Do not multiply a dark line into every edge.
    """
    edge = ease(.036, .001, edge_m)
    damage = (.48 * wear + .27 * grit + .25 * edge) * exposure
    primer = ease(.48, .65, damage)
    metal = ease(.69, .84, damage) * primer
    return 1. - primer, primer - metal, metal


# Wavelength, amplitude and direction. Three waves make an intelligible
# study. The feature evaluates entire directional spectra with an inverse FFT.
SEA = ((16., .38, 12), (3.7, .076, -27), (.61, .012, 44))


def sea(x, y, t, components=SEA):
    """Return height, a unit surface normal and a crest compression cue."""
    h = dx = dy = pinch = 0.
    for wavelength, amplitude, degrees in components:
        k = tau / wavelength
        sx, sy = cos(radians(degrees)), sin(radians(degrees))
        phase = k * (sx * x + sy * y) - sqrt(9.81 * k) * t
        h += amplitude * cos(phase)
        slope = -amplitude * k * sin(phase)
        dx += slope * sx
        dy += slope * sy
        pinch += amplitude * k * cos(phase)
    inv = 1 / sqrt(1 + dx*dx + dy*dy)
    return h, (-dx * inv, -dy * inv, inv), ease(.14, .32, pinch)


def ripple(x, y, t, hits):
    """Hits are (x, y, contact_second, amplitude_m). Leave past hits in the water."""
    h = 0.
    for hx, hy, when, amp in hits:
        age = t - when
        if 0 < age < 2.:
            radius = hypot(x - hx, y - hy)
            d = radius - 1.18 * age
            envelope = ease(0., .06, age) * ease(2., .25, age)
            h += amp * envelope * exp(-(d / .17)**2) * cos(34 * d) / (1 + radius)
    return h


def grass(x, y, height, t, wash=()):
    """Two rigid segments. Atmospheric gusts and local jets bend the same stem.

    Each jet is (centre_x, centre_y, radius, force). Derive centres by projecting
    the moving duct axes onto the ground. Vary compliance across clumps.
    """
    phase = ((x + .42*y + 1.8*sin(.21*y)) / 37. + .24*t) % 1.
    front = ease(0., .13, phase) * ease(.66, .13, phase)
    dx = -.25 - .125*sin(.42*x + .13*y + 1.76*t) - .43*front
    dy = -.055 + .083*cos(.25*y - 1.18*t) - .15*front
    for cx, cy, radius, energy in wash:
        if radius <= 0:
            raise ValueError("A wash footprint must have positive radius")
        u, v = (x - cx) / radius, (y - cy) / radius
        push = 3.2 * energy * exp(-u*u - v*v)
        dx += u * push
        dy += v * push
    heading = atan2(dy, dx)
    lean = min(1.33, hypot(dx, dy))
    base = (x, y, 0.)
    def segment(p, length, angle):
        radial = length * sin(angle)
        return p[0] + radial*cos(heading), p[1] + radial*sin(heading), p[2] + length*cos(angle)
    joint = segment(base, height * .45, lean * .57)
    return base, joint, segment(joint, height * .55, lean)


def engine(t, base=9., gain=23., begin=.85, end=1.72):
    """A smooth thrust increase with an analytic phase integral, in revolutions.

    Use drive for a glow envelope and turns for the rotor angle. Keeping the two
    clocks together prevents backwards jumps when seeking to another frame.
    """
    if end <= begin:
        raise ValueError("Empty ramp")
    q = max(0., min(1., (t - begin) / (end - begin)))
    integrated = (end - begin) * (q**3 - .5*q**4) + max(0., t - end)
    return ease(begin, end, t), base*t + gain*integrated


def self_test():
    from math import dist, isclose
    for frame in (48, 0, 95, 49, 48):
        t = frame / 24
        root, bend, tip = grass(1.1, 2, .64, t, [(1, 1, 2, .82)])
        assert root == (1.1, 2, 0.) and isclose(dist(root, bend) + dist(bend, tip), .64)
        assert isclose(hypot(*sea(3, 2, t)[1]), 1.)
        power, turns = engine(t)
        rate = (engine(t + 1e-5)[1] - engine(t - 1e-5)[1]) / 2e-5
        assert isclose(rate, 9 + 23 * power, abs_tol=1e-6)
    assert ripple(0, 0, .25, [(0, 0, .3, .012)]) == 0
    assert ripple(0, .59, .8, [(0, 0, .3, .012)]) > 0
    assert skiff(0, 0, -1)[2] < 0 < skiff(0, 1, -1)[2]
    assert fastener(0., .02, 1., .9) > fastener(0., -.02, 1., .9)
    for n in range(101):
        weights = paint(.002, n / 100, .93, .87)
        assert min(weights) >= 0 and isclose(sum(weights), 1.)
    print("OK | section, runoff, coating, sea, blade contact, stem length, shaft velocity")


if __name__ == "__main__":
    self_test()
