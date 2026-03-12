import * as THREE from "three";

type MeshRef = React.MutableRefObject<THREE.Object3D[]>;

export function setupSphere(scene: THREE.Scene, camera: THREE.PerspectiveCamera, meshesRef: MeshRef) {
  camera.position.set(0, 0, 4);
  camera.lookAt(0, 0, 0);
  const sphere = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.5, 5),
    new THREE.MeshBasicMaterial({ color: 0x8844ff, wireframe: true, transparent: true, opacity: 0.6 })
  );
  scene.add(sphere);
  const inner = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.2, 3),
    new THREE.MeshBasicMaterial({ color: 0x44aaff, wireframe: true, transparent: true, opacity: 0.3 })
  );
  scene.add(inner);
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.3, 32, 32),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 })
  );
  scene.add(core);
  const particles = makeParticleCloud(2000, 2, 8, 0.7, 0.3);
  scene.add(particles);
  meshesRef.current = [sphere, inner, core, particles];
}
export function animateSphere(m: MeshRef, _d: Uint8Array, bass: number, mid: number, treble: number, t: number) {
  const [s, inner, core, p] = m.current;
  if (!s) return;
  s.scale.setScalar(1 + bass * 0.8);
  s.rotation.x = t * 0.15 + bass * 0.5;
  s.rotation.y = t * 0.2;
  mat(s).color.setHSL((0.75 + bass * 0.2 + t * 0.02) % 1, 0.85, 0.55 + treble * 0.2);
  inner.scale.setScalar(1 + mid * 0.6);
  inner.rotation.x = -t * 0.1;
  inner.rotation.z = t * 0.12;
  mat(inner).color.setHSL((0.55 + mid * 0.3 + t * 0.01) % 1, 0.8, 0.5 + mid * 0.2);
  core.scale.setScalar(0.3 + bass * 0.5);
  mat(core).opacity = 0.5 + bass * 0.5;
  if (p) { p.rotation.y = t * 0.05; p.rotation.x = t * 0.02; pmat(p).size = 0.02 + treble * 0.06; }
}

export function setupCube(scene: THREE.Scene, camera: THREE.PerspectiveCamera, meshesRef: MeshRef) {
  camera.position.set(0, 0, 5);
  camera.lookAt(0, 0, 0);
  const cube = new THREE.Mesh(
    new THREE.BoxGeometry(2, 2, 2, 8, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xff4488, wireframe: true, transparent: true, opacity: 0.7 })
  );
  scene.add(cube);
  const outerCube = new THREE.Mesh(
    new THREE.BoxGeometry(3, 3, 3, 4, 4, 4),
    new THREE.MeshBasicMaterial({ color: 0x44ff88, wireframe: true, transparent: true, opacity: 0.3 })
  );
  scene.add(outerCube);
  const particles = makeParticleCloud(1500, 2, 7, 0.0, 0.4);
  scene.add(particles);
  meshesRef.current = [cube, outerCube, particles];
}
export function animateCube(m: MeshRef, _d: Uint8Array, bass: number, mid: number, treble: number, t: number) {
  const [cube, outer, p] = m.current;
  if (!cube) return;
  cube.scale.setScalar(1 + bass * 0.6);
  cube.rotation.x = t * 0.3 + bass * 0.4;
  cube.rotation.y = t * 0.4 + mid * 0.3;
  cube.rotation.z = t * 0.1;
  mat(cube).color.setHSL((0.95 + bass * 0.15 + t * 0.02) % 1, 0.9, 0.5 + treble * 0.2);
  outer.scale.setScalar(1.5 + mid * 0.5);
  outer.rotation.x = -t * 0.2;
  outer.rotation.y = -t * 0.15;
  mat(outer).color.setHSL((0.35 + mid * 0.2 + t * 0.015) % 1, 0.8, 0.45 + mid * 0.2);
  if (p) { p.rotation.y = t * 0.04; pmat(p).size = 0.02 + treble * 0.05; }
}

