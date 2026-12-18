import { LOOM } from './loom.js';
import { CUT } from './crests.js';

// The inspection grid has the same coordinates on all three render passes.
const common = /* glsl */`
  varying vec3 vWorld, vFace, vWarp, vWeft;
  varying vec2 vTile, vGrid;
  varying float vKind, vLight;
  const float WIDTH = ${LOOM.width.toFixed(6)};
  const float MARGIN = ${LOOM.margin.toFixed(6)};
  const float SPACING = (WIDTH - 2. * MARGIN) / ${(LOOM.loops - 1).toFixed(1)};
  const float PIN_HALF = .5 * ${LOOM.strap.toFixed(6)} / SPACING;
  float hem(float u) {
    return (${CUT.shoulder}. + ${CUT.tip-CUT.shoulder}. * (1. - abs(2.*u - 1.))) / ${CUT.height}.;
  }
`;

export const silkVertex = common + /* glsl */`
  attribute float kind;      // 0 cloth, 1 piping, 2 brass, 3 enamel, 4 tape, 5 rope
  attribute vec2 guide;      // intervals between selected rows and columns
  uniform float uTime;       // position in a 12-second period, radians
  uniform float uWind;       // normalised gust strength, zero for a still
  uniform float uPhase;      // delay across the arcade, radians
  const float PI = 3.14159265359;
  const float LENGTH = ${LOOM.height.toFixed(6)};
  const float TOP = ${(LOOM.bar - LOOM.neck).toFixed(6)};

  vec3 drape(vec2 textile) {
    float u = textile.x;
    float drop = textile.y;
    float below = drop * LENGTH;
    float bay = (u*WIDTH - MARGIN) / SPACING;
    float gathers = smoothstep(.047, .38, below);
    float loose = smoothstep(.11, 1.07, drop);
    float hanging = clamp((abs(fract(bay + .5) - .5) - PIN_HALF) / (.5 - PIN_HALF), 0., 1.);
    float sag = .008 * smoothstep(0., 1., hanging) * (1. - gathers);
    float phase = uPhase + .97*u;
    float gust = uWind * (.71 + .19*sin(2.*uTime + phase - 2.9*drop)
                              + .10*sin(3.*uTime - 5.7*drop + phase*.73));
    float front = 5.*uTime - 7.55*drop + phase + 1.9*u;
    float eddy = 7.*uTime - 12.91*drop + 2.14*phase - 2.77*u;
    float furrow = PI*bay - 1.2*drop + .33*sin(drop*4.71 + uPhase)
                   + gust*(.51*sin(front) + .29*sin(eddy));
    float pleat = .045*sin(furrow + .54) + .016*sin(1.96*furrow + 1.24)
                  + .0085*sin(2.*PI*bay + 4.6*drop + phase);
    float diagonal = .012*sin(8.2*u - 18.*drop + uPhase + .61*gust*sin(eddy));
    float body = .91 + .19*cos(6.1*drop - uPhase);
    // The free point catches a crosswind with a low-frequency swing.
    float sweep = loose * gust * sin(uTime) * sin(3.*uTime-5.1*drop+phase);
    float z = .071*sweep + gathers * (pleat*body + diagonal)
            + loose * gust * (.326 + .158*sin(front) + .046*sin(eddy));
    float x = .137*sweep + WIDTH*(u-.5)*(1.-.034*gathers) + loose*gust*(.192+.082*sin(front-.6));
    // A raised trailing tip shortens the projected drop. The change of
    // length is an artistic approximation; no external solver is running.
    float lift = loose * gust * (.043 + .046*sin(front-.61) + .022*sin(eddy+5.*u));
    float y = TOP - below - sag + .21*z*z + lift;
    return vec3(x, y, z);
  }

  void main() {
    vKind = kind;
    vGrid = guide;
    vTile = uv;
    vLight = 1.;
    vec3 point = position;
    vec3 face = normal;
    vec3 warp = vec3(0., -1., 0.);
    vec3 weft = vec3(1., 0., 0.);
    if (kind < 1.5) {
      // Use unwound distance so the V-cut does not distort the round crest.
      vTile.y *= hem(vTile.x);
      vec2 dx = vec2(.0014,0.);
      vec2 dy = vec2(0.,.00072);
      point = drape(vTile);
      // Take derivatives at constant pattern height, independent of how
      // the last rows of triangles converge at the bottom chevron.
      weft = normalize(drape(vTile+dx) - drape(vTile-dx));
      warp = normalize(drape(vTile+dy) - drape(vTile-dy));
      face = normalize(cross(warp, weft));
      float hollow = (drape(vTile+dx*43.).z + drape(vTile-dx*43.).z - 2.*point.z);
      vLight = (1. - .26*(1.-smoothstep(.0,.062,vTile.y))) * (1. - clamp(4.23*hollow, -.074, .27));
      if (kind>.5) {
        mat3 basis = mat3(weft,warp,face);
        point += basis * position;
        face = normalize(basis * normal);
      }
    }
    vFace = normalize(mat3(modelMatrix) * face);
    vWarp = normalize(mat3(modelMatrix) * warp);
    vWeft = normalize(mat3(modelMatrix) * weft);
    vWorld = (modelMatrix * vec4(point, 1.)).xyz;
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
  }
`;

