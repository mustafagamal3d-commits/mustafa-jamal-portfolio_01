const demo = document.querySelector('.service-configurator-demo');
const viewport = demo.querySelector('.configurator-viewport');
const status = demo.querySelector('.configurator-status');
const buttons = [...demo.querySelectorAll('[data-chair-color]')];

function updateStatus(message) {
  status.textContent = message;
  window.reapplyLanguage?.();
}

async function loadChair() {
  try {
    const [THREE, { GLTFLoader }, { OrbitControls }] = await Promise.all([
      import('./libs/three.module.js'),
      import('./libs/GLTFLoader.js'),
      import('./libs/OrbitControls.js')
    ]);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    viewport.append(renderer.domElement);

    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0x9ea6b2, 2.1));
    const key = new THREE.DirectionalLight(0xffffff, 2.6);
    key.position.set(3, 5, 4);
    scene.add(key);
    const camera = new THREE.PerspectiveCamera(37, 1, 0.05, 100);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableZoom = false;
    const render = () => renderer.render(scene, camera);
    controls.addEventListener('change', render);

    const { scene: chair } = await new GLTFLoader().loadAsync(demo.dataset.chairSrc);
    const fabrics = new Set();
    chair.traverse(object => {
      if (!object.isMesh) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) {
        if (material.name.startsWith('fabric ')) fabrics.add(material);
      }
    });
    if (!fabrics.size) throw new Error('Chair upholstery is missing');

    const bounds = new THREE.Box3().setFromObject(chair);
    const sphere = bounds.getBoundingSphere(new THREE.Sphere());
    chair.position.sub(sphere.center);
    scene.add(chair);
    camera.position.set(2.2, 1.2, 3.7).normalize();
    controls.update();

    const resize = () => {
      if (!viewport.clientWidth || !viewport.clientHeight) return;
      camera.aspect = viewport.clientWidth / viewport.clientHeight;
      const vertical = THREE.MathUtils.degToRad(camera.fov / 2);
      const horizontal = Math.atan(Math.tan(vertical) * camera.aspect);
      const distance = sphere.radius / Math.sin(Math.min(vertical, horizontal)) * 1.12;
      camera.position.setLength(distance);
      camera.updateProjectionMatrix();
      renderer.setSize(viewport.clientWidth, viewport.clientHeight);
      render();
    };
    new ResizeObserver(resize).observe(viewport);
    resize();

    for (const button of buttons) {
      button.addEventListener('click', () => {
        for (const fabric of fabrics) {
          fabric.color.set(button.dataset.chairColor);
          fabric.metalness = 0;
        }
        for (const option of buttons) option.setAttribute('aria-pressed', String(option === button));
        render();
      });
      button.disabled = false;
    }
    updateStatus('Drag to rotate the chair.');
  } catch (error) {
    console.error('Chair configurator failed to load', error);
    updateStatus('The interactive chair could not load. Reload the page to try again.');
  }
}

function startConfigurator() {
  observer.disconnect();
  demo.removeEventListener('pointerdown', startConfigurator, true);
  loadChair();
}
const observer = new IntersectionObserver(entries => {
  if (entries.some(entry => entry.intersectionRatio >= 0.5)) startConfigurator();
}, { threshold: 0.5 });
observer.observe(viewport);
demo.addEventListener('pointerdown', startConfigurator, true);
