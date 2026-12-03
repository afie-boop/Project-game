import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import "./style.css";

const app = document.querySelector("#app");
const scene = new THREE.Scene();
scene.background = new THREE.Color("#a9c7d8");

const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 100);
camera.position.set(4.2, 3.0, 6.2);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
app.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight("#ffffff", "#71849a", 2.0));
const sun = new THREE.DirectionalLight("#fff1d8", 3.0);
sun.position.set(4, 8, 5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
scene.add(sun);

const baseplate = new THREE.Mesh(
  new THREE.BoxGeometry(20, 0.2, 20),
  new THREE.MeshStandardMaterial({ color: "#85898e", roughness: 0.95 })
);
baseplate.position.y = -0.12;
baseplate.receiveShadow = true;
scene.add(baseplate);

const grid = new THREE.GridHelper(20, 20, "#555a60", "#686d73");
grid.position.y = -0.018;
grid.material.transparent = true;
grid.material.opacity = 0.72;
scene.add(grid);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0.8, 0);
controls.enableDamping = true;
controls.minDistance = 3.2;
controls.maxDistance = 18;
controls.maxPolarAngle = Math.PI * 0.49;

// Landscape is requested automatically; browser support depends on fullscreen/PWA mode.
async function requestLandscapeLock() {
  try {
    if (screen.orientation?.lock) await screen.orientation.lock("landscape");
  } catch {}
}
requestLandscapeLock();
document.addEventListener("fullscreenchange", requestLandscapeLock);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) requestLandscapeLock();
});