export function setupTorus(scene: THREE.Scene, camera: THREE.PerspectiveCamera, meshesRef: MeshRef) {
  camera.position.set(0, 0, 5);
  camera.lookAt(0, 0, 0);
  const torus = new THREE.Mesh(
    new THREE.TorusGeometry(1.5, 0.5, 32, 64),
    new THREE.MeshBasicMaterial({ color: 0xff8800, wireframe: true, transparent: true, opacity: 0.6 })
  );
  scene.add(torus);
  const inner = new THREE.Mesh(
    new THREE.TorusGeometry(0.8, 0.3, 16, 32),
    new THREE.MeshBasicMaterial({ color: 0x00aaff, wireframe: true, transparent: true, opacity: 0.4 })
  );
  scene.add(inner);
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 })
  );
  scene.add(core);
  meshesRef.current = [torus, inner, core];
}
export function animateTorus(m: MeshRef, _d: Uint8Array, bass: number, mid: number, treble: number, t: number) {
  const [torus, inner, core] = m.current;
  if (!torus) return;
  torus.rotation.x = t * 0.3 + bass * 0.5;
  torus.rotation.y = t * 0.5;
  torus.scale.setScalar(1 + bass * 0.4);
  mat(torus).color.setHSL((0.08 + bass * 0.1 + t * 0.02) % 1, 0.9, 0.5 + treble * 0.2);
  inner.rotation.x = -t * 0.4;
  inner.rotation.z = t * 0.6;
  inner.scale.setScalar(1 + mid * 0.5);
  mat(inner).color.setHSL((0.55 + mid * 0.2 + t * 0.015) % 1, 0.85, 0.5 + mid * 0.15);
  core.scale.setScalar(0.2 + bass * 0.6);
  mat(core).opacity = 0.5 + bass * 0.5;
}

export function setupOctahedron(scene: THREE.Scene, camera: THREE.PerspectiveCamera, meshesRef: MeshRef) {
  camera.position.set(0, 0, 5);
  camera.lookAt(0, 0, 0);
  const octa = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.8, 2),
    new THREE.MeshBasicMaterial({ color: 0x00ffaa, wireframe: true, transparent: true, opacity: 0.6 })
  );
  scene.add(octa);
  const shell = new THREE.Mesh(
    new THREE.OctahedronGeometry(2.5, 1),
    new THREE.MeshBasicMaterial({ color: 0xaa00ff, wireframe: true, transparent: true, opacity: 0.25 })
  );
  scene.add(shell);
  const particles = makeParticleCloud(1200, 1.5, 6, 0.4, 0.35);
  scene.add(particles);
  meshesRef.current = [octa, shell, particles];
}
export function animateOctahedron(m: MeshRef, _d: Uint8Array, bass: number, mid: number, treble: number, t: number) {
  const [octa, shell, p] = m.current;
  if (!octa) return;
  octa.rotation.x = t * 0.25 + bass * 0.6;
  octa.rotation.y = t * 0.35;
  octa.scale.setScalar(1 + bass * 0.5);
  mat(octa).color.setHSL((0.4 + bass * 0.15 + t * 0.02) % 1, 0.9, 0.5 + treble * 0.2);
  shell.rotation.x = -t * 0.15;
  shell.rotation.z = t * 0.2;
  shell.scale.setScalar(1.3 + mid * 0.4);
  mat(shell).color.setHSL((0.8 + mid * 0.1 + t * 0.01) % 1, 0.85, 0.4 + mid * 0.2);
  if (p) { p.rotation.y = t * 0.03; pmat(p).size = 0.02 + treble * 0.05; }
}

