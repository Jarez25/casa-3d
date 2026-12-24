// Piscina: el fondo se dibuja dentro del sombreador (azulejo, cáusticas y luz sumergida), sin excavar el terreno
import * as THREE from 'three';

/** x0..x1, z0..z1 en metros; `medio` = muro que la divide */
export function piscina({ x0, x1, z0, z1, y, hondo = 1.35, medio, sky }) {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      time: sky.time, tint: sky.tint, low: sky.low, high: sky.high, disc: sky.disc, sunDir: sky.sunDir, night: sky.night,
      caja: { value: new THREE.Vector4(x0, x1, z0, z1) }, datos: { value: new THREE.Vector3(y, y - hondo, medio) },
    },
    vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: /* glsl */ `
      varying vec3 w; uniform float time, night; uniform vec3 tint, low, high, disc, sunDir, datos; uniform vec4 caja;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }
      float ola(vec2 p){ return n(p * 1.3 + time * vec2(.22, .3)) * .55 + n(p * 3.1 - time * vec2(.4, -.33)) * .3 + n(p * 7. + time * vec2(.6, .5)) * .15; }
      float red(vec2 p){ // cáusticas: líneas de luz que se cruzan
        float s = 0.;
        for (int i = 0; i < 3; i++) { p += vec2(sin(p.y * 1.7 + time * .8), cos(p.x * 1.5 - time * .7)) * .55; s += 1. / (.12 + abs(sin(p.x + p.y * .6))); p = mat2(.8, .6, -.6, .8) * p * 1.35; }
        return pow(s * .085, 2.4);
      }
      void main(){
        float dist = length(cameraPosition - w), amp = 1. / (1. + dist * .05);
        vec2 e = vec2(.05, 0.);
        float a = ola(w.xz);
        vec3 nn = normalize(vec3((a - ola(w.xz + e.xy)) * 1.3 * amp, 1., (a - ola(w.xz + e.yx)) * 1.3 * amp));
        vec3 view = normalize(cameraPosition - w), rd = refract(-view, nn, .75);
        // Dónde toca el rayo: fondo o una de las paredes de su sector
        float ax = w.x < datos.z ? caja.x : datos.z, bx = w.x < datos.z ? datos.z : caja.y;
        vec3 t = vec3((rd.x > 0. ? bx - w.x : ax - w.x) / rd.x, (datos.y - w.y) / rd.y, (rd.z > 0. ? caja.w - w.z : caja.z - w.z) / rd.z);
        float l = min(abs(t.x), min(abs(t.y), abs(t.z)));
        vec3 q = w + rd * l;
        bool fondo = abs(t.y) <= l + .0001;
        vec2 uv = (fondo ? q.xz : abs(t.x) <= l + .0001 ? q.zy : q.xy) / .15;
        vec2 f = abs(fract(uv) - .5), fw = fwidth(uv) + .02;
        float junta = max(smoothstep(.5 - .06 - fw.x, .5 - .02, f.x), smoothstep(.5 - .06 - fw.y, .5 - .02, f.y)) * clamp(1.2 - fw.x * 1.6, 0., 1.);
        vec3 c = mix(vec3(.24, .5, .52), vec3(.15, .4, .44), h(floor(uv)) * clamp(1.3 - fw.x * 2., 0., 1.));
        c = mix(c, vec3(.42, .6, .6), junta * .7);
        float prof = clamp((datos.x - q.y) / (datos.x - datos.y), 0., 1.);
        vec3 luz = tint * (.5 + .75 * max(sunDir.y, 0.) * (1. - night)) + tint * red(q.xz * 2.1 + q.y) * .5 * (1. - .7 * night);
        // Luces sumergidas a cada lado del muro, encendidas al caer el sol
        for (int i = 0; i < 2; i++) {
          vec3 s = vec3(i == 0 ? caja.x + .1 : caja.y - .1, datos.x - .55, (caja.z + caja.w) * .5), d = q - s;
          if ((s.x < datos.z) == (w.x < datos.z)) luz += vec3(.55, 1.1, 1.15) * smoothstep(.2, .6, night) * (1.9 / (.45 + dot(d, d))) * (.8 + .5 * red(q.xz * 2.1 + q.y));
        }
        vec3 agua = exp(-vec3(.62, .13, .11) * l * 1.25);
        c = c * luz * agua + vec3(.0, .055, .06) * (1. - agua.r) * (tint + smoothstep(.2, .6, night) * .35);
        vec3 r = reflect(-view, nn);
        float fr = .02 + .98 * pow(1. - max(dot(view, nn), 0.), 5.);
        c = mix(c, mix(low, high, pow(max(r.y, 0.), .5)) * .9, fr * .8);
        c += disc * .5 * pow(max(dot(r, sunDir), 0.), 420.);
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), mat);
  m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
  return m;
}
