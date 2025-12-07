import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { MockGameStateManager, mockGameData } from '../mock';

class GameEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.controls = null;
    this.animationId = null;
    this.listeners = {};
    this.gameObjects = {
      buildings: [],
      npcs: [],
      effects: []
    };
    this.stateManager = new MockGameStateManager(mockGameData.initialState);
    this.clock = new THREE.Clock();
    this.mixers = [];
  }

  async init() {
    // Setup renderer
    this.setupRenderer();
    
    // Setup scene
    this.setupScene();
    
    // Setup camera
    this.setupCamera();
    
    // Setup controls
    this.setupControls();
    
    // Setup lights
    this.setupLights();
    
    // Create game world
    await this.createWorld();
    
    // Setup state manager
    this.stateManager.subscribe((state) => {
      this.emit('stateUpdate', state);
    });
    
    // Handle window resize
    window.addEventListener('resize', () => this.onWindowResize());
  }

  setupRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;
  }

  setupScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0f3460);
    this.scene.fog = new THREE.Fog(0x0f3460, 50, 200);
  }

  setupCamera() {
    this.camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    this.camera.position.set(50, 40, 50);
    this.camera.lookAt(0, 0, 0);
  }

  setupControls() {
    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.minDistance = 20;
    this.controls.maxDistance = 100;
    this.controls.maxPolarAngle = Math.PI / 2.2;
    this.controls.target.set(0, 0, 0);
  }

  setupLights() {
    // Ambient light
    const ambient = new THREE.AmbientLight(0xffffff, 0.4);
    this.scene.add(ambient);

    // Directional light (sun)
    const sun = new THREE.DirectionalLight(0xfff4e6, 0.8);
    sun.position.set(30, 50, 30);
    sun.castShadow = true;
    sun.shadow.camera.left = -60;
    sun.shadow.camera.right = 60;
    sun.shadow.camera.top = 60;
    sun.shadow.camera.bottom = -60;
    sun.shadow.camera.near = 0.1;
    sun.shadow.camera.far = 150;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.bias = -0.0001;
    this.scene.add(sun);

    // Hemisphere light
    const hemi = new THREE.HemisphereLight(0x87ceeb, 0x8b7355, 0.3);
    this.scene.add(hemi);
  }

  async createWorld() {
    // Ground
    const groundGeometry = new THREE.PlaneGeometry(150, 150);
    const groundMaterial = new THREE.MeshStandardMaterial({
      color: 0x7cb342,
      roughness: 0.9,
      metalness: 0.1
    });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Roads
    this.createRoads();

    // Buildings
    this.createBuildings();

    // NPCs
    this.createNPCs();

    // Decorations
    this.createDecorations();
  }

  createRoads() {
    const roadMaterial = new THREE.MeshStandardMaterial({
      color: 0x4a4a4a,
      roughness: 0.8
    });

    // Main road (vertical)
    const mainRoad = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 100),
      roadMaterial
    );
    mainRoad.rotation.x = -Math.PI / 2;
    mainRoad.position.y = 0.05;
    mainRoad.receiveShadow = true;
    this.scene.add(mainRoad);

    // Cross road (horizontal)
    const crossRoad = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 8),
      roadMaterial
    );
    crossRoad.rotation.x = -Math.PI / 2;
    crossRoad.position.set(0, 0.05, 20);
    crossRoad.receiveShadow = true;
    this.scene.add(crossRoad);

    // Road lines
    const lineMaterial = new THREE.MeshBasicMaterial({ color: 0xffff00 });
    for (let i = -40; i < 40; i += 8) {
      const line = new THREE.Mesh(
        new THREE.PlaneGeometry(0.3, 3),
        lineMaterial
      );
      line.rotation.x = -Math.PI / 2;
      line.position.set(0, 0.06, i);
      this.scene.add(line);
    }
  }

  createBuildings() {
    // Palace (Saray)
    const palace = this.createPalace();
    palace.position.set(0, 0, -10);
    this.scene.add(palace);
    this.gameObjects.buildings.push({ name: 'palace', mesh: palace });

    // Tax Office
    const taxOffice = this.createBuilding(0xd32f2f, 8, 10, 8, 'VERGİ DAİRESİ');
    taxOffice.position.set(-30, 0, 20);
    this.scene.add(taxOffice);
    this.gameObjects.buildings.push({ name: 'taxOffice', mesh: taxOffice });

    // Police Station
    const policeStation = this.createBuilding(0x1565c0, 8, 10, 8, 'POLİS');
    policeStation.position.set(30, 0, 20);
    this.scene.add(policeStation);
    this.gameObjects.buildings.push({ name: 'policeStation', mesh: policeStation });

    // Public Square
    const square = this.createSquare();
    square.position.set(0, 0, 45);
    this.scene.add(square);
    this.gameObjects.buildings.push({ name: 'square', mesh: square });
  }

  createPalace() {
    const group = new THREE.Group();

    // Main building
    const mainBuilding = new THREE.Mesh(
      new THREE.BoxGeometry(20, 15, 15),
      new THREE.MeshStandardMaterial({
        color: 0xffd700,
        roughness: 0.3,
        metalness: 0.5
      })
    );
    mainBuilding.position.y = 7.5;
    mainBuilding.castShadow = true;
    mainBuilding.receiveShadow = true;
    group.add(mainBuilding);

    // Dome
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(6, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({
        color: 0xff6b6b,
        roughness: 0.2,
        metalness: 0.6
      })
    );
    dome.position.y = 15;
    dome.castShadow = true;
    group.add(dome);

    // Flag pole
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.2, 8),
      new THREE.MeshStandardMaterial({ color: 0x333333 })
    );
    pole.position.y = 19;
    pole.castShadow = true;
    group.add(pole);

    // Flag
    const flag = new THREE.Mesh(
      new THREE.PlaneGeometry(3, 2),
      new THREE.MeshStandardMaterial({ color: 0xe94560, side: THREE.DoubleSide })
    );
    flag.position.set(1.5, 23, 0);
    group.add(flag);

    // Walls
    const wallGeometry = new THREE.BoxGeometry(30, 4, 0.5);
    const wallMaterial = new THREE.MeshStandardMaterial({ color: 0x8b7355 });
    
    const frontWall = new THREE.Mesh(wallGeometry, wallMaterial);
    frontWall.position.set(0, 2, 10);
    frontWall.castShadow = true;
    group.add(frontWall);

    return group;
  }

  createBuilding(color, width, height, depth, label) {
    const group = new THREE.Group();

    const building = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      new THREE.MeshStandardMaterial({
        color: color,
        roughness: 0.7
      })
    );
    building.position.y = height / 2;
    building.castShadow = true;
    building.receiveShadow = true;
    group.add(building);

    // Roof
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(width * 0.7, 3, 4),
      new THREE.MeshStandardMaterial({ color: 0x424242 })
    );
    roof.position.y = height + 1.5;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    group.add(roof);

    return group;
  }

  createSquare() {
    const group = new THREE.Group();

    // Square platform
    const platform = new THREE.Mesh(
      new THREE.BoxGeometry(25, 0.5, 25),
      new THREE.MeshStandardMaterial({
        color: 0xbdbdbd,
        roughness: 0.9
      })
    );
    platform.position.y = 0.25;
    platform.castShadow = true;
    platform.receiveShadow = true;
    group.add(platform);

    // Fountain in center
    const fountain = new THREE.Mesh(
      new THREE.CylinderGeometry(2, 3, 4, 8),
      new THREE.MeshStandardMaterial({ color: 0x90caf9 })
    );
    fountain.position.y = 2.5;
    fountain.castShadow = true;
    group.add(fountain);

    return group;
  }

  createNPCs() {
    const npcColors = {
      citizen: 0x4caf50,
      taxCollector: 0xff5722,
      police: 0x2196f3,
      rebel: 0xe91e63,
      president: 0xffd700
    };

    // Create some NPCs
    for (let i = 0; i < 20; i++) {
      const npc = this.createNPC(npcColors.citizen);
      const angle = (Math.PI * 2 * i) / 20;
      const radius = 15 + Math.random() * 15;
      npc.position.set(
        Math.cos(angle) * radius,
        0,
        Math.sin(angle) * radius
      );
      this.scene.add(npc);
      this.gameObjects.npcs.push({
        mesh: npc,
        type: 'citizen',
        velocity: new THREE.Vector3(
          (Math.random() - 0.5) * 0.1,
          0,
          (Math.random() - 0.5) * 0.1
        )
      });
    }
  }

  createNPC(color) {
    const group = new THREE.Group();

    // Body
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.4, 0.4, 1.5, 8),
      new THREE.MeshStandardMaterial({ color: color })
    );
    body.position.y = 1.5;
    body.castShadow = true;
    group.add(body);

    // Head
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.4, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xffdbac })
    );
    head.position.y = 2.6;
    head.castShadow = true;
    group.add(head);

    return group;
  }

  createDecorations() {
    // Trees
    for (let i = 0; i < 30; i++) {
      const tree = this.createTree();
      const x = (Math.random() - 0.5) * 60;
      const z = (Math.random() - 0.5) * 60;
      
      // Don't place trees on roads
      if (Math.abs(x) < 10 || (Math.abs(z - 20) < 10 && Math.abs(x) < 40)) {
        continue;
      }
      
      tree.position.set(x, 0, z);
      this.scene.add(tree);
    }
  }

  createTree() {
    const group = new THREE.Group();

    // Trunk
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.4, 3, 8),
      new THREE.MeshStandardMaterial({ color: 0x5d4037 })
    );
    trunk.position.y = 1.5;
    trunk.castShadow = true;
    group.add(trunk);

    // Foliage
    const foliage = new THREE.Mesh(
      new THREE.SphereGeometry(2, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0x2e7d32 })
    );
    foliage.position.y = 4;
    foliage.castShadow = true;
    group.add(foliage);

    return group;
  }

  start() {
    this.stateManager.start();
    this.animate();
  }

  animate() {
    this.animationId = requestAnimationFrame(() => this.animate());

    const delta = this.clock.getDelta();

    // Update controls
    if (this.controls) {
      this.controls.update();
    }

    // Update NPCs
    this.updateNPCs(delta);

    // Update mixers
    this.mixers.forEach(mixer => mixer.update(delta));

    // Render
    this.renderer.render(this.scene, this.camera);
  }

  updateNPCs(delta) {
    this.gameObjects.npcs.forEach(npc => {
      // Simple wandering behavior
      npc.mesh.position.add(npc.velocity);
      
      // Bounce off boundaries
      if (Math.abs(npc.mesh.position.x) > 35) {
        npc.velocity.x *= -1;
      }
      if (Math.abs(npc.mesh.position.z) > 35) {
        npc.velocity.z *= -1;
      }
      
      // Random direction changes
      if (Math.random() < 0.01) {
        npc.velocity.x = (Math.random() - 0.5) * 0.1;
        npc.velocity.z = (Math.random() - 0.5) * 0.1;
      }
      
      // Face movement direction
      if (npc.velocity.length() > 0.01) {
        const angle = Math.atan2(npc.velocity.x, npc.velocity.z);
        npc.mesh.rotation.y = angle;
      }
    });
  }

  updateTaxRate(rate) {
    this.stateManager.updateTaxRate(rate);
  }

  updatePoliceBudget(budget) {
    this.stateManager.updatePoliceBudget(budget);
  }

  updatePropagandaBudget(budget) {
    this.stateManager.updatePropagandaBudget(budget);
  }

  onWindowResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  on(event, callback) {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(callback);
  }

  emit(event, data) {
    if (this.listeners[event]) {
      this.listeners[event].forEach(callback => callback(data));
    }
  }

  destroy() {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }
    this.stateManager.stop();
    if (this.controls) {
      this.controls.dispose();
    }
    if (this.renderer) {
      this.renderer.dispose();
    }
    window.removeEventListener('resize', () => this.onWindowResize());
  }
}

export default GameEngine;
