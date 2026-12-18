"""Meridian No. 7, a fictional field lens. All dimensions below are mm."""

from math import acos, cos, pi, radians, sin, sqrt, tau

from turning import AXIS_HEIGHT, Lettering, Part, on_face, polar, radial_mount


def slotted_pin(part, frame, radius, *, nickel=True):
    """Two semicircular caps leave a real slot above a blackened shank."""
    depth = radius * 0.19
    part("Screw seat", "black", frame).ring(0, radius * 1.16, depth, radius * 0.5,
                                            0.09, 32).finish(True)
    head = part("Slotted pin", "nickel" if nickel else "bright", frame)
    for side in (0, pi):
        start = len(head.vertices)
        for fraction, inset, level in ((0.93, 0.105, 0), (1, 0.075, 0.07), (1, 0.075, 0.26)):
            arc = acos(inset / fraction)
            for i in range(19):
                head.vertices.append(polar(radius * fraction, radius * level,
                                           side + arc * (2 * i / 18 - 1)))
        head.faces.append(tuple(range(start + 18, start - 1, -1)))
        head.faces.append(tuple(range(start + 38, start + 57)))
        for row in range(2):
            base = start + row * 19
            for i in range(19):
                left, right = base + i, base + (i + 1) % 19
                head.faces.append((left, right, right + 19, left + 19))
    head.finish(True)


def objective(part):
    # The front and rear crown surfaces share one closed, refracting mesh.
    def sag(radius, curvature):
        return curvature - sqrt(curvature ** 2 - radius ** 2)

    entrance = 24.3
    steps = 24
    radii = [entrance * i / steps for i in range(steps + 1)]
    surface = [(r, 1.15 + sag(r, 62.0)) for r in radii]
    surface += [(r, 9.4 - sag(r, 115.0)) for r in reversed(radii)]
    part("01 / Crown element", "glass").lathe(surface, closed=False).finish(True)
    part("01 / Gasket", "well").ring(23.9, 25.8, 5.7, 10.8, 0.17).finish(True)
    part("01 / Retaining cone", "black").lathe([
        (26.3, 0.86), (26.8, 1.1), (26.8, 6.2), (23.73, 6.2),
        (23.62, 5.78), (24.0, 4.95), (24.9, 2.6), (25.92, 0.86),
    ]).finish(True)
    threads = part("01 / Anti-flare threads", "black")
    for i in range(8):
        threads.bead(25.77 - 0.273 * i, 1.04 + i * 0.61, 0.16, sections=5)
    threads.finish(True)
    part("01 / Retaining wire", "bright").bead(26.22, 0.89, 0.195).finish(True)
    part("01 / Aperture well", "well").ring(0, 24.75, 17.0, 20.0, 0.36).finish(True)
    part("01 / Rear cell", "rear").lathe([
        (0, 14.25), (4, 14.57), (8, 15.61), (11, 16.85), (11, 17.4), (0, 17.4),
    ]).finish(True)
    blades = part("01 / Eleven iris leaves", "blade")
    count = 11
    for blade in range(count):
        points, faces = [], []
        for row in range(13):
            reach = row / 12
            theta = tau * blade / count + 0.94 * reach - 0.26 * reach ** 2
            for j in range(5):
                cross = j / 4
                radius = 9.4 + 14.2 * reach + 0.28 * (2 * cross - 1) ** 2
                depth = 10.4 + 0.35 * cross + 0.6 * reach
                points.append(polar(radius, depth, theta + tau * cross / count * 0.98))
                if row and j:
                    tip = len(points) - 1
                    faces.append((tip - 6, tip - 5, tip, tip - 1))
        blades.add(points, faces)
    blades.finish(True)
    part("01 / Iris carrier", "black").ring(21.95, 24.6, 8.2, 14.9, 0.52).finish(True)
    part("01 / Field stop", "old").bead(22.22, 8.64, 0.38).finish(True)