export function setupDodecahedron(scene: THREE.Scene, camera: THREE.PerspectiveCamera, meshesRef: MeshRef) {
  camera.position.set(0, 0, 5);
  camera.lookAt(0, 0, 0);
  const dodeca = new THREE.Mesh(
    new THREE.DodecahedronGeometry(1.6, 1),
    new THREE.MeshBasicMaterial({ color: 0xff00ff, wireframe: true, transparent: true, opacity: 0.6 })
  );
  scene.add(dodeca);
  const inner = new THREE.Mesh(
    new THREE.DodecahedronGeometry(1.0, 0),
    new THREE.MeshBasicMaterial({ color: 0xffff00, wireframe: true, transparent: true, opacity: 0.35 })
  );
  scene.add(inner);
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.25, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 })
  );
  scene.add(core);
  meshesRef.current = [dodeca, inner, core];
}
export function animateDodecahedron(m: MeshRef, _d: Uint8Array, bass: number, mid: number, treble: number, t: number) {
  const [d, inner, core] = m.current;
  if (!d) return;
  d.rotation.x = t * 0.2 + bass * 0.5;
  d.rotation.y = t * 0.3 + mid * 0.2;
  d.scale.setScalar(1 + bass * 0.5);
  mat(d).color.setHSL((0.83 + bass * 0.1 + t * 0.02) % 1, 0.9, 0.5 + treble * 0.2);
  inner.rotation.x = -t * 0.25;
  inner.rotation.z = t * 0.35;
  inner.scale.setScalar(1 + mid * 0.4);
  mat(inner).color.setHSL((0.15 + mid * 0.15 + t * 0.015) % 1, 0.9, 0.55 + mid * 0.15);
  core.scale.setScalar(0.25 + bass * 0.5);
}

export function setupTorusKnot(scene: THREE.Scene, camera: THREE.PerspectiveCamera, meshesRef: MeshRef) {
  camera.position.set(0, 0, 5);
  camera.lookAt(0, 0, 0);
  const knot = new THREE.Mesh(
    new THREE.TorusKnotGeometry(1.2, 0.35, 128, 32),
    new THREE.MeshBasicMaterial({ color: 0xff2266, wireframe: true, transparent: true, opacity: 0.6 })
  );
  scene.add(knot);
  const shell = new THREE.Mesh(
    new THREE.IcosahedronGeometry(2.2, 1),
    new THREE.MeshBasicMaterial({ color: 0x2266ff, wireframe: true, transparent: true, opacity: 0.15 })
  );
  scene.add(shell);
  const particles = makeParticleCloud(1500, 2, 7, 0.9, 0.3);
  scene.add(particles);
  meshesRef.current = [knot, shell, particles];
}
export function animateTorusKnot(m: MeshRef, _d: Uint8Array, bass: number, mid: number, treble: number, t: number) {
  const [knot, shell, p] = m.current;
  if (!knot) return;
  knot.rotation.x = t * 0.2 + bass * 0.3;
  knot.rotation.y = t * 0.35;
  knot.scale.setScalar(1 + bass * 0.4);
  mat(knot).color.setHSL((0.95 + bass * 0.1 + t * 0.025) % 1, 0.9, 0.5 + treble * 0.2);
  shell.rotation.x = -t * 0.1;
  shell.rotation.y = t * 0.08;
  shell.scale.setScalar(1.1 + mid * 0.3);
  mat(shell).color.setHSL((0.6 + mid * 0.15 + t * 0.01) % 1, 0.8, 0.4 + mid * 0.2);
  if (p) { p.rotation.y = t * 0.04; pmat(p).size = 0.02 + treble * 0.06; }
}

