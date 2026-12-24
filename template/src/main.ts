import { BoxGeometry, Color, DirectionalLight, GridHelper, HemisphereLight, Mesh, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Scene, WebGLRenderer } from "three";
import { readInput } from "./controls";

const renderer = new WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
document.body.append(renderer.domElement);

const scene = new Scene();
scene.background = new Color(0xc9d3d6);
scene.add(new HemisphereLight(0xffffff, 0x5a5348, 1.6));
const sun = new DirectionalLight(0xfff0d8, 2.4);
sun.position.set(6, 10, 4);
scene.add(sun);

const ground = new Mesh(new PlaneGeometry(60, 60), new MeshStandardMaterial({ color: 0x8a9179 }));
ground.rotation.x = -Math.PI / 2;
const box = new Mesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial({ color: 0xc4622f }));
box.position.y = 0.5;
const grid = new GridHelper(60, 30, 0x6f7662, 0x7b826b);
grid.position.y = 0.01;
scene.add(ground, grid, box);

const camera = new PerspectiveCamera(45, 1, 0.1, 200);
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener("resize", resize);
resize();

let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.05, (now - last) / 1000), input = readInput();
  last = now;
  box.position.x += input.x * 6 * dt;
  box.position.z -= input.y * 6 * dt;
  camera.position.set(box.position.x, 5, box.position.z + 9);
  camera.lookAt(box.position);
  renderer.render(scene, camera);
  // The site's check waits for this.
  Object.assign(window, { __ready: true });
});