def calibrated_plate(part, marks):
    """Cut 120 tapered slots in the face and fill below the lip.

    The same radial stations repeat at every angle so the three tick
    lengths meet without T-junctions. The last sector wraps onto the first.
    """
    plate = part("03 / Satin aperture plate", "brass")
    count = 120
    stations = (35.42, 39.99, 40.36, 40.44, 41.11, 41.19, 41.90, 41.98, 43.1, 43.18, 43.91)
    # Round the outer shoulder and return around the back of the plate.
    back = [(44.136, 0.674), (44.23, 0.9), (44.23, 4.58), (44.136, 4.806),
            (43.91, 4.9), (35.42, 4.9), (35.194, 4.806), (35.1, 4.58),
            (35.1, 0.9), (35.194, 0.674)]
    stride = len(stations) + len(back)
    for step in range(count):
        angle = tau * step / count
        if step % 10 == 0:
            begin, width = 3, 0.385
        elif step % 5 == 0:
            begin, width = 5, 0.255
        else:
            begin, width = 7, 0.155
        center = (stations[begin] + stations[8]) / 2
        half = width / (2 * center)
        shoulder = half + 0.072 / center
        for column, offset in enumerate((-pi / count, -shoulder, -half, half, shoulder)):
            profile = [(radius, 0.68 if column in (2, 3) and begin <= i <= 8 else 0.58)
                       for i, radius in enumerate(stations)]
            plate.vertices.extend(polar(radius, depth, angle + offset)
                                  for radius, depth in profile + back)
        marks.index(angle, stations[begin], stations[8], width, 0.642)
    for column in range(count * 5):
        start = column * stride
        following = (start + stride) % len(plate.vertices)
        for i in range(stride):
            j = (i + 1) % stride
            plate.faces.append((start + i, following + i, following + j, start + j))
    plate.finish(True)


def dial(part, lettering):
    # The lettering sits inside two sunken channels between rolled lips.
    part("02 / Recessed badge", "enamel").ring(26.38, 35.54, 1.06, 6.3, 0.36).finish(True)
    edges = part("02 / Badge rules", "bright")
    for radius, depth, width in ((26.7, 0.94, 0.30), (27.58, 1.02, 0.106),
                                 (33.97, 1.02, 0.108), (34.88, 0.70, 0.39)):
        edges.bead(radius, depth, width)
    edges.finish(True)
    gilt = part("02 / Maker and focal length", "gilt")
    lettering.arc(gilt, "MERIDIAN", 3.94, 30.82, 0, 1.045, tracking=0.32)
    lettering.arc(gilt, "1 : 2.8   /   90 mm", 2.89, 30.73, 180, 1.045,
                  tracking=0.15, lower=True)
    # Split hairlines and original compass flowers flank the maker's mark.
    for degrees in (-90, 90):
        center = radians(degrees)
        for side in (-1, 1):
            for i in range(33):
                angle = center + side * radians(10 + i * 1.00)
                width = 0.156 - i * 0.0032
                gilt.index(angle, 30.8 - width, 30.8 + width, 0.532, 1.032)
        for ray in range(8):
            phase = tau * ray / 8
            length = 3.93 if ray % 4 == 0 else 2.43 if ray % 2 == 0 else 1.93
            center_point = polar(30.8, 1.036, center)
            apex = center_point + polar(length, 0, phase)
            corners = [center_point + polar(0.87, 0, phase - pi / 8), apex,
                       center_point + polar(0.87, 0, phase + pi / 8), center_point]
            gilt.relief(corners, (0, 0.04, 0))
    gilt.finish()

    part("03 / Rim groove", "old").bead(43.53, 0.61, 0.103).finish(True)
    part("03 / Calibrated land", "old").bead(39.99, 0.61, 0.079).finish(True)
    part("03 / Knurled rim", "bright").ring(44.0, 46.0, 0.05, 4.1, 0.74).finish(True)
    part("03 / Rim shadow", "black").bead(44.03, 0.52, 0.17).finish(True)
    marks = part("03 / Lampblack graduations", "ink")
    calibrated_plate(part, marks)
    for i, label in enumerate(("2.8", "4", "5.6", "8", "11", "16", "22")):
        lettering.arc(marks, label, 2.93, 37.71, (i - 3) * 30, 0.565, tracking=0.078)
    lettering.arc(marks, "No.  07", 2.36, 37.68, 180, 0.565, tracking=0.15, lower=True)
    marks.finish()
    for degrees, spin in ((-122, 32), (122, 119), (-57, 67), (57, -28)):
        if abs(degrees) > 90:
            slotted_pin(part, on_face(degrees, 37.57, 0.04, spin), 1.46)
        else:
            slotted_pin(part, on_face(degrees, 44.92, -0.14, spin), 0.72)
    index = part("03 / Vermilion stop", "red")
    index.relief([polar(40.13, 0.50, 0), polar(43.41, 0.50, radians(-2.22)),
                  polar(43.41, 0.50, radians(2.22))], (0, 0.08, 0))
    index.finish()


