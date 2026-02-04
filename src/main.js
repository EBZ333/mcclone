import * as THREE from 'three';

// ============================================
// MCCLONE - Basic Minecraft Clone
// ============================================

// --- CONFIGURATION ---
const CONFIG = {
    chunkSize: 16,
    renderDistance: 3,
    blockSize: 1,
    gravity: 0.02,
    playerHeight: 1.8,
    playerSpeed: 0.15,
    jumpForce: 0.35,
};

// --- SCENE SETUP ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87CEEB); // Sky blue
scene.fog = new THREE.Fog(0x87CEEB, 30, 120);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

// --- LIGHTING ---
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
directionalLight.position.set(50, 100, 50);
directionalLight.castShadow = true;
directionalLight.shadow.mapSize.width = 2048;
directionalLight.shadow.mapSize.height = 2048;
scene.add(directionalLight);

// --- BLOCK MATERIALS ---
const greenTop = new THREE.MeshStandardMaterial({ color: 0x7cfc00, roughness: 0.8 });
const greenSide = new THREE.MeshStandardMaterial({ color: 0x5cb800, roughness: 0.8 });
const brown = new THREE.MeshStandardMaterial({ color: 0x8B4513, roughness: 0.9 });
const stoneMat = new THREE.MeshStandardMaterial({ color: 0x808080, roughness: 0.7 });
const woodMat = new THREE.MeshStandardMaterial({ color: 0x654321, roughness: 0.8 });
const leavesMat = new THREE.MeshStandardMaterial({ color: 0x228B22, roughness: 0.9 });

// Grass: green top, green sides, brown bottom
const grassMaterials = [greenSide, greenSide, greenTop, brown, greenSide, greenSide];

const blockMaterials = {
    grass: grassMaterials,
    dirt: brown,
    stone: stoneMat,
    wood: woodMat,
    leaves: leavesMat,
};

const boxGeometry = new THREE.BoxGeometry(CONFIG.blockSize, CONFIG.blockSize, CONFIG.blockSize);

// --- WORLD ---
const blocks = new Map(); // Map of "x,y,z" -> mesh

function createBlock(x, y, z, type) {
    const material = blockMaterials[type] || stoneMat;
    const mesh = new THREE.Mesh(boxGeometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    blocks.set(`${x},${y},${z}`, mesh);
    return mesh;
}

function getBlock(x, y, z) {
    return blocks.get(`${x},${y},${z}`);
}

function removeBlock(x, y, z) {
    const key = `${x},${y},${z}`;
    const mesh = blocks.get(key);
    if (mesh) {
        scene.remove(mesh);
        mesh.geometry.dispose();
        blocks.delete(key);
        return true;
    }
    return false;
}

// --- TERRAIN GENERATION ---
function generateTerrain() {
    // Generate a larger world (3 chunks in each direction)
    const chunkCount = 3;
    const size = CONFIG.chunkSize * chunkCount;
    
    for (let x = -size; x < size; x++) {
        for (let z = -size; z < size; z++) {
            // Simple heightmap using sine waves
            const height = Math.floor(
                Math.sin(x * 0.05) * 4 + 
                Math.cos(z * 0.05) * 4 + 
                Math.sin((x + z) * 0.03) * 3
            );
            
            // Grass on top
            createBlock(x, height, z, 'grass');
            
            // Dirt below
            for (let y = height - 1; y > height - 4; y--) {
                createBlock(x, y, z, 'dirt');
            }
            
            // Stone below dirt
            for (let y = height - 4; y > height - 10; y--) {
                createBlock(x, y, z, 'stone');
            }
            
            // Occasional tree (less frequent for larger world)
            if (Math.random() < 0.005 && x > -size + 5 && x < size - 5 && z > -size + 5 && z < size - 5) {
                generateTree(x, height + 1, z);
            }
        }
    }
    
    console.log(`Generated terrain: ${size * 2}x${size * 2} blocks`);
}

function generateTree(x, y, z) {
    // Trunk
    for (let i = 0; i < 4; i++) {
        createBlock(x, y + i, z, 'wood');
    }
    
    // Leaves
    for (let lx = x - 2; lx <= x + 2; lx++) {
        for (let lz = z - 2; lz <= z + 2; lz++) {
            for (let ly = y + 3; ly <= y + 5; ly++) {
                if (Math.abs(lx - x) + Math.abs(lz - z) + Math.abs(ly - (y + 4)) < 4) {
                    if (!getBlock(lx, ly, lz)) {
                        createBlock(lx, ly, lz, 'leaves');
                    }
                }
            }
        }
    }
}

// --- PLAYER CONTROLS ---
const player = {
    position: new THREE.Vector3(0, 10, 0),
    velocity: new THREE.Vector3(0, 0, 0),
    onGround: false,
    pitch: 0,
    yaw: 0,
};

const keys = {
    w: false,
    a: false,
    s: false,
    d: false,
    space: false,
    shift: false,
};

// Pointer lock for first-person controls
const canvas = renderer.domElement;

canvas.addEventListener('click', () => {
    canvas.requestPointerLock();
});

document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement === canvas) {
        console.log('Pointer locked');
    } else {
        console.log('Pointer unlocked');
    }
});

