export const blank = () => ({
  auto: null,
  saves: [],
  photos: [],
  favorites: [],
  trips: [],
  grid: {},
  seen: {},
  regions: {},
  finds: {},
  settings: {},
});
let db;
export async function open() {
  return new Promise((ok, bad) => {
    let q = indexedDB.open("isles", 1);
    q.onupgradeneeded = () => q.result.createObjectStore("journal");
    q.onerror = () => bad(q.error);
    q.onsuccess = () => {
      db = q.result;
      let a = db.transaction("journal").objectStore("journal").get("user");
      a.onsuccess = () => ok(a.result || blank());
      a.onerror = () => bad(a.error);
    };
  });
}
export function previous() {
  return new Promise((ok, bad) => {
    const req = db
      .transaction("journal")
      .objectStore("journal")
      .get("previous");
    req.onsuccess = () => ok(req.result);
    req.onerror = () => bad(req.error);
  });
}
export function write(data, checkpoint) {
  return new Promise((ok, bad) => {
    let tx = db.transaction("journal", "readwrite");
    tx.oncomplete = ok;
    tx.onabort = () => bad(tx.error);
    const store = tx.objectStore("journal");
    if (checkpoint === null) store.delete("previous");
    else if (checkpoint) store.put(checkpoint, "previous");
    store.put(data, "user");
  });
}
export function mergeFavorites(old, items) {
  let list = [...old];
  for (let p of items) {
    if (
      typeof p?.name !== "string" ||
      !Number.isFinite(p.x) ||
      !Number.isFinite(p.z) ||
      p.x < 0 ||
      p.z < 0 ||
      p.x >= 1e5 ||
      p.z >= 1e5
    )
      throw Error();
    if (
      list.some(
        (q) =>
          q.x === p.x &&
          q.z === p.z &&
          (q.name === p.name || q.original === p.name),
      )
    )
      continue;
    let name = p.name,
      n = 2;
    while (list.some((q) => q.name === name)) name = p.name + "（" + n++ + "）";
    list.push({ x: p.x, z: p.z, name, original: p.original || p.name });
  }
  return list;
}
export function combine(a, b, replace) {
  if (
    b.version !== 1 ||
    !Array.isArray(b.saves) ||
    !Array.isArray(b.trips) ||
    !Array.isArray(b.favorites)
  )
    throw Error();
  for (let entry of [...b.saves, ...(b.auto ? [b.auto] : [])]) {
    const f = entry.f;
    if (
      ![0, 1, 2].includes(f.id) ||
      !["x", "y", "z", "yaw", "pitch", "roll", "v", "time", "t", "rate"].every(
        (k) => Number.isFinite(f[k]),
      ) ||
      ![0, 1, 2, 3, 4, 5].includes(f.weather)
    )
      throw Error();
  }
  if (b.settings) {
    for (let [key, value] of Object.entries(b.settings)) {
      if (key === "bindings") {
        if (
          !value ||
          Object.entries(value).some(
            ([k, v]) => !/^[a-z]$/.test(k) || !/^[a-z]$/.test(v),
          )
        )
          throw Error();
      } else if (["dynamic", "auto"].includes(key)) {
        if (typeof value !== "boolean") throw Error();
      } else {
        const max = {
          q: 3,
          time: 24,
          rate: 10,
          weather: 5,
          volume: 1,
          engine: 1,
          wind: 1,
          sense: 3,
        }[key];
        if (
          !Number.isFinite(max) ||
          !Number.isFinite(value) ||
          value < 0 ||
          value > max ||
          (["q", "weather"].includes(key) && !Number.isInteger(value))
        )
          throw Error();
      }
    }
  }
  let data = replace ? blank() : structuredClone(a);
  data.favorites = mergeFavorites(data.favorites, b.favorites);
  for (let k of ["saves", "photos", "trips"]) {
    let m = new Map(data[k].map((v) => [v.id, v]));
    for (let v of b[k] || []) {
      if (
        !v.id ||
        (k === "photos" && !/^data:image\/(png|jpeg);base64,/.test(v.url)) ||
        (k === "trips" && !Array.isArray(v.path))
      )
        throw Error();
      if (!m.has(v.id) || (k === "trips" && m.get(v.id).seconds < v.seconds))
        m.set(v.id, v);
    }
    data[k] = [...m.values()];
  }
  if (!b.photos) data.photos = a.photos;
  for (const t of data.trips)
    if (
      !Number.isFinite(t.seconds) ||
      !Number.isFinite(t.distance) ||
      !t.path.length ||
      t.path.some((p) => !Number.isFinite(p.x) || !Number.isFinite(p.z))
    )
      throw Error();

  if (b.auto && data.auto && b.auto.stamp > data.auto.stamp) {
    if (
      data.auto.id !== b.auto.id &&
      !data.saves.some((v) => v.id === data.auto.id)
    )
      data.saves.push(data.auto);
    data.auto = b.auto;
  }
  if (!data.auto) data.auto = b.auto;
  else if (
    b.auto &&
    b.auto.id !== data.auto.id &&
    !data.saves.some((v) => v.id === b.auto.id)
  )
    data.saves.push(b.auto);
  let used = new Set();
  data.saves = data.saves
    .filter((v) => v.id !== data.auto?.id)
    .map((s) => {
      let name = s.name,
        i = 2;
      while (used.has(name)) name = s.name + "（" + i++ + "）";
      used.add(name);
      return { ...s, name };
    });
  for (let k of ["grid", "seen", "regions", "finds"])
    data[k] = { ...b[k], ...data[k] };
  if (replace) data.settings = b.settings || {};
  return data;
}
