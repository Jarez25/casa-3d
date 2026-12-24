import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

// Oclusión ambiental (oscurece rincones, juntas y bases de muebles) y resplandor alrededor de las luces.
const vertexShader = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

const VIEW = /* glsl */ `
  uniform sampler2D tDepth; uniform mat4 invProj; uniform vec2 px; varying vec2 vUv;
  vec3 viewAt(vec2 uv){ vec4 p = invProj * vec4(vec3(uv, textureLod(tDepth, uv, 0.).x) * 2. - 1., 1.); return p.xyz / p.w; }`;

export function createPost(renderer) {
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  target.depthTexture = new THREE.DepthTexture(1, 1, THREE.FloatType);
  const small = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
  const aoA = new THREE.WebGLRenderTarget(1, 1, small);
  const aoB = new THREE.WebGLRenderTarget(1, 1, small);
  const invProj = { value: new THREE.Matrix4() };
  const px = { value: new THREE.Vector2() };
  const depth = { value: target.depthTexture };
  const shader = (uniforms, fragmentShader) =>
    new FullScreenQuad(new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, depthTest: false, depthWrite: false }));

  const ao = shader({ tDepth: depth, invProj, px, scale: { value: 1 } }, /* glsl */ `
    ${VIEW} uniform float scale;
    void main(){
      if (texture2D(tDepth, vUv).x >= .99999) { gl_FragColor = vec4(1.); return; }
      vec3 p = viewAt(vUv);
      // Normal desde la profundidad, con el vecino más cercano para no romper bordes
      vec3 r = viewAt(vUv + vec2(px.x, 0.)) - p, l = p - viewAt(vUv - vec2(px.x, 0.));
      vec3 u = viewAt(vUv + vec2(0., px.y)) - p, d = p - viewAt(vUv - vec2(0., px.y));
      vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
      float spin = 6.2831 * fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715))));
      float sum = 0.;
      for (int ring = 0; ring < 2; ring++) {
        float R = ring == 0 ? .16 : .75;
        float s = 0.;
        for (int i = 0; i < 9; i++) {
          float k = (float(i) + .5) / 9., a = spin + float(i) * 2.39996;
          vec2 o = vec2(cos(a), sin(a) * px.y / px.x) * min(R * scale / -p.z, .22) * k;
          vec3 v = viewAt(vUv + o) - p;
          float q = dot(v, v);
          s += max(0., dot(v, n) - .004 - .0018 * -p.z) / (q + .0025 * R) * max(0., 1. - q / (R * R)) * R;
        }
        sum += s / 9. * (ring == 0 ? .6 : 1.);
      }
      gl_FragColor = vec4(vec3(clamp(1. - sum, 0., 1.)), 1.);
    }`);

  const blur = shader({ tDepth: depth, invProj, px, tAO: { value: null }, dir: { value: new THREE.Vector2() } }, /* glsl */ `
    ${VIEW} uniform sampler2D tAO; uniform vec2 dir;
    void main(){
      float z = viewAt(vUv).z, s = 0., w = 0.;
      for (int i = -4; i <= 4; i++) {
        vec2 uv = vUv + dir * px * float(i);
        float k = exp(-float(i * i) / 12.) * max(0., 1. - abs(viewAt(uv).z - z) / (.05 + .03 * abs(z)));
        s += textureLod(tAO, uv, 0.).x * k; w += k;
      }
      gl_FragColor = vec4(vec3(s / max(w, .0001)), 1.);
    }`);

  // Resplandor: lo más brillante se difumina en dos tamaños
  const hdr = { ...small, type: THREE.HalfFloatType };
  const [g1, g2, g3, g4] = [0, 1, 2, 3].map(() => new THREE.WebGLRenderTarget(1, 1, hdr));
  const brillo = shader({ tColor: { value: target.texture }, k: { value: 1 }, px }, /* glsl */ `
    uniform sampler2D tColor; uniform float k; uniform vec2 px; varying vec2 vUv;
    void main(){
      vec3 s = vec3(0.);
      for (int i = 0; i < 4; i++) {
        vec3 c = min(texture2D(tColor, vUv + px * (vec2(i & 1, i >> 1) * 2. - 1.)).rgb * k, vec3(8.));
        s += c * smoothstep(1.5, 3., max(c.r, max(c.g, c.b)));
      }
      gl_FragColor = vec4(s * .25 / k, 1.);
    }`);
  const suave = shader({ t: { value: null }, d: { value: new THREE.Vector2() } }, /* glsl */ `
    uniform sampler2D t; uniform vec2 d; varying vec2 vUv;
    void main(){
      vec3 s = vec3(0.); float w = 0.;
      for (int i = -6; i <= 6; i++) { float k = exp(-float(i * i) / 14.); s += texture2D(t, vUv + d * float(i)).rgb * k; w += k; }
      gl_FragColor = vec4(s / w, 1.);
    }`);

  const final = shader({ tColor: { value: target.texture }, tAO: { value: aoA.texture }, tG1: { value: g1.texture }, tG2: { value: g3.texture } }, /* glsl */ `
    uniform sampler2D tColor, tAO, tG1, tG2; varying vec2 vUv;
    void main(){
      float a = texture2D(tAO, vUv).x;
      gl_FragColor = vec4(texture2D(tColor, vUv).rgb * mix(vec3(.02, .018, .016) + a * .98, vec3(1.), .08) + texture2D(tG1, vUv).rgb * .1 + texture2D(tG2, vUv).rgb * .16, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`);

  return {
    setSize() {
      const s = renderer.getDrawingBufferSize(new THREE.Vector2());
      target.setSize(s.x, s.y);
      const w = Math.ceil(s.x / 2);
      const h = Math.ceil(s.y / 2);
      aoA.setSize(w, h);
      aoB.setSize(w, h);
      for (const [g, q] of [[g1, 4], [g2, 4], [g3, 16], [g4, 16]]) g.setSize(Math.ceil(s.x / q), Math.ceil(s.y / q));
      px.value.set(1 / w, 1 / h);
    },
    render(scene, camera) {
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      invProj.value.copy(camera.projectionMatrixInverse);
      ao.material.uniforms.scale.value = camera.projectionMatrix.elements[0] / 2;
      renderer.setRenderTarget(aoA);
      ao.render(renderer);
      for (const [from, to, x, y] of [[aoA, aoB, 1, 0], [aoB, aoA, 0, 1]]) {
        blur.material.uniforms.tAO.value = from.texture;
        blur.material.uniforms.dir.value.set(x, y);
        renderer.setRenderTarget(to);
        blur.render(renderer);
      }
      brillo.material.uniforms.k.value = renderer.toneMappingExposure;
      renderer.setRenderTarget(g1);
      brillo.render(renderer);
      for (const [from, to, x, y] of [[g1, g2, 1, 0], [g2, g1, 0, 1], [g1, g4, 1, 0], [g4, g3, 0, 1]]) {
        suave.material.uniforms.t.value = from.texture;
        suave.material.uniforms.d.value.set(x / to.width, y / to.height);
        renderer.setRenderTarget(to);
        suave.render(renderer);
      }
      renderer.setRenderTarget(null);
      final.render(renderer);
    },
  };
}
