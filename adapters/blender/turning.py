"""Small mesh tools for turned parts. Draw in millimetres, store in metres.

The optical axis points along +Y. Angles run clockwise from the top of
the dial when seen from the front. Every part shares the same floor pivot.
"""

from math import cos, pi, radians, sin, tau

import bpy
from mathutils import Vector

MM = 0.001
AXIS_HEIGHT = 46.0
CIRCLE_STEPS = 160


def polar(radius, depth, angle):
    """Radius, axial depth and angle to instrument space."""
    return Vector((radius * sin(angle), depth, radius * cos(angle)))


def radial_mount(degrees, depth, radius):
    """Build a local lathe frame for a fastener normal to the barrel."""
    angle = radians(degrees)
    normal = polar(1, 0, angle)
    tangent = polar(1, 0, angle + pi / 2)
    origin = polar(radius, depth, angle)
    axial = Vector((0, 1, 0))

    def transform(point):
        x, y, z = point
        return origin + tangent * x - normal * y + axial * z

    return transform


def on_face(degrees, radius, depth, spin=0):
    origin = polar(radius, depth, radians(degrees))
    angle = radians(spin)
    horizontal = polar(1, 0, angle + pi / 2)
    vertical = polar(1, 0, angle)
    axial = Vector((0, 1, 0))

    def transform(point):
        x, y, z = point
        return origin + horizontal * x + axial * y + vertical * z

    return transform


class Part:
    """Batch repeated teeth, threads and cuts into named, editable meshes."""

    def __init__(self, collection, material, name, frame=None):
        self.collection = collection
        self.material = material
        self.name = name
        self.frame = frame
        self.vertices = []
        self.faces = []

    def add(self, points, faces):
        start = len(self.vertices)
        self.vertices.extend(points)
        self.faces.extend(tuple(start + i for i in face) for face in faces)

    def finish(self, smooth=False):
        mesh = bpy.data.meshes.new(self.name)
        points = map(self.frame, self.vertices) if self.frame else self.vertices
        mesh.from_pydata([(x * MM, y * MM, (z + AXIS_HEIGHT) * MM)
                          for x, y, z in points], [], self.faces)
        mesh.materials.append(self.material)
        mesh.update()
        if smooth:
            mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
            mesh.set_sharp_from_angle(angle=radians(32))
        obj = bpy.data.objects.new(self.name, mesh)
        self.collection.objects.link(obj)
        return obj

    def lathe(self, profile, steps=CIRCLE_STEPS, *, closed=True, radius_mod=None):
        """Sweep (radius, depth) pairs from outside front to rear, then inside.

        A radius of zero gives a single pole. Zero-area faces at disk centres
        would otherwise produce broken normals in other renderers.
        """
        rings = []
        for radius, depth in profile:
            first = len(self.vertices)
            if radius == 0:
                self.vertices.append((0, depth, 0))
                rings.append([first] * steps)
            else:
                for i in range(steps):
                    angle = tau * i / steps
                    offset = radius_mod(i) if radius_mod else 0
                    self.vertices.append(polar(radius + offset, depth, angle))
                rings.append(list(range(first, first + steps)))
        for row in range(len(profile) if closed else len(profile) - 1):
            front, back = rings[row], rings[(row + 1) % len(rings)]
            for i in range(steps):
                j = (i + 1) % steps
                face = (front[i], front[j], back[j], back[i])
                if front[i] == front[j]:
                    face = face[1:]
                if back[i] == back[j]:
                    face = face[:-1]
                if len(face) >= 3:
                    self.faces.append(face)
        return self

    def ring(self, inner, outer, front, rear, bevel, steps=CIRCLE_STEPS):
        """Radiused annulus or solid wheel."""
        bevel = min(bevel, (outer - inner) * 0.45, (rear - front) * 0.45)
        corner = bevel * (1 - 2 ** -0.5)
        profile = [
            (outer - bevel, front), (outer - corner, front + corner),
            (outer, front + bevel), (outer, rear - bevel),
            (outer - corner, rear - corner), (outer - bevel, rear),
        ]
        if inner:
            profile.extend([
                (inner + bevel, rear), (inner + corner, rear - corner),
                (inner, rear - bevel), (inner, front + bevel),
                (inner + corner, front + corner), (inner + bevel, front),
            ])
        else:
            profile.extend([(0, rear), (0, front)])
        return self.lathe(profile, steps)

    def bead(self, radius, depth, size, steps=CIRCLE_STEPS, sections=8):
        profile = [(radius + size * cos(tau * i / sections),
                    depth + size * sin(tau * i / sections)) for i in range(sections)]
        return self.lathe(profile, steps)

    def relief(self, corners, offset):
        """Extrude a convex outline. Wind clockwise in the front view."""
        count = len(corners)
        points = [Vector(p) for p in corners]
        points += [p + Vector(offset) for p in points]
        faces = [tuple(reversed(range(count))), tuple(range(count, 2 * count))]
        for i in range(count):
            j = (i + 1) % count
            faces.append((i, j, j + count, i + count))
        self.add(points, faces)

    def index(self, angle, start, stop, width, depth):
        half_angle = width / (start + stop)
        self.relief([polar(radius, depth, theta) for radius, theta in (
            (start, angle - half_angle), (stop, angle - half_angle),
            (stop, angle + half_angle), (start, angle + half_angle),
        )], (0, 0.04, 0))

    def diamonds(self, radius, front, rear, columns, rows, height):
        """Two intersecting helical cuts leave flat-topped diamond lands."""
        pitch = (rear - front) / (rows + 1)
        for row in range(rows):
            depth = front + pitch * (row + 1)
            for i in range(columns):
                center = tau * (i + (row % 2) * 0.5) / columns
                points = []
                for fraction, lift in ((1.0, -0.04), (0.24, height)):
                    for side, axial in ((-1, 0), (0, -1), (1, 0), (0, 1)):
                        angle = center + side * fraction * pi / columns
                        points.append(polar(radius + lift, depth + axial * pitch * fraction, angle))
                self.add(points, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6),
                                  (3, 0, 4, 7), (4, 5, 6, 7), (3, 2, 1, 0)])
        return self


