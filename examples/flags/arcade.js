// A miniature gallery beyond the standards. All arcades, openings, beads,
// pendants and floor lines are geometry. Cache the out-of-focus layer when
// the camera stops, so animating the silk needs no scenery traversal.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { paint, TAU, mulberry32 } from './tokens.js';

function gallery(seed) {
  const random = mulberry32(seed);
  const pieces = [];
  const basalt = paint('smoked').multiplyScalar(.31);
  const limestone = paint('stone').multiplyScalar(.48);
  const gilt = paint('bronze').multiplyScalar(.85);
  const shadow = paint('iron').multiplyScalar(.133);
  const milk = paint('glint').multiplyScalar(.83);
  const ochre = paint('worklight');
  const normal = new THREE.Vector3(), color = new THREE.Color();
  const sun = new THREE.Vector3(-.77,.42,.47).normalize();
  function add(geometry, swatch, x, y, z, emissive = false, rotation = 0) {
    geometry.rotateZ(rotation);
    geometry.translate(x,y,z);
    const { position, normal: directions } = geometry.attributes;
    const tint = new Float32Array(position.count*3);
    for (let i=0; i<position.count; i++) {
      normal.fromBufferAttribute(directions,i);
      color.copy(swatch);
      if (!emissive) {
        const direct = Math.max(0,normal.dot(sun));
        const window = .83+.17*Math.cos(position.getX(i)*1.92 + position.getY(i)*.68);
        color.multiplyScalar((.225+.735*direct+.08*normal.y)*window);
      }
      color.toArray(tint,i*3);
    }
    geometry.setAttribute('color',new THREE.BufferAttribute(tint,3));
    geometry.deleteAttribute('uv');
    pieces.push(geometry);
  }
  const block=(x,y,z,w,h,d,tint,lit=false,angle=0)=>
    add(new THREE.BoxGeometry(w,h,d),tint,x,y,z,lit,angle);
  const ring=(x,y,z,r,tube,tint,span=TAU)=>
    add(new THREE.TorusGeometry(r,tube,6,42,span),tint,x,y,z);
  const orb=(x,y,z,r,tint)=>add(new THREE.SphereGeometry(r,12,9),tint,x,y,z,true);
  const floor=-2.11, spacing=3.14;
  block(0,floor-.12,-6,45,.24,32,basalt);
  block(0,5.7,-6,48,.12,32,shadow);
  block(0,1,-15.17,88,20,.2,paint('sky').multiplyScalar(.086),true);
  for(let i=-17;i<=17;i++)block(i*.8,floor+.001,-5,.016,.006,24,gilt);
  for(let i=-12;i<4;i++)block(0,floor+.001,i*1.51,50,.006,.02,gilt);
  // Root the luminous transoms behind the pillars. Warm glass alternates
  // with shaded stone, giving a different silhouette at every orbit angle.
  for(let i=-8;i<=8;i++){
    const x=i*spacing, middle=x+spacing*.5;
    const cold=THREE.MathUtils.euclideanModulo(i,3)===1;
    const glass = (cold ? paint('sky') : paint('noon')).multiplyScalar(cold ? .23 : .68);
    block(middle,1.76,-12.36,2.39,5.4,.087,glass,true);
    block(middle,-.38,-12.23,2.42,1.75,.098,basalt);
    for(let j=-2;j<=2;j++) {
      block(middle+j*.39,1.94,-12.21,.071,5,.12,basalt);
      block(middle+j*.39,.1,-12.18,.025,4,.13,gilt);
    }
    for(let j=0;j<5;j++)block(middle,j*.9,-12.16,2.41,.052,.11,shadow);
    for(const z of [-9.76,-5.26]){
      const near=z>-8;
      const pier=near?basalt:limestone;
      block(x,.09,z,.74,4.39,.89,pier);
      block(x,-1.58,z,1.08,1.05,1.13,shadow);
      for(const y of [-1.09,-.97,1.55,1.65,1.93,2.1]){
        block(x,y,z,.994,.103,1.14,pier);
        block(x,y+.06,z,1.006,.026,1.159,gilt);
      }
      for(let j=-3;j<=3;j++) {
        const piece = new THREE.CylinderGeometry(.054,.065,2.44,8);
        add(piece,j%3===0?gilt:pier,x+j*.103,.289,z+.451);
      }
      const radius=spacing*.5;
      ring(middle,1.97,z,radius,.284,pier,Math.PI);
      ring(middle,1.97,z+.23,radius-.24,.032,gilt,Math.PI);
      ring(middle,1.97,z+.26,radius+.21,.073,limestone,Math.PI);
      for(let j=1;j<18;j++) {
        const theta=j*Math.PI/18;
        block(middle+radius*Math.cos(theta),1.97+radius*Math.sin(theta),z+.255,
          .49,.056,.098,gilt,false,theta);
      }
      block(middle,4.74,z,spacing,2.21,.86,basalt);
      for(const height of [3.69,3.84,4.35]) block(middle,height,z,spacing,.063,.98,gilt);
      // A low dado and handrail keep the lower edge legible behind the point.
      block(middle,-1.83,z,spacing,.53,.46,limestone);
      block(middle,-.96,z,spacing,.087,.22,gilt);
      for(let j=-3;j<=3;j++)block(middle+j*.297,-1.26,z,.062,.6,.14,basalt);
      if(near){
        const height=-.528+.11*Math.sin(i*2.8);
        block(x,height-.18,z+.58,.055,.62,.17,gilt);
        block(x,height-.12,z+.754,.352,.057,.33,gilt);
        orb(x,height+.019,z+.746,.116,ochre);
        orb(x,height+.042,z+.785,.088,milk);
        for(let j=0;j<6;j++){
          const a=j*TAU/6;
          orb(x+.156*Math.cos(a),height+.032,z+.745+.156*Math.sin(a),.022,ochre);
        }
      }
    }
    // Pinpricks picked out by the lens. Their placement is seeded.
    for(let j=0;j<10;j++){
      const theta=(.075+.85*random())*Math.PI;
      const radius=1.12+.29*random();
      orb(middle+radius*Math.cos(theta),1.6+Math.sin(theta)*radius,-7.8,
          .025+.032*random(),j%3?ochre:milk);
    }
    for(let j=0;j<7;j++){
      orb(middle+(random()-.5)*2.21,-.826+.65*random(),-8.31,.026+.048*random(),ochre);
    }
  }
  const scene=new THREE.Scene();
  scene.background=shadow;
  const model=mergeGeometries(pieces);
  pieces.forEach(piece=>piece.dispose());
  scene.add(new THREE.Mesh(model,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide})));
  return scene;
}

