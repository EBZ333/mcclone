import * as THREE from 'three';

// ============================================
// MCCLONE - Optimized Minecraft Clone
// ============================================

// --- CONFIGURATION ---
const CONFIG = {
    chunkSize: 16,
    renderDistance: 4,
    blockSize: 1,
    gravity: 0.02,
    playerHeight: 1.8,
    playerSpeed: 0.15,
    jumpForce: 0.35,
};

// --- SCENE SETUP ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87CEEB);
scene.fog = new THREE.Fog(0x87CEEB, 40, 120);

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

// --- MATERIALS ---
const greenTop = new THREE.MeshStandardMaterial({ color: 0x7cfc00, roughness: 0.8 });
const greenSide = new THREE.MeshStandardMaterial({ color: 0x5cb800, roughness: 0.8 });
const brown = new THREE.MeshStandardMaterial({ color: 0x8B4513, roughness: 0.9 });
const stoneMat = new THREE.MeshStandardMaterial({ color: 0x808080, roughness: 0.7 });
const woodMat = new THREE.MeshStandardMaterial({ color: 0x654321, roughness: 0.8 });
const leavesMat = new THREE.MeshStandardMaterial({ color: 0x228B22, roughness: 0.9 });

const blockMaterials = {
    1: greenTop,      // grass top
    2: greenSide,     // grass side
    3: brown,         // dirt
    4: stoneMat,      // stone
    5: woodMat,       // wood
    6: leavesMat,     // leaves
};

// Block type definitions [top, bottom, side]
const blockTypes = {
    grass: { id: 1, faces: [1, 3, 2] },  // green top, brown bottom, green side
    dirt: { id: 2, faces: [3, 3, 3] },   // all brown
    stone: { id: 3, faces: [4, 4, 4] },  // all stone
    wood: { id: 4, faces: [5, 5, 5] },   // all wood
    leaves: { id: 5, faces: [6, 6, 6] }, // all leaves
};

// --- WORLD DATA ---
// Store blocks as a Map: "x,y,z" -> blockTypeId
const worldBlocks = new Map();
const chunks = new Map(); // "cx,cz" -> mesh

function setBlock(x, y, z, type) {
    worldBlocks.set(`${x},${y},${z}`, type);
}

function getBlock(x, y, z) {
    return worldBlocks.get(`${x},${y},${z}`) || 0;
}

function removeBlockData(x, y, z) {
    worldBlocks.delete(`${x},${y},${z}`);
}

// --- TERRAIN GENERATION ---
function getTerrainHeight(x, z) {
    return Math.floor(
        Math.sin(x * 0.05) * 4 + 
        Math.cos(z * 0.05) * 4 + 
        Math.sin((x + z) * 0.03) * 3
    );
}

function generateWorldData() {
    const chunkRadius = CONFIG.renderDistance;
    
    for (let cx = -chunkRadius; cx < chunkRadius; cx++) {
        for (let cz = -chunkRadius; cz < chunkRadius; cz++) {
            generateChunkData(cx, cz);
        }
    }
    
    console.log(`Generated world: ${chunkRadius * 2}x${chunkRadius * 2} chunks`);
}

function generateChunkData(cx, cz) {
    const baseX = cx * CONFIG.chunkSize;
    const baseZ = cz * CONFIG.chunkSize;
    
    for (let x = 0; x < CONFIG.chunkSize; x++) {
        for (let z = 0; z < CONFIG.chunkSize; z++) {
            const worldX = baseX + x;
            const worldZ = baseZ + z;
            const height = getTerrainHeight(worldX, worldZ);
            
            // Grass top
            setBlock(worldX, height, worldZ, 1);
            
            // Dirt below
            for (let y = height - 1; y > height - 4; y--) {
                setBlock(worldX, y, worldZ, 2);
            }
            
            // Stone below
            for (let y = height - 4; y > height - 10; y--) {
                setBlock(worldX, y, worldZ, 3);
            }
            
            // Tree
            if (Math.random() < 0.02) {
                generateTreeData(worldX, height + 1, worldZ);
            }
        }
    }
}

function generateTreeData(x, y, z) {
    // Trunk
    for (let i = 0; i < 4; i++) {
        setBlock(x, y + i, z, 4);
    }
    
    // Leaves
    for (let lx = x - 2; lx <= x + 2; lx++) {
        for (let lz = z - 2; lz <= z + 2; lz++) {
            for (let ly = y + 2; ly <= y + 4; ly++) {
                if (Math.abs(lx - x) + Math.abs(lz - z) + Math.abs(ly - (y + 3)) < 4) {
                    if (!getBlock(lx, ly, lz)) {
                        setBlock(lx, ly, lz, 5);
                    }
                }
            }
        }
    }
}

