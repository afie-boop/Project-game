import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { createCharacter } from "./character.js";
import "./style.css";

const app = document.querySelector("#app");
const scene = new THREE.Scene();
scene.background = new THREE.Color("#a9c7d8");
scene.fog = new THREE.Fog("#a9c7d8", 8, 22);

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

const floor = new THREE.Mesh(
  new THREE.CircleGeometry(5, 80),
  new THREE.MeshStandardMaterial({ color: "#789b78", roughness: 1 })
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.015;
floor.receiveShadow = true;
scene.add(floor);

const character = createCharacter();
character.position.y = 0;
scene.add(character);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 1.25, 0);
controls.enableDamping = true;
controls.minDistance = 3.2;
controls.maxDistance = 10;
controls.maxPolarAngle = Math.PI * 0.49;

let mode = "idle";
document.querySelectorAll(".controls button").forEach(button => {
  button.addEventListener("click", () => {
    mode = button.id;
    document.querySelectorAll(".controls button").forEach(b => b.classList.toggle("active", b === button));
  });
});

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const time = clock.getElapsedTime();
  character.userData.animate(time, mode);
  controls.update();
  renderer.render(scene, camera);
}
animate();

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