const defocus = /* glsl */`
  varying vec2 vUv;
  uniform sampler2D uRoom; // cached loggia in linear light
  uniform vec2 uBlur;      // lens disk radius / viewport size
  uniform float uLevel;    // prefilter for the spacing between disk samples
  uniform int uMode;       // final or neutral diagnostic surround
  void main(){
    vec2 uv=vUv;
    float edge=dot(uv-.5,uv-.5);
    vec3 color;
    if(uMode==0) {
      vec3 total=vec3(0.);
      float sum=0.;
      vec2 ray=vec2(.81,.586);
      for(int i=0; i<29; i++){
        vec2 point=uv+ray*uBlur*sqrt((float(i)+.25)/29.);
        vec3 light=texture2D(uRoom,point,uLevel).rgb;
        float brightest=max(light.x,max(light.y,light.z));
        float weight=1.+brightest*brightest*3.5;
        total+=light*weight;
        sum+=weight;
        ray=mat2(-.73737,.67549,-.67549,-.73737)*ray;
      }
      color=total/sum;
      color=mix(color,vec3(.094,.123,.132),.136);
      color*=1.26-.75*edge;
    } else {
      vec3 base=uMode==1?vec3(.142,.171,.185):vec3(.021,.036,.047);
      color=base*(1.-1.25*edge+.16*uv.y);
    }
    gl_FragColor=vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function arcade(renderer,seed){
  const room=gallery(seed);
  const plate=new THREE.WebGLRenderTarget(1,1,{
    depthBuffer:true, generateMipmaps:true, minFilter:THREE.LinearMipmapLinearFilter,
  });
  const backdrop=new THREE.WebGLRenderTarget(1,1,{depthBuffer:false});
  const uniforms={uRoom:{value:plate.texture},uBlur:{value:new THREE.Vector2()},uMode:{value:0},uLevel:{value:0}};
  const vertexShader=`varying vec2 vUv;
    void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
  const diffuse=new FullScreenQuad(new THREE.ShaderMaterial({
    vertexShader,fragmentShader:defocus,uniforms,depthTest:false,depthWrite:false,
  }));
  const projection=new FullScreenQuad(new THREE.ShaderMaterial({
    vertexShader,uniforms:{uPlate:{value:backdrop.texture}},depthWrite:false,depthTest:false,
    fragmentShader:`varying vec2 vUv;
    uniform sampler2D uPlate; // prefiltered background at half resolution
    void main(){
      gl_FragColor=texture2D(uPlate,vUv);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  }));
  let redraw=true;
  return {
    resize(width,height) {
      const factor=Math.min(.58,780/Math.max(width,height));
      const dimensions=[Math.max(1,Math.round(width*factor)),Math.max(1,Math.round(height*factor))];
      plate.setSize(...dimensions);backdrop.setSize(...dimensions);
      redraw=true;
    },
    draw(camera,mode,macro,changed) {
      if (changed || redraw) {
        redraw=false;
        if(mode===0){
          renderer.setRenderTarget(plate);
          renderer.clear();
          renderer.render(room,camera);
        }
        const radius=THREE.MathUtils.lerp(.009,.024,macro)*backdrop.height;
        uniforms.uBlur.value.set(radius/backdrop.width,radius/backdrop.height);
        uniforms.uLevel.value=Math.log2(Math.max(1,radius*.36));
        uniforms.uMode.value=mode;
        renderer.setRenderTarget(backdrop);
        diffuse.render(renderer);
        renderer.setRenderTarget(null);
      }
      projection.render(renderer);
    },
  };
}
