import "./ui/style.css";
import {
  planes,
  weather,
  wrap,
  clamp,
  route,
  spawn,
  tick,
  floor,
  rescue,
} from "./game/flight.js";
import { unlock, mix, click } from "./game/sound.js";
import places from "./world/places.json";
import { renderer } from "./render/view.js";
import {
  previous,
  open,
  write,
  blank,
  combine,
  mergeFavorites,
} from "./storage/data.js";
import { icon, wings } from "./ui/icons.js";
const $ = (s) => document.querySelector(s),
  ui = $("#ui"),
  canvas = $("#scene");
const esc = (x) =>
  String(x ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
const btn = (id, text, cls = "") =>
  '<button class="' + cls + '" data-do="' + id + '">' + text + "</button>";
const names = {
  home: "主菜单",
  hangar: "选择飞机",
  play: "继续飞行",
  pause: "暂停菜单",
  save: "保存飞行",
  load: "读取存档",
  map: "世界地图",
  log: "飞行日志",
  gallery: "旅行相册",
  photo: "摄影模式",
  guide: "飞行指南",
  settings: "游戏设置",
  data: "数据管理",
  view: "查看照片",
};
const nav = (ids) =>
  ids
    .map((id) =>
      btn(
        id,
        icon(id === "home" ? "back" : id) +
          names[id] +
          (id === "hangar" ? "<i>›</i>" : ""),
        id === "hangar" ? "active" : "",
      ),
    )
    .join("");
const back = () => btn("back", icon("back") + "返回", "back");
const uid = () => crypto.randomUUID(),
  date = () => new Date().toLocaleString("zh-CN"),
  km = (d) => (d / 1000).toFixed(2) + " km",
  clock = (h) =>
    [Math.floor(h), Math.floor(h * 60) % 60]
      .map((x) => String(x).padStart(2, "0"))
      .join(":"),
  deg = (h) => ((Math.round((h * 180) / Math.PI) % 360) + 360) % 360;
let timer;
function note(msg) {
  $("#toast").textContent = msg;
  clearTimeout(timer);
  timer = setTimeout(() => ($("#toast").textContent = ""), 3200);
}
const defaults = {
  q: 1,
  dynamic: true,
  volume: 0.57,
  wind: 0.65,
  engine: 0.58,
  sense: 1,
  time: 16,
  rate: 1,
  weather: 0,
  auto: true,
};
let data = blank(),
  opt,
  screen = "home",
  stack = [],
  f = null,
  view,
  preview = spawn(1, true),
  ground = false,
  keys = {},
  wait = false,
  photo,
  snapshot,
  trip,
  elapsed = 0,
  draft,
  point,
  track,
  current,
  scale = 1,
  muted = false,
  failed = false,
  exiting = false;
const nearest = (a) =>
  places.reduce((b, p) => (route(a, p).d < route(a, b).d ? p : b));
function config() {
  opt = { ...defaults, ...data.settings };
}
async function persist() {
  try {
    await write(data);
    failed = false;
    return true;
  } catch (error) {
    failed = true;
    note(
      error?.name === "QuotaExceededError"
        ? "本地存储空间不足，已有存档不受影响"
        : "保存失败，现场已保留。可下载应急存档",
    );
    if (screen === "play") go("pause");
    else render();
    return false;
  }
}
function download(url, name) {
  let a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
}
function exportJSON(obj, name) {
  let url = URL.createObjectURL(
    new Blob([JSON.stringify(obj)], { type: "application/json" }),
  );
  download(url, name + ".json");
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
function thumb() {
  let c = document.createElement("canvas");
  c.width = 240;
  c.height = 135;
  c.getContext("2d").drawImage(canvas, 0, 0, 240, 135);
  return c.toDataURL("image/jpeg", 0.7);
}
function entry(name) {
  return {
    id: uid(),
    stamp: Date.now(),
    name,
    date: date(),
    image: thumb(),
    f: structuredClone(f),
    trip: trip?.id,
    seconds: trip?.seconds,
  };
}
async function auto() {
  if (!f) return;
  elapsed = 0;
  data.auto = entry("自动存档");
  return persist();
}
function begin(takeoff = false) {
  trip = {
    id: uid(),
    date: date(),
    plane: f.id,
    seconds: 0,
    distance: 0,
    peak: 0,
    takeoff,
    land: false,
    path: [{ x: f.x, z: f.z, break: true }],
  };
  data.trips.unshift(trip);
}
function start(record) {
  if (!view) view = renderer(canvas);
  f = record
    ? structuredClone(record.f)
    : Object.assign(spawn(preview.id, ground), env(opt));
  trip = null;
  wait = !!record;
  elapsed = 0;
  view.reset();
  if (!f.ground) {
    if (record)
      trip = data.trips.find(
        (t) => t.id === record.trip && t.seconds === record.seconds && !t.land,
      );
    else begin();
  }
  stack = [];
  screen = "play";
  render();
}
const env = (o) => ({
  time: o.time,
  weather: o.weather,
  auto: o.auto,
  rate: o.rate,
});
function go(s) {
  if (s === "hangar") {
    if (!view) view = renderer(canvas);
    view.reset();
  }
  if (s === "photo") {
    snapshot = { f: structuredClone(f), look: { ...view.look } };
    view.reset();
    photo = {
      mode: 0,
      speed: 0,
      fov: 58,
      tilt: 0,
      grid: false,
      hide: false,
      size: 0,
      ratio: 0,
      format: 0,
      mark: false,
      exposure: 1,
    };
  }
  if (s === "settings") draft = { ...opt, ...(f ? env(f) : {}) };
  if (s === "map") {
    scale = 1;
    point = f?.target;
    track = null;
  }
  stack.push(screen);
  screen = s;
  render();
}
function pop() {
  if (screen === "photo") {
    f = snapshot.f;
    Object.assign(view.look, snapshot.look);
    photo = null;
    wait = true;
    canvas.style.filter = "";
  }
  screen = stack.pop() || "home";
  render();
}
const chapters = [
  [
    "初次飞行",
    "在复古机库选择飞机。空中出生可以马上欣赏镜湖，地面起飞则从各自的机场或草坡开始。",
  ],
  [
    "驾驶飞机",
    "W 加速，S 减速。A / D 左右转向，↑ 爬升，↓ 俯冲。松开方向键自动回平。风语者全程有风力辅助。",
  ],
  [
    "视角与仪表",
    "V 切换驾驶舱，拖动环顾，滚轮调节机外距离。HUD 显示离地高度，舱内高度表显示海拔。H 隐藏信息，N 收起小地图。",
  ],
  [
    "地图与探索",
    "M 打开世界地图。选中地标或点击地图设置目的地，沿金色指针飞行。世界首尾相连。L 查看飞行日志。",
  ],
  [
    "起飞与降落",
    "按住 W 加速，出现提示后按 ↑。降落时先减速至最高速度的一半，贴近平地时松开方向键，轻缓接地。S 刹停，B 驻车。R 随时回到安全空域。",
  ],
  [
    "摄影与旅行",
    "P 进入摄影模式。拖动旋转，滚轮缩放。自由镜头用 WASD 移动，Q / E 升降，Shift 加速，Ctrl 慢移。空格拍照，G 查看相册。",
  ],
  [
    "存档与设置",
    "Esc 暂停，可保存飞行或调整时间、天气与画质。每飞行一分钟自动保存。请定期在设置中导出备份，清空浏览器数据会删除本地旅行记录。",
  ],
];
let chapter = 0;
function render() {
  keys = {};
  ui.className = screen;
  document.body.className = f || screen === "hangar" ? "live" : "";
  canvas.style.display = f || screen === "hangar" ? "block" : "none";
  let html = "";
  if (screen === "home") {
    html =
      '<section class="title"><h1>云间漫游</h1>' +
      wings +
      "<nav>" +
      (data.auto ? btn("continue", icon("play") + "继续上次飞行") : "") +
      nav(["hangar", "load", "log", "gallery", "guide", "settings"]) +
      "</nav></section><footer>" +
      btn(
        "mute",
        icon(muted ? "mute" : "audio") +
          "<span>" +
          (muted ? "开启声音" : "声音") +
          "</span>",
      ) +
      btn("full", icon("full") + "<span>全屏</span>") +
      "</footer>";
  } else if (screen === "hangar") {
    let p = planes[preview.id];
    html =
      back() +
      '<div class="modelHint">拖动环绕观察　·　滚轮缩放</div><section class="spec"><small>' +
      p.style +
      "</small><h2>" +
      p.name +
      "</h2>" +
      p.type +
      wings +
      p.stars
        .map(
          (n, i) =>
            "<p>" +
            ["速度", "灵活性", "爬升能力", "稳定性"][i] +
            "<b>" +
            "★".repeat(n) +
            "<em>" +
            "★".repeat(5 - n) +
            "</em></b></p>",
        )
        .join("") +
      '<div class="choices">' +
      ["空中出生", "地面起飞"]
        .map((s, i) => btn("spawn" + i, s, i === +ground ? "selected" : ""))
        .join("") +
      "</div><small>" +
      (ground ? p.port : "镜湖上空") +
      "</small>" +
      btn("start", "开始飞行　›", "gold") +
      '</section><div class="cards">' +
      planes
        .map((p, i) =>
          btn(
            "plane" + i,
            "<small>0" + (i + 1) + "　" + p.style + "</small>" + p.name,
            preview.id === i ? "selected" : "",
          ),
        )
        .join("") +
      "</div>";
  } else if (screen === "pause") {
    html =
      '<section class="side"><h2>暂停飞行</h2>' +
      wings +
      "<nav>" +
      nav([
        "play",
        "save",
        "map",
        "photo",
        "log",
        "gallery",
        "guide",
        "settings",
        "home",
      ]) +
      "</nav></section>";
  } else if (screen === "play") {
    html =
      '<div id="hud"><canvas width="200" height="200" id="mini"></canvas><div id="bearing"></div><div id="stats"></div><div id="target"></div><div id="help">V　视角　　M　地图　　P　摄影　　Esc　暂停</div></div><div id="hint"></div>';
  } else if (screen === "map") html = mapUI();
  else if (screen === "photo") html = photoUI();
  else {
    let body = "",
      side = false;
    if (screen === "settings") {
      side = true;
      body = settings();
    }
    if (screen === "guide")
      body =
        '<div class="book"><div>' +
        chapters
          .map(([n], i) =>
            btn(
              "chapter" + i,
              "0" + (i + 1) + "　" + n,
              i === chapter ? "selected" : "",
            ),
          )
          .join("") +
        "</div><article><small>飞行员手册　 /　 0" +
        (chapter + 1) +
        "</small><h2>" +
        chapters[chapter][0] +
        "</h2>" +
        chapters[chapter][1] +
        "</article></div>";
    if (screen === "save" || screen === "load") {
      body =
        (screen === "save" ? btn("create", "＋ 新建手动存档", "gold") : "") +
          data.saves
            .map(
              (s, i) =>
                '<div class="row"><img src="' +
                esc(s.image) +
                '"><div>' +
                esc(s.name) +
                "<small>" +
                planes[s.f.id].name +
                " · " +
                nearest(s.f).region +
                " · " +
                esc(s.date) +
                "</small></div>" +
                btn("slot" + i, screen === "save" ? "覆盖" : "读取") +
                (!f ? btn("remove" + i, "删除") : "") +
                "</div>",
            )
            .join("") ||
        "<p>还没有手动存档。飞行时按 Esc，选择「保存飞行」。</p>";
    }
    if (screen === "gallery")
      body =
        '<input type="search" id="filter" placeholder="地点、日期、机型或天气">' +
        btn("albumExport", "导出相册") +
        btn("albumFav", "仅看收藏") +
        "<small>" +
        data.photos.length +
        " 张 · " +
        (new Blob([JSON.stringify(data.photos)]).size / 1048576).toFixed(2) +
        " MB</small>" +
        '<div class="album">' +
        data.photos
          .map((p, i) =>
            btn(
              "pic" + i,
              '<img src="' +
                esc(p.url) +
                '">' +
                esc(p.name) +
                "<small>" +
                esc(p.date) +
                " · " +
                esc(weather[p.weather]) +
                (p.star ? " ★" : "") +
                "</small>",
            ),
          )
          .join("") +
        "</div>" +
        (data.photos.length
          ? ""
          : "<p>相册还是空的。飞行时按 P 取景，再按空格拍照。</p>");
    if (screen === "view") {
      let p = data.photos[current];
      body =
        '<img class="large" src="' +
        esc(p.url) +
        '">' +
        btn("locate", "查看拍摄地点") +
        btn("star", p.star ? "取消收藏" : "收藏照片") +
        btn("zoomPic", "全屏") +
        btn("download", "下载照片") +
        btn("deletePic", "删除照片");
    }
    if (screen === "log") {
      const sum = (k) => data.trips.reduce((a, b) => a + Number(b[k]), 0);
      body =
        "<h3>" +
        km(sum("distance")) +
        "　·　" +
        Math.floor(sum("seconds") / 60) +
        " 分钟　·　起飞 " +
        sum("takeoff") +
        " 次　·　降落 " +
        sum("land") +
        " 次</h3><p>探索 " +
        Object.keys(data.grid).length +
        " / 10000 格　　地标 " +
        Object.keys(data.seen).length +
        " / 40</p><p>" +
        Object.keys(data.regions).map(esc).join("　") +
        " · " +
        (Object.keys(data.grid).length / 100).toFixed(2) +
        "%</p><p>最高 " +
        Math.round(Math.max(0, ...data.trips.map((t) => t.peak))) +
        " m　最快 " +
        Math.round(Math.max(0, ...data.trips.map((t) => t.fast || 0)) * 3.6) +
        " km/h　最远 " +
        km(Math.max(0, ...data.trips.map((t) => t.distance))) +
        "</p>" +
        planes
          .map((p, i) => {
            let trips = data.trips.filter((t) => t.plane === i);
            return (
              "<p>" +
              p.name +
              "　" +
              trips.length +
              " 次　" +
              Math.floor(trips.reduce((s, t) => s + t.seconds, 0)) +
              " 秒　" +
              km(trips.reduce((s, t) => s + t.distance, 0)) +
              "</p>"
            );
          })
          .join("") +
        "<p>" +
        Object.entries({ ...data.seen, ...data.finds })
          .map(([name, time]) => esc(name) + " · " + esc(time))
          .join("<br>") +
        "</p>" +
        data.trips
          .map(
            (t, i) =>
              '<div class="row"><div>' +
              planes[t.plane]?.name +
              "　" +
              km(t.distance) +
              "　" +
              Math.floor(t.seconds) +
              " 秒<small>" +
              esc(t.date) +
              " · 最高海拔 " +
              Math.round(t.peak) +
              " m</small></div>" +
              btn("track" + i, "查看航迹") +
              "</div>",
          )
          .join("");
    }
    if (screen === "data")
      body =
        "<p>本地记录约 " +
        (new Blob([JSON.stringify(data)]).size / 1048576).toFixed(2) +
        ' MB</p><label>包含旅行相册 <input type="checkbox" id="album" checked></label>' +
        btn("backup", "导出备份") +
        "<hr>" +
        (f
          ? "恢复和清理请先返回主菜单"
          : btn("merge", "智能合并") +
            btn("replace", "完全覆盖") +
            btn("previous", "导出覆盖前备份") +
            btn("clear", "清理本地数据"));
    html =
      '<section class="' +
      (side ? "side" : "panel") +
      '"><header>' +
      back() +
      "<h2>" +
      names[screen] +
      "</h2></header>" +
      body +
      "</section>";
  }
  ui.innerHTML =
    html +
    (failed
      ? '<div class="failure"><section class="panel"><h2>保存失败</h2><p>现场已保留，请检查本地剩余空间。下载后请确认文件已保存。</p>' +
        btn("retry", "重新尝试保存") +
        btn("emergency", f ? "下载应急存档" : "导出当前数据") +
        btn("return", "返回游戏") +
        (f ? btn("discard", "放弃进度并退出") : "") +
        "</section></div>"
      : "");
  if (screen === "map") drawMap();
  if (screen === "play") hud();
}
const atlas = new Image();
atlas.src = "./map.png";
atlas.onload = () => {
  if (screen === "map") drawMap();
};
function hud() {
  $("#hint").textContent = wait
    ? "按空格键继续飞行"
    : f.park
      ? "已驻车 · B 解除"
      : f.ground
        ? f.v >= planes[f.id].lift
          ? "按 ↑ 抬头起飞"
          : "W 加速滑行　 S 刹车　 B 驻车"
        : "";
  $("#hud").hidden = !f.hud;
  if (!f.hud) return;
  let h = deg(f.yaw),
    d = f.target && route(f, f.target);
  $("#bearing").textContent =
    "·　│　" +
    ["北", "东北", "东", "东南", "南", "西南", "西", "西北"][
      Math.round(h / 45) % 8
    ] +
    "　" +
    String(h).padStart(3, "0") +
    "°　│　·";
  $("#stats").innerHTML =
    "<b>" +
    Math.round(f.v * 3.6) +
    "</b> km/h　　 离地 <b>" +
    Math.round(f.y - floor(f.x, f.z)) +
    "</b> m　　 " +
    clock(f.time) +
    " · " +
    weather[f.weather];
  $("#target").textContent = d
    ? ((deg(d.heading) - h + 360) % 360 > 180 ? "◀ " : "▶ ") +
      f.target.name +
      "　" +
      km(d.d) +
      "　" +
      deg(d.heading) +
      "°"
    : "";
  let c = $("#mini");
  c.hidden = !f.mini;
  if (f.mini) {
    let ctx = c.getContext("2d");
    ctx.fillStyle = "#507f88";
    ctx.fillRect(0, 0, 200, 200);
    if (atlas.naturalWidth)
      for (let i of [-1, 0, 1])
        for (let j of [-1, 0, 1])
          ctx.drawImage(
            atlas,
            100 - f.x * 0.01 + i * 1000,
            100 - f.z * 0.01 + j * 1000,
            1000,
            1000,
          );
    if (d) {
      ctx.strokeStyle = "#ffb51f";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(100, 100);
      ctx.lineTo(100 + d.x * 0.01, 100 + d.z * 0.01);
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(100, 100);
    ctx.rotate(f.yaw);
    ctx.fillStyle = "#942a1e";
    ctx.strokeStyle = "white";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -17);
    ctx.lineTo(10, 12);
    ctx.lineTo(0, 7);
    ctx.lineTo(-10, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
let panX = 0,
  panY = 0,
  collapsed = false;
function mapUI() {
  return (
    '<div class="chart"><canvas id="atlas" width="1600" height="1600"></canvas></div><section class="side ' +
    (collapsed ? "fold" : "") +
    '">' +
    back() +
    btn("fold", collapsed ? "展开" : "收起") +
    (collapsed
      ? ""
      : '<h2>世界地图</h2><div id="dest"></div>' +
        (f?.target ? btn("cancelNav", "取消导航") : "") +
        '<div class="coords"><input aria-label="东向公里" id="east" type="number" placeholder="东 km"><input aria-label="南向公里" id="south" type="number" placeholder="南 km">' +
        btn("coords", "定位") +
        "</div><h3>收藏地点</h3>" +
        btn("importFav", "导入") +
        btn("exportFav", "导出") +
        data.favorites
          .map(
            (p, i) =>
              "<div>" +
              btn("fav" + i, esc(p.name)) +
              btn("delFav" + i, "×") +
              "</div>",
          )
          .join("") +
        "<h3>八区地标</h3>" +
        places
          .map((p, i) =>
            btn(
              "poi" + i,
              (data.seen[p.name] ? "◆ " : "◇ ") + p.region + " · " + p.name,
            ),
          )
          .join("")) +
    '</section><div class="maptools">' +
    btn("plus", "＋") +
    btn("minus", "−") +
    btn("center", "复位") +
    "</div>"
  );
}
function zoom(v) {
  scale = clamp(scale * v, 1, 6);
  if (scale === 1) panX = panY = 0;
  drawMap();
}
function drawMap() {
  const c = $("#atlas"),
    g = c.getContext("2d"),
    u = 0.016;
  c.style.transform =
    "translate(" + panX + "px," + panY + "px) scale(" + scale + ")";
  g.clearRect(0, 0, 1600, 1600);
  if (atlas.naturalWidth) g.drawImage(atlas, 0, 0, 1600, 1600);
  function line(a, b, color) {
    let d = route(a, b);
    g.strokeStyle = color;
    g.lineWidth = 5 / scale;
    for (let i of [-1600, 0, 1600])
      for (let j of [-1600, 0, 1600]) {
        g.beginPath();
        g.moveTo(a.x * u + i, a.z * u + j);
        g.lineTo((a.x + d.x) * u + i, (a.z + d.z) * u + j);
        g.stroke();
      }
  }
  if (track)
    track.forEach((p, i) => {
      if (i && !p.break) line(track[i - 1], p, "#952519");
    });
  if (f && point) line(f, point, "#ed8d14");
  function dot(p, c, r) {
    g.fillStyle = c;
    g.strokeStyle = "#fff3cd";
    g.lineWidth = 3 / scale;
    g.beginPath();
    g.arc(p.x * u, p.z * u, r / Math.sqrt(scale), 0, 7);
    g.fill();
    g.stroke();
  }
  places.forEach((p) => dot(p, data.seen[p.name] ? "#cb712a" : "#59452b", 8));
  data.favorites.forEach((p) => dot(p, "#e8b544", 10));
  if (f) dot(f, "#146ec4", 16);
  if (point) dot(point, "#bb321d", 14);
  if ($("#dest"))
    $("#dest").innerHTML = point
      ? "<h3>" +
        esc(point.name) +
        "</h3><small>" +
        km(point.x) +
        " 东　" +
        km(point.z) +
        " 南</small>" +
        (f
          ? "<p>" +
            km(route(f, point).d) +
            " · " +
            deg(route(f, point).heading) +
            "°</p>" +
            btn("nav", "设为目的地", "gold")
          : "") +
        btn("favorite", "☆ 收藏")
      : "点击地图或选择下方地点";
}
function select(key, label, list, val) {
  return (
    "<label>" +
    label +
    '<select data-key="' +
    key +
    '">' +
    list
      .map(
        (v, i) =>
          '<option value="' +
          i +
          '" ' +
          (val === i ? "selected" : "") +
          ">" +
          v +
          "</option>",
      )
      .join("") +
    "</select></label>"
  );
}
function range(key, label, val, max, min = 0, step = 0.01) {
  return (
    "<label>" +
    label +
    "<output>" +
    Number(val).toFixed(2) +
    '</output><input type="range" data-key="' +
    key +
    '" min="' +
    min +
    '" max="' +
    max +
    '" step="' +
    step +
    '" value="' +
    val +
    '"></label>'
  );
}
function check(key, label, val) {
  return (
    "<label>" +
    label +
    '<input type="checkbox" data-key="' +
    key +
    '" ' +
    (val ? "checked" : "") +
    "></label>"
  );
}
function climate(o) {
  return (
    range("time", "当前时刻", o.time, 23.99) +
    select("weather", "天气", weather, o.weather)
  );
}
function settings() {
  return (
    select("q", "画质", ["低", "中", "高", "极高"], draft.q) +
    check("dynamic", "智能调整画质", draft.dynamic) +
    climate(draft) +
    range("rate", "昼夜流速 · 0 固定", draft.rate, 10, 0, 0.1) +
    check("auto", "自动变换天气", draft.auto) +
    range("volume", "主音量", draft.volume, 1) +
    range("engine", "发动机", draft.engine, 1) +
    range("wind", "环境音", draft.wind, 1) +
    range("sense", "鼠标灵敏度", draft.sense, 3, 0.2) +
    "<details><summary>按键设置</summary>" +
    Object.entries({
      w: "加速",
      s: "减速",
      a: "左转",
      d: "右转",
      v: "切换视角",
      r: "救援",
      m: "地图",
      g: "相册",
      p: "摄影",
      l: "日志",
      h: "信息",
      n: "小地图",
      b: "驻车",
    })
      .map(([k, v]) =>
        btn(
          "bind-" + k,
          v + " · " + esc(draft.bindings?.[k] || k).toUpperCase(),
        ),
      )
      .join("") +
    "</details>" +
    btn("apply", "应用设置", "gold") +
    btn("data", "数据管理")
  );
}
function photoUI() {
  let p = photo;
  return (
    (p.grid ? '<div class="grid"></div>' : "") +
    '<section class="side"><header>' +
    back() +
    "<h2>摄影模式</h2></header>" +
    select("mode", "镜头", ["环绕", "自由", "驾驶舱", "跟随"], p.mode) +
    select("speed", "时间", ["冻结", "0.1×", "0.25×", "0.5×", "1×"], p.speed) +
    range("fov", "视角", p.fov, 100, 20, 1) +
    range("tilt", "倾斜", p.tilt, 1.57, -1.57) +
    range("exposure", "曝光", p.exposure, 2, 0.3) +
    climate(f) +
    check("hide", "隐藏飞机", p.hide) +
    check("grid", "九宫格", p.grid) +
    select("size", "分辨率", ["当前", "1080p", "2K", "4K"], p.size) +
    select("ratio", "画幅", ["16:9", "21:9", "4:3", "1:1", "9:16"], p.ratio) +
    select("format", "格式", ["PNG", "JPEG"], p.format) +
    check("mark", "旅行水印", p.mark) +
    btn("capture", "空格 · 拍照", "gold") +
    "<small>H 隐藏面板　R 重置　P 退出</small></section>"
  );
}
function capture() {
  let c = document.createElement("canvas"),
    a = [16 / 9, 21 / 9, 4 / 3, 1, 9 / 16][photo.ratio],
    w = Math.min(canvas.width, canvas.height * a),
    h = w / a;
  let size = [Math.max(w, h), 1920, 2560, 3840][photo.size];
  c.width = Math.round(size * Math.min(1, a));
  c.height = Math.round(c.width / a);
  let ctx = c.getContext("2d");
  ctx.filter = canvas.style.filter || "none";
  view.capture(ctx, c.width, c.height);
  let name = nearest(f).region + " · " + planes[f.id].name;
  if (photo.mark) {
    ctx.fillStyle = "white";
    ctx.font = c.width / 34 + "px serif";
    ctx.fillText(
      "云间漫游　" + name + "　" + date(),
      c.width * 0.04,
      c.height * 0.94,
    );
  }
  data.photos.unshift({
    name,
    id: uid(),
    x: f.x,
    z: f.z,
    date: date(),
    weather: f.weather,
    plane: f.id,
    region: nearest(f).region,
    altitude: f.y,
    time: f.time,
    url: c.toDataURL(photo.format ? "image/jpeg" : "image/png", 0.93),
  });
  persist().then((ok) => {
    if (ok) note("已保存到旅行相册");
  });
  click(opt.volume);
}
ui.oninput = (e) => {
  let el = e.target,
    k = el.dataset.key;
  if (el.id === "filter") {
    for (let el of ui.querySelectorAll(".album button"))
      el.hidden = !el.textContent.includes($("#filter").value.trim());
    return;
  }
  if (!k) return;
  let val = el.type === "checkbox" ? el.checked : +el.value;
  if (el.type === "range")
    el.previousElementSibling.textContent = val.toFixed(2);
  if (screen === "settings") {
    draft[k] = val;
    if (k === "volume" || k === "engine" || k === "wind")
      click(muted ? 0 : draft.volume * (k === "volume" ? 1 : val));
  }
  if (screen === "photo") {
    if (["time", "weather"].includes(k)) {
      f[k] = val;
      if (k === "weather") f.auto = false;
    } else photo[k] = val;
    if (k === "mode") {
      view.reset();
      photo.pos = null;
    }
    if (k === "grid") render();
    if (k === "exposure") canvas.style.filter = "brightness(" + val + ")";
  }
};
function upload(mode) {
  let input = document.createElement("input");
  input.type = "file";
  input.accept = ".json";
  input.onchange = async () => {
    try {
      let b = JSON.parse(await input.files[0].text()),
        result;
      if (mode === "importFav")
        result = { ...data, favorites: mergeFavorites(data.favorites, b) };
      else {
        if (f) return;
        if (
          mode === "replace" &&
          !confirm(
            "自动备份当前记录后，将替换存档、日志、收藏和设置。" +
              (b.photos
                ? "将用 " +
                  b.photos.length +
                  " 张照片替换本机 " +
                  data.photos.length +
                  " 张照片。"
                : "保留本机 " + data.photos.length + " 张照片。"),
          )
        )
          return;
        result = combine(data, b, mode === "replace");
        if (
          mode === "merge" &&
          b.settings &&
          Object.keys(b.settings).length &&
          confirm("是否采用备份中的设置和按键？取消将保留本机设置。")
        )
          result.settings = b.settings;
      }
      await write(result, mode === "replace" ? data : undefined);
      data = result;
      config();
      draft = { ...opt };
      render();
      note("导入完成");
    } catch {
      note("导入失败，请检查文件或存储空间");
    }
  };
  input.click();
}
ui.onclick = async (e) => {
  let id = e.target.closest("button")?.dataset.do;
  if (!id) return;
  click(muted ? 0 : opt.volume);
  let n = Number(id.match(/\d+$/)?.[0]);
  if (id === "back" || id === "play") return pop();
  if (id === "home" || id === "retry") {
    exiting = exiting || id === "home";
    if (await (id === "home" ? auto() : persist())) {
      if (exiting) {
        f = trip = null;
        screen = "home";
        stack = [];
        exiting = false;
      }
      render();
    }
    return;
  }
  if (id === "return") {
    failed = exiting = false;
    render();
    return;
  }
  if (id === "discard" && confirm("放弃上次成功保存之后的进度并退出？")) {
    try {
      data = { ...blank(), ...(await open()) };
      config();
      failed = exiting = false;
      f = trip = photo = null;
      screen = "home";
      stack = [];
      render();
    } catch {
      note("无法恢复上次保存的记录，已保留现场");
    }
    return;
  }
  if (names[id]) {
    if (id === "map") panX = panY = 0;
    return go(id);
  }
  if (id === "start" || id === "continue")
    return start(id === "continue" ? data.auto : null);
  if (id === "mute") muted = !muted;
  if (id === "full")
    return document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen();
  if (id.startsWith("plane")) {
    preview = spawn(n, true);
    view.reset();
  }
  if (id.startsWith("spawn")) ground = !!n;
  if (id.startsWith("chapter")) chapter = n;
  if (id.startsWith("bind-")) {
    let k = id.slice(5),
      value = prompt(
        "输入一个英文字母，冲突时交换按键",
        draft.bindings?.[k] || k,
      )?.toLowerCase();
    if (!value || !/^[a-z]$/.test(value)) return;
    let b = { ...draft.bindings },
      other = [..."abcdefghijklmnopqrstuvwxyz"].find(
        (x) => (b[x] || x) === value,
      );
    if (other) b[other] = b[k] || k;
    b[k] = value;
    draft.bindings = b;
    render();
    return;
  }
  if (id === "apply") {
    opt = { ...draft };
    data.settings = { ...opt };
    if (f) {
      if ([2, 3].includes(f.weather) && !opt.weather) f.rainUntil = f.t + 80;
      Object.assign(f, env(opt));
    }
    if (await persist()) note("设置已应用");
    return;
  }
  if (id === "previous" && !f) {
    let old = await previous();
    return old
      ? exportJSON({ version: 1, ...old }, "覆盖前备份")
      : note("还没有覆盖前备份");
  }
  if (id === "backup") {
    const b = { version: 1, ...data };
    if (!$("#album").checked) delete b.photos;
    return exportJSON(b, "云间漫游-备份");
  }
  if (id === "emergency")
    return exportJSON(
      f
        ? {
            ...blank(),
            version: 1,
            saves: [{ ...entry("应急存档"), f: photo ? snapshot.f : f }],
          }
        : { ...data, version: 1 },
      "应急存档",
    );
  if (["replace", "merge", "importFav"].includes(id)) return upload(id);
  if (
    id === "clear" &&
    !f &&
    confirm("清除全部存档、日志、收藏和照片？") &&
    confirm("此操作无法撤销，确认清除？")
  ) {
    let next = blank();
    try {
      await write(next, null);
      data = next;
      config();
      draft = { ...opt };
    } catch {
      note("清除失败");
    }
  }
  if (id === "create" || id.startsWith("slot")) {
    if (!f) return start(data.saves[n]);
    if (id === "create") {
      let name = prompt(
        "存档名称",
        planes[f.id].name + " · " + nearest(f).region,
      );
      if (!name) return;
      data.saves.unshift(entry(name));
    } else if (confirm("覆盖此存档？"))
      data.saves[n] = entry(data.saves[n].name);
    else return;
    if (await persist()) note("飞行已保存");
  }
  if (id.startsWith("remove") && confirm("删除这份存档？")) {
    data.saves.splice(n, 1);
    persist();
  }
  if (id === "albumExport")
    return exportJSON(
      { ...blank(), version: 1, photos: data.photos },
      "旅行相册",
    );
  if (id === "albumFav") {
    for (let el of ui.querySelectorAll(".album button"))
      el.hidden = !el.textContent.includes("★");
    return;
  }
  if (id === "star") {
    let p = data.photos[current];
    p.star = !p.star;
    persist();
    render();
    return;
  }
  if (id === "zoomPic") return $(".large").requestFullscreen();
  if (id === "capture") return capture();
  if (id.startsWith("pic")) {
    current = n;
    return go("view");
  }
  if (id === "download") {
    let p = data.photos[current];
    return download(
      p.url,
      p.name + (p.url.startsWith("data:image/png") ? ".png" : ".jpg"),
    );
  }
  if (id === "deletePic" && confirm("删除照片？")) {
    data.photos.splice(current, 1);
    persist();
    return pop();
  }
  if (id === "locate" || id.startsWith("track")) {
    if (id === "locate") {
      stack.pop();
      screen = "gallery";
    }
    panX = panY = 0;
    go("map");
    point = null;
    if (id === "locate") {
      let { name, x, z } = data.photos[current];
      point = { name, x, z };
    } else track = data.trips[n].path;
    return drawMap();
  }
  if (id === "coords") {
    let x = $("#east").valueAsNumber * 1000,
      z = $("#south").valueAsNumber * 1000;
    if (!(x >= 0 && x < 100000 && z >= 0 && z < 100000))
      return note("坐标须大于等于 0 且小于 100 公里");
    point = { x, z, name: "坐标地点" };
    return zoom(0);
  }
  if (id === "nav") {
    f.target = { name: point.name, x: point.x, z: point.z };
    note("已设置目的地");
    return pop();
  }
  if (id === "cancelNav") point = f.target = null;
  if (id === "fold") collapsed = !collapsed;
  if (id === "plus" || id === "minus" || id === "center")
    return zoom(id === "plus" ? 1.3 : id === "minus" ? 0.76 : 0);
  if (id.startsWith("poi") || /^fav\d/.test(id)) {
    point = id.startsWith("poi") ? places[n] : data.favorites[n];
    return drawMap();
  }
  if (id === "favorite") {
    let name = prompt("收藏名称", point.name);
    if (!name) return;
    data.favorites = mergeFavorites(data.favorites, [{ ...point, name }]);
    persist();
  }
  if (id === "exportFav") return exportJSON(data.favorites, "收藏地点");
  if (id.startsWith("delFav") && confirm("移除收藏？")) {
    data.favorites.splice(n, 1);
    persist();
  }
  render();
};
let drag;
window.onpointerdown = (e) => {
  unlock();
  if (e.target !== canvas && e.target.id !== "atlas") return;
  drag = { x: e.clientX, y: e.clientY, moved: false };
  e.target.setPointerCapture(e.pointerId);
};
window.onpointermove = (e) => {
  if (!drag) return;
  let x = e.clientX - drag.x,
    y = e.clientY - drag.y;
  drag.x = e.clientX;
  drag.y = e.clientY;
  if (x || y) drag.moved = true;
  if (screen === "map") {
    panX += x;
    panY += y;
    drawMap();
  } else if (["photo", "hangar", "play"].includes(screen)) {
    view.look.x += x * 0.006 * opt.sense;
    view.look.y = clamp(view.look.y + y * 0.006 * opt.sense, -1.22, 1.48);
  }
};
window.onpointerup = (e) => {
  if (drag && !drag.moved && screen === "map") {
    let b = $("#atlas").getBoundingClientRect(),
      p = {
        x: clamp(Math.round(((e.clientX - b.x) * 1e5) / b.width), 0, 99999),
        z: clamp(Math.round(((e.clientY - b.y) * 1e5) / b.height), 0, 99999),
        name: "自定义地点",
      };
    point = route(p, nearest(p)).d < 1300 / scale ? nearest(p) : p;
    drawMap();
  }
  drag = null;
};
window.onwheel = (e) => {
  if (e.target.id === "atlas") zoom(e.deltaY < 0 ? 1.16 : 0.86);
  if (
    e.target === canvas &&
    ["hangar", "play", "photo"].includes(screen) &&
    !(screen === "play" && f.cockpit)
  )
    view.look.d = clamp(view.look.d * Math.exp(e.deltaY * 0.001), 0.32, 2.6);
};
function saveLife() {
  rescue(f);
  keys = {};
  if (!trip) begin();
  else trip.path.push({ x: f.x, z: f.z, break: true });
  note("已恢复到附近安全空域");
  auto();
}
const shortcuts = { m: "map", l: "log", g: "gallery", p: "photo" };
const rawKey = (e) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
const key = (e) =>
  Object.entries(opt?.bindings || {}).find(([, v]) => v === rawKey(e))?.[0] ||
  rawKey(e);
window.onkeydown = (e) => {
  let k = key(e);
  if (
    e.target.matches("input[type=search],input[type=number]") &&
    e.key !== "Escape"
  )
    return;
  if (e.metaKey || e.altKey || (e.ctrlKey && screen !== "photo")) return;
  if (screen === "play" || screen === "photo") e.preventDefault();
  keys[k] = true;
  if (e.repeat || failed) return;
  unlock();
  if (k === "Escape" || shortcuts[k] === screen) {
    if (screen === "play") go("pause");
    else if (screen !== "home") pop();
    return;
  }
  if (screen === "photo") {
    if (k === " ") capture();
    if (k === "h") $(".side").hidden = !$(".side").hidden;
    if (k === "r") {
      view.reset();
      photo.pos = null;
    }
    return;
  }
  if (screen !== "play") return;
  if (wait) {
    if (k === " ") {
      wait = false;
      if (!trip && !f.ground) begin();
      keys = {};
      hud();
    }
    return;
  }
  if (shortcuts[k]) return go(shortcuts[k]);
  if (k === "r") saveLife();
  if (k === "b" && f.ground && !f.v) f.park = !f.park;
  if (k === "v") {
    f.cockpit = !f.cockpit;
    view.reset();
  }
  if (k === "h") f.hud = !f.hud;
  if (k === "n") f.mini = !f.mini;
  hud();
};
window.onkeyup = (e) => delete keys[key(e)];
window.onblur = () => {
  keys = {};
  drag = null;
  if (screen === "play") go("pause");
  if (photo) {
    photo.speed = 0;
    render();
  }
};
window.addEventListener("pagehide", () => {
  if (f) {
    data.auto = { ...entry("自动存档"), f: photo ? snapshot.f : f };
    write(data).catch(() => {});
  }
});
function simulate(dt) {
  if (screen === "hangar") {
    preview.t += dt;
    return;
  }
  if (photo) {
    let before = { ...f };
    if (!photo.speed || failed) return;
    if (
      tick(f, {}, dt * [0, 0.1, 0.25, 0.5, 1][photo.speed]) === "crash" ||
      (!f.ground && f.y - floor(f.x, f.z) < 3)
    ) {
      f = before;
      photo.speed = 0;
      render();
      note("接近地面，已冻结");
    }
    return;
  }
  if (screen !== "play" || wait) return;
  let event = tick(f, keys, dt);
  elapsed += dt;
  if (event === "crash") {
    saveLife();
    return;
  }
  if (event === "takeoff") begin(true);
  if (trip) {
    trip.distance += dt * f.v * Math.cos(f.pitch);
    trip.seconds += dt;
    trip.fast = Math.max(trip.fast || 0, f.v);
    trip.peak = Math.max(f.y, trip.peak);
    if (route(f, trip.path.at(-1)).d >= 75 || event === "land")
      trip.path.push({ x: f.x, z: f.z });
    const cell = Math.floor(f.x / 1000) + 100 * Math.floor(f.z / 1000);
    if (!data.grid[cell]) {
      data.grid[cell] = 1;
      let p = nearest(f);
      if (route(f, p).d < 12500) data.regions[p.region] ??= date();
    }
    if (f.y - floor(f.x, f.z) < 1000)
      for (let p of places)
        if (!data.seen[p.name] && route(f, p).d < 500) {
          data.seen[p.name] = date();
          if (f.hud) {
            note("发现新地标 · " + p.name + " · 已记录至飞行日志");
            if (!muted) click(opt.volume);
          }
        }
    if (event === "land") {
      trip.land = true;
      trip = null;
      note("平稳降落");
      auto();
    }
  }
  if (f.target && route(f, f.target).d < 350) {
    if (f.hud) note("已到达 · " + f.target.name);
    f.target = null;
  }
  if (elapsed >= 60) auto();
}
let lastScreen,
  prev = performance.now(),
  frames = 0,
  quality = 3,
  total = 0;
function advance(dt) {
  for (let t = 0; t < dt; t += 1 / 60) simulate(Math.min(1 / 60, dt - t));
  let o = screen === "settings" ? draft : opt;
  const staticView = f && !["settings", "play", "photo"].includes(screen);
  if (
    screen === "hangar" ||
    (f &&
      (!staticView ||
        lastScreen !== screen ||
        canvas.clientWidth !== innerWidth))
  ) {
    let game =
      screen === "hangar"
        ? preview
        : screen === "settings"
          ? { ...f, ...env(draft) }
          : f;
    if (screen === "play" && opt.dynamic) {
      frames++;
      total += dt;
      if (total >= 5) {
        quality = clamp(
          Math.min(opt.q, quality) +
            (frames / total < 27 ? -1 : frames / total > 52 ? 1 : 0),
          0,
          3,
        );
        frames = total = 0;
      }
    }
    let hit = view.draw(
      game,
      screen === "hangar",
      { ...o, q: o.dynamic ? Math.min(o.q, quality) : o.q },
      photo,
      keys,
      dt,
    );
    if (screen === "play" && !wait)
      for (let item of view.seen)
        if (!data.finds[item]) {
          data.finds[item] = date();
          if (f.hud) note("发现 · " + item);
        }
    if (hit && screen === "play" && !wait) saveLife();
    if (hit && photo && photo.speed) {
      photo.speed = 0;
      render();
      note("接近障碍，已冻结");
    }
    if (screen === "play") hud();
  }
  lastScreen = screen;
  mix(
    screen === "play" && !wait && !muted ? f : null,
    o,
    view?.look.x || 0,
    view?.look.d || 1,
  );
}
function loop(t) {
  let dt = clamp((t - prev) / 1000, 0, 0.15);
  prev = t;
  advance(dt);
  requestAnimationFrame(loop);
}
window.advanceTime = (ms) => advance(ms / 1000);
window.render_game_to_text = () =>
  JSON.stringify({
    screen,
    coordinates: "meters, +x east, +z south, y ASL",
    flight: f,
    wait,
    photo,
    selected: preview.id,
    saves: data.saves.length,
    photos: data.photos.length,
    trip: trip?.distance,
  });
async function init() {
  try {
    data = { ...blank(), ...(await open()) };
  } catch {
    note("本地存储不可用，请及时导出备份");
  }
  config();
  render();
  requestAnimationFrame(loop);
}
init();
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker
    .register("./sw.js")
    .catch(() => note("离线缓存未启用"));
