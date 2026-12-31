import * as T from "three";
import { terrain, floor, wrap, delta, clamp, planes } from "../game/flight.js";
import places from "../world/places.json";
const { sin, cos, abs, hypot, max } = Math;
const noise = (n) => {
  let x = sin(n * 132.31) * 43758;
  return x - Math.floor(x);
};
const geo = [
  new T.ConeGeometry(0.5, 1, 5),
  new T.BoxGeometry(),
  new T.ConeGeometry(0.73, 1, 4),
  new T.CylinderGeometry(0.5, 0.5, 1, 8),
  new T.SphereGeometry(0.5, 8, 6),
];
const basic = new T.MeshStandardMaterial({ roughness: 1 });
function batch(g, list) {
  list.forEach((arr, i) => {
    if (!arr.length) return;
    let mesh = new T.InstancedMesh(geo[i], basic, arr.length),
      o = new T.Object3D();
    arr.forEach(([x, y, z, w, h, d, c, r = 0], j) => {
      o.position.set(x, y, z);
      o.scale.set(w, h, d);
      o.rotation.y = r;
      o.updateMatrix();
      mesh.setMatrixAt(j, o.matrix);
      mesh.setColorAt(j, new T.Color(c));
    });
    g.add(mesh);
  });
}
const colors = [
  "#32785a",
  "#75a453",
  "#dcb65a",
  "#57735b",
  "#827e73",
  "#e8eff0",
  "#ffe4a6",
  "#2a999a",
  "#533f3e",
  "#ff5b13",
].map((c) => new T.Color(c));
function tile(X, Z, n) {
  let g = new T.Group(),
    geometry = new T.PlaneGeometry(4000, 4000, n, n);
  geometry.rotateX(-Math.PI / 2);
  let pos = geometry.attributes.position,
    cols = [],
    objects = [[], [], [], [], []],
    blocks = [];
  for (let i = 0; i < pos.count; i++) {
    const x = X + pos.getX(i),
      z = Z + pos.getZ(i),
      h = terrain(x, z);
    pos.setY(i, h);
    let c =
      h <= 0
        ? 7
        : h < 28
          ? 6
          : z < 33000 && x > 76000
            ? hypot(x - 85000, z - 16000) < 500
              ? 9
              : 8
            : h > 2300
              ? 5
              : h > 1100
                ? 4
                : h > 550
                  ? 3
                  : z > 57000 &&
                      x < 49000 &&
                      sin(x * 0.002) * sin(z * 0.003) > 0.15
                    ? 2
                    : x < 30500 && z < 54000
                      ? 0
                      : 1;
    cols.push(
      ...colors[c]
        .clone()
        .multiplyScalar(0.74 + 0.4 * noise(x * 0.039 + z))
        .toArray(),
    );
  }
  geometry.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
  geometry.computeVertexNormals();
  g.add(
    new T.Mesh(
      geometry,
      new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
    ),
  );
  const add = (i, x, y, z, w, h, d, c, r) => {
    objects[i].push([x - X, y, z - Z, w, h, d, c, r]);
    if (h > 4) blocks.push([x, z, w / 2, d / 2, y + h / 2]);
  };
  const inside = (x, z) => abs(x - X) < 2000 && abs(z - Z) < 2000;
  let seed = X * 3 + Z * 7,
    rand = () => noise(++seed);
  if (n >= 32) {
    for (let i = 0; i < (X < 32000 ? 1400 : 660); i++) {
      let x = X + rand() * 4000 - 2000,
        z = Z + rand() * 4000 - 2000,
        h = terrain(x, z),
        s = 14 + rand() * 32;
      if (
        h < 25 ||
        h > 1950 ||
        sin(x * 0.006) + cos(z * 0.004) < -0.65 ||
        planes.some(
          ({ base: [a, b] }) =>
            (abs(x - a) < 230 && abs(z - b) < 1400) ||
            (abs(x - a) < 1400 && abs(z - b) < 180),
        )
      )
        continue;
      add(
        0,
        x,
        h + s * 0.37,
        z,
        s * 0.55,
        s,
        s * 0.55,
        rand() > 0.55 ? 0x14523f : 0x347646,
      );
    }
    for (const [
      i,
      {
        base: [x, z, , h],
      },
    ] of planes.entries())
      if (inside(x + 0.1, z + 0.1)) {
        if (i) {
          add(1, x, h + 0.25, z, 64, 0.5, 1840, i === 1 ? 0xbdb570 : 0x62666a);
          for (let j = -20; j <= 20; j++)
            for (let k of [-1, 1])
              add(1, x + k * 31, h + 0.7, z + j * 44, 1.7, 1, 7, 0xfff8ea);
        }
        add(1, x - 104, h + 11, z, 78, 22, 64, 0xdac295);
        add(2, x - 104, h + 28, z, 85, 14, 70, 0x963922, Math.PI / 4);
        add(3, x + 45, h + 9, z, 1, 19, 1, 0xf5edd6);
        add(1, x + 49, h + 17, z, 9, 2, 2, 0xe34721);
      }
    for (let p of places) {
      if (
        !inside(p.x + 0.1, p.z + 0.1) ||
        /机场|主峰|火山|草甸|草坡|林海|冰川|沙洲|湾$|海崖|花田|翠岭|月牙/.test(
          p.name,
        )
      )
        continue;
      let town = /城|村|小镇|码头/.test(p.name);
      for (let i = 0; i < (town ? 104 : 6); i++) {
        let x = p.x + (i ? rand() - 0.5 : 0) * 1050,
          z = p.z + (i ? rand() - 0.5 : 0) * 880,
          h = terrain(x, z);
        if (h < 0) continue;
        let w = i ? 25 + rand() * 43 : 70,
          v = i ? w * 0.55 : 110;
        add(
          i ? 1 : 3,
          x,
          h + v * 0.43,
          z,
          w,
          v * 1.2,
          w,
          i ? 0xffdfaa : 0xfff1de,
        );
        add(
          2,
          x,
          h + v * 1.02 + w * 0.32,
          z,
          w * 1.13,
          w * 0.67,
          w * 1.13,
          i ? 0xb34c2f : 0x604037,
          Math.PI / 4,
        );
        if (!i) add(3, x, h + v * 0.66, z, w + 2, 14, w + 2, 0xb8442e);
      }
    }
  }
  batch(g, objects);
  g.userData.blocks = blocks;
  return g;
}
export function landscape(scene) {
  const tiles = new Map(),
    sea = new T.Mesh(
      new T.PlaneGeometry(110000, 110000),
      new T.MeshPhongMaterial({
        color: 0x208ba8,
        shininess: 35,
        specular: 0x9bd4ea,
      }),
    );
  sea.rotation.x = -Math.PI / 2;
  scene.add(sea);
  const wave = { value: new T.Vector3() };
  sea.material.onBeforeCompile = (shader) => {
    shader.uniforms.wave = wave;
    shader.vertexShader =
      "varying vec3 surf;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nsurf=(modelMatrix*vec4(position,1.)).xyz;",
      );
    shader.fragmentShader =
      "varying vec3 surf; uniform vec3 wave;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
vec2 pos=surf.xz+wave.xy;
float t=wave.z;
float swell=sin(pos.x*.014+sin(pos.y*.031+t*.3))+cos(pos.y*.07+sin(pos.x*.034+t));
float glint=sin(pos.y*.41+sin(pos.x*.108+t)+swell+t*1.8);
float depth=clamp(length(vViewPosition)/6000.,0.,1.);
diffuseColor.rgb=mix(vec3(.013,.29,.31),vec3(.045,.21,.39),depth)+.022*swell+(.5+.5*glint)*.04;
diffuseColor.rgb+=vec3(.6,.63,.6)*smoothstep(2.25,2.9,glint+swell)*(1.-depth);
`,
      );
  };
  const cv = document.createElement("canvas");
  cv.width = cv.height = 128;
  const ctx = cv.getContext("2d"),
    gradient = ctx.createRadialGradient(64, 64, 1, 64, 64, 64);
  gradient.addColorStop(0, "#fff");
  gradient.addColorStop(0.55, "#ffffffaf");
  gradient.addColorStop(1, "#ffffff00");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  const cloud = new T.SpriteMaterial({
    map: new T.CanvasTexture(cv),
    transparent: true,
    depthWrite: false,
  });
  const clouds = Array.from({ length: 140 }, (_, i) => {
    const s = new T.Sprite(cloud);
    s.scale.set(1900 + noise(i) * 5100, 700 + noise(-i) * 1300, 1);
    scene.add(s);
    return s;
  });
  const fleet = new T.Group();
  scene.add(fleet);
  let list = [[], [], [], [], []];
  for (let i = 0; i < 24; i++) {
    let x = (noise(i) - 0.5) * 4600,
      z = (noise(i + 44) - 0.5) * 6400;
    list[1].push([x, 4, z, 16, 10, 56, 0x653e27]);
    list[0].push([x, 26, z, 24, 52, 34, 0xfff4cf]);
  }
  batch(fleet, list);
  let last = "";
  return function update(f, q) {
    wave.value.set(f.x, f.z, f.t);
    const radius = q + 3 + (f.y > 1500 ? 1 : 0),
      a = Math.floor(f.x / 4000),
      b = Math.floor(f.z / 4000),
      key = [a, b, radius].join();
    if (last !== key) {
      last = key;
      let active = new Set();
      for (let i = -radius; i <= radius; i++)
        for (let j = -radius; j <= radius; j++) {
          let X = wrap((a + i) * 4000 + 2000),
            Z = wrap((b + j) * 4000 + 2000),
            r = max(abs(i), abs(j)),
            n = r <= 1 ? 64 : r <= 2 ? 32 : 12,
            id = [X, Z, n].join();
          active.add(id);
          if (!tiles.has(id)) {
            let t = tile(X, Z, n);
            tiles.set(id, t);
            scene.add(t);
          }
        }
      for (let [id, t] of tiles)
        if (!active.has(id)) {
          scene.remove(t);
          t.children[0].geometry.dispose();
          t.children[0].material.dispose();
          t.children.slice(1).forEach((m) => m.dispose());
          tiles.delete(id);
        }
    }
    let collision = false;
    for (let [id, t] of tiles) {
      const [x, z] = id.split(",").map(Number);
      t.position.set(delta(x - f.x), 0, delta(z - f.z));
      if (abs(t.position.x) < 2200 && abs(t.position.z) < 2200)
        for (let [a, b, w, d, h] of t.userData.blocks)
          if (f.y < h && abs(a - f.x) < w + 5 && abs(b - f.z) < d + 3)
            collision = true;
    }
    fleet.position.set(
      delta(38900 - f.x),
      0,
      delta(46000 - f.z + sin(f.t * 0.01) * 350),
    );
    cloud.opacity = f.weather ? 0.88 : 0.53;
    cloud.color.set(
      f.weather === 1 &&
        ((f.time > 17 && f.time < 19) || (f.time > 5 && f.time < 7))
        ? 0xff9552
        : f.time < 5 || f.time > 19
          ? 0x536585
          : 0xffffff,
    );
    clouds.forEach((s, i) => {
      s.position.set(
        ((noise(i) * 36000 + f.t * 9 - f.x + 126000) % 36000) - 18000,
        1350 + noise(i + 12) * 1400,
        ((noise(i + 8) * 36000 - f.z + 126000) % 36000) - 18000,
      );
    });
    return collision;
  };
}
