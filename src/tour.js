import * as THREE from 'three';

const smooth = (t) => t * t * (3 - 2 * t);

export function aim(p, l) {
  const d = l.clone().sub(p);
  return { yaw: Math.atan2(-d.x, -d.z), pitch: Math.atan2(d.y, Math.hypot(d.x, d.z)) };
}

const near = (from, to) => to - Math.PI * 2 * Math.round((to - from) / (Math.PI * 2));

const DWELL = 0.2; // tramo de scroll en que la cámara se queda quieta en cada parada

/** Convierte una lista de paradas en un recorrido continuo */
export function createTour(stops) {
  const legs = [];
  for (let i = 1; i < stops.length; i++) {
    const a = stops[i - 1];
    const b = stops[i];
    const keys = [[a.p, a.l], ...(b.via ?? []), [b.p, b.l]];
    const looks = keys.map(([p, l]) => aim(p, l));
    // Giro siempre por el lado corto
    for (let k = 1; k < looks.length; k++) looks[k].yaw = near(looks[k - 1].yaw, looks[k].yaw);
    legs.push({ curve: new THREE.CatmullRomCurve3(keys.map((k) => k[0]), false, 'centripetal'), looks });
  }

  /** p en [0, paradas-1] → posición y orientación de cámara */
  function sample(p, out) {
    const i = Math.min(legs.length - 1, Math.max(0, Math.floor(p)));
    const f = THREE.MathUtils.clamp((p - i - DWELL) / (1 - 2 * DWELL), 0, 1);
    const { curve, looks } = legs[i];
    const t = curve.getUtoTmapping(smooth(f));
    curve.getPoint(t, out.pos);
    const k = t * (looks.length - 1);
    const j = Math.min(looks.length - 2, Math.floor(k));
    const w = smooth(k - j);
    out.yaw = THREE.MathUtils.lerp(looks[j].yaw, looks[j + 1].yaw, w);
    out.pitch = THREE.MathUtils.lerp(looks[j].pitch, looks[j + 1].pitch, w);
    return out;
  }

  return { stops, last: stops.length - 1, sample };
}
