// 3D background: particles + floating shapes (Three.js)
(function () {
  const canvas = document.getElementById("bg");
  if (!window.THREE) return;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true }); }
  catch (e) { return; } // no WebGL: page still works with the CSS gradient
  const mobile = innerWidth < 700;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
  cam.position.z = 12;

  const N = mobile ? 600 : 1500, pos = new Float32Array(N * 3);
  for (let i = 0; i < N * 3; i++) pos[i] = (Math.random() - 0.5) * 50;
  const pg = new THREE.BufferGeometry();
  pg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const stars = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0x66ccff, size: 0.07, transparent: true, opacity: 0.8 }));
  scene.add(stars);

  const mat = c => new THREE.MeshBasicMaterial({ color: c, wireframe: true, transparent: true, opacity: 0.55 });
  const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(2.2, 0.55, 120, 16), mat(0x00d4ff));
  knot.position.set(mobile ? 0 : 5, 0, -3);
  scene.add(knot);
  const shapes = [];
  [[new THREE.IcosahedronGeometry(1, 0), 0xa855f7, -6, 3], [new THREE.OctahedronGeometry(0.9, 0), 0x3b82f6, -4, -3],
   [new THREE.TetrahedronGeometry(1, 0), 0x22d3ee, 8, -4], [new THREE.BoxGeometry(1, 1, 1), 0xc026d3, 3, 5]].forEach(([g, c, x, y], i) => {
    const m = new THREE.Mesh(g, mat(c)); m.position.set(x, y, -2 - i); m.userData.s = 0.4 + i * 0.15; scene.add(m); shapes.push(m);
  });

  let mx = 0, my = 0, sy = 0;
  addEventListener("mousemove", e => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });
  addEventListener("scroll", () => { sy = scrollY; }, { passive: true });
  function resize() { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
  addEventListener("resize", resize); resize();

  const clock = new THREE.Clock();
  (function loop() {
    requestAnimationFrame(loop);
    if (document.hidden) return;
    const t = clock.getElapsedTime();
    knot.rotation.x = t * 0.2; knot.rotation.y = t * 0.3;
    shapes.forEach(s => { s.rotation.x = t * s.userData.s; s.rotation.y = t * s.userData.s * 0.7; s.position.y += Math.sin(t + s.userData.s * 10) * 0.003; });
    stars.rotation.y = t * 0.02;
    cam.position.x += (mx * 3 - cam.position.x) * 0.04;
    cam.position.y += (-my * 2 - sy * 0.002 - cam.position.y) * 0.04;
    cam.lookAt(0, -sy * 0.002, 0);
    renderer.render(scene, cam);
  })();
})();
