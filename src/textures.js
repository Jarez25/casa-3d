import * as THREE from 'three';

// Generador con semilla para que la casa salga igual en cada visita.
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Mancha suave para asentar los muebles en el piso.
export function contactShadow() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.filter = 'blur(11px)';
  g.fillStyle = '#000';
  g.fillRect(24, 24, 80, 80);
  return new THREE.CanvasTexture(c);
}