export const silkFragment = common + /* glsl */`
  uniform vec3 uDye;          // dyed yarn, linear reflectance
  uniform vec3 uThread;       // embroidery base colour, linear
  uniform vec3 uGold;         // polished brass swatch from the local palette
  uniform vec3 uSky;          // cool window fill
  uniform float uMetal;       // gold-wrapped / dyed embroidery blend
  uniform sampler2D uCrest;   // single-channel design mask, mipmapped top down
  uniform int uPass;          // 0 beauty, 1 clay, 2 hidden-line inspection
  const float TAU = 6.28318530718;
  const vec3 KEY = vec3(-.774,.484,.407);
  const vec3 RIM = vec3(.760,.348,-.547);

  float bounded(float x) { return clamp(x,0.,1.); }
  float lozenge(float x) { return exp(-x*x); }
  float lineWeight(vec2 st, float pixels) {
    vec2 d = abs(fract(st+.5)-.5) / max(fwidth(st),vec2(.0001));
    return 1. - smoothstep(.0,pixels,min(d.x,d.y));
  }
  float strand(float phase, float offset) {
    // Differentiate the original coordinate. The offset can already
    // depend on a filtered strand, so taking its derivative is undefined.
    return sin(TAU*(phase+offset)) * (1.-smoothstep(.20,.62,fwidth(phase)));
  }
  float sineThread(float phase) { return strand(phase,0.); }
  // The reflectors sit in world space, so the highlight travels on the
  // turned pieces even when the cloth is completely still.
  vec3 brass(vec3 n, vec3 eye, float lacquer) {
    vec3 ray = reflect(-eye,n);
    float ceiling = .19 + .37*smoothstep(-.15,.82,ray.y);
    float floorLight = .49*lozenge((ray.y+.52)*3.5);
    float panel = 1.55*lozenge((ray.x+.54)*4.4) + 1.38*lozenge((ray.y-.55)*6.9);
    float strip = 3.7*lozenge((ray.y-.044)*32.) + 2.6*lozenge((ray.x-.86)*13.);
    float star = 4.12*pow(bounded(dot(ray,KEY)),32.);
    float lathe = 1.+.056*sineThread(vWorld.x*420.+vWorld.y*208.);
    vec3 dye = mix(uGold, vec3(.024,.037,.044), lacquer);
    vec3 color = dye*(ceiling + floorLight + panel + .32*strip)*lathe;
    return color + mix(uGold,vec3(1.),.33)*(star+.52*strip)*(.78-.65*lacquer);
  }

  vec3 silk(vec3 face, vec3 eye) {
    vec2 st = vTile;
    float pattern = texture2D(uCrest,st).r;
    // The red mask carries the damask at low values and the embroidery
    // at high values. Build a bevel one thread-width either side of its edge.
    vec2 pixel = 1. / vec2(${CUT.width*CUT.samples}.,${CUT.height*CUT.samples}.);
    vec2 width = max(pixel*1.55,fwidth(st)*.61);
    float a = texture2D(uCrest,st-vec2(width.x,0.)).r;
    float b = texture2D(uCrest,st+vec2(width.x,0.)).r;
    float c = texture2D(uCrest,st-vec2(0.,width.y)).r;
    float d = texture2D(uCrest,st+vec2(0.,width.y)).r;
    vec2 bevel = vec2(a-b,c-d)*min(vec2(1.),pixel*2./width);
    float brocade = smoothstep(.218,.81,pattern);
    float outline = bounded((a+b+c+d)*.61-pattern*2.29);
    float jacquard = bounded((pattern-.063)*11.);
    // Individual weft and warp strands give way to a smooth lobe in
    // the distance. Each frequency has its own derivative-based cut-off.
    vec2 count = st*vec2(458.,946.);
    float over = sineThread(count.x*.5 + count.y*.5);
    float warp = strand(count.x,.093*over);
    float weft = strand(count.y,.062*warp);
    float braid = sineThread(count.x*.512 + count.y*.307 + 1.72*sin(32.*st.y));
    float twill = sineThread(count.y*.227 - count.x*.377);
    float fleck = strand(count.x*.111 + count.y*.922,-.64*weft);
    float fiber = warp*.083+weft*.078+over*.075+twill*.051;
    float edge = min(min(st.x,1.-st.x),min(st.y*2.,(hem(st.x)-st.y)*2.));
    float seam = lozenge((edge-.021)*228.);
    float stitches = .45+.55*sineThread(st.y*236.+st.x*121.);
    float welt = seam*stitches;
    float ruffle = 1. + .028*sin(53.*st.y+13.*st.x);
    vec3 thread = uThread*ruffle*(.93+.129*braid+.064*fleck+.13*pattern);
    vec3 dye = uDye*(.94+fiber+.172*jacquard);
    vec3 diffuse = mix(dye,thread,brocade);
    diffuse = mix(diffuse,uGold,welt*.68);
    vec2 tooth = vec2(warp+.52*over,weft-.63*over)*.059 +
                 vec2(.038,.057)*twill + brocade*vec2(.11,-.137)*braid;
    vec3 normal = normalize(face+vWeft*(bevel.x*.46+tooth.x)+vWarp*(bevel.y*.46+tooth.y));
    float frontal = bounded(dot(normal,eye));
    float nL = dot(normal,KEY);
    float nR = dot(normal,RIM);
    float glancing = pow(1.-frontal,3.);
    float foil = brocade*uMetal;
    vec3 halfV = normalize(eye+KEY);
    float sheen = pow(bounded(dot(normal,halfV)),13.);
    float pile = pow(bounded(dot(normal,halfV)),48.);
    float ribbon = lozenge(dot(vWeft,halfV)*3.43);
    float stitch = lozenge((dot(normal,halfV)-.88)*11.);
    float satin = pow(bounded(1.-abs(dot(normal,halfV))),2.5);
    vec3 key = vec3(1.16,.951,.718);
    vec3 fill = (.20+.108*normal.y)*uSky + vec3(.026,.023,.028);
    vec3 light = fill + key*(1.67*max(0.,nL)+.086*max(-nL,0.));
    light += vec3(1.12,.715,.312)*(.42*max(0.,nR)+.178*max(0.,-nR));
    vec3 colour = diffuse*light*(1.-.453*outline);
    colour += diffuse*(.21*ribbon+.092*sheen+.034);
    colour += mix(uSky,diffuse,.57)*(.017*sheen+.178*glancing+.123*satin);
    colour += thread*(.11+.52*sheen+1.13*pile+.343*stitch)*foil*(1.+.29*braid);
    colour += key*(.047+.25*foil)*pile;
    // Thread-length shadow immediately underneath the upper fold and studs.
    float span = (st.x*WIDTH-MARGIN) / SPACING;
    float anchor = abs(fract(span+.5)-.5);
    float pinch = (1.-smoothstep(PIN_HALF,PIN_HALF+.1,anchor))*(1.-smoothstep(.014,.024,st.y));
    return colour*vLight*(1.-.42*pinch);
  }

  void main() {
    vec3 eye = normalize(cameraPosition-vWorld);
    vec3 face = normalize(vFace);
    if (dot(face,eye)<0.) face *= -1.;
    vec3 result;
    if (uPass==2) {
      float grid = lineWeight(vGrid,1.12);
      float edge = pow(1.-bounded(dot(eye,face)),2.7);
      vec3 line = vKind<.5 ? vec3(.37,.714,.784) : vec3(.945,.566,.229);
      result = mix(vec3(.017,.042,.049)*vLight,line,.072*edge+grid*.92);
    } else if (uPass==1) {
      float diffuse = bounded(dot(face,KEY));
      result = vec3(.40,.387,.355) * (.28+.063*face.y+1.22*diffuse+.23*bounded(dot(face,RIM)));
      result *= vLight;
    } else if (vKind<.5) {
      result = silk(face,eye);
    } else if (vKind>3.5 && vKind<4.5) {
      float ends = min(vTile.x,1.-vTile.x);
      float trim = lozenge((ends-.127)*49.) * (.82+.18*sineThread(vTile.y*39.));
      float stitch = .85+.12*sineThread(vTile.x*17.+.22*sin(vTile.y*118.));
      result = mix(uDye,uGold,trim)*stitch*(.37+1.25*bounded(dot(face,KEY)));
    } else if (vKind>4.5) {
      float spiral = sineThread(3.*vTile.x+vWorld.y*41.);
      result = uGold*(.36+.096*spiral)*(.52+.786*bounded(dot(face,KEY)));
    } else {
      result = brass(face,eye,step(2.5,vKind)) * (vKind < 1.5 ? .77 : 1.);
    }
    gl_FragColor = vec4(result,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
