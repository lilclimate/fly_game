import * as T from "three";
export const group = (p) => {
  const g = new T.Group();
  p.add(g);
  return g;
};
const cube = new T.BoxGeometry(),
  sphere = new T.SphereGeometry(0.5, 28, 16),
  tube = new T.CylinderGeometry(0.5, 0.5, 1, 20),
  mats = new Map();
export function piece(g, c, x, y, z, w, h, d, geo = cube) {
  if (!mats.has(c))
    mats.set(
      c,
      new T.MeshStandardMaterial({
        color: c,
        roughness: 0.55,
        metalness: c === gold ? 0.64 : 0.15,
      }),
    );
  const part = new T.Mesh(geo, c.isMaterial ? c : mats.get(c));
  part.position.set(x, y, z);
  part.scale.set(w, h, d);
  g.add(part);
  return part;
}
const gold = 0xe5ac50,
  wood = 0x82441e,
  cloth = 0xffe1a4,
  red = 0xc32219,
  iron = 0x24282a,
  teal = 0x16606a;
function rod(g, c, a, b, r = 0.04) {
  const A = new T.Vector3(...a),
    B = new T.Vector3(...b),
    m = A.clone().lerp(B, 0.5);
  const obj = piece(g, c, ...m, r, A.distanceTo(B), r, tube);
  obj.quaternion.setFromUnitVectors(
    new T.Vector3(0, 1, 0),
    B.sub(A).normalize(),
  );
  return obj;
}
export function aircraft(scene, id) {
  const gl = id === 0,
    heavy = id === 2,
    g = group(scene),
    body = group(g),
    props = [],
    wheels = [],
    paint = [wood, red, teal][id],
    span = [15, 11, 16][id];
  function wing(y, z, width, depth, tail = false) {
    const color = heavy ? teal : cloth;
    for (let side of [-1, 1]) {
      const b = group(body);
      b.position.set(0, y, z);
      b.rotation.z = side * (gl ? 0.095 : 0.026);
      piece(b, color, side * width * 0.22, 0, 0, width * 0.44, 0.14, depth);
      piece(
        b,
        gl ? cloth : paint,
        side * width * 0.437,
        0,
        0,
        width * 0.126,
        0.145,
        depth,
        sphere,
      );
      piece(
        b,
        heavy ? gold : wood,
        side * width * 0.218,
        0,
        -depth / 2,
        0.13,
        width * 0.436,
        0.12,
        tube,
      ).rotation.z = Math.PI / 2;
      for (let i = 1; i < width * 0.88; i++)
        piece(
          b,
          heavy ? gold : 0xc69b63,
          side * i * 0.5,
          0,
          0,
          0.018,
          0.15,
          depth,
        );
      if (!gl)
        piece(
          b,
          heavy ? gold : red,
          side * width * 0.418,
          0,
          0,
          width * 0.045,
          0.152,
          depth,
        );
    }
  }
  wing(heavy ? 0.14 : gl ? 0.83 : -0.36, -0.6, span, heavy ? 2.5 : 1.72);
  if (id === 1) wing(1.62, -1, span, 1.72);
  wing(0.18, 3.6, 3.7, 1.1, true);
  piece(body, paint, 0, 0.57, 3.65, 0.16, 1.85, 1.43, sphere);
  piece(body, gold, 0, 0.86, 3.68, 0.17, 0.11, 1.23);
  if (!gl) {
    piece(
      body,
      paint,
      0,
      0,
      -0.45,
      heavy ? 2.95 : 1.32,
      heavy ? 2.77 : 1.42,
      6.55,
      sphere,
    );
    piece(
      body,
      paint,
      0,
      0.04,
      1.9,
      0.37,
      4.9,
      1,
      new T.CylinderGeometry(0.42, heavy ? 1.25 : 0.66, 1, 24),
    ).scale.x = 1;
    body.children.at(-1).rotation.x = Math.PI / 2;
    for (let i of [-1, 1])
      rod(
        body,
        gold,
        [i * (heavy ? 1.26 : 0.65), 0.13, -0.5],
        [i * 0.15, 0.13, 3.95],
        0.054,
      );
    if (heavy) {
      piece(body, 0x254453, 0, 0.81, -1.54, 2.55, 1.46, 3.22, sphere);
      for (let i of [-1, 1]) {
        piece(body, 0x654531, i * 0.55, 1.46, 0.4, 0.45, 1.29, 0.45, tube);
        piece(body, gold, i * 0.55, 2.03, 0.4, 0.57, 0.15, 0.57, tube);
        rod(body, gold, [i * 1.31, 0.65, -1.65], [i * 0.37, 1.49, -1.5], 0.11);
        for (let j = 0; j < 5; j++)
          piece(
            body,
            gold,
            i * 1.4,
            0.05,
            j * 0.22 - 0.8,
            0.14,
            0.14,
            0.14,
            sphere,
          );
      }
    } else {
      piece(body, wood, 0, 0.63, 0.26, 1.05, 0.32, 1.54, sphere);
      piece(body, iron, 0, 0.7, 0.26, 0.84, 0.3, 1.38, sphere);
      piece(body, 0x553120, 0, 0.91, 0.4, 0.57, 0.63, 0.58, sphere);
      piece(body, gold, 0, 0.93, 0.4, 0.6, 0.08, 0.6, sphere);
    }
    for (let x of heavy ? [-3.1, 3.1] : [0]) {
      let z = heavy ? -2.22 : -3.36;
      piece(body, paint, x, 0, z + 0.78, 1.21, 1.21, 2.67, sphere);
      piece(body, gold, x, 0, z, 1.04, 0.21, 1.04, tube).rotation.x =
        Math.PI / 2;
      const p = group(body);
      p.position.set(x, 0, z - 0.23);
      props.push(p);
      piece(p, wood, 0, 0, 0, 0.25, 3.18, 0.14, sphere);
      piece(p, gold, 0, 0, -0.08, 0.46, 0.46, 0.56, sphere);
    }
  } else {
    for (let i of [-1, 1]) {
      rod(body, wood, [i * 0.52, -0.65, -2], [0, 0.14, 3.8], 0.14);
      rod(body, wood, [i * 0.52, -0.65, -2], [0, 0.78, 0], 0.09);
      rod(body, wood, [i * 0.52, -0.65, -2], [i * 6, 1.35, -0.6], 0.08);
      rod(body, wood, [0, 0.8, 0], [0, 0.14, 3.8], 0.11);
    }
    piece(body, wood, 0, -0.4, 0, 0.86, 0.18, 1.8);
  }
  for (let i of [-1, 1]) {
    if (id === 1)
      for (let x of [0.7, 3.83]) {
        for (let z of [-1.2, 0.04])
          rod(body, iron, [i * x, -0.34, z], [i * x, 1.7, z - 0.4], 0.083);
        rod(
          body,
          iron,
          [i * x, -0.34, 0.08],
          [i * (4.53 - x), 1.7, -1.35],
          0.025,
        );
      }
    let x = i * (gl ? 0.52 : heavy ? 1.62 : 1),
      y = gl ? -1 : heavy ? -1.9 : -1.34;
    for (let z of [-1.67, 0.45])
      rod(body, wood, [i * 0.44, -0.34, z], [x, y, -1], 0.1);
    if (gl) rod(body, wood, [x, y, -2], [x, y, 1.5], 0.14);
    else {
      const tire = piece(body, iron, x, y, -1, 0.79, 0.23, 0.79, tube);
      tire.rotation.z = Math.PI / 2;
      wheels.push(tire);
      piece(body, gold, x, y, -1, 0.48, 0.25, 0.48, tube).rotation.z =
        Math.PI / 2;
    }
  }
  const cab = group(g),
    canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext("2d"),
    texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  piece(
    cab,
    new T.MeshBasicMaterial({ map: texture }),
    0,
    -0.272,
    -0.765,
    1.4,
    0.273,
    1,
    new T.PlaneGeometry(),
  );
  for (let i of [-1, 1]) {
    rod(
      cab,
      heavy ? gold : wood,
      [i * 0.46, -0.44, -0.55],
      [i * 0.56, 0.43, -0.75],
      0.044,
    );
    rod(cab, wood, [i * 0.64, -0.52, 0.5], [i * 0.57, -0.41, -0.76], 0.11);
    piece(cab, heavy ? teal : cloth, i * 3.4, -0.53, -0.45, 5, 0.13, 1.25);
  }
  piece(cab, heavy ? teal : wood, 0, -0.56, -0.8, 1.7, 0.33, 0.08);
  if (heavy || id === 1)
    piece(cab, heavy ? teal : cloth, 0, 0.49, -0.64, 5, 0.09, 0.79);
  if (!gl) rod(cab, iron, [0.29, -0.51, -0.51], [0.29, -0.21, -0.53], 0.025);
  function update(f, first) {
    cab.visible = first;
    body.visible = !first;
    props.forEach((p) => (p.rotation.z = f.rotor ?? f.t * 3));
    wheels.forEach((p) => (p.rotation.y = f.t * f.v * 2.5));
    if (!first) return;
    ctx.fillStyle = heavy ? "#14383b" : "#64391e";
    ctx.fillRect(0, 0, 1024, 256);
    let values = [
      [
        "航向 °",
        ((Math.round((f.yaw * 180) / Math.PI) % 360) + 360) % 360,
        360,
      ],
      ["km/h", Math.round(f.v * 3.6), 200],
      ["海拔 m", Math.round(f.y), 1000],
      [
        heavy ? "压力" : "RPM",
        Math.round((f.v + 4) * (heavy ? 2 : 45)),
        heavy ? 100 : 3000,
      ],
    ];
    if (gl) values.length = 1;
    values.forEach(([label, v, m], i) => {
      ctx.save();
      ctx.translate(512 + (i - (values.length - 1) / 2) * 218, 114);
      ctx.fillStyle = "#192323";
      ctx.strokeStyle = "#edb966";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(0, 0, 97, 0, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = f.time < 6 || f.time > 18 ? "#ffb14f" : "#fff2d0";
      for (let j = 0; j < 40; j++) {
        ctx.rotate(Math.PI / 20);
        ctx.fillRect(-1, -86, 3, j % 5 ? 6 : 14);
      }
      ctx.textAlign = "center";
      ctx.font = "22px serif";
      ctx.fillText(label, 0, -27);
      ctx.font = "bold 32px serif";
      ctx.fillText(v, 0, 48);
      ctx.rotate((v / m) * Math.PI * 2);
      ctx.fillStyle = "#ff6545";
      ctx.fillRect(-3, -77, 6, 88);
      ctx.restore();
    });
    texture.needsUpdate = true;
  }
  return { g, update, span, offset: [1.07, 1.74, 2.3][id] };
}