export function setupTetrahedron(scene: THREE.Scene, camera: THREE.PerspectiveCamera, meshesRef: MeshRef) {
  camera.position.set(0, 0, 5);
  camera.lookAt(0, 0, 0);
  const tetra = new THREE.Mesh(
    new THREE.TetrahedronGeometry(2, 2),
    new THREE.MeshBasicMaterial({ color: 0x44ffcc, wireframe: true, transparent: true, opacity: 0.6 })
  );
  scene.add(tetra);
  const outer = new THREE.Mesh(
    new THREE.TetrahedronGeometry(2.8, 1),
    new THREE.MeshBasicMaterial({ color: 0xff4444, wireframe: true, transparent: true, opacity: 0.25 })
  );
  scene.add(outer);
  const core = new THREE.Mesh(
    new THREE.TetrahedronGeometry(0.8, 0),
    new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.8 })
  );
  scene.add(core);
  meshesRef.current = [tetra, outer, core];
}
export function animateTetrahedron(m: MeshRef, _d: Uint8Array, bass: number, mid: number, treble: number, t: number) {
  const [tetra, outer, core] = m.current;
  if (!tetra) return;
  tetra.rotation.x = t * 0.3 + bass * 0.6;
  tetra.rotation.y = t * 0.4;
  tetra.scale.setScalar(1 + bass * 0.5);
  mat(tetra).color.setHSL((0.45 + bass * 0.12 + t * 0.02) % 1, 0.9, 0.5 + treble * 0.2);
  outer.rotation.x = -t * 0.2 + mid * 0.3;
  outer.rotation.y = -t * 0.25;
  outer.scale.setScalar(1.4 + mid * 0.3);
  mat(outer).color.setHSL((0.0 + mid * 0.1 + t * 0.015) % 1, 0.85, 0.45 + mid * 0.2);
  core.rotation.x = t * 0.5;
  core.rotation.z = t * 0.4;
  core.scale.setScalar(0.4 + bass * 0.6);
}

export function setupCylinder(scene: THREE.Scene, camera: THREE.PerspectiveCamera, meshesRef: MeshRef) {
  camera.position.set(0, 2, 5);
  camera.lookAt(0, 0, 0);
  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < 12; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.5, 0.04, 8, 64),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color().setHSL(i / 12, 0.9, 0.5),
        transparent: true, opacity: 0.6
      })
    );
    ring.position.y = (i - 5.5) * 0.5;
    scene.add(ring);
    rings.push(ring);
  }
  const axis = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 6, 8),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4 })
  );
  scene.add(axis);
  const particles = makeParticleCloud(2000, 1.5, 6, 0.0, 1.0);
  scene.add(particles);
  meshesRef.current = [...rings, axis, particles];
}
export function animateCylinder(m: MeshRef, d: Uint8Array, bass: number, mid: number, treble: number, t: number, camera: THREE.PerspectiveCamera) {
  const objs = m.current;
  const particles = objs[objs.length - 1] as THREE.Points;
  const axis = objs[objs.length - 2];
  const rings = objs.slice(0, -2) as THREE.Mesh[];
  for (let i = 0; i < rings.length; i++) {
    const ring = rings[i];
    const idx = Math.floor((i / rings.length) * d.length);
    const val = d[idx] / 255;
    ring.scale.setScalar(1 + val * 1.2);
    ring.rotation.z = t * 0.5 + i * 0.2 + bass * 0.5;
    mat(ring).color.setHSL((i / rings.length + t * 0.03) % 1, 0.9, 0.35 + val * 0.35);
    mat(ring).opacity = 0.3 + val * 0.7;
  }
  if (axis) axis.scale.y = 1 + bass * 0.3;
  if (particles) { particles.rotation.y = t * 0.05; pmat(particles).size = 0.02 + treble * 0.05; }
  camera.position.x = Math.sin(t * 0.2) * 4;
  camera.position.z = Math.cos(t * 0.2) * 4;
  camera.position.y = 1.5 + Math.sin(t * 0.15) * 1;
  camera.lookAt(0, 0, 0);
}