class Lettering:
    """Blender's built-in vector font, evaluated once per distinct glyph.

    The temporary font object is only a typesetting tool. The instrument
    contains actual mesh letters, so GLB viewers never need a font file.
    """

    def __init__(self, alphabet):
        curve = bpy.data.curves.new("Type pattern", "FONT")
        curve.size = 1.0
        curve.resolution_u = 5
        curve.extrude = 0.007
        obj = bpy.data.objects.new("Type pattern", curve)
        bpy.context.scene.collection.objects.link(obj)
        self.glyphs = {}
        try:
            for char in sorted(set(alphabet) - {" "}):
                curve.body = char
                depsgraph = bpy.context.evaluated_depsgraph_get()
                evaluated = obj.evaluated_get(depsgraph)
                mesh = evaluated.to_mesh()
                points = [tuple(vertex.co) for vertex in mesh.vertices]
                faces = [tuple(face.vertices) for face in mesh.polygons]
                evaluated.to_mesh_clear()
                left = min(x for x, _, _ in points)
                right = max(x for x, _, _ in points)
                self.glyphs[char] = ([(x - left, y, z) for x, y, z in points], faces, right - left)
        finally:
            bpy.data.objects.remove(obj, do_unlink=True)
            bpy.data.curves.remove(curve)
        self.cap = max(y for _, y, _ in self.glyphs["M"][0])

    def line(self, part, text, height, transform, tracking=0.16):
        """Lay out a centred line in mm and wrap it over the supplied surface."""
        scale = height / self.cap
        widths = [self.glyphs[c][2] * scale if c != " " else height * 0.42 for c in text]
        gap = tracking * height
        pen = -(sum(widths) + gap * (len(widths) - 1)) / 2
        for char, width in zip(text, widths):
            if char != " ":
                points, faces, _ = self.glyphs[char]
                part.add([transform(pen + x * scale, (y - self.cap / 2) * scale, z * scale)
                          for x, y, z in points], faces)
            pen += width + gap

    def arc(self, part, text, height, radius, degrees, depth, tracking=0.16, lower=False):
        direction = -1 if lower else 1
        center = radians(degrees)

        def wrap(across, up, relief):
            return polar(radius + direction * up, depth - relief,
                         center + direction * across / radius)

        self.line(part, text, height, wrap, tracking)