// --- MESH GENERATION ---
const facePositions = [
    { dir: [1, 0, 0], corners: [[1, 0, 0], [1, 1, 0], [1, 0, 1], [1, 1, 1]] },   // right
    { dir: [-1, 0, 0], corners: [[0, 0, 1], [0, 1, 1], [0, 0, 0], [0, 1, 0]] },  // left
    { dir: [0, 1, 0], corners: [[0, 1, 1], [1, 1, 1], [0, 1, 0], [1, 1, 0]] },   // top
    { dir: [0, -1, 0], corners: [[0, 0, 0], [1, 0, 0], [0, 0, 1], [1, 0, 1]] },  // bottom
    { dir: [0, 0, 1], corners: [[0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]] },   // front
    { dir: [0, 0, -1], corners: [[1, 0, 0], [0, 0, 0], [1, 1, 0], [0, 1, 0]] },  // back
];

function generateChunkMesh(cx, cz) {
    const baseX = cx * CONFIG.chunkSize;
    const baseZ = cz * CONFIG.chunkSize;
    
    // Group vertices by material
    const verticesByMat = {};
    const indicesByMat = {};
    
    for (let x = 0; x < CONFIG.chunkSize; x++) {
        for (let z = 0; z < CONFIG.chunkSize; z++) {
            for (let y = -20; y < 30; y++) {
                const worldX = baseX + x;
                const worldZ = baseZ + z;
                const blockType = getBlock(worldX, y, worldZ);
                
                if (blockType === 0) continue;
                
                // Check each face
                for (let i = 0; i < 6; i++) {
                    const face = facePositions[i];
                    const nx = worldX + face.dir[0];
                    const ny = y + face.dir[1];
                    const nz = worldZ + face.dir[2];
                    
                    // Only render face if neighbor is empty
                    if (getBlock(nx, ny, nz) !== 0) continue;
                    
                    // Get material for this face
                    const blockInfo = Object.values(blockTypes).find(b => b.id === blockType);
                    let matId;
                    if (i === 2) matId = blockInfo.faces[0]; // top
                    else if (i === 3) matId = blockInfo.faces[1]; // bottom
                    else matId = blockInfo.faces[2]; // side
                    
                    if (!verticesByMat[matId]) {
                        verticesByMat[matId] = [];
                        indicesByMat[matId] = [];
                    }
                    
                    const verts = verticesByMat[matId];
                    const idx = indicesByMat[matId];
                    const baseIdx = verts.length / 3;
                    
                    // Add vertices
                    for (let j = 0; j < 4; j++) {
                        verts.push(worldX + face.corners[j][0]);
                        verts.push(y + face.corners[j][1]);
                        verts.push(worldZ + face.corners[j][2]);
                    }
                    
                    // Add indices (two triangles)
                    idx.push(baseIdx, baseIdx + 1, baseIdx + 2);
                    idx.push(baseIdx + 2, baseIdx + 1, baseIdx + 3);
                }
            }
        }
    }
    
    // Create mesh group
    const group = new THREE.Group();
    
    for (const [matId, vertices] of Object.entries(verticesByMat)) {
        if (vertices.length === 0) continue;
        
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
        geometry.setIndex(indicesByMat[matId]);
        geometry.computeVertexNormals();
        
        const material = blockMaterials[matId];
        const mesh = new THREE.Mesh(geometry, material);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);
    }
    
    return group;
}

function updateChunks(playerChunkX, playerChunkZ) {
    const radius = CONFIG.renderDistance;
    const neededChunks = new Set();
    
    for (let cx = playerChunkX - radius; cx < playerChunkX + radius; cx++) {
        for (let cz = playerChunkZ - radius; cz < playerChunkZ + radius; cz++) {
            neededChunks.add(`${cx},${cz}`);
            
            if (!chunks.has(`${cx},${cz}`)) {
                const mesh = generateChunkMesh(cx, cz);
                scene.add(mesh);
                chunks.set(`${cx},${cz}`, mesh);
            }
        }
    }
    
    // Remove far chunks
    for (const [key, mesh] of chunks) {
        if (!neededChunks.has(key)) {
            scene.remove(mesh);
            mesh.traverse(child => {
                if (child.geometry) child.geometry.dispose();
            });
            chunks.delete(key);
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

const keys = { w: false, a: false, s: false, d: false, space: false, shift: false };
const canvas = renderer.domElement;

canvas.addEventListener('click', () => canvas.requestPointerLock());

document.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement === canvas) {
        player.yaw -= e.movementX * 0.002;
        player.pitch -= e.movementY * 0.002;
        player.pitch = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, player.pitch));
    }
});

window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    if (keys.hasOwnProperty(key)) keys[key] = true;
    if (e.code === 'Space') keys.space = true;
    if (e.code === 'ShiftLeft') keys.shift = true;
});

window.addEventListener('keyup', (e) => {
    const key = e.key.toLowerCase();
    if (keys.hasOwnProperty(key)) keys[key] = false;
    if (e.code === 'Space') keys.space = false;
    if (e.code === 'ShiftLeft') keys.shift = false;
});