export function setupCone(scene: THREE.Scene, camera: THREE.PerspectiveCamera, meshesRef: MeshRef) {
  camera.position.set(0, 1, 5);
  camera.lookAt(0, 0, 0);
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(1.5, 3, 32, 8),
    new THREE.MeshBasicMaterial({ color: 0xff6644, wireframe: true, transparent: true, opacity: 0.6 })
  );
  scene.add(cone);
  const invCone = new THREE.Mesh(
    new THREE.ConeGeometry(1.2, 2.5, 32, 8),
    new THREE.MeshBasicMaterial({ color: 0x4466ff, wireframe: true, transparent: true, opacity: 0.35 })
  );
  invCone.rotation.z = Math.PI;
  scene.add(invCone);
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 })
  );
  scene.add(core);
  const particles = makeParticleCloud(1500, 2, 7, 0.05, 0.35);
  scene.add(particles);
  meshesRef.current = [cone, invCone, core, particles];
}
export function animateCone(m: MeshRef, _d: Uint8Array, bass: number, mid: number, treble: number, t: number) {
  const [cone, inv, core, p] = m.current;
  if (!cone) return;
  cone.rotation.y = t * 0.3;
  cone.rotation.x = Math.sin(t * 0.5) * 0.3 + bass * 0.4;
  cone.scale.setScalar(1 + bass * 0.4);
  mat(cone).color.setHSL((0.05 + bass * 0.1 + t * 0.02) % 1, 0.9, 0.5 + treble * 0.2);
  inv.rotation.y = -t * 0.25;
  inv.rotation.x = Math.PI + Math.sin(t * 0.4) * 0.3;
  inv.scale.setScalar(1 + mid * 0.35);
  mat(inv).color.setHSL((0.6 + mid * 0.15 + t * 0.015) % 1, 0.85, 0.45 + mid * 0.2);
  core.scale.setScalar(0.2 + bass * 0.5);
  if (p) { p.rotation.y = t * 0.04; pmat(p).size = 0.02 + treble * 0.05; }
}

export function setupTerrain(scene: THREE.Scene, camera: THREE.PerspectiveCamera, meshesRef: MeshRef) {
  camera.position.set(0, 3, 5);
  camera.lookAt(0, 0, -5);
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(20, 30, 128, 128),
    new THREE.MeshBasicMaterial({ color: 0x8844ff, wireframe: true, transparent: true, opacity: 0.5 })
  );
  plane.rotation.x = -Math.PI / 2.5;
  plane.position.set(0, -1, -5);
  scene.add(plane);
  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(1.5, 32, 32),
    new THREE.MeshBasicMaterial({ color: 0xff6600, transparent: true, opacity: 0.9 })
  );
  sun.position.set(0, 2, -15);
  scene.add(sun);
  meshesRef.current = [plane, sun];
}
export function animateTerrain(m: MeshRef, d: Uint8Array, bass: number, _mid: number, treble: number, t: number) {
  const [plane, sun] = m.current;
  if (!plane) return;
  const pos = geo(plane).attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const idx = Math.floor(Math.abs(x) / 10 * d.length) % d.length;
    const freq = d[idx] / 255;
    pos.setZ(i, Math.sin(x * 0.5 + t * 2) * Math.cos(y * 0.3 + t) * (1 + bass * 3) * freq * 2);
  }
  pos.needsUpdate = true;
  mat(plane).color.setHSL((0.75 + t * 0.02) % 1, 0.8, 0.4 + bass * 0.3);
  if (sun) {
    sun.scale.setScalar(1 + bass * 0.8);
    mat(sun).color.setHSL((0.05 + treble * 0.1) % 1, 0.9, 0.5 + treble * 0.3);
  }
}

