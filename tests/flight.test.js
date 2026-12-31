import { test } from "node:test";
import assert from "node:assert/strict";
import {
  spawn,
  tick,
  route,
  rescue,
  terrain,
  planes,
} from "../src/game/flight.js";
import { blank, combine, mergeFavorites } from "../src/storage/data.js";
function run(f, keys, s) {
  for (let i = 0; i < 60 * s; i++)
    assert.notEqual(tick(f, keys, 1 / 60), "crash");
}
for (let id = 0; id < 3; id++) {
  test(planes[id].name + " 地面滑行、起飞和回平", () => {
    let f = spawn(id, true);
    run(f, { w: true }, 4);
    run(f, { w: true, ArrowUp: true }, 2);
    assert(!f.ground);
    run(f, { d: true }, 1);
    run(f, {}, 2.1);
    assert.equal(f.roll, 0);
    assert.equal(f.pitch, 0);
    rescue(f);
    run(f, {}, 6);
  });
  test(planes[id].name + " 缓降、停车、再起飞", () => {
    let f = spawn(id, true);
    Object.assign(f, {
      ground: false,
      y: f.y + 1,
      pitch: -0.11,
      v: planes[id].lift,
    });
    if (!id) f.yaw = 0;
    run(f, {}, 2);
    assert(f.ground);
    run(f, { s: true }, 4);
    assert.equal(f.v, 0);
    run(f, { w: true }, 4);
    run(f, { ArrowUp: true }, 1);
    assert(!f.ground);
  });
}
test("跨界最短路径和航向", () => {
  let a = { x: 98000, z: 1000 },
    b = { x: 3000, z: 1000 };
  assert.equal(route(a, b).d, 5000);
  assert.equal(route(a, b).heading, Math.PI / 2);
  assert.equal(route({ x: 1000, z: 1000 }, b).d, 2000);
  assert.equal(terrain(0, 0), terrain(100000, 100000));
});
test("默认昼夜和驻车", () => {
  let f = spawn(0, true);
  f.park = true;
  run(f, { w: true }, 150);
  assert(Math.abs(f.time - 17) < 1e-6);
  assert.equal(f.v, 0);
});
test("重复导入同名收藏", () => {
  let a = { name: "夕阳", x: 1, z: 0 },
    b = { ...a, x: 2 },
    list = mergeFavorites([a], [b, b, a]);
  assert.equal(list[1].name, "夕阳（2）");
  assert.deepEqual(mergeFavorites(list, [b, a]), list);
});
test("覆盖时缺少相册仍保留，合并同一备份两次", () => {
  let a = blank();
  a.photos = [{ id: "a", url: "data:image/png;base64,AA" }];
  let b = {
    ...blank(),
    version: 1,
    trips: [{ id: "t", path: [{ x: 0, z: 0 }], distance: 0, seconds: 10 }],
  };
  delete b.photos;
  assert.deepEqual(combine(a, b, true).photos, a.photos);
  let c = combine(a, b);
  assert.deepEqual(combine(c, b), c);
});
