import * as THREE from 'three';
import { SIZE } from './lamp.js';

// Working space is linear sRGB. Preserve a common radiance scale for the
// diffuser, room and reflections until the final display transform.
const LUMENS = 420;
const OPAL_AREA = .25; // m², outer dome and lower diffuser
const WHITE = 190; // cd/m² per scene-linear unit, before the film curve
const TINT = new THREE.Vector3(1, .535, .206);
const LUMA = TINT.dot(new THREE.Vector3(.2126, .7152, .0722));
export const EMISSION = TINT.multiplyScalar(LUMENS / (Math.PI * OPAL_AREA * WHITE * LUMA));

function mulberry32(seed) {
  return () => {
    let next = seed += 0x6d2b79f5;
    next = Math.imul(next ^ next >>> 15, next | 1);
    next ^= next + Math.imul(next ^ next >>> 7, next | 61);
    return ((next ^ next >>> 14) >>> 0) / 4294967296;
  };
}

// Four independent channels of tileable lattice noise. Mips automatically
// suppress tool marks smaller than a pixel as the lens pulls back.
export function makeNoise(seed) {
  const random = mulberry32(seed);
  const pixels = new Uint8Array(256 * 256 * 4);
  for (let i = 0; i < pixels.length; i++) pixels[i] = random() * 256;
  const texture = new THREE.DataTexture(pixels, 256, 256);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export const noiseGLSL = /* glsl */`
  uniform sampler2D uNoise;
  vec4 grain(vec2 p) { return texture2D(uNoise, (p + .5) / 256.); }
  float cloud(vec2 p) {
    return dot(vec4(grain(p).x, grain(p * 2.06).y, grain(p * 4.3).z,
                    grain(p * 8.91).w), vec4(.49, .27, .16, .08));
  }
`;

// A real GGX-prefiltered lighting probe, rendered from analytic studio cards.
// Varying widths break up the highlights on the shoulder and fluted glass.
export function makeEnvironment(renderer) {
  const room = new THREE.Scene();
  const enclosure = new THREE.Mesh(new THREE.BoxGeometry(8, 8, 8), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: /* glsl */`
      varying vec3 vRay;
      void main() {
        vRay = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: /* glsl */`
      varying vec3 vRay;
      // Perspective projection onto a vertical flag facing the origin.
      float card(vec3 d, vec2 axis, vec2 size, float rise, float feather) {
        vec2 facing = normalize(axis);
        float cosine = dot(d.xz, facing);
        vec2 p = vec2(dot(d.xz, vec2(-facing.y, facing.x)), d.y) / max(.001, cosine);
        vec2 edge = abs(p - vec2(0., rise)) - size;
        return step(.0, cosine) * (1. - smoothstep(-feather, feather, max(edge.x, edge.y)));
      }
      void main() {
        vec3 d = normalize(vRay);
        vec3 radiance = mix(vec3(.006, .004, .004), vec3(.026, .043, .053),
                            smoothstep(-.48, .56, d.y));
        // Cool high window to camera left. Split it with narrow mullions.
        vec3 sky = vec3(.78, .89, 1.);
        radiance += sky * 2.4 * card(d, vec2(-.9, .58), vec2(.32, .62), .44, .06);
        radiance += sky * 9.8 * card(d, vec2(-1., .18), vec2(.07, .72), .48, .015);
        radiance += sky * 6.2 * card(d, vec2(-1., -.42), vec2(.15, .52), .22, .06);
        // Tall warm rim, thin kicker, bounce card and top silk.
        radiance += vec3(8.2, 5.83, 3.4) * card(d, vec2(.65, -.85), vec2(.22, .87), .25, .08);
        radiance += vec3(12., 9.8, 6.4) * card(d, vec2(1., .17), vec2(.038, .61), .33, .021);
        radiance += vec3(.47, .39, .28) * card(d, vec2(.8, 1.), vec2(.23, .4), .08, .08);
        radiance += vec3(1.15, .93, .73) * smoothstep(.79, .95, dot(d, normalize(vec3(.1, 1., -.35))));
        gl_FragColor = vec4(radiance, 1.);
      }
    `,
  }));
  room.add(enclosure);
  // This room has no tiny or high-energy emitters. A 128 px cube and a
  // 64-point GGX spiral resolve its cards without a full HDRI prefilter.
  const size = 128;
  const levels = 4;
  const options = { type: THREE.HalfFloatType, depthBuffer: false,
    minFilter: THREE.LinearMipmapLinearFilter, colorSpace: THREE.LinearSRGBColorSpace };
  const source = new THREE.WebGLCubeRenderTarget(size, { ...options, generateMipmaps: true });
  const camera = new THREE.CubeCamera(.1, 10, source);
  camera.update(renderer, room);
  const probe = new THREE.WebGLCubeRenderTarget(size, { ...options, generateMipmaps: false });
  probe.texture.isPMREMTexture = true;
  for (let level = 0; level <= levels; level++) {
    probe.texture.mipmaps.push({ width: size >> level, height: size >> level });
  }
  const cards = enclosure.material;
  enclosure.material = new THREE.ShaderMaterial({
    side: THREE.BackSide, vertexShader: cards.vertexShader,
    uniforms: { uCards: { value: source.texture }, uRoughness: { value: 0 } },
    fragmentShader: /* glsl */`
      varying vec3 vRay;
      uniform samplerCube uCards;
      uniform float uRoughness;
      void main() {
        vec3 n = normalize(vRay);
        if (uRoughness == 0.) { gl_FragColor = textureLod(uCards, n, 0.); return; }
        vec3 up = abs(n.y) > .99 ? vec3(1., 0., 0.) : vec3(0., 1., 0.);
        vec3 tangent = normalize(cross(up, n));
        vec3 bitangent = cross(n, tangent);
        float alpha = uRoughness * uRoughness;
        vec3 sum = vec3(0.);
        float weight = 0.;
        for (int i = 0; i < 64; ++i) {
          float u = (float(i) + .5) / 64.;
          float angle = 2.39996323 * float(i);
          // Sample GGX half-vector slopes with view = normal. Use coarser
          // source levels where each point represents a larger solid angle.
          float slope = alpha * sqrt(u / (1. - u));
          vec3 h = normalize(n + slope * (cos(angle) * tangent + sin(angle) * bitangent));
          vec3 ray = reflect(-n, h);
          float cosine = max(0., dot(n, ray));
          float lod = log2(39.2 * alpha / (1. - u + u * alpha * alpha));
          sum += textureLod(uCards, ray, max(0., lod)).rgb * cosine;
          weight += cosine;
        }
        gl_FragColor = vec4(sum / weight, 1.);
      }
    `,
  });
  camera.renderTarget = probe;
  for (let level = 0; level <= levels; level++) {
    camera.activeMipmapLevel = level;
    probe.viewport.set(0, 0, size >> level, size >> level);
    enclosure.material.uniforms.uRoughness.value = THREE.PMREMGenerator.lodToRoughness(level, levels);
    camera.update(renderer, room);
  }
  source.dispose();
  cards.dispose();
  enclosure.material.dispose();
  enclosure.geometry.dispose();
  return probe;
}

const surfaceVaryings = /* glsl */`
  varying vec3 vLocal;
  varying vec3 vRoom;
  varying float vVisibility;
`;

const patina = /* glsl */`
  // The rolled edge keeps a finer polish than the broad oxidised sections.
  vec2 p = vLocal.xz + vLocal.y * vec2(.57, -.91);
  float run = vLocal.y + .37 * length(vLocal.xz);
  float brush = grain(vec2(p.x * 40., run * 3200.)).z - .5;
  float age = cloud(p * 73.) * .41 + cloud(p * 425.) * .59;
  float oxide = smoothstep(.5, .83, age) * uAge;
  float pits = grain(p * 2100.).x - .5;
  diffuseColor.rgb *= (.84 + .32 * age + brush * .19 + pits * .12);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.042, .076, .068), oxide * .78);
  metalnessFactor *= 1. - oxide * .58;
  roughnessFactor = clamp(roughnessFactor + oxide * .22 + .092 * brush + .046 * pits, .06, .96);
`;

const timber = /* glsl */`
  // Off-axis growth rings cut by the changing radius of the turning.
  vec2 cut = vLocal.xz + vec2(.027, -.036) + vLocal.y * vec2(-.16, .07);
  float warp = cloud(cut * 71. + vLocal.y * 5.) - .5;
  float ring = length(cut) * 366. + 1.31 * warp + .34 * sin(vLocal.y * 41.);
  float latewood = smoothstep(.43, .99, sin(6.283185 * ring));
  latewood = mix(latewood, .23, smoothstep(.1, .68, fwidth(ring)));
  vec2 fibres = vec2(vLocal.x + .36 * vLocal.z + warp * .005, vLocal.y);
  float fibre = grain(fibres * vec2(2240., 185.)).r - .5;
  float tone = cloud(fibres * vec2(312., 21.)) + .56 * fibre - .215 * latewood;
  float curl = .68 + .62 * cloud(vec2(ring * .31, vLocal.y * 28.));
  diffuseColor.rgb *= mix(vec3(.22, .14, .13), vec3(1.78, 2.08, 1.94), saturate(tone)) * curl;
  roughnessFactor += .16 * fibre + .037 * latewood;
  woodPore = .067 * fibre + .021 * latewood;
`;

const braid = /* glsl */`
  // A pair of crossing twills. Integrate the weave out at a distance.
  vec2 weave = vLocal.xy * vec2(465., 10.);
  float contrast = 1. - smoothstep(.15, .7, max(fwidth(weave.x), fwidth(weave.y)));
  float thread = cos(6.283185 * (weave.x + weave.y)) * cos(6.283185 * (weave.x - weave.y));
  diffuseColor.rgb *= 1. + .6 * thread * contrast;
  roughnessFactor += .17 * thread * contrast;
`;

// Approximate the broad emitter as a disk. The diffuse term uses its projected
// solid angle. For specular, intersect the reflected ray with the same disk,
// widening the penumbra by the material's GGX roughness. No singular point light.
const diskLight = /* glsl */`
  vec3 N = transformNormalByInverseViewMatrix(normal, viewMatrix);
  vec3 V = normalize(cameraPosition - vRoom);
  vec3 toDisk = vec3(0., ${SIZE.diffuser}, 0.) - vRoom;
  float h = toDisk.y;
  if (h > 0.) {
    float radius = .162;
    float form = radius * radius / (dot(toDisk, toDisk) + radius * radius);
    float wrap = sqrt(form) * .34;
    float incidence = saturate((dot(N, normalize(toDisk)) + wrap) / (1. + wrap));
    float falloff = smoothstep(0., .021, h);
    vec3 source = uEmission * falloff;
    reflectedLight.directDiffuse += source * material.diffuseContribution * form * incidence;

    vec3 ray = reflect(-V, N);
    float reach = h / max(ray.y, .001);
    float hit = length(ray.xz * reach - toDisk.xz);
    float penumbra = .006 + reach * (material.roughness * material.roughness) * 1.8;
    float aperture = 1. - smoothstep(radius - penumbra, radius + penumbra, hit);
    float socket = smoothstep(.008 - penumbra, .043 + .68 * penumbra, hit);
    aperture *= smoothstep(.0, .11, ray.y) * socket;
    vec3 fresnel = F_Schlick(material.specularColorBlended, 1., saturate(dot(V, N)));
    reflectedLight.directSpecular += source * fresnel * aperture * (1. - .84 * material.roughness);
  }
`;

// Opaque opal is a scattering diffuser. Estimate the exitance along each
// pressed channel and attenuate the longer paths toward the edge and ferrule.
const opalLight = /* glsl */`
  float radius = length(vLocal.xz);
  float phase = atan(vLocal.x, vLocal.z) * ${SIZE.flutes}.;
  float fade = smoothstep(.246, .256, vLocal.y) * smoothstep(.025, .055, radius);
  float crest = cos(phase) * fade;
  float valley = pow(max(-crest, 0.), 4.);
  float facing = saturate(dot(normal, normalize(vViewPosition)));
  float path = .235 + .765 * pow(facing, 1.18);
  float height = (vLocal.y - .235) / .163;
  float centre = exp(-pow(abs(height - .408) * 2.93, 2.));
  float collar = 1. - .67 * smoothstep(.878, .995, height);
  float roll = 1. - .49 * exp(-pow(abs(vLocal.y - .235) / .006, 2.));
  float ribs = 1. + crest * .145 - valley * .33;
  float scatter = (.36 + .535 * centre) * path * ribs * collar * roll;
  float lower = 1. - smoothstep(.229, .234, vLocal.y);
  scatter = mix(scatter, .98 - .45 * smoothstep(.07, .16, radius), lower);
  vec3 honey = mix(vec3(1., .47, .22), vec3(1., 1.015, 1.11), saturate(scatter));
  totalEmissiveRadiance += uEmission * honey * scatter;
  float power = saturate(uEmission.r * .4);
  reflectedLight.indirectDiffuse *= (.77 + .23 * ribs) * (1. - .7 * power);
  reflectedLight.indirectSpecular *= 1.47 + .68 * power;
`;

// A draw-uniform switch lets all five finishes share one shader program.
// The branches are coherent across the draw, including the texture gradients.
const FINISH = { clay: 0, metal: 1, wood: 2, cord: 3, glass: 4 };
const finishCode = Object.entries(FINISH)
  .map(([name, id]) => `const int VESPER_${name.toUpperCase()} = ${id};`).join('\n');

function surface(kind, uniforms, settings, age = 0) {
  const material = new THREE.MeshStandardMaterial(settings);
  material.customProgramCacheKey = () => 'vesper';
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms, { uAge: { value: age }, uKind: { value: FINISH[kind] } });
    const shared = surfaceVaryings + finishCode + '\nuniform int uKind;\n';
    shader.vertexShader = shared + 'attribute float visibility;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', /* glsl */`
        #include <begin_vertex>
        vRoom = (modelMatrix * vec4(position, 1.)).xyz;
        vLocal = uKind == VESPER_CORD ? vec3(uv, 0.) : position;
        vVisibility = visibility;
      `);
    shader.fragmentShader = shared + noiseGLSL + /* glsl */`
        uniform float uAge;
        uniform vec3 uEmission;
      ` + shader.fragmentShader
      .replace('#include <metalnessmap_fragment>', /* glsl */`
        #include <metalnessmap_fragment>
        float woodPore = 0.;
        if (uKind == VESPER_METAL) { ${patina} }
        if (uKind == VESPER_WOOD) { ${timber} }
        if (uKind == VESPER_CORD) { ${braid} }
      `)
      .replace('#include <normal_fragment_maps>', /* glsl */`
        #include <normal_fragment_maps>
        if (uKind == VESPER_WOOD) {
          vec3 tangent = normalize(vec3(vLocal.z, 0., -vLocal.x));
          normal = normalize(normal + (mat3(viewMatrix) * tangent) * woodPore);
        }
      `)
      .replace('#include <lights_fragment_end>', /* glsl */`
        #include <lights_fragment_end>
        if (uKind == VESPER_GLASS) { ${opalLight} }
        else if (uKind != VESPER_CLAY) { ${diskLight} }
      `)
      .replace('#include <opaque_fragment>', /* glsl */`
        outgoingLight *= vVisibility;
        #include <opaque_fragment>
      `);
  };
  return material;
}

export function createFinishes(uniforms) {
  return {
    glass: surface('glass', uniforms, { color: '#ece2cc', roughness: .101 }),
    bronze: surface('metal', uniforms, { color: '#9c7651', metalness: .89, roughness: .31 }, 1),
    gold: surface('metal', uniforms, { color: '#efc281', metalness: .97, roughness: .2 }, .2),
    dark: surface('metal', uniforms, { color: '#594638', metalness: .83, roughness: .42 }, .83),
    walnut: surface('wood', uniforms, { color: '#65361f', roughness: .296 }),
    cord: surface('cord', uniforms, { color: '#201916', roughness: .76 }),
    clay: surface('clay', uniforms, { color: '#c5bbae', roughness: .84 }),
    mask: new THREE.MeshBasicMaterial({
      color: '#142329', polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
    }),
    lines: new THREE.LineBasicMaterial({ color: '#b3dbdb' }),
  };
}