export function setupGalaxy(scene: THREE.Scene, camera: THREE.PerspectiveCamera, meshesRef: MeshRef) {
  camera.position.set(0, 3, 5);
  camera.lookAt(0, 0, 0);
  const count = 8000;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const radius = Math.random() * 5;
    const armAngle = ((i % 5) / 5) * Math.PI * 2;
    const spin = radius * 1.2;
    positions[i * 3] = Math.cos(armAngle + spin) * radius + (Math.random() - 0.5) * 0.5 * (1 + radius * 0.1);
    positions[i * 3 + 1] = (Math.random() - 0.5) * 0.3;
    positions[i * 3 + 2] = Math.sin(armAngle + spin) * radius + (Math.random() - 0.5) * 0.5 * (1 + radius * 0.1);
    const c = new THREE.Color().setHSL(0.6 + radius * 0.06, 0.9, 0.4 + Math.random() * 0.4);
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const galaxy = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.04, vertexColors: true, transparent: true, opacity: 0.9 }));
  scene.add(galaxy);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 16), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  scene.add(core);
  meshesRef.current = [galaxy, core];
}
export function animateGalaxy(m: MeshRef, _d: Uint8Array, bass: number, mid: number, treble: number, t: number, camera: THREE.PerspectiveCamera) {
  const [galaxy, core] = m.current;
  if (!galaxy) return;
  galaxy.rotation.y = t * 0.1 + bass * 0.3;
  const pos = (galaxy as THREE.Points).geometry.attributes.position as THREE.BufferAttribute;
  const cols = (galaxy as THREE.Points).geometry.attributes.color as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const dist = Math.sqrt(x * x + z * z);
    const lift = (dist < 2.5 ? bass : treble) * 0.5;
    pos.setY(i, pos.getY(i) * 0.95 + ((Math.random() - 0.5) * 0.01 + lift * Math.sin(t + dist)) * 0.05);
    const c = new THREE.Color().setHSL((0.6 + dist * 0.06 + bass * 0.1 + t * 0.01) % 1, 0.9, 0.4 + mid * 0.3);
    cols.setXYZ(i, c.r, c.g, c.b);
  }
  pos.needsUpdate = true; cols.needsUpdate = true;
  pmat(galaxy).size = 0.03 + bass * 0.08;
  if (core) core.scale.setScalar(0.2 + bass * 1.0);
  camera.position.set(Math.sin(t * 0.15) * 5, 2 + Math.sin(t * 0.1) * 1.5, Math.cos(t * 0.15) * 5);
  camera.lookAt(0, 0, 0);
}

export function setupTunnel(scene: THREE.Scene, camera: THREE.PerspectiveCamera, meshesRef: MeshRef) {
  camera.position.set(0, 0, 5);
  camera.lookAt(0, 0, 0);
  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < 40; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.5 + Math.random() * 0.5, 0.02, 8, 64),
      new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL(0.7 + (i / 40) * 0.3, 0.8, 0.5), transparent: true, opacity: 0.6 })
    );
    ring.position.z = -i * 1.2;
    scene.add(ring);
    rings.push(ring);
  }
  const particles = makeParticleCloud(3000, 1.2, 2, 0.7, 0.3, true);
  scene.add(particles);
  meshesRef.current = [...rings, particles];
}
export function animateTunnel(m: MeshRef, d: Uint8Array, bass: number, mid: number, treble: number, t: number, camera: THREE.PerspectiveCamera) {
  const objs = m.current;
  const particles = objs[objs.length - 1] as THREE.Points;
  const rings = objs.slice(0, -1) as THREE.Mesh[];
  for (let i = 0; i < rings.length; i++) {
    const ring = rings[i];
    const val = d[Math.floor((i / rings.length) * d.length)] / 255;
    ring.position.z += 0.3 + bass * 0.5;
    if (ring.position.z > 5) ring.position.z -= rings.length * 1.2;
    ring.scale.setScalar(1 + val * 1.5);
    ring.rotation.z = t * 0.5 + i * 0.1;
    mat(ring).color.setHSL((0.7 + i * 0.008 + t * 0.03) % 1, 0.85, 0.3 + val * 0.4);
    mat(ring).opacity = 0.3 + val * 0.7;
  }
  if (particles) {
    const pos = particles.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) { let z = pos.getZ(i) + 0.2 + bass * 0.3; if (z > 5) z -= 55; pos.setZ(i, z); }
    pos.needsUpdate = true;
    pmat(particles).size = 0.02 + treble * 0.06;
  }
  camera.position.x = Math.sin(t * 0.3) * 0.3 * (1 + mid);
  camera.position.y = Math.cos(t * 0.2) * 0.3 * (1 + mid);
  camera.lookAt(0, 0, -10);
}

