import * as THREE from "three";

const mat = (color, roughness = 0.78) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.02 });

const M = {
  skin: mat("#e9b58e"), skinShade: mat("#cf9673"),
  hair: mat("#302019"), hoodie: mat("#347fb9"), hoodieDark: mat("#245c88"),
  pants: mat("#303849"), shoes: mat("#202631"), sole: mat("#e7e5df"),
  eye: mat("#fffdf6", 0.35), iris: mat("#477c9d", 0.35),
  pupil: mat("#111923", 0.25), mouth: mat("#884d49")
};

function sphere(parent, name, position, scale, material, segments = 32) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(1, segments, Math.max(16, segments / 2)),
    material
  );
  mesh.name = name;
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function capsule(parent, name, start, end, radius, material) {
  const a = new THREE.Vector3(...start);
  const b = new THREE.Vector3(...end);
  const direction = new THREE.Vector3().subVectors(b, a);
  const length = direction.length();
  const mesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(radius, Math.max(0.01, length - radius * 2), 8, 20),
    material
  );
  mesh.name = name;
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  sphere(parent, name + "-joint-a", start, [radius, radius, radius], material, 20);
  sphere(parent, name + "-joint-b", end, [radius, radius, radius], material, 20);
  return mesh;
}

export function createCharacter() {
  const root = new THREE.Group();
  root.name = "CartoonHuman";
  const body = new THREE.Group();
  body.name = "Body";
  root.add(body);

  // Shoes, legs and trousers
  for (const [side, x] of [["left", -0.17], ["right", 0.17]]) {
    sphere(body, side + "-sole", [x, 0.105, 0.12], [0.145, 0.245, 0.07], M.sole);
    sphere(body, side + "-shoe", [x, 0.105, 0.205], [0.135, 0.23, 0.115], M.shoes);
    capsule(body, side + "-shin", [x, 0, 0.31], [x, 0, 0.76], 0.105, M.pants);
    capsule(body, side + "-thigh", [x, 0, 0.77], [x * 0.92, 0, 1.2], 0.13, M.pants);
  }

  // Rounded hoodie torso and neck
  sphere(body, "hoodie-body", [0, 0, 1.47], [0.39, 0.245, 0.43], M.hoodie);
  sphere(body, "hoodie-waist", [0, 0, 1.17], [0.37, 0.24, 0.12], M.hoodieDark);
  sphere(body, "hood", [0, 0.115, 1.76], [0.275, 0.205, 0.24], M.hoodieDark);
  sphere(body, "neck", [0, 0, 1.91], [0.13, 0.13, 0.16], M.skin);

  // Sleeves and hands
  for (const [side, sign] of [["left", -1], ["right", 1]]) {
    const shoulder = [sign * 0.34, 0, 1.68];
    const elbow = [sign * 0.50, -0.005, 1.40];
    const wrist = [sign * 0.56, -0.015, 1.17];
    capsule(body, side + "-upper-sleeve", shoulder, elbow, 0.125, M.hoodie);
    capsule(body, side + "-lower-sleeve", elbow, wrist, 0.105, M.hoodie);
    sphere(body, side + "-hand", [sign * 0.57, -0.02, 1.045], [0.105, 0.09, 0.13], M.skin);
  }

  // Head, ears and swept fringe
  sphere(body, "head", [0, -0.015, 2.20], [0.34, 0.285, 0.39], M.skin, 48);
  sphere(body, "left-ear", [-0.335, -0.01, 2.20], [0.075, 0.085, 0.12], M.skin);
  sphere(body, "right-ear", [0.335, -0.01, 2.20], [0.075, 0.085, 0.12], M.skin);
  sphere(body, "hair-cap", [0, 0.015, 2.47], [0.35, 0.29, 0.22], M.hair, 40);
  sphere(body, "fringe", [0, -0.235, 2.42], [0.26, 0.09, 0.13], M.hair);
  for (let i = 0; i < 4; i++) {
    const x = -0.19 + i * 0.125;
    sphere(body, "hair-lock-" + i, [x, -0.235, 2.43], [0.10, 0.10, 0.13], M.hair, 24);
  }

  // Expressive eyes, nose and smile. Face points toward -Z? Front is negative Y.
  for (const [side, x] of [["left", -0.13], ["right", 0.13]]) {
    sphere(body, side + "-eye-white", [x, -0.278, 2.245], [0.075, 0.035, 0.095], M.eye);
    sphere(body, side + "-iris", [x, -0.311, 2.24], [0.04, 0.022, 0.055], M.iris);
    sphere(body, side + "-pupil", [x, -0.329, 2.24], [0.021, 0.012, 0.032], M.pupil);
    sphere(body, side + "-eye-glint", [x - 0.012, -0.341, 2.263], [0.01, 0.008, 0.013], M.eye, 16);
  }
  sphere(body, "nose", [0, -0.302, 2.16], [0.045, 0.055, 0.055], M.skin);
  sphere(body, "smile", [0, -0.277, 2.095], [0.075, 0.018, 0.018], M.mouth);

  // Hoodie drawstrings and front pocket
  for (const x of [-0.055, 0.055]) {
    capsule(body, "drawstring", [x, -0.235, 1.72], [x, -0.245, 1.53], 0.009, M.eye);
  }
  sphere(body, "hoodie-pocket", [0, -0.238, 1.35], [0.22, 0.025, 0.10], M.hoodieDark);

  // Pivot groups for simple procedural movement
  const leftLeg = new THREE.Group();
  const rightLeg = new THREE.Group();
  leftLeg.position.set(-0.17, 0, 0.78);
  rightLeg.position.set(0.17, 0, 0.78);
  // Keep the static mesh as a clean first model; animation is applied to root/body.
  root.userData.body = body;
  root.userData.leftLeg = leftLeg;
  root.userData.rightLeg = rightLeg;
  root.userData.animate = (time, mode) => {
    const speed = mode === "run" ? 13 : mode === "walk" ? 7 : 2;
    const amount = mode === "run" ? 0.22 : mode === "walk" ? 0.12 : 0.015;
    body.position.y = mode === "idle" ? Math.sin(time * 1.5) * 0.012 : Math.abs(Math.sin(time * speed)) * amount * 0.16;
    body.rotation.z = mode === "idle" ? 0 : Math.sin(time * speed) * (mode === "run" ? 0.045 : 0.025);
    body.rotation.x = mode === "idle" ? 0 : Math.sin(time * speed) * 0.035;
  };
  return root;
}
