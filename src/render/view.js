import { life } from "./life.js";
import * as T from "three";
import { aircraft, piece } from "./model.js";
import { landscape } from "./world.js";
import { clamp, delta, floor } from "../game/flight.js";
export function renderer(canvas) {
  const r = new T.WebGLRenderer({
      canvas,
      antialias: true,
      preserveDrawingBuffer: true,
    }),
    cam = new T.PerspectiveCamera(58, 1, 0.05, 52000),
    scene = new T.Scene(),
    hangar = new T.Scene();
  const models = [0, 1, 2].map((i) => aircraft(scene, i)),
    world = landscape(scene),
    animate = life(scene),
    seen = [];
  const sky = new T.Mesh(
    new T.SphereGeometry(40000, 42, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        high: { value: new T.Color() },
        low: { value: new T.Color() },
        sun: { value: new T.Vector3() },
        fx: { value: new T.Vector4() },
        clock: { value: 0 },
      },
      vertexShader:
        "varying vec3 p; void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 p; uniform vec3 high,low,sun; uniform vec4 fx; uniform float clock;
void main(){vec3 d=normalize(p);float a=max(dot(d,sun),0.);vec3 c=mix(low,high,pow(clamp(d.y*1.7,0.,1.),.65))+vec3(1.,.72,.35)*(.62*pow(a,24.)+1.6*pow(a,900.)+step(.99972,a));vec2 uv=d.xz/(d.y+1.12);
if(d.y>.0){
vec2 grid=floor(uv*460.);
float stars=fract(sin(dot(grid,vec2(12.9898,78.233)))*43758.545);
float band=exp(-abs(uv.x+uv.y*.51)*22.);
c+=fx.x*(vec3(.18,.24,.42)*band+step(.998-band*.013,stars)*.84);
float line=.36+.09*sin(uv.x*13.+clock*.2)+uv.y*.09;
c+=fx.y*vec3(.09,.71,.49)*exp(-abs(d.y-line)*10.)*(.6+.4*sin(uv.x*146.));
float arc=length(vec2(d.x,d.y+.05));
c+=fx.z*(1.-smoothstep(.0,.033,abs(arc-.64)))*(.52+.48*cos(arc*98.+vec3(0.,2.,4.)))*.48;
vec2 star=uv-vec2(.38-mod(clock,37.)*.7,-.43+mod(clock,37.)*.18);
c+=fx.w*exp(-1200.*abs(star.y+.26*star.x)-13.*abs(star.x));
}
gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`,
    }),
  );
  scene.add(sky);
  const sun = new T.DirectionalLight(0xffe1b2, 2),
    ambient = new T.HemisphereLight(0xfff6ee, 0xa7b4c2, 1.45);
  scene.add(sun, ambient);
  scene.fog = new T.FogExp2(0xd0e9ef, 0.0001);
  hangar.background = new T.Color(0xffedc4);
  const lamp = new T.DirectionalLight(0xffdfa6, 2.45);
  lamp.position.set(-4, 7, -4);
  hangar.add(lamp, new T.HemisphereLight(0xfff6e4, 0xa27960, 1.67));
  for (let i = -32; i <= 32; i++)
    piece(
      hangar,
      i % 2 ? 0x906548 : 0x81563a,
      i * 0.76,
      -0.1,
      0,
      0.748,
      0.2,
      50,
    );
  for (let i = -23; i <= 23; i++) {
    if (i < -9 || i > 4)
      piece(hangar, i % 2 ? 0x673e26 : 0x74472d, i, 7, -12, 0.98, 15, 0.42);
    for (let j of [-1, 1]) piece(hangar, 0x61381e, 19 * j, 7, i, 0.5, 15, 0.98);
  }
  for (let i = -18; i <= 18; i += 4) {
    piece(hangar, 0x42281b, i, 7, -11.5, 0.4, 15, 0.63);
    piece(hangar, 0x4d2d16, 0, 10, i, 39, 0.58, 0.6);
  }
  for (let j of [6, 9, 12])
    piece(hangar, 0x59341c, 0, j, -11.25, 39, 0.41, 0.67);
  for (let i = 0; i < 18; i++)
    piece(
      hangar,
      0x926237,
      6 + (i % 6) * 1.56,
      0.74 + Math.floor(i / 6) * 1.51,
      -8,
      1.5,
      1.48,
      2,
    );
  const shade = piece(
    hangar,
    new T.MeshBasicMaterial({
      color: 0x251808,
      transparent: true,
      opacity: 0.41,
    }),
    0,
    0.015,
    0,
    10,
    0.02,
    4,
    new T.SphereGeometry(0.5, 24, 12),
  );
  const drops = new T.BufferGeometry(),
    arr = new Float32Array(3600);
  for (let i = 0; i < arr.length; i++) arr[i] = Math.random() * 100 - 50;
  drops.setAttribute("position", new T.BufferAttribute(arr, 3));
  let rain = new T.Points(
    drops,
    new T.PointsMaterial({
      color: 0xfafcff,
      size: 0.14,
      transparent: true,
      opacity: 0.8,
    }),
  );
  scene.add(rain);
  const look = {};
  function reset() {
    Object.assign(look, { x: 0, y: 0.22, d: 1 });
  }
  reset();
  function draw(f, shop, opt, photo, k, dt) {
    let m = models[f.id],
      first = !shop && (photo ? photo.mode === 2 : f.cockpit);
    models.forEach((a) => (a.g.visible = false));
    let dest = shop ? hangar : scene;
    if (m.g.parent !== dest) dest.add(m.g);
    m.g.visible = !photo?.hide;
    m.update(f, first);
    m.g.position.set(0, (shop ? 0 : f.y) + m.offset, 0);
    m.g.rotation.set(
      shop ? 0 : f.pitch,
      shop ? 2.48 : -f.yaw,
      shop ? 0 : f.roll,
      "YXZ",
    );
    let q = opt.q,
      ratio = Math.min(devicePixelRatio, [0.8, 1, 1.3, 1.7][q]);
    if (
      canvas.width !== Math.floor(innerWidth * ratio) ||
      canvas.height !== Math.floor(innerHeight * ratio)
    ) {
      r.setPixelRatio(ratio);
      r.setSize(innerWidth, innerHeight, false);
    }
    cam.aspect = innerWidth / innerHeight;
    cam.fov = photo?.fov || 58;
    cam.clearViewOffset();
    let crash = false;
    if (!shop) {
      crash = world(f, q);
      let h = ((f.time - 6) * Math.PI) / 12,
        day = clamp(Math.sin(h) * 3 + 0.35, 0, 1),
        warm = 1 - Math.abs(day - 0.5) * 2,
        grey = [0, 0.32, 0.68, 0.86, 0.56, 0.48][f.weather];
      let u = sky.material.uniforms;
      let stars = f.weather === 0 ? 1 - day : 0;
      u.clock.value = f.t;
      u.fx.value.set(
        stars,
        f.z < 26000 && f.x < 55000 ? stars : 0,
        f.weather === 0 && day > 0 && f.t < f.rainUntil ? 1 : 0,
        stars && f.t % 37 < 1 ? 1 : 0,
      );
      u.high.value
        .set(0x102044)
        .lerp(new T.Color(0x3388ce), day)
        .lerp(new T.Color(0x707b89), grey);
      u.low.value
        .set(0x344268)
        .lerp(new T.Color(0xd6eefc), day)
        .lerp(new T.Color(0xffb16e), warm)
        .lerp(new T.Color(0x8594a2), grey);
      sun.position
        .set(Math.cos(h), Math.max(0.15, Math.abs(Math.sin(h))), -0.54)
        .normalize();
      u.sun.value.copy(sun.position);
      sun.intensity =
        (0.23 + day * 1.86) * (1 - grey) +
        (f.weather === 3 && f.t % 9 < 0.13 ? 3 : 0);
      ambient.intensity = 0.49 + day * 1.38;
      scene.fog.color.copy(u.low.value);
      scene.fog.density = Math.max(
        ([0.000069, 0.00011, 0.00027, 0.00035, 0.0017, 0.0005][f.weather] * 3) /
          (q + 2),
        Math.max(0, 1 - Math.abs(f.y - 1760) / 180) * 0.003,
      );
      if (f.time > 5 && f.time < 7) {
        if (f.z < 25000) sun.color.set(0xffad51);
        else scene.fog.density += 0.00013 * Math.max(0, 1 - f.y / 900);
      } else sun.color.set(0xffe1b2);
      rain.visible = [2, 3, 5].includes(f.weather);
      if (rain.visible) {
        rain.position.y = f.y;
        for (let i = 1; i < arr.length; i += 3)
          arr[i] =
            ((((i * 17 - f.t * (f.weather === 5 ? 3 : 28)) % 100) + 100) %
              100) -
            50;
        drops.attributes.position.needsUpdate = true;
      }
    }
    if (first) {
      cam.position.copy(m.g.position);
      cam.quaternion.copy(m.g.quaternion);
      cam.rotateY(-look.x);
      cam.rotateX(look.y - 0.28);
    } else {
      let dist =
          (m.span * look.d) /
          (Math.min(2.1, cam.aspect) * (shop ? 0.56 : 0.36)),
        angle = look.x + (shop ? 0 : f.yaw);
      cam.position
        .set(
          -Math.sin(angle) * Math.cos(look.y) * dist,
          Math.sin(look.y) * dist,
          Math.cos(angle) * Math.cos(look.y) * dist,
        )
        .add(m.g.position);
      cam.position.y = Math.max(
        cam.position.y,
        shop ? 0.3 : floor(f.x + cam.position.x, f.z + cam.position.z) + 0.5,
      );
      cam.lookAt(0, m.g.position.y + (shop ? 0.15 : dist * 0.075), 0);
      if (shop)
        cam.setViewOffset(
          innerWidth,
          innerHeight,
          innerWidth * 0.14,
          -innerHeight * 0.03,
          innerWidth,
          innerHeight,
        );
      if (photo?.mode === 1) {
        if (!photo.pos) photo.pos = cam.position.clone();
        else {
          photo.pos.x += delta(photo.anchor.x - f.x);
          photo.pos.z += delta(photo.anchor.z - f.z);
        }
        photo.anchor = { x: f.x, z: f.z };
        cam.rotation.set(look.y - 0.22, -angle, 0, "YXZ");
        let move = new T.Vector3(
          +!!k.d - !!k.a,
          +!!k.e - !!k.q,
          +!!k.s - !!k.w,
        ).applyQuaternion(cam.quaternion);
        photo.pos.addScaledVector(
          move,
          dt * (k.Shift ? 220 : k.Control ? 3 : 32),
        );
        photo.pos.sub(m.g.position).clampLength(0, 5000).add(m.g.position);
        cam.position.copy(photo.pos);
      }
    }
    if (photo) cam.rotateZ(photo.tilt);
    cam.updateProjectionMatrix();
    sky.position.copy(cam.position);
    seen.length = 0;
    if (!shop) {
      seen.push(...animate(f, cam));
      let fx = sky.material.uniforms.fx.value;
      if (cam.getWorldDirection(new T.Vector3()).y > -0.4) {
        if (fx.x > 0.8) seen.push("银河");
        if (fx.y > 0.8) seen.push("极光");
        if (fx.z) seen.push("彩虹");
        if (fx.w) seen.push("流星");
        if (f.weather === 3 && f.t % 9 < 0.13) seen.push("远方闪电");
      }
    }
    if (!shop) {
      let sunrise = f.time > 5 && f.time < 7;
      if (sunrise && f.z < 25000) seen.push("日照金山");
      if (sunrise && f.z >= 25000) seen.push("晨雾");
      if (f.weather === 1 && f.y > 2800 && f.z < 30000) seen.push("云海");
      if (((f.time > 17 && f.time < 19) || sunrise) && f.weather === 1)
        seen.push("火烧云");
    }
    r.render(dest, cam);
    return crash;
  }
  function capture(ctx, width, height) {
    const ratio = r.getPixelRatio(),
      oldSize = r.getSize(new T.Vector2());
    const aspect = cam.aspect,
      fov = cam.fov;
    try {
      r.setPixelRatio(1);
      r.setSize(width, height, false);
      cam.aspect = width / height;
      if (cam.aspect > aspect)
        cam.fov =
          (2 *
            Math.atan((Math.tan((fov * Math.PI) / 360) * aspect) / cam.aspect) *
            180) /
          Math.PI;
      cam.updateProjectionMatrix();
      r.render(scene, cam);
      ctx.drawImage(canvas, 0, 0, width, height);
    } finally {
      r.setPixelRatio(ratio);
      r.setSize(oldSize.x, oldSize.y, false);
      cam.aspect = aspect;
      cam.fov = fov;
      cam.updateProjectionMatrix();
      r.render(scene, cam);
    }
  }
  return { draw, look, reset, seen, capture };
}