export function setupPyramid(scene: THREE.Scene, camera: THREE.PerspectiveCamera, meshesRef: MeshRef) {
  camera.position.set(0, 2, 5);
  camera.lookAt(0, 0, 0);
  const pyr = new THREE.Mesh(
    new THREE.ConeGeometry(2, 3, 4, 4),
    new THREE.MeshBasicMaterial({ color: 0xffaa00, wireframe: true, transparent: true, opacity: 0.6 })
  );
  scene.add(pyr);
  const inv = new THREE.Mesh(
    new THREE.ConeGeometry(1.5, 2.2, 4, 4),
    new THREE.MeshBasicMaterial({ color: 0x00aaff, wireframe: true, transparent: true, opacity: 0.35 })
  );
  inv.rotation.z = Math.PI;
  scene.add(inv);
  const orbitGroup = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 8, 8),
      new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL(i / 8, 0.9, 0.6), transparent: true, opacity: 0.8 })
    );
    const angle = (i / 8) * Math.PI * 2;
    orb.position.set(Math.cos(angle) * 2.5, 0, Math.sin(angle) * 2.5);
    orbitGroup.add(orb);
  }
  scene.add(orbitGroup);
  meshesRef.current = [pyr, inv, orbitGroup];
}
export function animatePyramid(m: MeshRef, _d: Uint8Array, bass: number, mid: number, treble: number, t: number, camera: THREE.PerspectiveCamera) {
  const [pyr, inv, orbitGroup] = m.current;
  if (!pyr) return;
  pyr.rotation.y = t * 0.3;
  pyr.scale.setScalar(1 + bass * 0.4);
  mat(pyr).color.setHSL((0.1 + bass * 0.1 + t * 0.02) % 1, 0.9, 0.5 + treble * 0.2);
  inv.rotation.y = -t * 0.25;
  inv.rotation.z = Math.PI + Math.sin(t * 0.5) * 0.15;
  inv.scale.setScalar(1 + mid * 0.35);
  mat(inv).color.setHSL((0.55 + mid * 0.15 + t * 0.015) % 1, 0.85, 0.45 + mid * 0.2);
  orbitGroup.rotation.y = t * 0.5 + bass * 0.5;
  orbitGroup.rotation.x = Math.sin(t * 0.3) * 0.3;
  orbitGroup.children.forEach((orb, i) => {
    orb.scale.setScalar(0.8 + bass * 1.5);
    mat(orb).color.setHSL((i / 8 + t * 0.05) % 1, 0.9, 0.5 + treble * 0.3);
  });
  camera.position.x = Math.sin(t * 0.15) * 4;
  camera.position.z = Math.cos(t * 0.15) * 4;
  camera.position.y = 2 + Math.sin(t * 0.1) * 1;
  camera.lookAt(0, 0, 0);
}

function makeParticleCloud(count: number, minR: number, maxR: number, hueStart: number, hueRange: number, tunnel = false) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    if (tunnel) {
      const angle = Math.random() * Math.PI * 2;
      const r = minR + Math.random() * (maxR - minR);
      positions[i * 3] = Math.cos(angle) * r;
      positions[i * 3 + 1] = Math.sin(angle) * r;
      positions[i * 3 + 2] = -Math.random() * 50;
    } else {
      const r = minR + Math.random() * (maxR - minR);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);
    }
    const c = new THREE.Color().setHSL(hueStart + Math.random() * hueRange, 0.8, 0.6);
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ size: 0.03, vertexColors: true, transparent: true, opacity: 0.7 }));
}

function mat(obj: THREE.Object3D) { return (obj as THREE.Mesh).material as THREE.MeshBasicMaterial; }
function geo(obj: THREE.Object3D) { return (obj as THREE.Mesh).geometry as THREE.BufferGeometry; }
function pmat(obj: THREE.Object3D) { return (obj as THREE.Points).material as THREE.PointsMaterial; }
