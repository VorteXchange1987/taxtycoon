import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass';
import gameApi from '../services/gameApi';

class GameEngineV2 {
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
    this.clock = new THREE.Clock();
    this.mixers = [];
    this.updateInterval = null;
    this.composer = null;
    this.textureLoader = new THREE.TextureLoader();
    this.textures = {};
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
    
    // Load textures
    await this.loadTextures();
    
    // Setup post-processing
    this.setupPostProcessing();
    
    // Create game world
    await this.createWorld();
    
    // Handle window resize
    window.addEventListener('resize', () => this.onWindowResize());
  }

  setupRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
  }

  setupScene() {
    this.scene = new THREE.Scene();
    
    // Create gradient sky background
    const canvas = document.createElement('canvas');
    canvas.width = 2;
    canvas.height = 512;
    const context = canvas.getContext('2d');
    
    // Create vertical gradient (top to bottom)
    const gradient = context.createLinearGradient(0, 0, 0, 512);
    gradient.addColorStop(0, '#87ceeb');    // Light sky blue (top)
    gradient.addColorStop(0.5, '#a8d8ea');  // Mid blue
    gradient.addColorStop(1, '#d4e9f2');    // Very light blue (horizon)
    
    context.fillStyle = gradient;
    context.fillRect(0, 0, 2, 512);
    
    const gradientTexture = new THREE.CanvasTexture(canvas);
    gradientTexture.colorSpace = THREE.SRGBColorSpace;
    this.scene.background = gradientTexture;
    this.scene.fog = new THREE.Fog(0xa8d8ea, 70, 180);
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
    // Ambient light - increased for better visibility
    const ambient = new THREE.AmbientLight(0xffffff, 0.5);
    this.scene.add(ambient);

    // Directional light (sun) - enhanced shadows
    const sun = new THREE.DirectionalLight(0xfff8e1, 1.2);
    sun.position.set(40, 60, 30);
    sun.castShadow = true;
    sun.shadow.camera.left = -70;
    sun.shadow.camera.right = 70;
    sun.shadow.camera.top = 70;
    sun.shadow.camera.bottom = -70;
    sun.shadow.camera.near = 0.1;
    sun.shadow.camera.far = 200;
    sun.shadow.mapSize.width = 4096; // Increased shadow resolution
    sun.shadow.mapSize.height = 4096;
    sun.shadow.bias = -0.0001;
    sun.shadow.normalBias = 0.02;
    this.scene.add(sun);

    // Hemisphere light - sky and ground colors
    const hemi = new THREE.HemisphereLight(0x87ceeb, 0x7cb342, 0.4);
    this.scene.add(hemi);

    // Additional fill lights for palace
    const fillLight1 = new THREE.PointLight(0xffd700, 0.3, 50);
    fillLight1.position.set(-20, 15, -10);
    this.scene.add(fillLight1);

    const fillLight2 = new THREE.PointLight(0xffd700, 0.3, 50);
    fillLight2.position.set(20, 15, -10);
    this.scene.add(fillLight2);
  }

  async loadTextures() {
    try {
      // Load grass texture
      this.textures.grass = await this.textureLoader.loadAsync(
        'https://images.unsplash.com/photo-1583738160985-8885550f365d?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Njl8MHwxfHNlYXJjaHwzfHxncmFzcyUyMHRleHR1cmUlMjBzZWFtbGVzc3xlbnwwfHx8fDE3NjUxMzgwOTN8MA&ixlib=rb-4.1.0&q=85'
      );
      this.textures.grass.wrapS = this.textures.grass.wrapT = THREE.RepeatWrapping;
      this.textures.grass.repeat.set(30, 30);
      this.textures.grass.colorSpace = THREE.SRGBColorSpace;

      // Load road texture
      this.textures.road = await this.textureLoader.loadAsync(
        'https://images.unsplash.com/photo-1688315137965-5a5835540558?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzl8MHwxfHNlYXJjaHwxfHxjb25jcmV0ZSUyMHJvYWQlMjB0ZXh0dXJlfGVufDB8fHx8MTc2NTEzODEwMHww&ixlib=rb-4.1.0&q=85'
      );
      this.textures.road.wrapS = this.textures.road.wrapT = THREE.RepeatWrapping;
      this.textures.road.repeat.set(2, 20);
      this.textures.road.colorSpace = THREE.SRGBColorSpace;

      // Load brick texture for buildings
      this.textures.brick = await this.textureLoader.loadAsync(
        'https://images.unsplash.com/photo-1495578942200-c5f5d2137def?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2Mzl8MHwxfHNlYXJjaHwxfHxicmljayUyMHdhbGwlMjB0ZXh0dXJlfGVufDB8fHx8MTc2NTEzODEwNXww&ixlib=rb-4.1.0&q=85'
      );
      this.textures.brick.wrapS = this.textures.brick.wrapT = THREE.RepeatWrapping;
      this.textures.brick.repeat.set(2, 2);
      this.textures.brick.colorSpace = THREE.SRGBColorSpace;

    } catch (error) {
      console.warn('Failed to load some textures, using fallback colors:', error);
    }
  }

  setupPostProcessing() {
    // Create composer for post-processing effects
    this.composer = new EffectComposer(this.renderer);
    
    // Add render pass
    const renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(renderPass);
    
    // Add bloom effect for enhanced visuals
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.4,  // strength
      0.4,  // radius
      0.85  // threshold
    );
    this.composer.addPass(bloomPass);
  }

  async createWorld() {
    // Ground with grass texture
    const groundGeometry = new THREE.PlaneGeometry(150, 150, 32, 32);
    const groundMaterial = new THREE.MeshStandardMaterial({
      map: this.textures.grass,
      color: 0xffffff,
      roughness: 0.85,
      metalness: 0.05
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
    // Dark asphalt gray color for realistic road
    const roadMaterial = new THREE.MeshStandardMaterial({
      map: this.textures.road,
      color: 0x505050,  // Dark gray for asphalt
      roughness: 0.9,
      metalness: 0.1
    });

    // Main road (vertical)
    const mainRoad = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 100, 4, 40),
      roadMaterial
    );
    mainRoad.rotation.x = -Math.PI / 2;
    mainRoad.position.y = 0.05;
    mainRoad.receiveShadow = true;
    mainRoad.castShadow = false;
    this.scene.add(mainRoad);

    // Cross road (horizontal)
    const roadTexClone = this.textures.road.clone();
    roadTexClone.needsUpdate = true;
    roadTexClone.repeat.set(16, 2);
    const crossRoadMaterial = new THREE.MeshStandardMaterial({
      map: roadTexClone,
      color: 0x505050,  // Dark gray for asphalt
      roughness: 0.9,
      metalness: 0.1
    });
    const crossRoad = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 8, 32, 4),
      crossRoadMaterial
    );
    crossRoad.rotation.x = -Math.PI / 2;
    crossRoad.position.set(0, 0.05, 20);
    crossRoad.receiveShadow = true;
    crossRoad.castShadow = false;
    this.scene.add(crossRoad);

    // Road lines - white/yellow stripes
    const lineMaterial = new THREE.MeshStandardMaterial({ 
      color: 0xffffff,  // White road markings
      emissive: 0xffffff,
      emissiveIntensity: 0.2,
      roughness: 0.8
    });
    for (let i = -40; i < 40; i += 8) {
      const line = new THREE.Mesh(
        new THREE.PlaneGeometry(0.4, 4),
        lineMaterial
      );
      line.rotation.x = -Math.PI / 2;
      line.position.set(0, 0.08, i);
      this.scene.add(line);
    }
  }

  createBuildings() {
    // Palace
    const palace = this.createPalace();
    palace.position.set(0, 0, -10);
    this.scene.add(palace);
    this.gameObjects.buildings.push({ name: 'palace', mesh: palace });

    // Tax Office
    const taxOffice = this.createBuilding(0xd32f2f, 8, 10, 8);
    taxOffice.position.set(-30, 0, 20);
    this.scene.add(taxOffice);
    this.gameObjects.buildings.push({ name: 'taxOffice', mesh: taxOffice });

    // Police Station
    const policeStation = this.createBuilding(0x1565c0, 8, 10, 8);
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

    // Main building - more detailed
    const mainBuilding = new THREE.Mesh(
      new THREE.BoxGeometry(20, 15, 15),
      new THREE.MeshStandardMaterial({
        color: 0xffd700,
        roughness: 0.25,
        metalness: 0.6,
        emissive: 0xaa8800,
        emissiveIntensity: 0.1
      })
    );
    mainBuilding.position.y = 7.5;
    mainBuilding.castShadow = true;
    mainBuilding.receiveShadow = true;
    group.add(mainBuilding);

    // Add windows to palace
    const windowMaterial = new THREE.MeshStandardMaterial({
      color: 0x4488ff,
      emissive: 0x2244aa,
      emissiveIntensity: 0.3,
      roughness: 0.1,
      metalness: 0.9
    });

    // Front windows
    for (let i = -6; i <= 6; i += 4) {
      for (let j = 5; j <= 12; j += 4) {
        const window = new THREE.Mesh(
          new THREE.BoxGeometry(1.5, 2, 0.2),
          windowMaterial
        );
        window.position.set(i, j, 7.6);
        group.add(window);
      }
    }

    // Side windows
    for (let i = -6; i <= 6; i += 4) {
      for (let j = 5; j <= 12; j += 4) {
        const window = new THREE.Mesh(
          new THREE.BoxGeometry(0.2, 2, 1.5),
          windowMaterial
        );
        window.position.set(10.1, j, i);
        group.add(window);
      }
    }

    // Dome - higher quality
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(6, 32, 24, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({
        color: 0xff6b6b,
        roughness: 0.15,
        metalness: 0.7,
        emissive: 0xaa2222,
        emissiveIntensity: 0.15
      })
    );
    dome.position.y = 15;
    dome.castShadow = true;
    group.add(dome);

    // Dome ornament
    const ornament = new THREE.Mesh(
      new THREE.SphereGeometry(1, 16, 16),
      new THREE.MeshStandardMaterial({
        color: 0xffd700,
        roughness: 0.1,
        metalness: 0.9,
        emissive: 0xffaa00,
        emissiveIntensity: 0.3
      })
    );
    ornament.position.y = 21;
    ornament.castShadow = true;
    group.add(ornament);

    // Flag pole - more detailed
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.2, 8, 16),
      new THREE.MeshStandardMaterial({ 
        color: 0x222222,
        roughness: 0.4,
        metalness: 0.8
      })
    );
    pole.position.y = 25;
    pole.castShadow = true;
    group.add(pole);

    // Flag - animated ready
    const flag = new THREE.Mesh(
      new THREE.PlaneGeometry(4, 2.5, 8, 4),
      new THREE.MeshStandardMaterial({ 
        color: 0xe94560,
        side: THREE.DoubleSide,
        roughness: 0.8
      })
    );
    flag.position.set(2, 29, 0);
    group.add(flag);

    // Walls with texture
    const wallGeometry = new THREE.BoxGeometry(30, 4, 0.8);
    const wallMaterial = new THREE.MeshStandardMaterial({ 
      map: this.textures.brick,
      color: 0xccaa88,
      roughness: 0.8,
      metalness: 0.1
    });
    
    const frontWall = new THREE.Mesh(wallGeometry, wallMaterial);
    frontWall.position.set(0, 2, 10);
    frontWall.castShadow = true;
    frontWall.receiveShadow = true;
    group.add(frontWall);

    // Gate in wall
    const gate = new THREE.Mesh(
      new THREE.BoxGeometry(5, 3.5, 0.3),
      new THREE.MeshStandardMaterial({ 
        color: 0x4a3520,
        roughness: 0.9,
        metalness: 0.2
      })
    );
    gate.position.set(0, 1.75, 10.3);
    group.add(gate);

    return group;
  }

  createBuilding(color, width, height, depth) {
    const group = new THREE.Group();

    // Main building with texture
    const building = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      new THREE.MeshStandardMaterial({ 
        map: this.textures.brick,
        color: color,
        roughness: 0.75,
        metalness: 0.15
      })
    );
    building.position.y = height / 2;
    building.castShadow = true;
    building.receiveShadow = true;
    group.add(building);

    // Add windows
    const windowMaterial = new THREE.MeshStandardMaterial({
      color: 0x88ccff,
      emissive: 0x4488aa,
      emissiveIntensity: 0.2,
      roughness: 0.1,
      metalness: 0.8
    });

    // Front windows
    const windowCount = Math.floor(width / 2);
    for (let i = 0; i < windowCount - 1; i++) {
      for (let j = 0; j < 2; j++) {
        const window = new THREE.Mesh(
          new THREE.BoxGeometry(0.8, 1.2, 0.1),
          windowMaterial
        );
        const xPos = -width/2 + 1.5 + i * 2;
        const yPos = height / 2 - 2 + j * 3;
        window.position.set(xPos, yPos, depth/2 + 0.05);
        group.add(window);
      }
    }

    // Door
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 2.5, 0.1),
      new THREE.MeshStandardMaterial({ 
        color: 0x3a2817,
        roughness: 0.8
      })
    );
    door.position.set(0, 1.25, depth/2 + 0.05);
    group.add(door);

    // Roof - higher quality
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(width * 0.7, 3, 16),
      new THREE.MeshStandardMaterial({ 
        color: 0x424242,
        roughness: 0.8,
        metalness: 0.3
      })
    );
    roof.position.y = height + 1.5;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    group.add(roof);

    return group;
  }

  createSquare() {
    const group = new THREE.Group();

    // Square platform - concrete/stone look without brick texture
    const platform = new THREE.Mesh(
      new THREE.BoxGeometry(25, 0.5, 25, 10, 1, 10),
      new THREE.MeshStandardMaterial({ 
        color: 0xbdbdbd,
        roughness: 0.85,
        metalness: 0.15
      })
    );
    platform.position.y = 0.25;
    platform.castShadow = true;
    platform.receiveShadow = true;
    group.add(platform);

    // Fountain - more detailed
    const fountainBase = new THREE.Mesh(
      new THREE.CylinderGeometry(3, 3.5, 1, 24),
      new THREE.MeshStandardMaterial({ 
        color: 0x999999,
        roughness: 0.7,
        metalness: 0.3
      })
    );
    fountainBase.position.y = 1;
    fountainBase.castShadow = true;
    fountainBase.receiveShadow = true;
    group.add(fountainBase);

    const fountain = new THREE.Mesh(
      new THREE.CylinderGeometry(2, 2.5, 3, 24),
      new THREE.MeshStandardMaterial({ 
        color: 0x90caf9,
        roughness: 0.2,
        metalness: 0.6,
        emissive: 0x4488cc,
        emissiveIntensity: 0.2
      })
    );
    fountain.position.y = 3;
    fountain.castShadow = true;
    group.add(fountain);

    // Fountain top
    const fountainTop = new THREE.Mesh(
      new THREE.SphereGeometry(0.8, 16, 16),
      new THREE.MeshStandardMaterial({ 
        color: 0x90caf9,
        roughness: 0.1,
        metalness: 0.8
      })
    );
    fountainTop.position.y = 4.8;
    fountainTop.castShadow = true;
    group.add(fountainTop);

    return group;
  }

  createNPCs() {
    const npcColors = { citizen: 0x4caf50 };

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

    // Body - more detailed
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.4, 0.4, 1.5, 16),
      new THREE.MeshStandardMaterial({ 
        color: color,
        roughness: 0.8,
        metalness: 0.1
      })
    );
    body.position.y = 1.5;
    body.castShadow = true;
    group.add(body);

    // Head - smoother
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.4, 20, 20),
      new THREE.MeshStandardMaterial({ 
        color: 0xffdbac,
        roughness: 0.9,
        metalness: 0.1
      })
    );
    head.position.y = 2.6;
    head.castShadow = true;
    group.add(head);

    // Simple arms
    const armMaterial = new THREE.MeshStandardMaterial({ 
      color: color,
      roughness: 0.8
    });
    
    const leftArm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.15, 1.2, 8),
      armMaterial
    );
    leftArm.position.set(-0.5, 1.5, 0);
    leftArm.rotation.z = Math.PI / 8;
    leftArm.castShadow = true;
    group.add(leftArm);

    const rightArm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.15, 1.2, 8),
      armMaterial
    );
    rightArm.position.set(0.5, 1.5, 0);
    rightArm.rotation.z = -Math.PI / 8;
    rightArm.castShadow = true;
    group.add(rightArm);

    return group;
  }

  createDecorations() {
    for (let i = 0; i < 30; i++) {
      const tree = this.createTree();
      const x = (Math.random() - 0.5) * 60;
      const z = (Math.random() - 0.5) * 60;
      
      if (Math.abs(x) < 10 || (Math.abs(z - 20) < 10 && Math.abs(x) < 40)) {
        continue;
      }
      
      tree.position.set(x, 0, z);
      this.scene.add(tree);
    }
  }

  createTree() {
    const group = new THREE.Group();

    // Trunk - more detailed
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.4, 3, 16),
      new THREE.MeshStandardMaterial({ 
        color: 0x5d4037,
        roughness: 0.95,
        metalness: 0.0
      })
    );
    trunk.position.y = 1.5;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    group.add(trunk);

    // Foliage - smoother and layered
    const foliageMaterial = new THREE.MeshStandardMaterial({ 
      color: 0x2e7d32,
      roughness: 0.9,
      metalness: 0.0
    });

    const foliage1 = new THREE.Mesh(
      new THREE.SphereGeometry(2, 16, 16),
      foliageMaterial
    );
    foliage1.position.y = 4;
    foliage1.castShadow = true;
    group.add(foliage1);

    const foliage2 = new THREE.Mesh(
      new THREE.SphereGeometry(1.5, 16, 16),
      foliageMaterial.clone()
    );
    foliage2.position.y = 5.2;
    foliage2.castShadow = true;
    group.add(foliage2);

    const foliage3 = new THREE.Mesh(
      new THREE.SphereGeometry(1, 12, 12),
      foliageMaterial.clone()
    );
    foliage3.position.y = 6;
    foliage3.castShadow = true;
    group.add(foliage3);

    return group;
  }

  start() {
    this.animate();
    this.startGameLoop();
  }

  startGameLoop() {
    // Poll game state every 2 seconds
    this.updateInterval = setInterval(async () => {
      try {
        const state = await gameApi.gameTick();
        this.emit('stateUpdate', state);
      } catch (error) {
        console.error('Error in game loop:', error);
      }
    }, 2000);
  }

  animate() {
    this.animationId = requestAnimationFrame(() => this.animate());

    const delta = this.clock.getDelta();

    if (this.controls) {
      this.controls.update();
    }

    this.updateNPCs(delta);
    this.mixers.forEach(mixer => mixer.update(delta));

    // Use composer for post-processing effects
    if (this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  updateNPCs(delta) {
    this.gameObjects.npcs.forEach(npc => {
      npc.mesh.position.add(npc.velocity);
      
      if (Math.abs(npc.mesh.position.x) > 35) {
        npc.velocity.x *= -1;
      }
      if (Math.abs(npc.mesh.position.z) > 35) {
        npc.velocity.z *= -1;
      }
      
      if (Math.random() < 0.01) {
        npc.velocity.x = (Math.random() - 0.5) * 0.1;
        npc.velocity.z = (Math.random() - 0.5) * 0.1;
      }
      
      if (npc.velocity.length() > 0.01) {
        const angle = Math.atan2(npc.velocity.x, npc.velocity.z);
        npc.mesh.rotation.y = angle;
      }
    });
  }

  async updateTaxRate(rate) {
    try {
      await gameApi.updateState('tax_rate', rate);
    } catch (error) {
      console.error('Error updating tax rate:', error);
    }
  }

  async updatePoliceBudget(budget) {
    try {
      await gameApi.updateState('police_budget', budget);
    } catch (error) {
      console.error('Error updating police budget:', error);
    }
  }

  async updatePropagandaBudget(budget) {
    try {
      await gameApi.updateState('propaganda_budget', budget);
    } catch (error) {
      console.error('Error updating propaganda budget:', error);
    }
  }

  onWindowResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    if (this.composer) {
      this.composer.setSize(window.innerWidth, window.innerHeight);
    }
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
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
    }
    if (this.controls) {
      this.controls.dispose();
    }
    if (this.renderer) {
      this.renderer.dispose();
    }
    window.removeEventListener('resize', () => this.onWindowResize());
  }
}

export default GameEngineV2;