def barrel(part, lettering):
    part("04 / Main casting", "old").lathe([
        (45.37, 3.55), (45.55, 4.46), (45.25, 5.2), (44.96, 5.65), (44.96, 15.48),
        (45.67, 15.8), (45.72, 16.64), (45.22, 17.45), (44.17, 18.52),
        (42.15, 19.9), (41.63, 20.65), (39.0, 27.3), (38, 35), (37.1, 50.1),
        (36, 56), (36, 110), (28.5, 113), (28.5, 36), (25, 35), (25, 3.55),
    ]).finish(True)
    guard = part("04 / Diamond milling", "bronze")
    guard.diamonds(44.97, 5.12, 15.8, 105, 6, 0.86).finish()
    trim = part("04 / Guard beads", "bright")
    for radius, depth, width in ((45.22, 5.05, 0.57), (45.33, 15.82, 0.55),
                                 (44.17, 18.01, 0.45), (41.48, 21.52, 0.41)):
        trim.bead(radius, depth, width)
    trim.finish(True)
    part("04 / Gasket", "black").ring(38.2, 41.38, 21.61, 25.27, 0.31).finish(True)
    part("04 / Zero rule", "bright").ring(40, 41.51, 23.42, 24.19, 0.175).finish(True)
    part("05 / Distance scale", "brass").ring(37.63, 41.92, 25.1, 36.83, 0.63).finish(True)
    part("05 / Vernier channel", "black").ring(37.82, 40.12, 36.83, 40.01, 0.4).finish(True)
    scale = part("05 / Distance and subdivisions", "ink")
    for i in range(200):
        angle = tau * i / 200
        length = 3.74 if i % 10 == 0 else 2.7 if i % 5 == 0 else 1.65
        half = (0.154 if i % 5 == 0 else 0.071) / 41.92
        scale.relief([polar(41.95, depth, theta) for theta, depth in (
            (angle - half, 35.69), (angle - half, 35.69 - length),
            (angle + half, 35.69 - length), (angle + half, 35.69),
        )], polar(-0.08, 0, angle))
    for i, label in enumerate(("1", "1.2", "1.5", "2", "2.5", "3", "4", "6", "10", "20")):
        center = radians(18 * i - 18)

        def wrap(across, up, relief):
            return polar(41.932 + relief, 29.03 + up, center + across / 41.92)

        lettering.line(scale, label, 3.12, wrap, 0.09)
    scale.finish()
    part("05 / Iris collar", "brass").ring(36, 40.47, 39.85, 48.82, 1.16).finish(True)
    markers = part("05 / Collar bead", "bright")
    for depth in (26.12, 35.96):
        markers.bead(41.89, depth, 0.13)
    for depth in (41.22, 47.26):
        markers.bead(40.44, depth, 0.27)
    markers.finish(True)
    center = radians(54)
    pointer = part("05 / Focus witness", "red")
    pointer.relief([polar(40.53, depth, center + theta)
                    for theta, depth in ((0, 40.48), (-0.044, 45.9), (0.044, 45.9))],
                   polar(-0.15, 0, center))
    pointer.finish()
    for degrees in (-65, -5, 32, 123, 180, 236):
        slotted_pin(part, radial_mount(degrees, 44.3, 40.93), 1.52, nickel=False)
    part("05 / Black spacer", "black").ring(34, 38.95, 48.39, 52.08, 0.52).finish(True)


