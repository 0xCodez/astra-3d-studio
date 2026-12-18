import {
  Color, DirectionalLight, DoubleSide, Fog, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, PMREMGenerator, Scene, Vector3,
} from 'three';

// Light cards only enter the reflection capture. Their colors are linear RGB.
function environment(renderer) {
  const room = new Scene();
  room.background = new Color(.008, .014, .018);
  const sheet = new PlaneGeometry();
  function card(x, y, z, width, height, angle, rgb) {
    const panel = new Mesh(sheet, new MeshBasicMaterial({
      color: new Color(...rgb), side: DoubleSide, toneMapped: false,
    }));
    panel.position.set(x, y, z).setLength(4);
    panel.lookAt(0, 0, 0);
    panel.rotateZ(angle);
    panel.scale.set(width, height, 1);
    room.add(panel);
  }
  card(-.72, .35, .63, 2.6, 6, -.18, [5.3, 4.45, 3.12]);
  card(.82, .14, .32, .82, 5.8, .13, [3.2, 5.4, 5.9]);
  card(-.3, .96, -.64, 6, 1.5, -.1, [4.4, 6.2, 8.2]);
  card(.64, .3, -.66, 3, 4, 0, [1.62, .72, .31]);
  card(-.26, -.19, .95, 3.5, 1.9, -.22, [1.59, 1.12, .74]);
  card(.24, .95, .47, 3.3, .46, 0, [4.9, 4.62, 4.09]);
  const filter = new PMREMGenerator(renderer);
  const result = filter.fromScene(room, .015, .05, 20, { size: 128 });
  filter.dispose();
  room.children.forEach(panel => panel.material.dispose());
  sheet.dispose();
  return result.texture;
}

function table() {
  const material = new MeshStandardMaterial({
    color: new Color(.025, .034, .034), roughness: .76, envMapIntensity: .21,
  });
  material.allowOverride = false;
  // Keep a soft, local contact band under the 61 mm radius foot.
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec2 surface;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n surface = position.xy;'
    );
    shader.fragmentShader = 'varying vec2 surface;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>', `
        float radius = length(surface);
        float contact = smoothstep(.057,.092,radius);
        float pool = exp(-dot(surface,surface) * 7.5);
        outgoingLight *= (.06 + .94 * contact) * (.12 + .88 * pool);
        #include <opaque_fragment>`
    );
  };
  const floor = new Mesh(new PlaneGeometry(10, 10), material);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  return floor;
}

export function defaultView() {
  return { target: new Vector3(0, .143, 0), eye: new Vector3(.334, .314, .67), fov: 27 };
}

export function lightScene({ scene, renderer, camera }) {
  const view = defaultView();
  camera.near = .01;
  camera.far = 8;
  renderer.toneMappingExposure = .98;
  scene.background = new Color(.005, .009, .011);
  scene.fog = new Fog(scene.background, .97, 1.53);
  scene.environment = environment(renderer);
  scene.environmentIntensity = .68;
  const key = new DirectionalLight(new Color(1, .86, .71), 2);
  key.position.set(-.25, .68, .45);
  key.target.position.copy(view.target);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 4;
  key.shadow.normalBias = .00015;
  key.shadow.bias = -.00012;
  Object.assign(key.shadow.camera, {
    near: .03, far: 1.6, left: -.29, right: .29, top: .29, bottom: -.29,
  });
  key.shadow.camera.updateProjectionMatrix();
  const rim = new DirectionalLight(new Color(.41, .75, 1), 1.2);
  rim.position.set(.38, .34, -.67);
  scene.add(table(), key, key.target, rim);
  return view;
}