document.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement === canvas) {
        player.yaw -= e.movementX * 0.002;
        player.pitch -= e.movementY * 0.002;
        player.pitch = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, player.pitch));
    }
});

window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    if (keys.hasOwnProperty(key)) {
        keys[key] = true;
    }
    if (e.code === 'Space') {
        keys.space = true;
    }
    if (e.code === 'ShiftLeft') {
        keys.shift = true;
    }
});

window.addEventListener('keyup', (e) => {
    const key = e.key.toLowerCase();
    if (keys.hasOwnProperty(key)) {
        keys[key] = false;
    }
    if (e.code === 'Space') {
        keys.space = false;
    }
    if (e.code === 'ShiftLeft') {
        keys.shift = false;
    }
});

// Mouse click for placing/removing blocks
document.addEventListener('mousedown', (e) => {
    if (document.pointerLockElement !== canvas) return;
    
    // Raycast from camera
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
    
    const intersects = raycaster.intersectObjects(Array.from(blocks.values()));
    
    if (intersects.length > 0) {
        const intersect = intersects[0];
        const pos = intersect.object.position;
        
        if (e.button === 0) {
            // Left click - remove block
            removeBlock(pos.x, pos.y, pos.z);
        } else if (e.button === 2) {
            // Right click - place block
            const normal = intersect.face.normal;
            const newX = pos.x + normal.x;
            const newY = pos.y + normal.y;
            const newZ = pos.z + normal.z;
            
            // Don't place block inside player
            const playerBlockX = Math.floor(player.position.x);
            const playerBlockY = Math.floor(player.position.y);
            const playerBlockZ = Math.floor(player.position.z);
            
            if (newX !== playerBlockX || newY !== playerBlockY || newZ !== playerBlockZ) {
                createBlock(newX, newY, newZ, 'grass');
            }
        }
    }
});

// Prevent context menu on right click
document.addEventListener('contextmenu', (e) => e.preventDefault());

// --- PHYSICS ---
function updatePhysics() {
    // Gravity
    player.velocity.y -= CONFIG.gravity;
    
    // Movement
    const speed = keys.shift ? CONFIG.playerSpeed * 1.5 : CONFIG.playerSpeed;
    const forward = new THREE.Vector3(Math.sin(player.yaw), 0, Math.cos(player.yaw));
    const right = new THREE.Vector3(Math.sin(player.yaw + Math.PI / 2), 0, Math.cos(player.yaw + Math.PI / 2));
    
    const moveDir = new THREE.Vector3(0, 0, 0);
    
    if (keys.w) moveDir.sub(forward);
    if (keys.s) moveDir.add(forward);
    if (keys.a) moveDir.sub(right);
    if (keys.d) moveDir.add(right);
    
    moveDir.normalize().multiplyScalar(speed);
    
    // Simple collision detection
    const newX = player.position.x + moveDir.x;
    const newZ = player.position.z + moveDir.z;
    
    if (!getBlock(Math.floor(newX), Math.floor(player.position.y), Math.floor(player.position.z))) {
        player.position.x = newX;
    }
    if (!getBlock(Math.floor(player.position.x), Math.floor(player.position.y), Math.floor(newZ))) {
        player.position.z = newZ;
    }
    
    // Apply vertical velocity
    player.position.y += player.velocity.y;
    
    // Ground collision
    const playerFeetY = player.position.y - CONFIG.playerHeight;
    const groundY = Math.floor(playerFeetY);
    const blockBelow = getBlock(Math.floor(player.position.x), groundY, Math.floor(player.position.z));
    
    if (blockBelow && playerFeetY <= groundY + 1) {
        player.position.y = groundY + 1 + CONFIG.playerHeight;
        player.velocity.y = 0;
        player.onGround = true;
    } else {
        player.onGround = false;
    }
    
    // Jump
    if (keys.space && player.onGround) {
        player.velocity.y = CONFIG.jumpForce;
        player.onGround = false;
    }
    
    // Update camera
    camera.position.copy(player.position);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = player.yaw;
    camera.rotation.x = player.pitch;
}

// --- MAIN LOOP ---
function animate() {
    requestAnimationFrame(animate);
    updatePhysics();
    renderer.render(scene, camera);
}

// --- INIT ---
function init() {
    generateTerrain();
    
    // Set player to spawn position (highest point at 0,0)
    for (let y = 20; y > -10; y--) {
        if (getBlock(0, y, 0)) {
            player.position.set(0, y + 1 + CONFIG.playerHeight, 0);
            break;
        }
    }
    
    console.log('MCClone initialized!');
    console.log('WASD: Move');
    console.log('Mouse: Look');
    console.log('Space: Jump');
    console.log('Shift: Sprint');
    console.log('Left Click: Break block');
    console.log('Right Click: Place block');
    console.log('Click to lock pointer');
    
    animate();
}

// --- RESIZE HANDLER ---
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// Start
init();
