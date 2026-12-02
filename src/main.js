import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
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
controls.target.set(0, 0, 0);
controls.enableDamping = true;
controls.minDistance = 3.2;
controls.maxDistance = 18;
controls.maxPolarAngle = Math.PI * 0.49;

// Request fullscreen and landscape lock where the browser supports it.
document.querySelector("#landscape-start").addEventListener("click", async () => {
  try {
    if (!document.fullscreenElement && app.requestFullscreen) {
      await app.requestFullscreen();
    }
  } catch (error) {
    console.info("Fullscreen is not available in this browser.", error);
  }
  try {
    if (screen.orientation?.lock) await screen.orientation.lock("landscape");
  } catch (error) {
    console.info("Landscape lock is not supported; portrait mode remains blocked.", error);
  }
  resizeRenderer();
});

// Touch joystick UI.
const joystick = document.querySelector("#joystick");
const stick = document.querySelector("#stick");
let joystickPointer = null;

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
  stick.style.transform = `translate(${dx * scale}px, ${dy * scale}px)`;
}
function resetStick(event) {
  if (event.pointerId !== joystickPointer) return;
  joystickPointer = null;
  stick.style.transform = "translate(0, 0)";
}
joystick.addEventListener("pointerup", resetStick);
joystick.addEventListener("pointercancel", resetStick);
joystick.addEventListener("lostpointercapture", () => {
  joystickPointer = null;
  stick.style.transform = "translate(0, 0)";
});

const jumpButton = document.querySelector("#jump");
jumpButton.addEventListener("pointerdown", () => jumpButton.classList.add("pressed"));
for (const eventName of ["pointerup", "pointercancel", "pointerleave"]) {
  jumpButton.addEventListener(eventName, () => jumpButton.classList.remove("pressed"));
}

function resizeRenderer() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
}
function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}
animate();
addEventListener("resize", resizeRenderer);
