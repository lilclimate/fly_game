import * as T from "three";
import { group, piece } from "./model.js";
import { floor, delta } from "../game/flight.js";
const { sin, cos, PI } = Math;
const sphere = new T.SphereGeometry(0.5, 12, 8),
  cylinder = new T.CylinderGeometry(0.5, 0.5, 1, 12);
const ivory = 0xffe8b7,
  coal = 0x473733;
export function life(scene) {
  const objects = [];
  function at(x, z, dy = 0, species = "") {
    const g = group(scene);
    objects.push({ x, z, y: floor(x, z) + dy, g, species });
    return g;
  }
  for (let i = 0; i < 7; i++) {
    let mill = at(24700 + i * 133, 64700 + (i % 3) * 155);
    piece(mill, ivory, 0, 27, 0, 26, 57, 26, cylinder);
    piece(mill, 0xa03c28, 0, 59, 0, 32, 24, 32, new T.ConeGeometry(0.5, 1, 12));
    let rotor = group(mill);
    rotor.position.set(0, 41, 15);
    for (let j = 0; j < 4; j++) {
      let blade = group(rotor);
      blade.rotation.z = (j * PI) / 2;
      piece(blade, coal, 0, 16, 0, 1.2, 33, 1);
      piece(blade, ivory, 3, 20, 0, 5, 25, 0.7);
    }
    mill.motion = (t) => (rotor.rotation.z = t * 0.44 + i);
  }
  for (let i = 0; i < 6; i++) {
    const g = at(38500 + i * 810, 44500 - (i % 3) * 1200, 400 + (i % 3) * 140);
    piece(
      g,
      [0x9f3020, 0xe29829, 0x127980][i % 3],
      0,
      0,
      0,
      82,
      102,
      82,
      sphere,
    );
    piece(g, ivory, 0, -3, 0, 83, 21, 83, cylinder);
    piece(g, coal, 0, -60, 0, 16, 13, 16);
    g.motion = (t) => {
      g.position.x += sin(t * 0.013 + i) * 540;
      g.position.y += sin(t * 0.08 + i) * 63;
    };
  }
  const ship = at(63000, 42000, 490);
  piece(ship, ivory, 0, 0, 0, 300, 85, 85, sphere);
  piece(ship, coal, 0, -48, 0, 105, 22, 30);
  ship.motion = (t) => (ship.position.x += Math.sin(t * 0.025) * 1300);
  const train = at(56000, 41000, 22);
  for (let i = 0; i < 9; i++)
    piece(train, i ? 0x793620 : coal, i * 29, 5, 0, 26, 10, 9);
  train.motion = (t) => (train.position.x += ((t * 20) % 1800) - 900);
  const wildlife = [
    ["老鹰", 36500, 15900, 190, 4],
    ["山羊", 32200, 25900, 0, 2],
    ["鸟群", 40300, 48700, 570, 3],
    ["海鸥", 72100, 60000, 80, 3],
    ["鹿群", 19000, 47000, 0, 2],
    ["马群", 25400, 65000, 0, 3],
    ["海豚", 79500, 71000, 0, 6],
    ["鲸鱼", 94500, 50000, 0, 24],
  ];
  for (let [i, [name, x, z, h, size]] of wildlife.entries()) {
    let g = at(x, z, h, name),
      birds = [0, 2, 3].includes(i),
      sea = i > 5;
    for (let j = 0; j < (i === 7 ? 1 : i === 0 ? 2 : 10); j++) {
      let a = group(g);
      a.scale.setScalar(size);
      let c = [
        coal,
        ivory,
        coal,
        ivory,
        0xb67442,
        0x824320,
        0x64939b,
        0x364456,
      ][i];
      piece(a, c, 0, 0, 0, 0.36, 0.4, 1, sphere);
      if (birds)
        for (let d of [-1, 1])
          piece(a, c, 0.57 * d, 0.07, 0, 1.12, 0.06, 0.35, sphere).rotation.z =
            d * 0.18;
      else if (sea) piece(a, c, 0, 0, 0.52, 0.54, 0.12, 0.23, sphere);
      else {
        piece(a, c, 0, 0.25, -0.43, 0.33, 0.48, 0.33, sphere);
        for (let d of [-1, 1])
          for (let b of [-1, 1])
            piece(a, c, d * 0.1, -0.28, b * 0.27, 0.07, 0.54, 0.09);
      }
    }
    g.motion = (t) =>
      g.children.forEach((a, j) => {
        let u = t * (birds ? 0.12 : 0.045) + j * 0.21,
          b = j * 11;
        a.position.set(
          cos(u) * (birds ? 160 : 70) + b,
          0,
          sin(u) * (birds ? 160 : 70) + b * 0.7,
        );
        a.rotation.y = -u + PI;
        if (birds) {
          a.position.y = sin(t + j) * 8;
          for (let k = 1; k <= 2; k++)
            a.children[k].rotation.z =
              (k === 1 ? -1 : 1) * sin(t * 5 + j) * 0.5;
        } else if (sea)
          a.position.y = sin(t * (i === 7 ? 0.2 : 1.8) + j) * size * 0.47;
        else
          a.position.y =
            floor(x + a.position.x, z + a.position.z) -
            floor(x, z) +
            size * 0.5;
      });
  }
  const frustum = new T.Frustum(),
    matrix = new T.Matrix4(),
    position = new T.Vector3();
  return (f, cam) => {
    cam.updateMatrixWorld();
    frustum.setFromProjectionMatrix(
      matrix.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    );
    let seen = [];
    for (let { x, z, y, g, species } of objects) {
      g.position.set(delta(x - f.x), y, delta(z - f.z));
      g.visible =
        g.position.distanceTo(cam.position) < (species ? 1200 : 16000);
      if (!g.visible) continue;
      g.motion(f.t);
      if (
        species &&
        g.children.some((a) =>
          frustum.containsPoint(position.copy(a.position).add(g.position)),
        )
      )
        seen.push(species);
    }
    return seen;
  };
}
