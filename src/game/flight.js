export const planes = [
  {
    name: "风语者",
    type: "木架滑翔机",
    style: "历史写实",
    stars: [2, 3, 2, 4],
    level: 1.5,
    max: 30,
    lift: 10,
    turn: 0.49,
    rise: 10,
    base: [25000, 31000, Math.PI / 2, 690],
    port: "松溪山顶草坡",
  },
  {
    name: "追风者",
    type: "双翼螺旋桨飞机",
    style: "复古架空",
    stars: [5, 5, 4, 3],
    level: 2,
    max: 50,
    lift: 17,
    turn: 0.76,
    rise: 16,
    base: [30000, 61000, Math.PI, 104],
    port: "晴风草地机场",
  },
  {
    name: "蒸汽巨鲸",
    type: "大型蒸汽动力飞机",
    style: "蒸汽朋克",
    stars: [3, 2, 5, 5],
    level: 1,
    max: 39,
    lift: 20,
    turn: 0.32,
    rise: 19,
    base: [59000, 49000, 0, 380],
    port: "铜翼机场",
  },
];
export const weather = ["晴天", "多云", "雨天", "雷暴", "大雾", "下雪"];
export const wrap = (x) => ((x % 100000) + 100000) % 100000,
  delta = (x) => wrap(x + 50000) - 50000,
  clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export function route(a, b) {
  const x = delta(b.x - a.x),
    z = delta(b.z - a.z);
  return { x, z, d: Math.hypot(x, z), heading: Math.atan2(x, -z) };
}
const { sin, cos, hypot, abs, max, min } = Math;
export function terrain(X, Z) {
  const x = wrap(X) / 1000,
    z = wrap(Z) / 1000;
  let n =
    sin(x * 0.8 + cos(z)) * cos(z * 0.76) +
    0.39 * sin(2 * x + z) * sin(z * 2.7) +
    0.16 * sin(x * 6 + z) * cos(z * 7);
  let coast =
    max(
      1 - hypot((x - 40) / 32, (z - 46) / 38),
      1 - hypot((x - 66) / 11, (z - 58) / 8),
      1 - hypot((x - 85) / 9, (z - 22) / 11),
      1 - hypot((x - 85) / 6, (z - 68) / 5),
      1 - hypot((x - 73) / 4, (z - 83) / 3),
      1 - hypot((x - 89) / 3, (z - 82) / 3),
    ) +
    0.045 * n;
  if (coast < -0.1) return -150;
  let peaks = max(0, 1 - hypot((x - 36) / 21, (z - 13) / 21)),
    vol = max(0, 1 - hypot(x - 85, z - 16) / 8);
  let alpine =
    Math.max(0, 1 - Math.abs(z - 33) / 6) *
    Math.min(1, Math.abs(x - 37) / 4) *
    Math.max(0, 1 - Math.abs(x - 39) / 21) *
    (2200 + 950 * n);
  let h =
    (alpine +
      160 +
      95 * n +
      max(0, 1 - hypot((x - 58) / 15, (z - 40) / 18)) * 550 +
      peaks * (4300 + 900 * n) +
      vol * 1680) *
      clamp(coast * 10, 0, 1) +
    min(0, coast * 2000);
  if (x > 27 && x < 80 && z > 28 && z < 64) {
    let lake = hypot((x - 39) / 4, (z - 46) / 6) - 1;
    let stream =
      z < 46
        ? abs(x - 37 - sin(z * 0.5)) - 0.28
        : abs(z - 53 - 0.25 * (x - 40) - sin(x * 0.3)) - 0.42;
    h = min(
      h,
      600 * (lake + 0.05 * n),
      (z < 46 && z > 30) || (z >= 46 && x > 39) ? stream * 300 : 9000,
    );
  }
  for (let i = 0; i < 3; i++) {
    let [a, b, , level] = planes[i].base,
      d = max(abs(X - a) / (i ? 200 : 1200), abs(Z - b) / (i ? 1400 : 200));
    if (d < 2) h += ((i ? level : level - (X - a) * 0.09) - h) * min(1, 2 - d);
  }
  return h;
}
export const floor = (x, z) => max(0, terrain(x, z));
export function spawn(id, ground) {
  let [x, z, yaw] = planes[id].base;
  if (!ground) {
    x = 39800;
    z = 50200;
    yaw = 0.32;
  }
  return {
    id,
    x,
    z,
    y: floor(x, z) + (ground ? 0 : 720),
    yaw,
    pitch: 0,
    roll: 0,
    v: ground ? 0 : planes[id].max * 0.8,
    ground,
    park: false,
    cockpit: false,
    hud: true,
    mini: true,
    time: 16,
    rate: 1,
    weather: 0,
    auto: true,
    t: 0,
    next: 150,
    target: null,
  };
}
export function rescue(f) {
  let y = 0;
  for (let i = 0; i <= 1200; i += 30)
    y = max(y, floor(f.x + i * sin(f.yaw), f.z - i * cos(f.yaw)));
  Object.assign(f, {
    y: y + 350,
    ground: false,
    park: false,
    pitch: 0,
    roll: 0,
    v: planes[f.id].max * 0.8,
  });
}
export function tick(f, k, dt) {
  const p = planes[f.id],
    steer = +!!k.d - !!k.a,
    pitch = +!!k.ArrowUp - !!k.ArrowDown;
  f.t += dt;
  f.time = (f.time + (dt * f.rate) / 150) % 24;
  if (f.auto && f.t >= f.next) {
    f.next = f.t + 150;
    if (f.weather === 2 || f.weather === 3) f.rainUntil = f.t + 80;
    f.weather = [1, 2, 0, 4, 5, 3][f.weather];
    if (f.weather === 0 && Math.floor(f.t / 450) % 2 === 1) f.weather = 3;
  }
  f.rotor = (f.rotor || 0) + dt * (3 + f.v * 1.3);
  if (f.park) return;
  const ground = f.ground;
  f.v = clamp(
    f.v +
      dt *
        ((k.w ? 6 : 0) -
          (k.s ? (ground && [2, 3].includes(f.weather) ? 5 : 9) : 0) -
          (ground && !k.w ? 1.4 : 0) -
          f.pitch * 3),
    ground ? 0 : p.lift * 0.7,
    p.max,
  );
  const ease = (a, b, s) => a + clamp(b - a, -s * dt, s * dt);
  f.roll = ease(
    f.roll,
    ground ? 0 : -steer * 0.69,
    steer ? 1.5 : 0.69 / p.level,
  );
  f.pitch = ease(
    f.pitch,
    ground ? 0 : pitch * 0.42,
    pitch ? 0.55 : 0.42 / p.level,
  );
  f.yaw += steer * p.turn * min(1, f.v / 9) * dt;
  if (ground && f.v >= p.lift && pitch > 0) {
    f.ground = false;
    f.pitch = 0.25;
    f.y += 2;
  }
  const d = f.v * dt * cos(f.pitch);
  f.x = wrap(f.x + sin(f.yaw) * d);
  f.z = wrap(f.z - cos(f.yaw) * d);
  const h = terrain(f.x, f.z);
  if (h <= 0 || hypot(f.x - 85000, f.z - 16000) < 400) {
    if (f.y <= max(h, 0) + 1) return "crash";
  }
  if (ground && f.ground) {
    if (abs(h - f.y) > d * 0.24 + 0.04) return "crash";
    f.y = h;
    return;
  }
  f.y = min(8500, f.y + (dt * f.pitch * p.rise) / 0.42);
  // 低速贴地且正在缓降时，帮助新手完成最后一段接地。
  if (
    !ground &&
    h > 0 &&
    f.y - h < 2.5 &&
    f.pitch >= -0.18 &&
    (f.pitch < 0 || f.flare) &&
    pitch <= 0 &&
    f.v <= p.max * 0.65 &&
    Math.abs(f.roll) < 0.32
  ) {
    f.flare = true;
    f.pitch = Math.max(f.pitch, -0.13);
    f.y -= dt * 1.15;
  } else f.flare = false;
  if (f.y <= h) {
    if (
      f.pitch < -0.18 ||
      abs(f.roll) > 0.32 ||
      f.v > p.max * 0.65 ||
      abs(h - terrain(f.x + 10, f.z)) > 1.6 ||
      abs(h - terrain(f.x, f.z + 10)) > 1.6
    )
      return "crash";
    Object.assign(f, { ground: true, flare: false, y: h, pitch: 0, roll: 0 });
    return "land";
  }
  if (ground) return "takeoff";
}
