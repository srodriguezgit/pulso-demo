/* NUDO — escena WebGL bajo demanda. El modelo CSS es el respaldo. */
const section = document.querySelector('.campaign-nudo .pack-section');
if (section) initializeWhenNear(section);

function initializeWhenNear(section) {
  const start = async () => {
    // La dependencia se aloja localmente; no se necesita CDN en producción.
    try {
      const THREE = await import('./assets/vendor/three/three.module.js');
      mountStudio(THREE, section);
    } catch (error) {
      console.info('NUDO: se conserva la vista CSS.', error.message);
    }
  };
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      start();
    }, { rootMargin: '240px' });
    observer.observe(section.querySelector('[data-pack-stage]'));
  } else start();
}

function mountStudio(THREE, section) {
  const stage = section.querySelector('[data-pack-stage]');
  const angle = section.querySelector('[data-angle]');
  const tilt = section.querySelector('[data-tilt]');
  const note = stage.querySelector('[data-render-note]');
  const originalNote = note.textContent;
  const variants = {
    amber: { body: '#c08a50', label: '#f4e5c9', ink: '#352220', id: '01', name: 'ÁMBAR' },
    sage:  { body: '#859477', label: '#eee8d1', ink: '#28362b', id: '02', name: 'SALVIA' },
    rose:  { body: '#b87360', label: '#f4dfcf', ink: '#49291f', id: '03', name: 'TERRACOTA' }
  };
  const resources = new Set();
  const own = resource => (resources.add(resource), resource);
  let renderer, observer, stateObserver, frame = 0, alive = true;
  let visible = true, lastVariant = '', textures = [], initialized = false;

  function dispose() {
    if (!alive) return;
    alive = false;
    cancelAnimationFrame(frame);
    observer?.disconnect();
    stateObserver?.disconnect();
    visibilityObserver?.disconnect();
    section.removeEventListener('input', requestRender);
    section.removeEventListener('click', requestRender);
    window.removeEventListener('resize', requestRender);
    document.removeEventListener('visibilitychange', requestRender);
    window.removeEventListener('pagehide', onPageHide);
    if (renderer) {
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.remove();
    }
    for (const resource of resources) resource.dispose();
    resources.clear();
    key?.shadow?.dispose();
    renderer?.dispose();
    stage.removeAttribute('data-renderer');
    note.textContent = originalNote;
  }
  function onContextLost(event) { event.preventDefault(); dispose(); }
  function onPageHide(event) { if (!event.persisted) dispose(); }

  let visibilityObserver;
  function requestRender() {
    if (!alive || !initialized || frame || !visible || document.hidden) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      try { draw(); } catch (error) {
        console.info('NUDO: render no disponible; vista CSS activa.', error.message);
        dispose();
      }
    });
  }

  // Dimensiones de una caja de café: cartón con cantos biselados y etiqueta.
  const w = 1.24, h = 1.90, d = 0.69, bevel = 0.028;
  let scene, camera, product, key, fill, rim, ambient, ground;
  let bodyMaterial, frontMaterial, backMaterial, sideMaterial, otherSideMaterial, seamMaterial;
  const box = new THREE.Box3();
  const renderSize = new THREE.Vector2();

  function addMesh(geometry, material, parent = product) {
    const mesh = new THREE.Mesh(own(geometry), material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function buildBox() {
    const shape = new THREE.Shape();
    const x = w / 2 - bevel, y = h / 2 - bevel;
    shape.moveTo(-x, -y); shape.lineTo(x, -y);
    shape.lineTo(x, y); shape.lineTo(-x, y); shape.closePath();
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: d - bevel * 2, bevelEnabled: true,
      bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3,
      steps: 1, curveSegments: 1
    });
    geometry.translate(0, 0, -d / 2 + bevel);
    geometry.computeVertexNormals();
    addMesh(geometry, bodyMaterial);

    // Las etiquetas son planos de papel ligeramente separados del cartón.
    const front = addMesh(new THREE.PlaneGeometry(w - .20, h - .34), frontMaterial);
    front.position.set(0, -.035, d / 2 + .0015);
    front.castShadow = false;
    const back = addMesh(new THREE.PlaneGeometry(w - .20, h - .34), backMaterial);
    back.rotation.y = Math.PI;
    back.position.set(0, -.035, -d / 2 - .0015);
    back.castShadow = false;
    const side = addMesh(new THREE.PlaneGeometry(d - .10, h - .24), sideMaterial);
    side.rotation.y = Math.PI / 2;
    side.position.x = w / 2 + .0015;
    side.castShadow = false;
    const other = addMesh(new THREE.PlaneGeometry(d - .10, h - .24), otherSideMaterial);
    other.rotation.y = -Math.PI / 2;
    other.position.x = -w / 2 - .0015;
    other.castShadow = false;
    // Unión superior y líneas de plegado: geometría, no líneas pintadas en CSS.
    const topSeam = addMesh(new THREE.BoxGeometry(w - .09, .004, .013), seamMaterial);
    topSeam.position.set(0, h / 2 + .001, 0);
    for (const z of [-d / 2 + .10, d / 2 - .10]) {
      const fold = addMesh(new THREE.BoxGeometry(w - .09, .003, .007), seamMaterial);
      fold.position.set(0, h / 2 + .001, z);
    }
  }

  function canvasTexture(width, height, paint, color = true) {
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext('2d');
    paint(ctx, width, height);
    const texture = own(new THREE.CanvasTexture(canvas));
    if (color) texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    return texture;
  }

  function paper(ctx, width, height, base, seed = 1) {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, width, height);
    // Textura determinista de fibras. No depende de imágenes ni fuentes externas.
    let n = seed;
    const rand = () => ((n = (1664525 * n + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < 24000; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(0,0,0,.047)' : 'rgba(255,255,255,.11)';
      ctx.fillRect(rand() * width, rand() * height, 1 + rand() * 2, .6 + rand() * 1.6);
    }
  }
  function mark(ctx, x, y, width) {
    ctx.save(); ctx.translate(x, y); ctx.scale(width / 140, width / 140);
    ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(70,42);
    ctx.bezierCurveTo(32,-13,0,9,8,42);
    ctx.bezierCurveTo(16,80,42,88,70,42);
    ctx.bezierCurveTo(122,-13,142,9,132,42);
    ctx.bezierCurveTo(120,88,108,88,70,42);
    ctx.stroke(); ctx.restore();
  }
  function type(ctx, text, x, y, size, weight = 400, serif = false) {
    ctx.font = `${weight} ${size}px ${serif ? 'Georgia, serif' : 'Arial, sans-serif'}`;
    ctx.fillText(text, x, y);
  }
  function labelTexture(v, face) {
    const side = face === 'side' || face === 'other';
    return canvasTexture(side ? 320 : 640, side ? 900 : 960, (ctx, width, height) => {
      paper(ctx, width, height, side ? v.body : v.label, 27);
      ctx.fillStyle = ctx.strokeStyle = v.ink;
      if (face === 'front') {
        type(ctx, 'CAFÉ DE ORIGEN', 50, 78, 24, 700);
        ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(50,105); ctx.lineTo(590,105); ctx.stroke();
        type(ctx, 'nudo.', 43, 264, 174, 700, true);
        mark(ctx, 142, 320, 356);
        type(ctx, `ORIGEN ${v.id} / ${v.name}`, 50, 692, 27, 700);
        ctx.beginPath(); ctx.moveTo(50,724); ctx.lineTo(590,724); ctx.stroke();
        type(ctx, 'Una pausa que conecta.', 50, 780, 30, 400, true);
        type(ctx, 'CAFÉ DE ESPECIALIDAD', 50, 876, 23, 700);
        type(ctx, '250 g', 50, 915, 22);
      } else if (face === 'back') {
        type(ctx, 'nudo.', 48, 172, 128, 700, true);
        type(ctx, 'Una pausa que conecta.', 50, 243, 31, 400, true);
        mark(ctx, 190, 295, 260);
        type(ctx, `ORIGEN ${v.id}`, 50, 526, 28, 700);
        ['Café de especialidad', 'Identidad de producto', 'Envase conceptual de PULSO'].forEach((line,i) => type(ctx,line,50,590+i*45,25));
        ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(50,752); ctx.lineTo(590,752); ctx.stroke();
        type(ctx, 'ESTUDIO DE PACKAGING', 50, 830, 23, 700);
        type(ctx, '250 g · Proyecto ficticio', 50, 878, 24);
      } else {
        ctx.translate(width / 2, height / 2); ctx.rotate(-Math.PI / 2);
        ctx.textAlign = 'center';
        type(ctx, face === 'side' ? 'DE LA TIERRA A TU PAUSA' : 'NUDO / CAFÉ DE ORIGEN', 0, -12, 26, 700);
        type(ctx, `ORIGEN ${v.id} · ${v.name}`, 0, 40, 20);
      }
    });
  }
  function changeVariant(name) {
    if (lastVariant === name) return;
    const v = variants[name] || variants.amber;
    // Primero se generan los nuevos mapas; luego se liberan los anteriores.
    const newTextures = ['front','back','side','other'].map(face => labelTexture(v, face));
    [frontMaterial,backMaterial,sideMaterial,otherSideMaterial].forEach((mat,i) => {
      mat.map = newTextures[i]; mat.needsUpdate = true;
    });
    for (const texture of textures) { texture.dispose(); resources.delete(texture); }
    textures = newTextures;
    bodyMaterial.color.set(v.body);
    seamMaterial.color.set(v.ink);
    lastVariant = name;
  }

  function draw() {
    const width = stage.clientWidth, height = stage.clientHeight;
    if (!width || !height) return;
    const active = section.querySelector('[data-variant][aria-pressed="true"]');
    changeVariant(active?.dataset.variant || 'amber');
    product.rotation.set(THREE.MathUtils.degToRad(+tilt.value), THREE.MathUtils.degToRad(+angle.value), 0, 'XYZ');
    product.updateMatrixWorld(true);
    box.setFromObject(product);
    // Mantener el plano de sombra justo debajo de la caja al inclinarla.
    ground.position.y = box.min.y - .045;
    const side = stage.dataset.lightMode === 'side';
    key.position.set(side ? -4 : -2.7, side ? 2.0 : 4.6, side ? 1.7 : 4.1);
    key.intensity = side ? 3.3 : 2.6;
    key.color.set(side ? '#ffe0b8' : '#fff3e8');
    fill.intensity = side ? .20 : 1.0;
    rim.intensity = side ? .85 : 1.3;
    ambient.intensity = side ? .62 : 1.35;
    camera.aspect = width / height;
    // Encuadre conservador en pantallas estrechas, sin recortar al rotar.
    camera.position.set(0, .35, Math.max(4.95, 3.8 / camera.aspect));
    camera.lookAt(0, -.02, 0);
    camera.updateProjectionMatrix();
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5, 1500 / Math.max(width, height));
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
    const size = renderer.getSize(renderSize);
    if (size.x !== width || size.y !== height) renderer.setSize(width, height, false);
    renderer.render(scene, camera);
    if (stage.dataset.renderer !== 'webgl') {
      stage.dataset.renderer = 'webgl';
      note.textContent = 'Giralo con el mouse o los controles · Render WebGL';
    }
  }

  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.03;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.domElement.className = 'nudo-renderer';
    renderer.domElement.setAttribute('aria-hidden', 'true');
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    stage.insertBefore(renderer.domElement, note);

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(37, 1, .1, 40);
    product = new THREE.Group(); scene.add(product);
    ambient = new THREE.HemisphereLight('#fff3e7', '#776787', 1.35); scene.add(ambient);
    key = new THREE.DirectionalLight('#fff3e8', 2.6);
    key.castShadow = true;
    key.shadow.mapSize.set(1024,1024);
    key.shadow.camera.far = 15;
    Object.assign(key.shadow.camera, { left: -2.8, right: 2.8, top: 2.8, bottom: -2.8, near: .1, far: 15 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.normalBias = .025;
    key.shadow.bias = -.00025;
    key.shadow.radius = 3;
    scene.add(key);
    fill = new THREE.DirectionalLight('#e6ddff', 1); fill.position.set(3, 1, 4); scene.add(fill);
    rim = new THREE.DirectionalLight('#fff2db', 1.3); rim.position.set(2, 3, -4); scene.add(rim);
    const roughnessMap = canvasTexture(256, 256, (ctx,x,y) => paper(ctx,x,y,'#b9b9b9',84), false);
    bodyMaterial = own(new THREE.MeshStandardMaterial({ color: '#c08a50', metalness: 0, roughness: .95, roughnessMap, bumpMap: roughnessMap, bumpScale: .009 }));
    const labelMaterial = () => own(new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0, roughness: .90 }));
    frontMaterial = labelMaterial(); backMaterial = labelMaterial(); sideMaterial = labelMaterial(); otherSideMaterial = labelMaterial();
    seamMaterial = own(new THREE.MeshStandardMaterial({ color: '#352220', roughness: .95 }));
    buildBox();
    ground = addMesh(new THREE.PlaneGeometry(30,30), own(new THREE.ShadowMaterial({ opacity: .29 })), scene);
    ground.rotation.x = -Math.PI / 2; ground.castShadow = false;
    section.addEventListener('input', requestRender);
    section.addEventListener('click', requestRender);
    // El controlador CSS existente también modifica estos atributos al arrastrar.
    stateObserver = new MutationObserver(requestRender);
    stateObserver.observe(stage, { attributes: true, attributeFilter: ['style','data-light-mode'] });
    if ('ResizeObserver' in window) {
      observer = new ResizeObserver(requestRender); observer.observe(stage);
    } else window.addEventListener('resize', requestRender);
    if ('IntersectionObserver' in window) {
      visibilityObserver = new IntersectionObserver(entries => {
        visible = entries.some(entry => entry.isIntersecting);
        if (visible) requestRender();
        else { cancelAnimationFrame(frame); frame = 0; }
      });
      visibilityObserver.observe(stage);
    }
    document.addEventListener('visibilitychange', requestRender);
    window.addEventListener('pagehide', onPageHide);
    initialized = true;
    requestRender();
  } catch (error) { dispose(); throw error; }
}