// Load the optimized Dark Knight model from public/models.
const player = new THREE.Group();
scene.add(player);
const characterRig = new THREE.Group();
player.add(characterRig);
let playerReady = false;
let movementBlend = 0;
let animationTime = 0;
let mixer = null;
let idleAction = null;
let walkAction = null;
let jumpAction = null;
let activeAction = null;
function playAction(nextAction) {
  if (!nextAction || activeAction === nextAction) return;
  nextAction.reset().play();
  if (activeAction) nextAction.crossFadeFrom(activeAction, 0.2, true);
  activeAction = nextAction;
}
new GLTFLoader().load(
  "/models/DARK_KNIGHT.glb",
  gltf => {
    const model = gltf.scene;
    model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(model);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    const scale = 1.8 / Math.max(size.y, 0.001);
    model.scale.setScalar(scale);
    model.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
    model.traverse(object => {
      if (object.isMesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
    characterRig.add(model);
    if (gltf.animations?.length) {
      mixer = new THREE.AnimationMixer(model);
      const findClip = pattern => gltf.animations.find(clip => pattern.test(clip.name));
      const idleClip = findClip(/idle|stand|breath/i);
      const walkClip = findClip(/walk|run|move/i);
      const jumpClip = findClip(/jump|air/i);
      if (idleClip) idleAction = mixer.clipAction(idleClip);
      if (walkClip) walkAction = mixer.clipAction(walkClip);
      if (jumpClip) jumpAction = mixer.clipAction(jumpClip);
      if (idleAction) playAction(idleAction);
      else if (walkAction) playAction(walkAction);
    }
    playerReady = true;
    controls.target.set(0, 0.8, 0);
  },
  undefined,
  error => console.error("Could not load /models/DARK_KNIGHT.glb", error)
);

// Touch joystick: normalized input is also used for player movement.
const joystick = document.querySelector("#joystick");
const stick = document.querySelector("#stick");
let joystickPointer = null;
const moveInput = new THREE.Vector2();

joystick.addEventListener("pointerdown", event => {
  joystickPointer = event.pointerId;
  joystick.setPointerCapture(event.pointerId);
  moveStick(event);
});
joystick.addEventListener("pointermove", event => {
  if (event.pointerId === joystickPointer) moveStick(event);
});
function moveStick(event) {
  const rect = joystick.getBoundingClientRect();
  const dx = event.clientX - (rect.left + rect.width / 2);
  const dy = event.clientY - (rect.top + rect.height / 2);
  const limit = rect.width * 0.31;
  const distance = Math.hypot(dx, dy);
  const scale = distance > limit ? limit / distance : 1;
  const x = dx * scale;
  const y = dy * scale;
  stick.style.transform = `translate(${x}px, ${y}px)`;
  moveInput.set(x / limit, y / limit);
}
function resetStick(event) {
  if (event.pointerId !== joystickPointer) return;
  joystickPointer = null;
  moveInput.set(0, 0);
  stick.style.transform = "translate(0, 0)";
}
joystick.addEventListener("pointerup", resetStick);
joystick.addEventListener("pointercancel", resetStick);
joystick.addEventListener("lostpointercapture", () => {
  joystickPointer = null;
  moveInput.set(0, 0);
  stick.style.transform = "translate(0, 0)";
});

// Jump button with a simple gravity arc.
const jumpButton = document.querySelector("#jump");
let verticalVelocity = 0;
let grounded = true;
jumpButton.addEventListener("pointerdown", () => {
  jumpButton.classList.add("pressed");
  if (playerReady && grounded) {
    verticalVelocity = 5.2;
    grounded = false;
  }
});
for (const eventName of ["pointerup", "pointercancel", "pointerleave"]) {
  jumpButton.addEventListener(eventName, () => jumpButton.classList.remove("pressed"));
}

const clock = new THREE.Clock();
const forward = new THREE.Vector3();
const right = new THREE.Vector3();
const direction = new THREE.Vector3();
const cameraForward = new THREE.Vector3();
function updatePlayer(delta) {
  if (!playerReady) return;
  camera.getWorldDirection(cameraForward);
  cameraForward.y = 0;
  cameraForward.normalize();
  right.crossVectors(cameraForward, new THREE.Vector3(0, 1, 0)).normalize();
  direction.set(0, 0, 0)
    .addScaledVector(right, moveInput.x)
    .addScaledVector(cameraForward, -moveInput.y);
  const isMoving = direction.lengthSq() > 0.01;
  movementBlend = THREE.MathUtils.damp(movementBlend, isMoving ? 1 : 0, 10, delta);
  animationTime += delta;
  if (isMoving) {
    direction.normalize();
    player.position.addScaledVector(direction, 3.4 * delta);
    player.rotation.y = Math.atan2(direction.x, direction.z);
  }
  player.position.x = THREE.MathUtils.clamp(player.position.x, -9.3, 9.3);
  player.position.z = THREE.MathUtils.clamp(player.position.z, -9.3, 9.3);
  if (!grounded) {
    verticalVelocity -= 12 * delta;
    player.position.y += verticalVelocity * delta;
    if (player.position.y <= 0) {
      player.position.y = 0;
      verticalVelocity = 0;
      grounded = true;
    }
  }

  // Prefer the model's real skeletal clips when available.
  if (mixer) {
    mixer.update(delta);
    if (!grounded && jumpAction) playAction(jumpAction);
    else if (isMoving && walkAction) playAction(walkAction);
    else if (!isMoving && idleAction) playAction(idleAction);
  }

  // Procedural fallback for models without embedded skeletal animations.
  const walkBob = Math.abs(Math.sin(animationTime * 10.5)) * 0.075 * movementBlend;
  const idleBreath = Math.sin(animationTime * 2.2) * 0.018 * (1 - movementBlend);
  characterRig.position.y = walkBob + idleBreath;
  characterRig.rotation.z =
    Math.sin(animationTime * 5.25) * 0.045 * movementBlend +
    Math.sin(animationTime * 1.6) * 0.018 * (1 - movementBlend);
  const jumpLean = grounded ? 0 : THREE.MathUtils.clamp(verticalVelocity * -0.035, -0.16, 0.16);
  characterRig.rotation.x = THREE.MathUtils.damp(characterRig.rotation.x, jumpLean, 8, delta);
}

function resizeRenderer() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
}
function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.05);
  updatePlayer(delta);
  controls.update();
  renderer.render(scene, camera);
}
animate();
addEventListener("resize", resizeRenderer);