def focus_wheel(part):
    mount = radial_mount(75, 45.20, 54)
    part("06 / Boss", "old", mount).ring(0, 6.38, 10.44, 14.88, 0.82, 64).finish(True)
    part("06 / Spindle", "nickel", mount).ring(0, 3.46, 3, 11.52, 0.54, 48).finish(True)
    part("06 / Lock spindle", "brass", mount).lathe([
        (5.7, 0.14), (6.4, 0.14), (7.2, 0.42), (7.61, 0.81),
        (7.61, 5.46), (7.49, 5.94), (7.16, 6.28), (3.2, 7.17), (0, 7.17),
        (0, 0.91), (5.7, 0.91),
    ], 72).finish(True)
    part("06 / Thumbwheel flutes", "bright", mount).lathe([
        (7.63, 1.02), (7.94, 1.3), (7.94, 5.13), (7.63, 5.41), (7.4, 5.4), (7.4, 1.02),
    ], 48 * 4, radius_mod=lambda i: (0, 0.24, 0.24, 0)[i % 4]).finish(True)
    part("06 / Lock enamel", "enamel", mount).ring(0, 5.76, 0.65, 1.51, 0.36, 64).finish(True)
    part("06 / Lock rule", "bright", mount).bead(4.89, 0.64, 0.18, 64).finish(True)
    slotted_pin(part, mount, 2.57)


def grip(part):
    part("07 / Leather sleeve", "hide").ring(35.6, 37.67, 51.46, 109.3, 0.93).finish(True)
    for depth in (52.7, 54.1, 106.63, 107.98):
        part("07 / Pressed piping", "hide").bead(37.55, depth, 0.38).finish(True)
    # Two rows of waxed saddle stitch follow the join along the barrel.
    seam_angle = radians(95)
    joint = part("07 / Welt", "ink")
    joint.relief([polar(37.71, depth, seam_angle + theta) for theta, depth in (
        (-0.013, 54), (-0.013, 107), (0.013, 107), (0.013, 54),
    )], polar(-0.08, 0, seam_angle))
    joint.finish()
    stitch = part("07 / Hand stitching", "thread")
    for side in (-1, 1):
        for row in range(14):
            points, faces = [], []
            for step in range(7):
                t = step / 6
                theta = seam_angle + side * (0.056 + (t - 0.5) * 0.011)
                radius = 37.52 + 0.41 * sin(pi * t) ** 0.5
                for j in range(6):
                    phase = tau * j / 6
                    points.append(polar(radius + 0.15 * sin(phase), 55.2 + 3.63 * row + 3.04 * t,
                                        theta + 0.0058 * cos(phase)))
                    if step:
                        start = (step - 1) * 6
                        a, b = start + j, start + (j + 1) % 6
                        faces.append((a, b, b + 6, a + 6))
            stitch.add(points, faces)
    stitch.finish(True)
    part("08 / Heel", "brass").lathe([
        (37.5, 108.84), (38.26, 109.35), (38.7, 110.09), (38.79, 112.49),
        (39.17, 113.52), (44.98, 116.44), (45.82, 117.61), (AXIS_HEIGHT, 118.1),
        (AXIS_HEIGHT, 120.02), (45.72, 120.46), (44.43, 121.24),
        (44.43, 127.65), (45.45, 128.24), (45.45, 129.83), (44.55, 130.62),
        (31.15, 131.21), (30.36, 130.37), (30.36, 108.84),
    ]).finish(True)
    part("08 / Heel fluting", "old").lathe([
        (44.45, 121.45), (45.05, 121.93), (45.05, 127.21), (44.45, 127.59),
        (44.1, 127.59), (44.1, 121.45),
    ], 96 * 4, radius_mod=lambda i: (0, 0.61, 0.61, 0)[i % 4]).finish(True)
    part("08 / Rear skirt", "black").ring(22.06, 33.53, 130.5, 139.22, 0.65).finish(True)
    part("08 / Finder", "brass").ring(21.89, 30.42, 139.18, 146.86, 1.22).finish(True)
    part("08 / Eyepiece", "rear").ring(0, 22.27, 141.19, 146.13, 1.01).finish(True)
    part("08 / Dust shield", "well").ring(0, 31, 109.0, 111.0, 0.39).finish(True)


def build_instrument(collection, materials):
    def part(name, finish, frame=None):
        return Part(collection, materials[finish], name, frame)

    lettering = Lettering("MERIDIANNo.0123456789:/m")
    objective(part)
    dial(part, lettering)
    barrel(part, lettering)
    focus_wheel(part)
    grip(part)