// Block interaction
document.addEventListener('mousedown', (e) => {
    if (document.pointerLockElement !== canvas) return;
    
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
    
    // Check intersection with world blocks
    const playerPos = player.position.clone();
    const direction = new THREE.Vector3();
    camera.getWorldDirection(direction);
    
    // Simple block raycast
    for (let dist = 0; dist < 6; dist += 0.1) {
        const checkPos = playerPos.clone().add(direction.clone().multiplyScalar(dist));
        const bx = Math.floor(checkPos.x);
        const by = Math.floor(checkPos.y);
        const bz = Math.floor(checkPos.z);
        
        if (getBlock(bx, by, bz) !== 0) {
            if (e.button === 0) {
                // Remove block
                removeBlockData(bx, by, bz);
                refreshChunkAt(bx, bz);
            } else if (e.button === 2) {
                // Place block
                const placePos = checkPos.clone().sub(direction.clone().multiplyScalar(0.1));
                const px = Math.floor(placePos.x);
                const py = Math.floor(placePos.y);
                const pz = Math.floor(placePos.z);
                
                // Don't place inside player
                const playerBlockX = Math.floor(player.position.x);
                const playerBlockY = Math.floor(player.position.y - CONFIG.playerHeight);
                const playerBlockZ = Math.floor(player.position.z);
                
                if (px !== playerBlockX || py !== playerBlockY || pz !== playerBlockZ) {
                    setBlock(px, py, pz, 1); // grass
                    refreshChunkAt(px, pz);
                }
            }
            break;
        }
    }
});

document.addEventListener('contextmenu', (e) => e.preventDefault());

function refreshChunkAt(x, z) {
    const cx = Math.floor(x / CONFIG.chunkSize);
    const cz = Math.floor(z / CONFIG.chunkSize);
    
    const key = `${cx},${cz}`;
    if (chunks.has(key)) {
        const mesh = chunks.get(key);
        scene.remove(mesh);
        mesh.traverse(child => {
            if (child.geometry) child.geometry.dispose();
        });
        
        const newMesh = generateChunkMesh(cx, cz);
        scene.add(newMesh);
        chunks.set(key, newMesh);
    }
}

// --- PHYSICS ---
function updatePhysics() {
    player.velocity.y -= CONFIG.gravity;
    
    const speed = keys.shift ? CONFIG.playerSpeed * 1.5 : CONFIG.playerSpeed;
    const forward = new THREE.Vector3(Math.sin(player.yaw), 0, Math.cos(player.yaw));
    const right = new THREE.Vector3(Math.sin(player.yaw + Math.PI / 2), 0, Math.cos(player.yaw + Math.PI / 2));
    
    const moveDir = new THREE.Vector3(0, 0, 0);
    if (keys.w) moveDir.sub(forward);
    if (keys.s) moveDir.add(forward);
    if (keys.a) moveDir.sub(right);
    if (keys.d) moveDir.add(right);
    
    moveDir.normalize().multiplyScalar(speed);
    
    // Simple collision
    const newX = player.position.x + moveDir.x;
    const newZ = player.position.z + moveDir.z;
    
    if (getBlock(Math.floor(newX), Math.floor(player.position.y - CONFIG.playerHeight), Math.floor(player.position.z)) === 0) {
        player.position.x = newX;
    }
    if (getBlock(Math.floor(player.position.x), Math.floor(player.position.y - CONFIG.playerHeight), Math.floor(newZ)) === 0) {
        player.position.z = newZ;
    }
    
    player.position.y += player.velocity.y;
    
    // Ground check
    const feetY = player.position.y - CONFIG.playerHeight;
    const groundBlock = getBlock(Math.floor(player.position.x), Math.floor(feetY), Math.floor(player.position.z));
    
    if (groundBlock !== 0 && feetY <= Math.floor(feetY) + 1) {
        player.position.y = Math.floor(feetY) + 1 + CONFIG.playerHeight;
        player.velocity.y = 0;
        player.onGround = true;
    } else {
        player.onGround = false;
    }
    
    if (keys.space && player.onGround) {
        player.velocity.y = CONFIG.jumpForce;
        player.onGround = false;
    }
    
    // Update camera
    camera.position.copy(player.position);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = player.yaw;
    camera.rotation.x = player.pitch;
    
    // Update chunks based on player position
    const chunkX = Math.floor(player.position.x / CONFIG.chunkSize);
    const chunkZ = Math.floor(player.position.z / CONFIG.chunkSize);
    updateChunks(chunkX, chunkZ);
}

// --- MAIN ---
function animate() {
    requestAnimationFrame(animate);
    updatePhysics();
    renderer.render(scene, camera);
}

function init() {
    generateWorldData();
    
    // Find spawn height
    const spawnHeight = getTerrainHeight(0, 0);
    player.position.set(0, spawnHeight + 1 + CONFIG.playerHeight, 0);
    
    console.log('MCClone initialized!');
    console.log('WASD: Move | Mouse: Look | Space: Jump | Shift: Sprint');
    console.log('Left Click: Break | Right Click: Place');
    
    animate();
}

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

init();
