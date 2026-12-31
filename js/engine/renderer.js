
import * as THREE from
"https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { createTerrainChunk } from "./terrain-chunks.js";
import { createAssetManager } from "./asset-manager.js";
import { createAssetLibrary } from "./asset-library.js";

/* =========================================
   CITY RUSH - MUNDO Y CONSTRUCCIÓN
========================================= */

let scene, camera, renderer, canvas;
let assetManager = null;
let assetLibrary = null;
let terrain, fire, fireLight;
let worldInitialized = false;

let cameraYaw = Math.PI / 4;
let cameraElevation = Math.PI / 4.2;
let cameraZoom = 1;
let cameraTarget = new THREE.Vector3(0, 0, 0);

let dragging = false;
let pointerStart = null;
let lastPointer = { x: 0, y: 0 };
let activeTool = "select";
let selectedObject = null;
let selectedMarker = null;
let placementMarker = null;
// MODOS DE JUEGO
let activeGameMode = "civilization";
let controlledVillager = null;
let strategyCameraState = null;

const movementKeys = {
    w: false,
    a: false,
    s: false,
    d: false
};
let buildRotation = 0;

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

const CELL_SIZE = 2;
let WORLD_LIMIT = 66;
let WORLD_SIZE = 132;

const objects = [];
const treeMeshes = [];
const windVegetation = [];
const windMeshes = [];
const windDummy = new THREE.Object3D();
const waterObjects = [];
const villagers = [];
let lastAnimationTime = 0;
const wildAnimals = [];
const wildlifeGroups = [];
const foodPatches = [];
// SISTEMA DE RECOLECCIÓN DEL MODO HABITANTE
let residentTask = null;
let residentTaskTimer = 0;

const materials = {
    grass: new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 1
    }),
    trunk: new THREE.MeshStandardMaterial({ color: 0x765034 }),
    leaves: new THREE.MeshStandardMaterial({ color: 0x39734b }),
    rock: new THREE.MeshStandardMaterial({ color: 0x77796f }),
    wood: new THREE.MeshStandardMaterial({ color: 0x765034 }),
    hut: new THREE.MeshStandardMaterial({ color: 0x9a7848 }),
    roof: new THREE.MeshStandardMaterial({ color: 0x80613b }),
    water: new THREE.MeshStandardMaterial({
        color: 0x3c9fbd,
        roughness: 0.25,
        metalness: 0.05,
        transparent: true,
        opacity: 0.88
    })
};
const naturalMaterials = {

    grassDark: new THREE.MeshStandardMaterial({
        color: 0x426b35,
        roughness: 1
    }),

    grassLight: new THREE.MeshStandardMaterial({
        color: 0x83a94e,
        roughness: 1
    }),

    shrub: new THREE.MeshStandardMaterial({
        color: 0x315d32,
        roughness: 1
    }),

    shrubLight: new THREE.MeshStandardMaterial({
        color: 0x527b3d,
        roughness: 1
    }),

    flowerYellow: new THREE.MeshStandardMaterial({
        color: 0xe9c64b,
        roughness: 0.9
    }),

    flowerWhite: new THREE.MeshStandardMaterial({
        color: 0xe9e5d1,
        roughness: 0.9
    }),

    flowerPurple: new THREE.MeshStandardMaterial({
        color: 0x9272b8,
        roughness: 0.9
    }),

    stem: new THREE.MeshStandardMaterial({
        color: 0x416c35,
        roughness: 1
    })
};

const BUILDINGS = {
    shelter: {
        name: "Refugio paleolítico",
        wood: 8,
        stone: 0,
        food: 0,
        fiber: 4
    },
    storage: {
        name: "Almacén de recursos",
        wood: 10,
        stone: 2,
        food: 0,
        fiber: 3
    },
    campfire: {
        name: "Hoguera comunitaria",
        wood: 5,
        stone: 4,
        food: 0,
        fiber: 0
    },
    gathering: {
        name: "Zona de trabajo",
        wood: 6,
        stone: 2,
        food: 0,
        fiber: 2
    }
};

/* =========================================
   TERRENO
========================================= */


function terrainHeight(x, z) {

    const distance = Math.sqrt(
        x * x + z * z
    );

    // Ruido natural de distintas escalas.
    const broadNoise =
        Math.sin(x * 0.035) *
        Math.cos(z * 0.041) * 1.6;

    const mediumNoise =
        Math.sin((x + z) * 0.085) * 0.65 +
        Math.cos((x - z) * 0.072) * 0.55;

    const fineNoise =
        Math.sin(x * 0.21 + z * 0.13) *
        Math.cos(z * 0.19 - x * 0.08) * 0.22;

    // Colinas y ondulaciones.
    const hills =
        Math.sin(x * 0.075) *
        Math.cos(z * 0.08) * 1.2 +
        Math.sin((x + z) * 0.045) * 1.5 +
        Math.cos((x - z) * 0.06) * 0.8 +
        broadNoise +
        mediumNoise +
        fineNoise;

    // Grandes cadenas montañosas.
    const mountainRanges = [

        {
            x: -48,
            z: 42,
            radius: 25,
            height: 13,
            direction: 0.8
        },

        {
            x: 48,
            z: 48,
            radius: 27,
            height: 16,
            direction: 1.4
        },

        {
            x: -55,
            z: -48,
            radius: 22,
            height: 12,
            direction: 0.5
        },

        {
            x: 55,
            z: -45,
            radius: 24,
            height: 14,
            direction: 1.1
        }

    ];

    let mountains = 0;

    mountainRanges.forEach(mountain => {

        const dx = x - mountain.x;
        const dz = z - mountain.z;

        const distanceToMountain = Math.sqrt(
            dx * dx + dz * dz
        );

        const influence = Math.exp(
            -(distanceToMountain * distanceToMountain) /
            (mountain.radius * mountain.radius)
        );

        // Crestas irregulares.
        const ridgeNoise = Math.abs(
            Math.sin(
                x * 0.11 +
                z * 0.07 +
                mountain.direction
            ) *
            Math.cos(
                z * 0.09 -
                x * 0.045
            )
        );

        const ridgeShape =
            0.55 +
            Math.pow(ridgeNoise, 1.5) * 0.65;

        // Variaciones de erosión.
        const erosion =
            Math.sin(x * 0.17 + z * 0.12) *
            Math.cos(z * 0.14) * 0.35;

        mountains +=
            influence *
            mountain.height *
            ridgeShape +
            influence * erosion;

    });

    // Valles amplios entre las montañas.
    const valleyOne = Math.exp(
        -(
            Math.pow((x + 5) / 34, 2) +
            Math.pow((z - 4) / 25, 2)
        )
    ) * 1.3;

    const valleyTwo = Math.exp(
        -(
            Math.pow((x - 3) / 28, 2) +
            Math.pow((z + 38) / 18, 2)
        )
    ) * 0.75;

    // Depresión natural del río.
    const riverDistance = Math.abs(
        z + 15 + Math.sin(x * 0.08) * 4
    );

    const riverBasin =
        Math.exp(
            -(riverDistance * riverDistance) / 42
        ) * 0.75;

    
    // Cuenca del lago: fondo amplio y relativamente plano.
    const lakeDistance = Math.sqrt(
        Math.pow((x - 35) / 18, 2) +
        Math.pow((z - 29) / 12, 2)
    );

    const settlementFactor = Math.min(
        distance / 18,
        1
    );

    const naturalRelief =
        hills * settlementFactor;

    const terrainWithoutLake =
        naturalRelief +
        mountains -
        valleyOne -
        valleyTwo -
        riverBasin;

    // Crear una zona interior aplanada.
    const lakeTransition = Math.max(
        0,
        Math.min(
            1,
            (lakeDistance - 0.72) / 0.56
        )
    );

    const lakeSmooth =
        lakeTransition *
        lakeTransition *
        (3 - 2 * lakeTransition);

    const lakeInfluence = 1 - lakeSmooth;

    const lakeBedHeight = 0.65;

    const lakeBasin =
        Math.max(
            0,
            terrainWithoutLake - lakeBedHeight
        ) * lakeInfluence;

    return terrainWithoutLake - lakeBasin;
}


function createTerrain() {

    terrain = new THREE.Group();

    terrain.name = "CITY_RUSH_TERRAIN";

    const chunkSize = 64;

    const chunksPerSide = Math.ceil(
        WORLD_SIZE / chunkSize
    );

    for (let xIndex = 0; xIndex < chunksPerSide; xIndex++) {

        for (let zIndex = 0; zIndex < chunksPerSide; zIndex++) {

            const chunkX =
                -WORLD_LIMIT + xIndex * chunkSize;

            const chunkZ =
                -WORLD_LIMIT + zIndex * chunkSize;

            const chunk = createTerrainChunk({

                THREE,

                terrainHeight,

                material: materials.grass,

                x: chunkX,

                z: chunkZ,

                size: chunkSize,

                segments: 96

            });

            terrain.add(chunk);

        }

    }

    terrain.userData.isTerrain = true;
    terrain.userData.isTerrainGroup = true;

    scene.add(terrain);

    console.log(
        "CITY RUSH: terreno dividido en",
        terrain.children.length,
        "regiones."
    );
}


/* =========================================
   RÍO Y LAGO
========================================= */

    // =========================================
    // RÍO: SUPERFICIE NATURAL ADAPTADA AL TERRENO
    // =========================================

function createWater() {

    // =========================================
    // MATERIAL DEL AGUA
    // =========================================

    const naturalWaterMaterial = new THREE.MeshStandardMaterial({
        color: 0x397f91,
        roughness: 0.28,
        metalness: 0.08,
        transparent: true,
        opacity: 0.90,
        side: THREE.DoubleSide,
        depthWrite: false
    });

    // =========================================
    // RÍO: RECORRIDO DE EXTREMO A EXTREMO
    // =========================================

    const riverSegments = Math.max(
        240,
        Math.ceil(WORLD_LIMIT * 3)
    );

    const riverHalfWidth = 3.8;

    const riverVertices = [];
    const riverIndices = [];

    for (let i = 0; i <= riverSegments; i++) {

        const t = i / riverSegments;

        // Adaptar el recorrido al tamaño real del mapa.
        const x =
            -WORLD_LIMIT + 2 +
            t * (WORLD_LIMIT * 2 - 4);

        // Curvas naturales.
        const z =
            -15 + Math.sin(x * 0.08) * 4;

        // Dirección aproximada del cauce.
        const slope =
            Math.cos(x * 0.08) * 0.32;

        const directionLength = Math.sqrt(
            1 + slope * slope
        );

        const perpendicularX =
            -slope / directionLength;

        const perpendicularZ =
            1 / directionLength;

        // Variar suavemente la anchura.
        const widthVariation =
            1 +
            Math.sin(t * Math.PI * 8) * 0.08 +
            Math.sin(t * Math.PI * 17) * 0.035;

        const width =
            riverHalfWidth * widthVariation;

        const leftX =
            x + perpendicularX * width;

        const leftZ =
            z + perpendicularZ * width;

        const rightX =
            x - perpendicularX * width;

        const rightZ =
            z - perpendicularZ * width;

        // Cada orilla sigue la altura del terreno.
        const leftY =
            terrainHeight(leftX, leftZ) + 0.24;

        const rightY =
            terrainHeight(rightX, rightZ) + 0.24;

        riverVertices.push(
            leftX, leftY, leftZ,
            rightX, rightY, rightZ
        );

        if (i < riverSegments) {

            const a = i * 2;
            const b = a + 1;
            const c = a + 2;
            const d = a + 3;

            riverIndices.push(
                a, b, c,
                b, d, c
            );
        }
    }

    const riverGeometry = new THREE.BufferGeometry();

    riverGeometry.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(
            riverVertices,
            3
        )
    );

    riverGeometry.setIndex(riverIndices);

    riverGeometry.computeVertexNormals();

    const river = new THREE.Mesh(
        riverGeometry,
        naturalWaterMaterial
    );

    river.name = "CITY_RUSH_MAIN_RIVER";

    river.position.y = 0;
    river.userData.baseY = 0;

    river.receiveShadow = true;

    scene.add(river);
    waterObjects.push(river);


    // =========================================
    // LAGO: SUPERFICIE AMPLIA
    // =========================================

    const lakeX = 35;
    const lakeZ = 29;

    const lakeLevel = 0.88;

    const lakeGeometry = new THREE.CircleGeometry(
        10,
        128
    );

    const lake = new THREE.Mesh(
        lakeGeometry,
        naturalWaterMaterial
    );

    lake.name = "CITY_RUSH_MAIN_LAKE";

    lake.rotation.x = -Math.PI / 2;

    lake.scale.set(
        1.35,
        0.8,
        1
    );

    lake.position.set(
        lakeX,
        lakeLevel,
        lakeZ
    );

    lake.userData.baseY = lakeLevel;

    lake.receiveShadow = true;

    scene.add(lake);
    waterObjects.push(lake);

    console.log(
        "CITY RUSH: agua regenerada.",
        "Río:",
        -WORLD_LIMIT + 2,
        "a",
        WORLD_LIMIT - 2,
        "Lago:",
        lakeX,
        lakeZ
    );
}


/* =========================================
   BOSQUES
========================================= */


function createForests() {

    const count = Math.min(
        700,
        Math.round(
            260 * Math.pow(WORLD_LIMIT / 56, 2)
        )
    );

    const trunkGeometry = new THREE.CylinderGeometry(
        0.13, 0.24, 2.1, 7
    );

    // Geometrías diferentes para cada especie.
    const oakGeometry = new THREE.IcosahedronGeometry(
        1.35, 2
    );

    const pineGeometry = new THREE.ConeGeometry(
        1.25, 4.0, 9
    );

    const birchGeometry = new THREE.SphereGeometry(
        1.0, 10, 8
    );

    // Dar una silueta más vertical al abedul.
    birchGeometry.scale(0.85, 1.35, 0.85);

    const treeTypes = [
        {
            name: "roble",
            geometry: oakGeometry,
            leaves: new THREE.MeshStandardMaterial({
                color: 0x477d3d,
                roughness: 1
            }),
            trunk: new THREE.MeshStandardMaterial({
                color: 0x68452e,
                roughness: 1
            }),
            crownHeight: 2.5,
            crownScale: 1.0
        },
        {
            name: "pino",
            geometry: pineGeometry,
            leaves: new THREE.MeshStandardMaterial({
                color: 0x285b3b,
                roughness: 1
            }),
            trunk: new THREE.MeshStandardMaterial({
                color: 0x60432f,
                roughness: 1
            }),
            crownHeight: 2.8,
            crownScale: 0.9
        },
        {
            name: "abedul",
            geometry: birchGeometry,
            leaves: new THREE.MeshStandardMaterial({
                color: 0x72964b,
                roughness: 1
            }),
            trunk: new THREE.MeshStandardMaterial({
                color: 0xd1c8a9,
                roughness: 1
            }),
            crownHeight: 2.7,
            crownScale: 0.95
        }
    ];

    const treeMeshesByType = treeTypes.map(type => {

        const trunks = new THREE.InstancedMesh(
            trunkGeometry,
            type.trunk,
            count
        );

        const crowns = new THREE.InstancedMesh(
            type.geometry,
            type.leaves,
            count
        );

        trunks.castShadow = true;
        trunks.receiveShadow = true;

        crowns.castShadow = true;
        crowns.receiveShadow = true;

        scene.add(trunks, crowns);

        treeMeshes.push(trunks, crowns);
        windMeshes.push(crowns);

        return {
            type,
            trunks,
            crowns,
            index: 0
        };
    });

    const dummy = new THREE.Object3D();

    // Recorrido del río para evitar plantar árboles dentro.
    const riverPoints = [
        new THREE.Vector3(-60, -0.3, -18),
        new THREE.Vector3(-35, -0.3, -12),
        new THREE.Vector3(-15, -0.3, -18),
        new THREE.Vector3(5, -0.3, -11),
        new THREE.Vector3(25, -0.3, -17),
        new THREE.Vector3(60, -0.3, -10)
    ];

    const riverCurve = new THREE.CatmullRomCurve3(
        riverPoints
    );

    const riverSamples = riverCurve.getPoints(160);

    let placed = 0;
    let attempts = 0;

    while (
        placed < count &&
        attempts < count * 8
    ) {

        attempts++;

        const x =
            (Math.random() - 0.5) * WORLD_SIZE * 0.9;

        const z =
            (Math.random() - 0.5) * WORLD_SIZE * 0.9;

        // Espacio libre alrededor del campamento.
        if (Math.sqrt(x * x + z * z) < 14) {
            continue;
        }

        // Evitar el río.
        let nearRiver = false;

        for (const point of riverSamples) {

            const dx = x - point.x;
            const dz = z - point.z;

            if (
                dx * dx + dz * dz <
                5.2 * 5.2
            ) {
                nearRiver = true;
                break;
            }
        }

        if (nearRiver) continue;

        // Evitar el lago.
        const lakeDistance =
            Math.pow((x - 35) / 16.5, 2) +
            Math.pow((z - 29) / 11, 2);

        if (lakeDistance < 1) continue;

        const height = terrainHeight(x, z);

        // Evitar las zonas más elevadas de las montañas.
        if (height > 10) continue;

        // Elegir una de las tres especies.
        const typeIndex = Math.floor(
            Math.random() * treeTypes.length
        );

        const tree = treeMeshesByType[typeIndex];

        const index = tree.index++;

        const scale = 0.75 + Math.random() * 0.75;
        const rotation = Math.random() * Math.PI * 2;

        // Tronco.
        dummy.position.set(
            x,
            height + 1.05 * scale,
            z
        );

        dummy.rotation.set(0, rotation, 0);

        dummy.scale.set(
            scale,
            scale,
            scale
        );

        dummy.updateMatrix();

        tree.trunks.setMatrixAt(
            index,
            dummy.matrix
        );

        // Copa.
        const crownScale =
            scale * tree.type.crownScale;

        const crownY =
            height + tree.type.crownHeight * scale;

        addWindInstance(
            tree.crowns,
            index,
            x,
            crownY,
            z,
            crownScale,
            rotation,
            Math.random() * Math.PI * 2,
            0.018
        );

        placed++;
    }

    // Ajustar las cantidades reales.
    treeMeshesByType.forEach(tree => {

        tree.trunks.count = tree.index;
        tree.crowns.count = tree.index;

        tree.trunks.instanceMatrix.needsUpdate = true;
        tree.crowns.instanceMatrix.needsUpdate = true;
    });

    console.log(
        "CITY RUSH: bosques variados preparados.",
        placed,
        "árboles"
    );
}

/* =========================================
   VEGETACIÓN NATURAL Y VIENTO
========================================= */

function addWindInstance(
    mesh,
    index,
    x,
    y,
    z,
    scale,
    rotation,
    phase,
    strength
) {

    windVegetation.push({
        mesh,
        index,
        x,
        y,
        z,
        scale,
        rotation,
        phase,
        strength
    });

    windDummy.position.set(x, y, z);
    windDummy.rotation.set(0, rotation, 0);
    windDummy.scale.setScalar(scale);
    windDummy.updateMatrix();

    mesh.setMatrixAt(index, windDummy.matrix);
}


// Buscar lugares adecuados para la vegetación.
function getNaturalPosition() {

    for (let attempt = 0; attempt < 120; attempt++) {

        const x = (Math.random() - 0.5) * WORLD_SIZE * 0.88;
        const z = (Math.random() - 0.5) * WORLD_SIZE * 0.88;

        if (Math.sqrt(x * x + z * z) < 11) continue;
        if (isWaterPosition(x, z)) continue;
        if (terrainHeight(x, z) > 10) continue;

        return {
            x,
            z,
            y: terrainHeight(x, z)
        };
    }

    return null;
}


// Crear hierba, arbustos y flores.
function createNaturalVegetation() {

    const mapFactor = Math.pow(WORLD_LIMIT / 60, 2);

    const grassCount = Math.round(
        Math.min(360, 170 * mapFactor)
    );

    const shrubCount = Math.round(
        Math.min(90, 45 * mapFactor)
    );

    const flowerCount = Math.round(
        Math.min(120, 65 * mapFactor)
    );

    const grassGeometry = new THREE.ConeGeometry(
        0.11, 0.85, 4
    );

    const shrubGeometry = new THREE.IcosahedronGeometry(
        0.55, 1
    );

    const stemGeometry = new THREE.CylinderGeometry(
        0.025, 0.035, 0.55, 5
    );

    const flowerGeometry = new THREE.SphereGeometry(
        0.13, 7, 5
    );


    // Mallas de hierba.
    const grassDark = new THREE.InstancedMesh(
        grassGeometry,
        naturalMaterials.grassDark,
        grassCount * 2
    );

    const grassLight = new THREE.InstancedMesh(
        grassGeometry,
        naturalMaterials.grassLight,
        grassCount
    );


    // Mallas de arbustos.
    const shrubs = new THREE.InstancedMesh(
        shrubGeometry,
        naturalMaterials.shrub,
        shrubCount * 2
    );

    const shrubsLight = new THREE.InstancedMesh(
        shrubGeometry,
        naturalMaterials.shrubLight,
        shrubCount
    );


    // Flores.
    const stems = new THREE.InstancedMesh(
        stemGeometry,
        naturalMaterials.stem,
        flowerCount
    );

    const yellowFlowers = new THREE.InstancedMesh(
        flowerGeometry,
        naturalMaterials.flowerYellow,
        flowerCount
    );

    const whiteFlowers = new THREE.InstancedMesh(
        flowerGeometry,
        naturalMaterials.flowerWhite,
        flowerCount
    );

    const purpleFlowers = new THREE.InstancedMesh(
        flowerGeometry,
        naturalMaterials.flowerPurple,
        flowerCount
    );


    let darkGrassIndex = 0;
    let lightGrassIndex = 0;

    let shrubIndex = 0;
let shrubLightIndex = 0;

let stemIndex = 0;
let yellowIndex = 0;
let whiteIndex = 0;
let purpleIndex = 0;


    // =====================================
    // HIERBA
    // =====================================

    for (let i = 0; i < grassCount; i++) {

        const position = getNaturalPosition();

        if (!position) continue;

        for (let blade = 0; blade < 3; blade++) {

            const x = position.x +
                (Math.random() - 0.5) * 1.1;

            const z = position.z +
                (Math.random() - 0.5) * 1.1;

            const scale = 0.55 + Math.random() * 0.8;

            const useLight = Math.random() > 0.65;

            const mesh = useLight ? grassLight : grassDark;

            const index = useLight
                ? lightGrassIndex++
                : darkGrassIndex++;

            addWindInstance(
                mesh,
                index,
                x,
                position.y + 0.35 * scale,
                z,
                scale,
                Math.random() * Math.PI * 2,
                Math.random() * Math.PI * 2,
                0.10 + Math.random() * 0.12
            );
        }
    }


    // =====================================
    // ARBUSTOS
    // =====================================

    for (let i = 0; i < shrubCount; i++) {

        const position = getNaturalPosition();

        if (!position) continue;

        for (let part = 0; part < 3; part++) {

            const useLight = Math.random() > 0.6;

            const mesh = useLight
                ? shrubsLight
                : shrubs;

            const index = useLight
                ? shrubLightIndex++
                : shrubIndex++;

            const scale = 0.65 + Math.random() * 0.8;

            addWindInstance(
                mesh,
                index,
                position.x + (Math.random() - 0.5) * 0.9,
                position.y + 0.35 + Math.random() * 0.35,
                position.z + (Math.random() - 0.5) * 0.9,
                scale,
                Math.random() * Math.PI * 2,
                Math.random() * Math.PI * 2,
                0.025
            );
        }
    }


   // =====================================
// FLORES SILVESTRES
// =====================================

for (let i = 0; i < flowerCount; i++) {

    const position = getNaturalPosition();

    if (!position) continue;

    const x = position.x;
    const z = position.z;

    const flowerY = position.y + 0.55;

    // Tallo: contador independiente.
    addWindInstance(
        stems,
        stemIndex,
        x,
        position.y + 0.27,
        z,
        1,
        0,
        Math.random() * Math.PI * 2,
        0.08
    );

    stemIndex++;

    // Elegir color y utilizar su propio contador.
    const choice = Math.random();

    let flowerMesh;
    let colorIndex;

    if (choice < 0.33) {
        flowerMesh = yellowFlowers;
        colorIndex = yellowIndex++;
    } else if (choice < 0.66) {
        flowerMesh = whiteFlowers;
        colorIndex = whiteIndex++;
    } else {
        flowerMesh = purpleFlowers;
        colorIndex = purpleIndex++;
    }

    const flowerScale = 0.65 + Math.random() * 0.6;

    addWindInstance(
        flowerMesh,
        colorIndex,
        x,
        flowerY,
        z,
        flowerScale,
        0,
        Math.random() * Math.PI * 2,
        0.12
    );
}

    // Ajustar las cantidades reales.
grassDark.count = darkGrassIndex;
grassLight.count = lightGrassIndex;

shrubs.count = shrubIndex;
shrubsLight.count = shrubLightIndex;

stems.count = stemIndex;

yellowFlowers.count = yellowIndex;
whiteFlowers.count = whiteIndex;
purpleFlowers.count = purpleIndex;

    // Los índices de flores se gestionan por separado
    // para cada color.
    yellowFlowers.count = yellowFlowers.count;
    whiteFlowers.count = whiteFlowers.count;
    purpleFlowers.count = purpleFlowers.count;


    const meshes = [
        grassDark,
        grassLight,
        shrubs,
        shrubsLight,
        stems,
        yellowFlowers,
        whiteFlowers,
        purpleFlowers
    ];

    meshes.forEach(mesh => {

        mesh.castShadow = true;
        mesh.receiveShadow = true;

        mesh.instanceMatrix.needsUpdate = true;

        scene.add(mesh);
        windMeshes.push(mesh);
    });

    console.log(
        "CITY RUSH: vegetación natural preparada."
    );
}

function createSpecialPlants() {

    const mapFactor = Math.pow(WORLD_LIMIT / 60, 2);

    const fernCount = Math.min(
        180,
        Math.round(75 * mapFactor)
    );

    const berryCount = Math.min(
        90,
        Math.round(35 * mapFactor)
    );

    const herbCount = Math.min(
        120,
        Math.round(50 * mapFactor)
    );

    // Materiales.
    const fernMaterial = new THREE.MeshStandardMaterial({
        color: 0x315e35,
        roughness: 1
    });

    const fernLightMaterial = new THREE.MeshStandardMaterial({
        color: 0x56834a,
        roughness: 1
    });

    const berryBushMaterial = new THREE.MeshStandardMaterial({
        color: 0x345d32,
        roughness: 1
    });

    const redBerryMaterial = new THREE.MeshStandardMaterial({
        color: 0x9d3030,
        roughness: 0.8
    });

    const darkBerryMaterial = new THREE.MeshStandardMaterial({
        color: 0x49365f,
        roughness: 0.8
    });

    const herbMaterial = new THREE.MeshStandardMaterial({
        color: 0x668b43,
        roughness: 1
    });

    const herbFlowerMaterial = new THREE.MeshStandardMaterial({
        color: 0xb18acb,
        roughness: 0.9
    });

    // Geometrías.
    const fernLeafGeometry =
        new THREE.SphereGeometry(0.2, 7, 6);

    fernLeafGeometry.scale(0.65, 2.2, 0.45);

    const bushGeometry =
        new THREE.IcosahedronGeometry(0.48, 1);

    const berryGeometry =
        new THREE.SphereGeometry(0.105, 7, 6);

    const herbStemGeometry =
        new THREE.ConeGeometry(0.10, 0.75, 5);

    const herbFlowerGeometry =
        new THREE.SphereGeometry(0.14, 7, 6);

    // Mallas de helechos.
    const fernLeaves = new THREE.InstancedMesh(
        fernLeafGeometry,
        fernMaterial,
        fernCount * 5
    );

    const fernLightLeaves = new THREE.InstancedMesh(
        fernLeafGeometry,
        fernLightMaterial,
        fernCount * 3
    );

    // Arbustos y bayas.
    const berryBushes = new THREE.InstancedMesh(
        bushGeometry,
        berryBushMaterial,
        berryCount * 3
    );

    const redBerries = new THREE.InstancedMesh(
        berryGeometry,
        redBerryMaterial,
        berryCount * 4
    );

    const darkBerries = new THREE.InstancedMesh(
        berryGeometry,
        darkBerryMaterial,
        berryCount * 4
    );

    // Hierbas silvestres.
    const herbStems = new THREE.InstancedMesh(
        herbStemGeometry,
        herbMaterial,
        herbCount * 3
    );

    const herbFlowers = new THREE.InstancedMesh(
        herbFlowerGeometry,
        herbFlowerMaterial,
        herbCount
    );

    let fernIndex = 0;
    let fernLightIndex = 0;
    let bushIndex = 0;
    let redBerryIndex = 0;
    let darkBerryIndex = 0;
    let herbIndex = 0;
    let herbFlowerIndex = 0;

    // HELECHOS.
    for (let i = 0; i < fernCount; i++) {

        const position = getNaturalPosition();

        if (!position) continue;

        for (let leaf = 0; leaf < 8; leaf++) {

            const useLight = Math.random() > 0.7;

            const mesh = useLight
                ? fernLightLeaves
                : fernLeaves;

            const index = useLight
                ? fernLightIndex++
                : fernIndex++;

            const angle =
                (leaf / 8) * Math.PI * 2;

            const radius = 0.25 + Math.random() * 0.2;

            addWindInstance(
                mesh,
                index,
                position.x + Math.cos(angle) * radius,
                position.y + 0.35,
                position.z + Math.sin(angle) * radius,
                0.65 + Math.random() * 0.5,
                angle,
                Math.random() * Math.PI * 2,
                0.055
            );
        }
    }

    // ARBUSTOS CON BAYAS.
    for (let i = 0; i < berryCount; i++) {

        const position = getNaturalPosition();

        if (!position) continue;

        for (let part = 0; part < 3; part++) {

            const angle = Math.random() * Math.PI * 2;

            addWindInstance(
                berryBushes,
                bushIndex++,
                position.x + Math.cos(angle) * 0.3,
                position.y + 0.35 + Math.random() * 0.25,
                position.z + Math.sin(angle) * 0.3,
                0.7 + Math.random() * 0.5,
                angle,
                Math.random() * Math.PI * 2,
                0.025
            );
        }

        for (let berry = 0; berry < 8; berry++) {

            const angle = Math.random() * Math.PI * 2;
            const radius = 0.25 + Math.random() * 0.35;

            const isRed = Math.random() > 0.5;

            const mesh = isRed
                ? redBerries
                : darkBerries;

            const index = isRed
                ? redBerryIndex++
                : darkBerryIndex++;

            addWindInstance(
                mesh,
                index,
                position.x + Math.cos(angle) * radius,
                position.y + 0.45 + Math.random() * 0.55,
                position.z + Math.sin(angle) * radius,
                0.65 + Math.random() * 0.45,
                angle,
                Math.random() * Math.PI * 2,
                0.012
            );
        }
    }

    // PLANTAS SILVESTRES Y MEDICINALES.
    for (let i = 0; i < herbCount; i++) {

        const position = getNaturalPosition();

        if (!position) continue;

        for (let stem = 0; stem < 3; stem++) {

            const angle = Math.random() * Math.PI * 2;

            addWindInstance(
                herbStems,
                herbIndex++,
                position.x + Math.cos(angle) * 0.18,
                position.y + 0.35,
                position.z + Math.sin(angle) * 0.18,
                0.65 + Math.random() * 0.6,
                angle,
                Math.random() * Math.PI * 2,
                0.09
            );
        }

        addWindInstance(
            herbFlowers,
            herbFlowerIndex++,
            position.x,
            position.y + 0.78,
            position.z,
            0.8 + Math.random() * 0.5,
            0,
            Math.random() * Math.PI * 2,
            0.12
        );
    }

    // Cantidades reales de instancias.
    fernLeaves.count = fernIndex;
    fernLightLeaves.count = fernLightIndex;
    berryBushes.count = bushIndex;
    redBerries.count = redBerryIndex;
    darkBerries.count = darkBerryIndex;
    herbStems.count = herbIndex;
    herbFlowers.count = herbFlowerIndex;

    const meshes = [
        fernLeaves,
        fernLightLeaves,
        berryBushes,
        redBerries,
        darkBerries,
        herbStems,
        herbFlowers
    ];

    meshes.forEach(mesh => {

        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.instanceMatrix.needsUpdate = true;

        scene.add(mesh);
        windMeshes.push(mesh);
    });

    console.log(
        "CITY RUSH: helechos, bayas y plantas silvestres creados."
    );
}


function createEcosystemVegetation() {

    const mapFactor = Math.pow(WORLD_LIMIT / 60, 2);

    const counts = {
        river: Math.round(75 * mapFactor),
        forest: Math.round(100 * mapFactor),
        mountain: Math.round(85 * mapFactor),
        meadow: Math.round(120 * mapFactor)
    };

    // Materiales de cada ecosistema.
    const materials = {
        river: new THREE.MeshStandardMaterial({
            color: 0x658d49,
            roughness: 1
        }),

        forest: new THREE.MeshStandardMaterial({
            color: 0x315c32,
            roughness: 1
        }),

        mountain: new THREE.MeshStandardMaterial({
            color: 0x858c69,
            roughness: 1
        }),

        meadow: new THREE.MeshStandardMaterial({
            color: 0xb0a34e,
            roughness: 1
        })
    };

    const geometries = {
        river: new THREE.ConeGeometry(0.13, 1.4, 5),
        forest: new THREE.ConeGeometry(0.18, 0.9, 5),
        mountain: new THREE.ConeGeometry(0.16, 0.65, 5),
        meadow: new THREE.ConeGeometry(0.10, 0.55, 5)
    };

    const meshes = {};

    Object.keys(counts).forEach(biome => {

        meshes[biome] = new THREE.InstancedMesh(
            geometries[biome],
            materials[biome],
            counts[biome]
        );

        meshes[biome].castShadow = true;
        meshes[biome].receiveShadow = true;
    });

    // Identificar el ambiente de cada posición.
    function getBiome(x, z) {

        const riverDistance = Math.abs(
            z + 15 + Math.sin(x * 0.08) * 4
        );

        const lakeDistance =
            Math.pow((x - 35) / 13.5, 2) +
            Math.pow((z - 29) / 8, 2);

        const height = terrainHeight(x, z);

        // Vegetación de las orillas.
        if (
            (riverDistance >= 5 && riverDistance < 12) ||
            (lakeDistance >= 1.2 && lakeDistance < 1.9)
        ) {
            return "river";
        }

        // Plantas de las zonas montañosas.
        if (height > 5.5) {
            return "mountain";
        }

        // Distribución irregular de zonas boscosas.
        const forestSignal =
            Math.sin(x * 0.105) *
            Math.cos(z * 0.095) +
            Math.sin((x + z) * 0.065) * 0.5;

        if (forestSignal > 0.28) {
            return "forest";
        }

        return "meadow";
    }

    const dummy = new THREE.Object3D();

    const indices = {
        river: 0,
        forest: 0,
        mountain: 0,
        meadow: 0
    };

    // Colocar vegetación propia de cada ambiente.
    Object.keys(counts).forEach(biome => {

        let attempts = 0;

        while (
            indices[biome] < counts[biome] &&
            attempts < counts[biome] * 30
        ) {

            attempts++;

            const x =
                (Math.random() - 0.5) * WORLD_SIZE * 0.86;

            const z =
                (Math.random() - 0.5) * WORLD_SIZE * 0.86;

            if (Math.sqrt(x * x + z * z) < 14) continue;
            if (isWaterPosition(x, z)) continue;

            if (getBiome(x, z) !== biome) continue;

            const index = indices[biome]++;

            const height = terrainHeight(x, z);

            let scale = 0.7 + Math.random() * 0.9;

            if (biome === "river") {
                scale = 0.8 + Math.random() * 0.8;
            }

            if (biome === "mountain") {
                scale = 0.45 + Math.random() * 0.55;
            }

            dummy.position.set(
                x,
                height + 0.35 * scale,
                z
            );

            dummy.rotation.set(
                0,
                Math.random() * Math.PI * 2,
                0
            );

            dummy.scale.set(
                scale,
                scale,
                scale
            );

            dummy.updateMatrix();

            meshes[biome].setMatrixAt(
                index,
                dummy.matrix
            );

            // Añadir movimiento natural al viento.
            addWindInstance(
                meshes[biome],
                index,
                x,
                height + 0.35 * scale,
                z,
                scale,
                dummy.rotation.y,
                Math.random() * Math.PI * 2,
                biome === "river" ? 0.11 : 0.045
            );
        }
    });

    Object.keys(meshes).forEach(biome => {

        const mesh = meshes[biome];

        mesh.count = indices[biome];
        mesh.instanceMatrix.needsUpdate = true;

        scene.add(mesh);
        windMeshes.push(mesh);
    });

    console.log(
        "CITY RUSH: ecosistemas naturales creados.",
        indices
    );
}

// Movimiento suave provocado por el viento.
function updateWindVegetation(time) {

    windVegetation.forEach(plant => {

        const movement = Math.sin(
            time * 0.0015 + plant.phase
        ) * plant.strength;

        windDummy.position.set(
            plant.x,
            plant.y,
            plant.z
        );

        windDummy.rotation.set(
            movement,
            plant.rotation,
            movement * 0.65
        );

        windDummy.scale.setScalar(plant.scale);

        windDummy.updateMatrix();

        plant.mesh.setMatrixAt(
            plant.index,
            windDummy.matrix
        );
    });

    windMeshes.forEach(mesh => {
        mesh.instanceMatrix.needsUpdate = true;
    });
}

/* =========================================
   ROCAS
========================================= */


function createRocks() {

    const mapFactor = Math.pow(WORLD_LIMIT / 56, 2);

    const clusterCount = Math.round(
        Math.min(150, 65 * mapFactor)
    );

    const capacity = clusterCount * 4;

    const rockTypes = [
        {
            geometry: new THREE.IcosahedronGeometry(0.65, 1),
            material: new THREE.MeshStandardMaterial({
                color: 0x77796f,
                roughness: 1
            })
        },
        {
            geometry: new THREE.DodecahedronGeometry(0.65, 0),
            material: new THREE.MeshStandardMaterial({
                color: 0x918d80,
                roughness: 1
            })
        },
        {
            geometry: new THREE.OctahedronGeometry(0.65, 1),
            material: new THREE.MeshStandardMaterial({
                color: 0x656c69,
                roughness: 1
            })
        }
    ];

    const rockMeshes = rockTypes.map(type => {

        const mesh = new THREE.InstancedMesh(
            type.geometry,
            type.material,
            capacity
        );

        mesh.castShadow = true;
        mesh.receiveShadow = true;

        mesh.userData.resourceType = "stone";
        mesh.userData.resourceNodes = [];

        scene.add(mesh);

        return {
            mesh,
            index: 0
        };
    });

    const dummy = new THREE.Object3D();

    let placedClusters = 0;
    let attempts = 0;

    while (
        placedClusters < clusterCount &&
        attempts < clusterCount * 8
    ) {

        attempts++;

        const centerX =
            (Math.random() - 0.5) * WORLD_SIZE * 0.86;

        const centerZ =
            (Math.random() - 0.5) * WORLD_SIZE * 0.86;

        // Mantener despejado el campamento.
        if (
            Math.sqrt(
                centerX * centerX +
                centerZ * centerZ
            ) < 14
        ) continue;

        if (isWaterPosition(centerX, centerZ)) {
            continue;
        }

        const centerHeight = terrainHeight(
            centerX,
            centerZ
        );

        const stonesInCluster =
            2 + Math.floor(Math.random() * 3);

        for (
            let stone = 0;
            stone < stonesInCluster;
            stone++
        ) {

            const x = centerX +
                (Math.random() - 0.5) * 2.8;

            const z = centerZ +
                (Math.random() - 0.5) * 2.8;

            if (isWaterPosition(x, z)) continue;

            const height = terrainHeight(x, z);

            // Evitar colocar piedras flotando
            // sobre cambios bruscos del terreno.
            if (Math.abs(height - centerHeight) > 2.5) {
                continue;
            }

            const typeIndex = Math.floor(
                Math.random() * rockTypes.length
            );

            const rock = rockMeshes[typeIndex];

            const index = rock.index++;

            const scale = 0.35 +
                Math.random() * 1.15;

            dummy.position.set(
                x,
                height + 0.22 * scale,
                z
            );

            dummy.rotation.set(
                Math.random() * 0.45,
                Math.random() * Math.PI * 2,
                Math.random() * 0.45
            );

            dummy.scale.set(
                scale * (0.85 + Math.random() * 0.3),
                scale * (0.65 + Math.random() * 0.35),
                scale * (0.85 + Math.random() * 0.3)
            );

            dummy.updateMatrix();

            rock.mesh.setMatrixAt(
                index,
                dummy.matrix
            );

            // Datos preparados para la futura recolección.
            rock.mesh.userData.resourceNodes.push({
    instanceId: index,
    x,
    z,
    amount: Math.round(2 + Math.random() * 5),
    maxAmount: 7,
    depleted: false,
    resourceType: "stone"
});
        }

        placedClusters++;
    }

    rockMeshes.forEach(rock => {

        rock.mesh.count = rock.index;

        rock.mesh.instanceMatrix.needsUpdate = true;

    });

    console.log(
        "CITY RUSH: formaciones de piedra creadas.",
        placedClusters
    );
}

/* =========================================
   PRIMER MODELO 3D REAL — ROCA POLY HAVEN
========================================= */

let realisticRockTest = null;

async function loadRealisticRockTest() {

    if (realisticRockTest || !assetManager || !assetLibrary) {
        return;
    }

    const asset = assetLibrary.getAsset("rock_large");

    if (!asset) {
        console.warn("CITY RUSH: no se encontró la roca en la biblioteca.");
        return;
    }

    // Posiciones de prueba alejadas del campamento.
    const positions = [
        [18, 18],
        [22, 12],
        [-18, 20],
        [20, -20]
    ];

    const position = positions.find(([x, z]) =>
        !isWaterPosition(x, z)
    );

    if (!position) {
        console.warn("CITY RUSH: no se encontró una posición válida para la roca.");
        return;
    }

    const [x, z] = position;

    try {

        const model = await assetManager.loadModel(
            asset.path,
            {
                name: "CITY_RUSH_REALISTIC_ROCK",
                scale: 8,
                position: [x, 0, z],
                rotation: [0, Math.random() * Math.PI * 2, 0],
                groundToFloor: true,
                castShadow: true,
                receiveShadow: true,
                parent: scene
            }
        );

        // Ajustar la roca a la altura real del terreno.
        model.position.y = terrainHeight(x, z);

        realisticRockTest = model;

        console.log(
            "CITY RUSH: primera roca 3D real cargada correctamente.",
            asset.path,
            assetManager.getStats()
        );

    } catch (error) {

        console.error(
            "CITY RUSH: no se pudo cargar la primera roca real.",
            error
        );

    }
}


/* =========================================
   GRUPO DE PINOS 3D REALES
   CITY RUSH — B.4.1.4.2
========================================= */

let realisticPineTest = [];

async function loadRealisticPineTest() {

    if (
        realisticPineTest.length > 0 ||
        !assetManager ||
        !assetLibrary
    ) {
        return;
    }

    const asset = assetLibrary.getAsset("tree_pine");

    if (!asset) {
        console.warn(
            "CITY RUSH: no se encontró el pino en la biblioteca."
        );
        return;
    }

    // Posiciones candidatas para los nuevos árboles.
    const positions = [
        [26, 18],
        [30, 12],
        [-24, 24],
        [24, -26]
    ];

    const validPositions = positions
        .filter(([x, z]) =>
            !isWaterPosition(x, z) &&
            Math.sqrt(x * x + z * z) > 18
        )
        .slice(0, 3);

    if (validPositions.length === 0) {
        console.warn(
            "CITY RUSH: no hay posiciones válidas para los pinos."
        );
        return;
    }

    for (
        let i = 0;
        i < validPositions.length;
        i++
    ) {

        const [x, z] = validPositions[i];

        try {

            const scale =
                2.6 + i * 0.25;

            const model = await assetManager.loadModel(
                asset.path,
                {
                    name: "CITY_RUSH_REALISTIC_PINE_" + (i + 1),
                    scale,
                    position: [x, 0, z],
                    rotation: [
                        0,
                        Math.random() * Math.PI * 2,
                        0
                    ],
                    groundToFloor: true,
                    castShadow: true,
                    receiveShadow: true,
                    parent: scene
                }
            );

            // Seleccionar la variante A del modelo.
            const pineA = model.getObjectByName(
                "pine_sapling_small_a"
            );

            const pineB = model.getObjectByName(
                "pine_sapling_small_b"
            );

            const pineC = model.getObjectByName(
                "pine_sapling_small_c"
            );

            if (!pineA) {

                model.parent?.remove(model);

                throw new Error(
                    "No se encontró la variante A del pino."
                );

            }

            // Evitar que se muestren las tres variantes juntas.
            if (pineB) pineB.visible = false;
            if (pineC) pineC.visible = false;

            // Adaptar el árbol a la altura del terreno.
            model.position.y = terrainHeight(x, z);

            realisticPineTest.push(model);

            console.log(
                "CITY RUSH: pino realista " + (i + 1) +
                " cargado correctamente."
            );

        } catch (error) {

            console.error(
                "CITY RUSH: error cargando el pino " + (i + 1),
                error
            );

        }
    }

    console.log(
        "CITY RUSH: grupo de pinos realistas preparado.",
        realisticPineTest.length,
        "de",
        validPositions.length
    );
}

/* =========================================
   CAMPAMENTO INICIAL
========================================= */

function createHut(x, z, scale = 1) {
    const group = new THREE.Group();

    const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 1.15, 1.25, 7),
        materials.hut
    );

    base.position.y = 0.62;

    const roof = new THREE.Mesh(
        new THREE.ConeGeometry(1.4, 1.7, 7),
        materials.roof
    );

    roof.position.y = 2.05;

    const door = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.8, 0.12),
        materials.wood
    );

    door.position.set(0, 0.4, 1.02);

    group.add(base, roof, door);

    group.position.set(x, terrainHeight(x, z), z);
    group.scale.setScalar(scale);
    group.rotation.y = Math.random() * Math.PI * 2;

    group.traverse(object => {
        if (object.isMesh) {
            object.castShadow = true;
            object.receiveShadow = true;
        }
    });

    scene.add(group);
    return group;
}

function createCamp() {
    const y = terrainHeight(0, 0);

    const base = new THREE.Mesh(
        new THREE.CylinderGeometry(1.3, 1.5, 0.18, 12),
        new THREE.MeshStandardMaterial({ color: 0x665b4b })
    );

    base.position.set(0, y + 0.1, 0);
    scene.add(base);

    for (let i = 0; i < 10; i++) {
        const angle = i / 10 * Math.PI * 2;

        const stone = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.28, 0),
            materials.rock
        );

        stone.position.set(
            Math.cos(angle) * 1.35,
            y + 0.3,
            Math.sin(angle) * 1.35
        );

        scene.add(stone);
    }

    fire = new THREE.Mesh(
        new THREE.ConeGeometry(0.48, 1.5, 7),
        new THREE.MeshStandardMaterial({
            color: 0xff8a26,
            emissive: 0xff4b08,
            emissiveIntensity: 1.4
        })
    );

    fire.position.set(0, y + 0.95, 0);
    scene.add(fire);

    fireLight = new THREE.PointLight(0xff9b43, 3, 13);
    fireLight.position.set(0, y + 2, 0);
    scene.add(fireLight);

    createHut(-5, -4, 1);
    createHut(5, -3, 0.9);
    createHut(2, 6, 0.85);
}

/* =========================================
   HABITANTES DEL CAMPAMENTO
========================================= */

function refreshVillagers() {

    if (!scene) return;

    // Retirar los habitantes anteriores.
    villagers.forEach(villager => {
        scene.remove(villager);
    });

    villagers.length = 0;

    const city = window.getCurrentCity?.();

    const population = Math.min(
        18,
        Math.max(0, Number(city?.population) || 0)
    );

   const cityResidents = Array.isArray(city?.residents)
    ? city.residents
    : [];
   
    const skinMaterial = new THREE.MeshStandardMaterial({
        color: 0xb9825b,
        roughness: 1
    });

    const hairMaterial = new THREE.MeshStandardMaterial({
        color: 0x35271f,
        roughness: 1
    });

    const trousersMaterial = new THREE.MeshStandardMaterial({
        color: 0x514638,
        roughness: 1
    });

    const tunicColors = [
        0x987044,
        0x796044,
        0x9b865d,
        0x665b43,
        0xa07850
    ];

    for (let i = 0; i < population; i++) {

        const person = new THREE.Group();

        const tunicMaterial = new THREE.MeshStandardMaterial({
            color: tunicColors[i % tunicColors.length],
            roughness: 1
        });

        // Cuerpo
        const body = new THREE.Mesh(
            new THREE.CylinderGeometry(
                0.22, 0.29, 0.78, 7
            ),
            tunicMaterial
        );

        body.position.y = 1.05;
        person.add(body);

        // Cabeza
        const head = new THREE.Mesh(
            new THREE.SphereGeometry(0.23, 8, 6),
            skinMaterial
        );

        head.position.y = 1.62;
        person.add(head);

        // Cabello
        const hair = new THREE.Mesh(
            new THREE.SphereGeometry(0.235, 8, 5),
            hairMaterial
        );

        hair.scale.set(1, 0.55, 1);
        hair.position.y = 1.76;
        person.add(hair);

        // Piernas
        const legs = [];

        for (let side = 0; side < 2; side++) {

            const leg = new THREE.Mesh(
                new THREE.CylinderGeometry(
                    0.085, 0.1, 0.48, 6
                ),
                trousersMaterial
            );

            leg.position.set(
                side === 0 ? -0.12 : 0.12,
                0.38,
                0
            );

            person.add(leg);
            legs.push(leg);
        }

        // Brazos
        const arms = [];

        for (let side = 0; side < 2; side++) {

            const arm = new THREE.Mesh(
                new THREE.CylinderGeometry(
                    0.07, 0.085, 0.52, 6
                ),
                tunicMaterial
            );

            arm.position.set(
                side === 0 ? -0.28 : 0.28,
                1.12,
                0
            );

            arm.rotation.z = side === 0 ? -0.18 : 0.18;

            person.add(arm);
            arms.push(arm);
        }

        person.traverse(object => {
            if (object.isMesh) {
                object.castShadow = true;
                object.receiveShadow = true;
            }
        });

        // Distribuir habitantes alrededor del campamento.
        const angle = (i / Math.max(1, population)) *
            Math.PI * 2;

        const radius = 3.5 + Math.random() * 3;

        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;

        person.position.set(
            x,
            terrainHeight(x, z),
            z
        );

        person.userData = {
    residentId: cityResidents[i]?.id || "resident-" + (i + 1),
    residentName: cityResidents[i]?.name || "Habitante",
    targetX: (Math.random() - 0.5) * 12,
    targetZ: (Math.random() - 0.5) * 12,
    speed: 0.7 + Math.random() * 0.35,
    phase: Math.random() * Math.PI * 2,
    legs,
    arms
};

        scene.add(person);
        villagers.push(person);
    }
}


function enterResidentMode(residentId) {

    const person = villagers.find(
        villager =>
            String(villager.userData.residentId) === String(residentId)
    );

    if (!person) {
        console.warn("No se encontró ese habitante.");
        return;
    }

    if (activeGameMode === "resident") {
        exitResidentMode();
    }

    strategyCameraState = {
        yaw: cameraYaw,
        elevation: cameraElevation,
        zoom: cameraZoom,
        target: cameraTarget.clone()
    };

    controlledVillager = person;
    activeGameMode = "resident";

    // Detener el movimiento automático de esta persona.
    person.userData.targetX = person.position.x;
    person.userData.targetZ = person.position.z;

    // Preparar la cámara de exploración.
    cameraElevation = 0.35;

    activeTool = "select";
    clearSelection();

    const overlay = document.getElementById(
        "resident-mode-overlay"
    );

    if (overlay) {
        overlay.hidden = false;
    }

    const label = document.querySelector(".world-label");
    const hint = document.querySelector(".world-hint");

    if (label) {
        label.textContent =
            "🎮 CONTROLANDO A " + person.userData.residentName.toUpperCase();
    }

    if (hint) {
        hint.textContent =
            "WASD para caminar · Q/E para girar la cámara · ESC para volver";
    }

    updateCamera();

    console.log(
        "CITY RUSH: controlando a",
        person.userData.residentName
    );
}


function exitResidentMode() {

    if (activeGameMode !== "resident") return;

    activeGameMode = "civilization";
    controlledVillager = null;
    residentTask = null;
    residentTaskTimer = 0;

    Object.keys(movementKeys).forEach(key => {
        movementKeys[key] = false;
    });

    if (strategyCameraState) {

        cameraYaw = strategyCameraState.yaw;
        cameraElevation = strategyCameraState.elevation;
        cameraZoom = strategyCameraState.zoom;

        cameraTarget.copy(strategyCameraState.target);
    }

    strategyCameraState = null;

    const overlay = document.getElementById(
        "resident-mode-overlay"
    );

    if (overlay) {
        overlay.hidden = true;
    }

    const label = document.querySelector(".world-label");
    const hint = document.querySelector(".world-hint");

    if (label) {
        label.textContent = "🌲 VALLE PREHISTÓRICO";
    }

    if (hint) {
        hint.textContent =
            "Arrastra para moverte · Rueda para zoom · Q/E para girar";
    }

    updateCamera();

    console.log("CITY RUSH: modo civilización.");
}


window.enterResidentMode = enterResidentMode;
window.exitResidentMode = exitResidentMode;

function startResidentGathering(resource) {
    if (!controlledVillager || !resource) return;

    if (resource.depleted || resource.amount <= 0) {
        window.showNotification?.("Este recurso está agotado.");
        return;
    }

    residentTask = resource;
    residentTaskTimer = 0;

    window.showNotification?.(
        "El habitante se dirige al recurso."
    );
}

function updateResidentGathering(delta) {
    if (
        activeGameMode !== "resident" ||
        !controlledVillager ||
        !residentTask
    ) return;

    const person = controlledVillager;
    const task = residentTask;

    if (task.depleted || task.amount <= 0) {
        residentTask = null;
        return;
    }

    const dx = task.x - person.position.x;
    const dz = task.z - person.position.z;
    const distance = Math.hypot(dx, dz);

    if (distance > 1.8) {
        const step = Math.min(3.2 * delta, distance - 1.5);

        person.position.x += dx / distance * step;
        person.position.z += dz / distance * step;

        person.position.y = terrainHeight(
            person.position.x,
            person.position.z
        );

        person.rotation.y = Math.atan2(dx, dz);
        updateCamera();
        return;
    }

    residentTaskTimer += delta;

    if (residentTaskTimer < 2.5) {
        const working = Math.sin(residentTaskTimer * 12) * 0.25;

        person.userData.arms[0].rotation.x = -1 + working;
        person.userData.arms[1].rotation.x = -1 - working;
        return;
    }

    const collected = Math.min(
        3,
        Math.floor(task.amount)
    );

    if (collected <= 0) {
        residentTask = null;
        return;
    }

    task.amount -= collected;

    if (task.amount <= 0) {
        task.amount = 0;
        task.depleted = true;

        if (task.mesh) {
            task.mesh.visible = false;
        }
    }

    window.collectResource?.(
    task.resourceType,
    collected
);

    residentTaskTimer = 0;
    residentTask = null;

    person.userData.arms[0].rotation.x = 0;
    person.userData.arms[1].rotation.x = 0;

    window.showNotification?.(
        "¡Has recolectado " + collected +
        (task.resourceType === "stone" ? " piedras!" : " unidades de alimento!")
    );
}
// Movimiento directo del habitante.
function updateControlledVillager(delta, time) {

    if (
        activeGameMode !== "resident" ||
        !controlledVillager
    ) {
        return;
    }

    const person = controlledVillager;

    let moveX = 0;
    let moveZ = 0;

    // Movimiento relativo a la orientación de la cámara.
    const forwardX = -Math.cos(cameraYaw);
    const forwardZ = -Math.sin(cameraYaw);

    const rightX = Math.sin(cameraYaw);
    const rightZ = -Math.cos(cameraYaw);

    if (movementKeys.w) {
        moveX += forwardX;
        moveZ += forwardZ;
    }

    if (movementKeys.s) {
        moveX -= forwardX;
        moveZ -= forwardZ;
    }

    if (movementKeys.d) {
        moveX += rightX;
        moveZ += rightZ;
    }

    if (movementKeys.a) {
        moveX -= rightX;
        moveZ -= rightZ;
    }

    const length = Math.hypot(moveX, moveZ);

    if (length > 0) {

        moveX /= length;
        moveZ /= length;

        const speed = 4.5;
        const movement = speed * delta;

        const nextX = THREE.MathUtils.clamp(
            person.position.x + moveX * movement,
            -WORLD_LIMIT + 3,
            WORLD_LIMIT - 3
        );

        const nextZ = THREE.MathUtils.clamp(
            person.position.z + moveZ * movement,
            -WORLD_LIMIT + 3,
            WORLD_LIMIT - 3
        );

        // Evitar que el habitante camine dentro del agua.
        if (!isWaterPosition(nextX, nextZ)) {

            person.position.x = nextX;
            person.position.z = nextZ;
        }

        person.rotation.y = Math.atan2(moveX, moveZ);

        const walking = Math.sin(time * 0.014) * 0.48;

        person.userData.legs[0].rotation.x = walking;
        person.userData.legs[1].rotation.x = -walking;

        person.userData.arms[0].rotation.x = -walking * 0.7;
        person.userData.arms[1].rotation.x = walking * 0.7;

    } else {

        person.userData.legs[0].rotation.x = 0;
        person.userData.legs[1].rotation.x = 0;

        person.userData.arms[0].rotation.x = 0;
        person.userData.arms[1].rotation.x = 0;
    }

    person.position.y = terrainHeight(
        person.position.x,
        person.position.z
    );

    // La cámara sigue al personaje.
    updateCamera();
}

// Movimiento de los habitantes.
function updateVillagers(delta, time) {

    villagers.forEach(person => {

        const data = person.userData;
         if (
             activeGameMode === "resident" &&
             person === controlledVillager
            ) {
             return;
         }
       
        const dx = data.targetX - person.position.x;
        const dz = data.targetZ - person.position.z;

        const distance = Math.sqrt(dx * dx + dz * dz);

        if (distance < 0.4) {

            data.targetX = (Math.random() - 0.5) * 14;
            data.targetZ = (Math.random() - 0.5) * 14;

        } else {

            const movement = Math.min(
                data.speed * delta,
                distance
            );

            person.position.x +=
                (dx / distance) * movement;

            person.position.z +=
                (dz / distance) * movement;

            person.rotation.y = Math.atan2(dx, dz);
        }

        person.position.y = terrainHeight(
            person.position.x,
            person.position.z
        );

        const walking = Math.sin(
            time * 0.009 + data.phase
        ) * 0.35;

        data.legs[0].rotation.x = walking;
        data.legs[1].rotation.x = -walking;

        data.arms[0].rotation.x = -walking * 0.6;
        data.arms[1].rotation.x = walking * 0.6;
    });
}


// Permite actualizar los habitantes desde main.js.
window.refreshPopulationVisuals = refreshVillagers;

/* =========================================
   FAUNA DEL PALEOLÍTICO
========================================= */

// Materiales compartidos para optimizar el rendimiento.
const animalMaterials = {
    deer: new THREE.MeshStandardMaterial({
        color: 0x98704b,
        roughness: 1
    }),

    deerDark: new THREE.MeshStandardMaterial({
        color: 0x493323,
        roughness: 1
    }),

    rabbit: new THREE.MeshStandardMaterial({
        color: 0xb5a18a,
        roughness: 1
    }),

    rabbitDark: new THREE.MeshStandardMaterial({
        color: 0x594638,
        roughness: 1
    }),

    boar: new THREE.MeshStandardMaterial({
        color: 0x554034,
        roughness: 1
    }),

    boarDark: new THREE.MeshStandardMaterial({
        color: 0x30251e,
        roughness: 1
    })
};

// Geometrías compartidas.
const animalGeometries = {
    body: new THREE.SphereGeometry(1, 8, 6),
    head: new THREE.SphereGeometry(0.5, 8, 6),
    leg: new THREE.CylinderGeometry(0.09, 0.11, 0.55, 5),
    ear: new THREE.ConeGeometry(0.12, 0.42, 5)
};


// Construye un animal según su especie.
function createAnimalModel(species) {

    const animal = new THREE.Group();

    let mainMaterial;
    let darkMaterial;
    let scale = 1;

    if (species === "deer") {
        mainMaterial = animalMaterials.deer;
        darkMaterial = animalMaterials.deerDark;
        scale = 1.15;
    }

    if (species === "rabbit") {
        mainMaterial = animalMaterials.rabbit;
        darkMaterial = animalMaterials.rabbitDark;
        scale = 0.48;
    }

    if (species === "boar") {
        mainMaterial = animalMaterials.boar;
        darkMaterial = animalMaterials.boarDark;
        scale = 0.85;
    }

    // Cuerpo.
    const body = new THREE.Mesh(
        animalGeometries.body,
        mainMaterial
    );

    body.scale.set(0.75, 0.48, 1.15);
    body.position.set(0, 0.85, 0);
    animal.add(body);

    // Cabeza.
    const head = new THREE.Mesh(
        animalGeometries.head,
        mainMaterial
    );

    if (species === "deer") {
        head.position.set(0, 1.35, 0.82);
        head.scale.set(0.65, 0.8, 0.75);
    }

    if (species === "rabbit") {
        head.position.set(0, 1.05, 0.55);
        head.scale.set(0.8, 0.8, 0.8);
    }

    if (species === "boar") {
        head.position.set(0, 0.95, 0.95);
        head.scale.set(0.9, 0.65, 0.9);
    }

    animal.add(head);

    // Hocico para los jabalíes.
    if (species === "boar") {

        const snout = new THREE.Mesh(
            new THREE.SphereGeometry(0.28, 7, 5),
            darkMaterial
        );

        snout.position.set(0, 0.83, 1.35);
        animal.add(snout);
    }

    // Orejas.
    if (species === "rabbit") {

        for (let side = -1; side <= 1; side += 2) {

            const ear = new THREE.Mesh(
                animalGeometries.ear,
                darkMaterial
            );

            ear.position.set(
                side * 0.2,
                1.55,
                0.48
            );

            ear.rotation.z = side * -0.15;

            animal.add(ear);
        }
    }

    // Patas.
    const legs = [];

    const legCount = species === "rabbit" ? 4 : 4;

    for (let i = 0; i < legCount; i++) {

        const front = i < 2;
        const side = i % 2 === 0 ? -1 : 1;

        const leg = new THREE.Mesh(
            animalGeometries.leg,
            darkMaterial
        );

        const z = front ? 0.58 : -0.58;

        leg.position.set(
            side * 0.34,
            species === "rabbit" ? 0.43 : 0.48,
            z
        );

        if (species === "rabbit") {
            leg.scale.set(0.9, 0.8, 0.9);
        }

        animal.add(leg);
        legs.push(leg);
    }

    // Cuernos sencillos para los ciervos.
    if (species === "deer") {

        for (let side = -1; side <= 1; side += 2) {

            const antler = new THREE.Group();

            const main = new THREE.Mesh(
                new THREE.CylinderGeometry(
                    0.045, 0.07, 0.75, 5
                ),
                darkMaterial
            );

            main.position.y = 0.32;
            main.rotation.z = side * -0.18;

            const branch = new THREE.Mesh(
                new THREE.CylinderGeometry(
                    0.035, 0.045, 0.38, 5
                ),
                darkMaterial
            );

            branch.position.set(
                side * 0.12,
                0.55,
                0
            );

            branch.rotation.z = side * 0.7;

            antler.add(main, branch);

            antler.position.set(
                side * 0.2,
                1.75,
                0.78
            );

            animal.add(antler);
        }
    }

    animal.scale.setScalar(scale);

    animal.traverse(object => {
        if (object.isMesh) {
            object.castShadow = true;
            object.receiveShadow = true;
        }
    });

    animal.userData.legs = legs;
animal.userData.head = head;

return animal;
}




/* =========================================
   ECOSISTEMA Y COMPORTAMIENTO ANIMAL
========================================= */

// Evitar que los animales aparezcan dentro del agua.
function isWaterPosition(x, z) {

    const riverDistance = Math.abs(
        z + 15 + Math.sin(x * 0.08) * 4
    );

    if (riverDistance < 5) return true;

    const lakeDistance =
        Math.pow((x - 35) / 13.5, 2) +
        Math.pow((z - 29) / 8, 2);

    return lakeDistance < 1.2;
}


// Buscar una posición válida para la fauna.
function getAnimalSpawnPosition() {

    for (let attempt = 0; attempt < 100; attempt++) {

const x = (Math.random() - 0.5) * WORLD_SIZE * 0.85;
const z = (Math.random() - 0.5) * WORLD_SIZE * 0.85;

        if (Math.sqrt(x * x + z * z) < 14) continue;
        if (isWaterPosition(x, z)) continue;

        return { x, z };
    }

    return { x: -30, z: 30 };
}


/* =========================================
   VEGETACIÓN Y ALIMENTO
========================================= */

const foodMaterials = {
    grass: new THREE.MeshStandardMaterial({
        color: 0x729d4c,
        roughness: 1
    }),

    leaves: new THREE.MeshStandardMaterial({
        color: 0x426b35,
        roughness: 1
    }),

    roots: new THREE.MeshStandardMaterial({
        color: 0x92734c,
        roughness: 1
    })
};


// Crear una zona visual de alimento.
function createFoodPatch(x, z, type) {

    const patch = new THREE.Group();

    const material = foodMaterials[type];

    const geometry = new THREE.SphereGeometry(
        0.45,
        6,
        5
    );

    for (let i = 0; i < 5; i++) {

        const plant = new THREE.Mesh(
            geometry,
            material
        );

        plant.position.set(
            (Math.random() - 0.5) * 1.8,
            0.25 + Math.random() * 0.15,
            (Math.random() - 0.5) * 1.8
        );

        plant.scale.set(
            0.8 + Math.random() * 0.5,
            0.45 + Math.random() * 0.5,
            0.8 + Math.random() * 0.5
        );

        patch.add(plant);
    }

    patch.position.set(
        x,
        terrainHeight(x, z),
        z
    );

    scene.add(patch);

    const foodPatch = {
    x,
    z,
    type,
    resourceType: "food",
    amount: 25 + Math.random() * 15,
    maxAmount: 40,
    mesh: patch
};

patch.userData.resourcePatch = foodPatch;

    foodPatches.push(foodPatch);

    return foodPatch;
}


// Distribuir alimento por el valle.
function createFoodPatches() {

    if (foodPatches.length > 0) return;

    const types = [
        "grass",
        "grass",
        "leaves",
        "roots"
    ];

    let created = 0;
    let attempts = 0;

    while (created < 28 && attempts < 300) {

        attempts++;

const x = (Math.random() - 0.5) * WORLD_SIZE * 0.85;
const z = (Math.random() - 0.5) * WORLD_SIZE * 0.85;

        if (Math.sqrt(x * x + z * z) < 17) continue;
        if (isWaterPosition(x, z)) continue;

        const type = types[
            Math.floor(Math.random() * types.length)
        ];

        createFoodPatch(x, z, type);

        created++;
    }

    console.log(
        "CITY RUSH: zonas de alimento creadas:",
        foodPatches.length
    );
}


// Preferencias alimenticias de cada especie.
function getAnimalDiet(species) {

    if (species === "deer") {
        return ["grass", "leaves"];
    }

    if (species === "rabbit") {
        return ["grass"];
    }

    if (species === "boar") {
        return ["roots", "leaves"];
    }

    return ["grass"];
}


// Buscar la zona de alimento más cercana.
function findNearestFoodPatch(group) {

    const diet = getAnimalDiet(group.species);

    let nearest = null;
    let nearestDistance = Infinity;

    foodPatches.forEach(patch => {

        if (patch.amount < 3) return;
        if (!diet.includes(patch.type)) return;

        const dx = patch.x - group.centerX;
        const dz = patch.z - group.centerZ;

        const distance = Math.sqrt(
            dx * dx + dz * dz
        );

        if (distance < nearestDistance) {
            nearestDistance = distance;
            nearest = patch;
        }
    });

    return nearest;
}


// Regeneración lenta de la vegetación.
function regenerateFood(delta) {

    foodPatches.forEach(patch => {

        patch.amount = Math.min(
            patch.maxAmount,
            patch.amount + delta * 0.18
        );

        patch.mesh.visible = patch.amount > 1;
    });
}


/* =========================================
   AGUA Y PUNTOS PARA BEBER
========================================= */

// Buscar una orilla cercana del río o del lago.
function findNearestWaterPoint(x, z) {

    let nearest = null;
    let nearestDistance = Infinity;

    // Orillas del río.
    for (let riverX = -55; riverX <= 55; riverX += 2) {

        const riverZ =
            -15 - Math.sin(riverX * 0.08) * 4;

        for (const side of [-1, 1]) {

            const candidate = {
                x: riverX,
                z: riverZ + side * 5.6
            };

            const dx = candidate.x - x;
            const dz = candidate.z - z;

            const distance = Math.sqrt(
                dx * dx + dz * dz
            );

            if (distance < nearestDistance) {
                nearestDistance = distance;
                nearest = candidate;
            }
        }
    }

    // Orilla del lago.
    for (let angle = 0; angle < Math.PI * 2; angle += 0.2) {

        const candidate = {
            x: 35 + Math.cos(angle) * 15.5,
            z: 29 + Math.sin(angle) * 9.5
        };

        const dx = candidate.x - x;
        const dz = candidate.z - z;

        const distance = Math.sqrt(
            dx * dx + dz * dz
        );

        if (distance < nearestDistance) {
            nearestDistance = distance;
            nearest = candidate;
        }
    }

    return nearest;
}


/* =========================================
   GRUPOS DE ANIMALES
========================================= */

// Crear un grupo de animales de la misma especie.
function createAnimalGroup(species, count, id) {

    const center = getAnimalSpawnPosition();

    const group = {
        id,
        species,
        members: [],

        centerX: center.x,
        centerZ: center.z,

        targetX: center.x,
        targetZ: center.z,

        state: "idle",
        timer: 2 + Math.random() * 3,
        decisionTimer: 2,

        currentPatch: null,

        speed:
            species === "deer" ? 1.5 :
            species === "rabbit" ? 2.1 : 0.9
    };

    for (let i = 0; i < count; i++) {

        const animal = createAnimalModel(species);

        const angle = i * 2.4;
        const radius = i === 0 ? 0 : 1 + Math.random();

        const offset = {
            x: Math.cos(angle) * radius,
            z: Math.sin(angle) * radius
        };

        animal.position.set(
            center.x + offset.x,
            terrainHeight(
                center.x + offset.x,
                center.z + offset.z
            ),
            center.z + offset.z
        );

        animal.userData = {
            ...animal.userData,

            species,
            group,
            offset,

            phase: Math.random() * Math.PI * 2,

            needs: {
                hunger: 15 + Math.random() * 25,
                thirst: 10 + Math.random() * 25,
                fatigue: 10 + Math.random() * 20
            }
        };

        group.members.push(animal);
        wildAnimals.push(animal);

        scene.add(animal);
    }

    wildlifeGroups.push(group);
}


// Crear la fauna inicial.
function createWildlife() {

    if (wildAnimals.length > 0) return;

    createAnimalGroup("deer", 5, "manada-ciervos");

    createAnimalGroup("rabbit", 2, "conejos-1");
    createAnimalGroup("rabbit", 2, "conejos-2");
    createAnimalGroup("rabbit", 2, "conejos-3");

    createAnimalGroup("boar", 3, "grupo-jabalies");

    console.log(
        "CITY RUSH: ecosistema inicializado.",
        wildlifeGroups.length,
        "grupos y",
        wildAnimals.length,
        "animales."
    );
}


/* =========================================
   NECESIDADES DE LOS ANIMALES
========================================= */

// Calcular las necesidades medias de un grupo.
function getGroupNeeds(group) {

    const total = {
        hunger: 0,
        thirst: 0,
        fatigue: 0
    };

    group.members.forEach(animal => {

        total.hunger += animal.userData.needs.hunger;
        total.thirst += animal.userData.needs.thirst;
        total.fatigue += animal.userData.needs.fatigue;

    });

    const count = Math.max(1, group.members.length);

    return {
        hunger: total.hunger / count,
        thirst: total.thirst / count,
        fatigue: total.fatigue / count
    };
}


// Elegir un destino de paseo.
function chooseWildlifeDestination(group) {

    for (let attempt = 0; attempt < 60; attempt++) {

        const angle = Math.random() * Math.PI * 2;
        const distance = 7 + Math.random() * 14;

        const x =
            group.centerX + Math.cos(angle) * distance;

        const z =
            group.centerZ + Math.sin(angle) * distance;

        if (Math.abs(x) > 46 || Math.abs(z) > 46) continue;
        if (isWaterPosition(x, z)) continue;
        if (Math.sqrt(x * x + z * z) < 14) continue;

        group.targetX = x;
        group.targetZ = z;
        group.state = "walking";
        group.currentPatch = null;

        return;
    }

    group.state = "resting";
    group.timer = 3;
}


// Dirigir un grupo hacia una zona de alimento.
function sendGroupToFood(group, patch) {

    if (!patch) return false;

    group.targetX = patch.x;
    group.targetZ = patch.z;

    group.currentPatch = patch;
    group.state = "walking_food";

    return true;
}


// Dirigir un grupo hacia el agua.
function sendGroupToWater(group) {

    const waterPoint = findNearestWaterPoint(
        group.centerX,
        group.centerZ
    );

    if (!waterPoint) return false;

    group.targetX = waterPoint.x;
    group.targetZ = waterPoint.z;

    group.currentPatch = null;
    group.state = "walking_water";

    return true;
}


// Decidir qué necesita hacer el grupo.
function decideWildlifeActivity(group) {

    const needs = getGroupNeeds(group);

    // La sed tiene prioridad.
    if (needs.thirst > 48) {
        if (sendGroupToWater(group)) return;
    }

    // Buscar alimento.
    if (needs.hunger > 52) {

        const patch = findNearestFoodPatch(group);

        if (patch) {
            sendGroupToFood(group, patch);
            return;
        }
    }

    // Descansar cuando el cansancio es elevado.
    if (needs.fatigue > 72) {

        group.state = "resting";
        group.timer = 5 + Math.random() * 5;

        return;
    }

    // Si no tienen necesidades urgentes, exploran.
    chooseWildlifeDestination(group);
}


/* =========================================
   ACTUALIZACIÓN DEL ECOSISTEMA
========================================= */

function updateWildlife(delta, time) {

    if (delta <= 0) return;

    regenerateFood(delta);

    wildlifeGroups.forEach(group => {

        const needs = getGroupNeeds(group);

        // Las necesidades aumentan poco a poco.
        group.members.forEach(animal => {

            const animalNeeds = animal.userData.needs;

            animalNeeds.hunger = Math.min(
                100,
                animalNeeds.hunger + delta * 0.55
            );

            animalNeeds.thirst = Math.min(
                100,
                animalNeeds.thirst + delta * 0.75
            );

            if (group.state.startsWith("walking")) {
                animalNeeds.fatigue = Math.min(
                    100,
                    animalNeeds.fatigue + delta * 0.35
                );
            }
        });


        // Caminar hacia un destino.
        if (group.state.startsWith("walking")) {

            const dx = group.targetX - group.centerX;
            const dz = group.targetZ - group.centerZ;

            const distance = Math.sqrt(
                dx * dx + dz * dz
            );

            if (distance < 0.8) {

                if (group.state === "walking_food") {
                    group.state = "eating";
                }

                else if (group.state === "walking_water") {
                    group.state = "drinking";
                }

                else {
                    group.state = "idle";
                    group.decisionTimer = 3;
                }

            } else {

                const movement = Math.min(
                    group.speed * delta,
                    distance
                );

                group.centerX +=
                    (dx / distance) * movement;

                group.centerZ +=
                    (dz / distance) * movement;
            }
        }


        // Comer vegetación.
        if (group.state === "eating") {

            const patch = group.currentPatch;

            if (!patch || patch.amount <= 1) {

                group.currentPatch = null;
                group.state = "idle";
                group.decisionTimer = 0.5;

            } else {

                const consumption =
                    delta * group.members.length * 0.55;

                patch.amount = Math.max(
                    0,
                    patch.amount - consumption
                );

                group.members.forEach(animal => {

                    animal.userData.needs.hunger = Math.max(
                        0,
                        animal.userData.needs.hunger - delta * 7
                    );

                });

                if (getGroupNeeds(group).hunger < 22) {
                    group.state = "idle";
                    group.decisionTimer = 2;
                    group.currentPatch = null;
                }
            }
        }


        // Beber agua.
        if (group.state === "drinking") {

            group.members.forEach(animal => {

                animal.userData.needs.thirst = Math.max(
                    0,
                    animal.userData.needs.thirst - delta * 12
                );

            });

            if (getGroupNeeds(group).thirst < 18) {

                group.state = "idle";
                group.decisionTimer = 2;
            }
        }


        // Descansar.
        if (group.state === "resting") {

            group.members.forEach(animal => {

                animal.userData.needs.fatigue = Math.max(
                    0,
                    animal.userData.needs.fatigue - delta * 8
                );

            });

            group.timer -= delta;

            if (
                group.timer <= 0 &&
                getGroupNeeds(group).fatigue < 35
            ) {
                group.state = "idle";
                group.decisionTimer = 2;
            }
        }


        // Tomar decisiones periódicamente.
        if (group.state === "idle") {

            group.decisionTimer -= delta;

            if (group.decisionTimer <= 0) {
                decideWildlifeActivity(group);
            }
        }


        // Orientación del grupo.
        const heading = Math.atan2(
            group.targetX - group.centerX,
            group.targetZ - group.centerZ
        );


        // Animación individual.
        group.members.forEach(animal => {

            const data = animal.userData;
            const offset = data.offset;

            const offsetX =
                offset.x * Math.cos(heading) +
                offset.z * Math.sin(heading);

            const offsetZ =
                -offset.x * Math.sin(heading) +
                offset.z * Math.cos(heading);

            const desiredX = group.centerX + offsetX;
            const desiredZ = group.centerZ + offsetZ;

            const followSpeed = Math.min(
                1,
                delta * 3
            );

            animal.position.x +=
                (desiredX - animal.position.x) * followSpeed;

            animal.position.z +=
                (desiredZ - animal.position.z) * followSpeed;

            animal.position.y = terrainHeight(
                animal.position.x,
                animal.position.z
            );

            animal.rotation.y = heading;


            // Animación de las patas.
            let walking = 0;

            if (group.state.startsWith("walking")) {

                walking =
                    Math.sin(time * 0.008 + data.phase) * 0.35;
            }

            data.legs.forEach((leg, index) => {

                leg.rotation.x =
                    walking * (index % 2 === 0 ? 1 : -1);

            });


            // Movimiento de la cabeza según la actividad.
            if (data.head) {

                if (
                    group.state === "eating" ||
                    group.state === "drinking"
                ) {

                    data.head.rotation.x =
                        0.25 +
                        Math.sin(time * 0.003 + data.phase) * 0.08;

                } else if (group.state === "resting") {

                    data.head.rotation.x = 0.12;

                } else {

                    data.head.rotation.x = 0;
                }
            }

        });

    });
}


/* =========================================
   FIN DEL ECOSISTEMA
========================================= */



/* =========================================
   ILUMINACIÓN
========================================= */

function createLighting() {
    scene.add(new THREE.HemisphereLight(
        0xd9efff, 0x465b36, 2.1
    ));

    const sunlight = new THREE.DirectionalLight(
        0xfff0d2, 3
    );

    sunlight.position.set(-35, 65, 35);
    sunlight.castShadow = true;
    sunlight.shadow.mapSize.set(2048, 2048);
    sunlight.shadow.camera.left = -75;
    sunlight.shadow.camera.right = 75;
    sunlight.shadow.camera.top = 75;
    sunlight.shadow.camera.bottom = -75;
    sunlight.shadow.normalBias = 0.04;

    scene.add(sunlight);
}

/* =========================================
   CÁMARA
========================================= */


function updateCamera() {

    if (!camera) return;

    if (
        activeGameMode === "resident" &&
        controlledVillager
    ) {

        const person = controlledVillager;

        camera.zoom = 1.45;

        const distance = 14;

        const horizontal =
            distance * Math.cos(cameraElevation);

        const vertical =
            distance * Math.sin(cameraElevation);

        cameraTarget.set(
            person.position.x,
            person.position.y + 1.2,
            person.position.z
        );

        camera.position.set(
            person.position.x +
                Math.cos(cameraYaw) * horizontal,

            person.position.y + 1.2 + vertical,

            person.position.z +
                Math.sin(cameraYaw) * horizontal
        );

        camera.lookAt(cameraTarget);
        camera.updateProjectionMatrix();

        return;
    }

    // Cámara estratégica original.
    camera.zoom = cameraZoom;

    const distance = 95;

    const horizontal = distance * Math.cos(cameraElevation);
    const vertical = distance * Math.sin(cameraElevation);

    camera.position.set(
        cameraTarget.x + Math.cos(cameraYaw) * horizontal,
        cameraTarget.y + vertical,
        cameraTarget.z + Math.sin(cameraYaw) * horizontal
    );

    camera.lookAt(cameraTarget);
    camera.updateProjectionMatrix();
}


function resetCamera() {
    cameraYaw = Math.PI / 4;
    cameraElevation = Math.PI / 4.2;
    cameraZoom = 1;
    cameraTarget.set(0, 0, 0);
    updateCamera();
}

function rotateCamera() {
    cameraYaw += Math.PI / 2;
    updateCamera();
}

function moveCamera(event) {
    if (!dragging || !camera) return;

    const dx = event.clientX - lastPointer.x;
    const dy = event.clientY - lastPointer.y;

    lastPointer.x = event.clientX;
    lastPointer.y = event.clientY;

    camera.updateMatrixWorld();

    const right = new THREE.Vector3()
        .setFromMatrixColumn(camera.matrixWorld, 0)
        .normalize();

    const forward = new THREE.Vector3();
    camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();

    const units = 0.075 / cameraZoom;

    cameraTarget.addScaledVector(right, -dx * units);
    cameraTarget.addScaledVector(forward, dy * units);

   cameraTarget.x = THREE.MathUtils.clamp(
    cameraTarget.x,
    -WORLD_LIMIT + 8,
    WORLD_LIMIT - 8
);

cameraTarget.z = THREE.MathUtils.clamp(
    cameraTarget.z,
    -WORLD_LIMIT + 8,
    WORLD_LIMIT - 8
);

    updateCamera();
}

/* =========================================
   PARCELAS Y SELECCIÓN
========================================= */

function snapPosition(value) {
    return Math.round(value / CELL_SIZE) * CELL_SIZE;
}

function getGroundPoint(event) {
    const rect = canvas.getBoundingClientRect();

    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(pointer, camera);

const hits = raycaster.intersectObjects(
    terrain.children,
    false
);
   
    return hits.length ? hits[0].point : null;
}

function createMarker(color = 0x72ffd0) {
    const marker = new THREE.Mesh(
        new THREE.PlaneGeometry(CELL_SIZE, CELL_SIZE),
        new THREE.MeshBasicMaterial({
            color,
            transparent: true,
            opacity: 0.35,
            side: THREE.DoubleSide,
            depthWrite: false
        })
    );

    marker.rotation.x = -Math.PI / 2;
    marker.position.y = 0.12;
    marker.visible = false;
    scene.add(marker);

    return marker;
}

function getCellKey(x, z) {
    return `${x}:${z}`;
}

function occupied(x, z) {
    return objects.some(item =>
        item.userData.cellX === x &&
        item.userData.cellZ === z
    );
}

function updatePlacementMarker(event) {
    if (!placementMarker) return;

    const point = getGroundPoint(event);

    if (!point) {
        placementMarker.visible = false;
        return;
    }

    const x = snapPosition(point.x);
    const z = snapPosition(point.z);

    placementMarker.position.set(
        x,
        terrainHeight(x, z) + 0.15,
        z
    );

    placementMarker.material.color.set(
        occupied(x, z) ? 0xff5555 : 0x72ffd0
    );

    placementMarker.visible = activeTool !== "select";
}

/* =========================================
   EDIFICIOS
========================================= */

function makeBuilding(type, x, z, rotation = 0) {
    const group = new THREE.Group();
    const y = terrainHeight(x, z);

    if (type === "shelter") {
        const base = new THREE.Mesh(
            new THREE.ConeGeometry(1.35, 2.5, 6),
            materials.hut
        );

        base.position.y = 1.25;
        group.add(base);

        const entrance = new THREE.Mesh(
            new THREE.BoxGeometry(0.55, 0.9, 0.15),
            materials.wood
        );

        entrance.position.set(0, 0.45, 1.05);
        group.add(entrance);
    }

    if (type === "storage") {
        const base = new THREE.Mesh(
            new THREE.BoxGeometry(2.2, 1.2, 1.8),
            materials.wood
        );

        base.position.y = 0.6;
        group.add(base);

        const roof = new THREE.Mesh(
            new THREE.ConeGeometry(1.65, 1.1, 4),
            materials.roof
        );

        roof.rotation.y = Math.PI / 4;
        roof.position.y = 1.7;
        group.add(roof);
    }

    if (type === "campfire") {
        const stones = new THREE.Group();

        for (let i = 0; i < 8; i++) {
            const angle = i / 8 * Math.PI * 2;

            const stone = new THREE.Mesh(
                new THREE.DodecahedronGeometry(0.3, 0),
                materials.rock
            );

            stone.position.set(
                Math.cos(angle) * 0.8,
                0.2,
                Math.sin(angle) * 0.8
            );

            stones.add(stone);
        }

        const flame = new THREE.Mesh(
            new THREE.ConeGeometry(0.45, 1.2, 7),
            new THREE.MeshStandardMaterial({
                color: 0xff8a26,
                emissive: 0xff4b08,
                emissiveIntensity: 1.2
            })
        );

        flame.position.y = 0.8;
        group.add(stones, flame);
    }

    if (type === "gathering") {
        const platform = new THREE.Mesh(
            new THREE.BoxGeometry(2.5, 0.18, 2),
            materials.wood
        );

        platform.position.y = 0.15;
        group.add(platform);

        for (let i = 0; i < 3; i++) {
            const log = new THREE.Mesh(
                new THREE.CylinderGeometry(0.13, 0.13, 1.4, 7),
                materials.wood
            );

            log.rotation.z = Math.PI / 2;
            log.position.set(0, 0.4 + i * 0.18, -0.4);
            group.add(log);
        }
    }

    group.position.set(x, y, z);
    group.rotation.y = rotation;

    group.traverse(child => {
        if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
        }
    });

    group.userData = {
        building: true,
        type,
        name: BUILDINGS[type].name,
        cellX: x,
        cellZ: z
    };

    return group;
}

function getResources() {
    const city = window.getCurrentCity?.();

    if (!city) return null;

    city.resources ??= {
        wood: 30, stone: 20, food: 50, fiber: 15
    };

    return city.resources;
}

function canPay(cost) {

    const resources = getResources();

    if (!resources) {
        window.showNotification?.(
            "ERROR: el motor no encuentra tu partida."
        );
        return false;
    }

    const missing = Object.entries(cost)
        .filter(([key, amount]) =>
            Number(resources[key] ?? 0) < amount
        );

    if (missing.length > 0) {

        const details = missing.map(([key, amount]) =>
            key + ": tienes " + (resources[key] ?? 0) +
            " / necesitas " + amount
        ).join(" | ");

        window.showNotification?.(
            "Recursos insuficientes: " + details
        );

        console.log("Recursos actuales:", resources);
        console.log("Coste del edificio:", cost);

        return false;
    }

    return true;
}

function payCost(cost) {
    const resources = getResources();

    Object.entries(cost).forEach(([key, amount]) => {
        resources[key] = (resources[key] ?? 0) - amount;
    });

    window.updateResourceDisplay?.();
}

function refundCost(cost) {
    const resources = getResources();

    Object.entries(cost).forEach(([key, amount]) => {
        resources[key] = (resources[key] ?? 0) + amount;
    });

    window.updateResourceDisplay?.();
}

function placeBuilding(x, z) {
    const definition = BUILDINGS[activeTool];

    if (!definition) return;

    if (occupied(x, z)) {
        window.showNotification?.("Esta parcela ya está ocupada.");
        return;
    }

    if (!canPay(definition)) {
        window.showNotification?.("No tienes suficientes recursos.");
        return;
    }

    payCost(definition);

    const group = makeBuilding(
        activeTool, x, z, buildRotation
    );

    scene.add(group);
    objects.push(group);

    const city = window.getCurrentCity?.();

    city.buildings.push({
        type: activeTool,
        x,
        z,
        rotation: buildRotation
    });

    window.refreshCitySave?.();
    window.updatePopulationDisplay?.();
    window.showNotification?.(
        definition.name + " construido."
    );

    selectObject(group);
}

/* =========================================
   CARGAR CONSTRUCCIONES GUARDADAS
========================================= */

function loadBuildings() {
    const city = window.getCurrentCity?.();

    if (!city || !Array.isArray(city.buildings)) return;

    city.buildings.forEach(saved => {
        if (!BUILDINGS[saved.type]) return;

        const x = snapPosition(saved.x);
        const z = snapPosition(saved.z);

        if (occupied(x, z)) return;

        const group = makeBuilding(
            saved.type, x, z, saved.rotation || 0
        );

        scene.add(group);
        objects.push(group);
    });
      window.updatePopulationDisplay?.();
}

/* =========================================
   SELECCIONAR Y DEMOLER
========================================= */

function clearSelection() {
    if (selectedMarker) {
        scene.remove(selectedMarker);
        selectedMarker.geometry.dispose();
        selectedMarker.material.dispose();
        selectedMarker = null;
    }

    selectedObject = null;
}

function selectObject(object) {
    clearSelection();

    selectedObject = object;

    const box = new THREE.Box3().setFromObject(object);
    const size = box.getSize(new THREE.Vector3());

    selectedMarker = new THREE.Mesh(
        new THREE.RingGeometry(1.1, 1.28, 32),
        new THREE.MeshBasicMaterial({
            color: 0xffe27a,
            side: THREE.DoubleSide
        })
    );

    selectedMarker.rotation.x = -Math.PI / 2;
    selectedMarker.scale.set(
        Math.max(1, size.x / 2),
        Math.max(1, size.z / 2),
        1
    );

    selectedMarker.position.set(
        object.position.x,
        terrainHeight(object.position.x, object.position.z) + 0.2,
        object.position.z
    );

    scene.add(selectedMarker);

    window.showNotification?.(
        object.userData.name || "Objeto seleccionado"
    );
}

function removeBuilding(object) {
    const city = window.getCurrentCity?.();

    if (!city || !object.userData.building) return;

    const definition = BUILDINGS[object.userData.type];

    if (definition) {
        refundCost(definition);
    }

    city.buildings = city.buildings.filter(item =>
        !(item.x === object.userData.cellX &&
          item.z === object.userData.cellZ)
    );

    scene.remove(object);

    const index = objects.indexOf(object);
    if (index >= 0) objects.splice(index, 1);

    clearSelection();

    window.refreshCitySave?.();
window.updatePopulationDisplay?.();

window.showNotification?.(
    "Construcción retirada. Recursos recuperados."
);
}

function handleWorldClick(event) {
    const point = getGroundPoint(event);

    if (!point) return;

    const x = snapPosition(point.x);
    const z = snapPosition(point.z);

    if (Math.abs(x) > WORLD_LIMIT || Math.abs(z) > WORLD_LIMIT) {
        return;
    }

    if (activeTool === "select") {
        const rect = canvas.getBoundingClientRect();

        pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

        raycaster.setFromCamera(pointer, camera);

        const hits = raycaster.intersectObjects(objects, true);

        if (hits.length) {
            let target = hits[0].object;

            while (target.parent && !target.userData.building) {
                target = target.parent;
            }

            if (target.userData.building) {
                selectObject(target);
                return;
            }
        }

        clearSelection();
        return;
    }

    if (activeTool === "remove") {
        const rect = canvas.getBoundingClientRect();

        pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

        raycaster.setFromCamera(pointer, camera);

        const hits = raycaster.intersectObjects(objects, true);

        if (hits.length) {
            let target = hits[0].object;

            while (target.parent && !target.userData.building) {
                target = target.parent;
            }

            if (target.userData.building) {
                removeBuilding(target);
            }
        }

        return;
    }

    if (BUILDINGS[activeTool]) {
        placeBuilding(x, z);
    }
}

/* =========================================
   CONTROLES
========================================= */
function handleResidentWorldClick(event) {
    if (!camera || !scene || !controlledVillager) return;

    const rect = canvas.getBoundingClientRect();

    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(pointer, camera);

    const hits = raycaster.intersectObjects(scene.children, true);

    for (const hit of hits) {
        const object = hit.object;

        // Zonas de alimento.
        let parent = object;

        while (parent) {
            if (parent.userData?.resourcePatch) {
                const patch = parent.userData.resourcePatch;

                if (patch.amount > 0) {
                    startResidentGathering(patch);
                }

                return;
            }

            parent = parent.parent;
        }

        // Piedras de los grupos InstancedMesh.
        if (
            object.isInstancedMesh &&
            object.userData.resourceType === "stone" &&
            hit.instanceId !== undefined
        ) {
            const node = object.userData.resourceNodes?.find(
                item => item.instanceId === hit.instanceId
            );

            if (node && !node.depleted && node.amount > 0) {
                startResidentGathering(node);
                return;
            }
        }
    }
}

function setupControls() {
    if (canvas.dataset.controlsReady === "true") return;
    canvas.dataset.controlsReady = "true";

    canvas.addEventListener("pointerdown", event => {
       if (activeGameMode === "resident") return;
        if (event.button !== 0) return;

        dragging = true;
        pointerStart = { x: event.clientX, y: event.clientY };
        lastPointer = { x: event.clientX, y: event.clientY };

        canvas.setPointerCapture(event.pointerId);
    });

    canvas.addEventListener("pointermove", event => {
        if (dragging) {
            moveCamera(event);
        } else {
            updatePlacementMarker(event);
        }
    });

    canvas.addEventListener("pointerup", event => {
       if (activeGameMode === "resident") {
    handleResidentWorldClick(event);
    return;
}
       
        if (!dragging) return;

        const dx = event.clientX - pointerStart.x;
        const dy = event.clientY - pointerStart.y;

        dragging = false;

        if (Math.hypot(dx, dy) < 5) {
            handleWorldClick(event);
        }
    });

    canvas.addEventListener("pointercancel", () => {
        dragging = false;
    });

    canvas.addEventListener("wheel", event => {
        event.preventDefault();

        cameraZoom *= event.deltaY < 0 ? 1.12 : 1 / 1.12;
        cameraZoom = THREE.MathUtils.clamp(cameraZoom, 0.55, 4.0);

        updateCamera();
    }, { passive: false });

    window.addEventListener("keydown", event => {
        const tag = event.target?.tagName;

        if (["INPUT", "TEXTAREA", "SELECT"].includes(tag)) return;
       
         const key = event.key.toLowerCase();

         if (
             activeGameMode === "resident" &&
             ["w", "a", "s", "d"].includes(key)
) {
    movementKeys[key] = true;
    event.preventDefault();
    return;
}
       
        if (event.key.toLowerCase() === "q" || event.key === "ArrowLeft") {
            rotateCamera();
        }

        if (event.key.toLowerCase() === "e" || event.key === "ArrowRight") {
            cameraYaw -= Math.PI / 2;
            updateCamera();
        }

        if (event.key === "Escape") {

    if (activeGameMode === "resident") {
        exitResidentMode();
    } else {
        window.cancelBuildTool();
    }
}
    });
window.addEventListener("keyup", event => {

    const key = event.key.toLowerCase();

    if (Object.prototype.hasOwnProperty.call(movementKeys, key)) {
        movementKeys[key] = false;
    }
});

window.addEventListener("blur", () => {

    Object.keys(movementKeys).forEach(key => {
        movementKeys[key] = false;
    });
});
}

/* =========================================
   HERRAMIENTAS DE CONSTRUCCIÓN
========================================= */

window.selectBuildTool = function(tool) {
    if (tool !== "select" && tool !== "remove" && !BUILDINGS[tool]) {
        return;
    }

    activeTool = tool;
    clearSelection();

    document.querySelectorAll(".build-button").forEach(button => {
        button.classList.remove("active");
    });

    const buttons = [...document.querySelectorAll(".build-button")];

    const toolOrder = [
        "select", "remove", "shelter",
        "storage", "campfire", "gathering"
    ];

    const index = toolOrder.indexOf(tool);

    if (index >= 0) {
        buttons[index]?.classList.add("active");
    }

    if (placementMarker) {
        placementMarker.visible = tool !== "select";
    }

    const names = {
        select: "Seleccionar",
        remove: "Retirar construcciones",
        shelter: "Construir refugio",
        storage: "Construir almacén",
        campfire: "Construir hoguera",
        gathering: "Construir zona de trabajo"
    };

    window.showNotification?.(names[tool] || "Herramienta seleccionada");
};

window.cancelBuildTool = function() {
    window.selectBuildTool("select");
};

window.rotateBuilding = function() {
    buildRotation += Math.PI / 2;

    if (buildRotation >= Math.PI * 2) {
        buildRotation = 0;
    }

    window.showNotification?.("Orientación de construcción cambiada.");
};

window.resetCamera = resetCamera;

/* =========================================
   TAMAÑO DEL CANVAS
========================================= */

function resizeWorld() {
    if (!renderer || !camera || !canvas) return;

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    if (!width || !height) return;

    renderer.setSize(width, height, false);

    camera.left = -width / height * 28;
    camera.right = width / height * 28;
    camera.top = 28;
    camera.bottom = -28;

    camera.updateProjectionMatrix();
}

/* =========================================
   ANIMACIÓN
========================================= */

function animate(time) {
    if (!renderer || !scene || !camera) return;
const delta = lastAnimationTime
    ? Math.min((time - lastAnimationTime) / 1000, 0.05)
    : 0;

lastAnimationTime = time;

updateControlledVillager(delta, time);
updateResidentGathering(delta);
updateVillagers(delta, time);
updateWildlife(delta, time);
updateWindVegetation(time);
   
    if (fire && fireLight) {
        fire.scale.y = 1 + Math.sin(time * 0.008) * 0.08;
        fireLight.intensity = 2.7 + Math.sin(time * 0.01) * 0.35;
    }

    waterObjects.forEach((water, index) => {

    const baseY = water.userData.baseY ?? 0;

    water.position.y =
        baseY +
        Math.sin(time * 0.0015 + index) * 0.018;

});

    renderer.render(scene, camera);
}

/* =========================================
   INICIAR MUNDO
========================================= */

function initCityWorld() {
    canvas = document.getElementById("city-canvas");

    if (!canvas) {
        console.error("CITY RUSH: No se encontró city-canvas.");
        return;
    }

    if (worldInitialized) {
        resizeWorld();
        updateCamera();
        return;
    }

const city = window.getCurrentCity?.();

const dimension = Number(city?.mapDimension) || 60;

WORLD_LIMIT = Math.max(
    60,
    Math.round(dimension * 1.1)
);

WORLD_SIZE = WORLD_LIMIT * 2;
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x9ec9d9);
    scene.fog = new THREE.Fog(0x9ec9d9, 180, 360);
   
   camera = new THREE.OrthographicCamera(
        -28, 28, 28, -28, 0.1, 600
    );

    renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        powerPreference: "high-performance"
    });

    renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, 1.5)
    );

    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
   
   // SISTEMA DE MODELOS 3D
assetManager = createAssetManager();

assetLibrary = createAssetLibrary();

// Acceso a los sistemas de recursos 3D.
window.CITY_RUSH_ASSETS = assetManager;
window.CITY_RUSH_LIBRARY = assetLibrary;

console.log(
    "CITY RUSH: biblioteca 3D preparada.",
    assetLibrary.getStats()
);

console.log(
    "CITY RUSH: sistema de modelos 3D preparado."
);

createLighting();
createTerrain();
createWater();
createForests();
createNaturalVegetation();
createSpecialPlants();
createEcosystemVegetation();
createFoodPatches();
createRocks();
createWildlife();
createCamp();

// Cargar una única roca 3D real de prueba.
loadRealisticRockTest();

// Cargar un único árbol 3D real de prueba.
loadRealisticPineTest();

    placementMarker = createMarker();

    updateCamera();
    setupControls();
    resizeWorld();
    loadBuildings();

    const observer = new ResizeObserver(resizeWorld);
    observer.observe(canvas.parentElement);

    const label = document.querySelector(".world-label");
    const hint = document.querySelector(".world-hint");

    if (label) label.textContent = "🌲 VALLE PREHISTÓRICO";

    if (hint) {
        hint.textContent =
            "Arrastra para moverte · Rueda para zoom · Q/E para girar · Selecciona una parcela para construir";
    }

    worldInitialized = true;
    renderer.setAnimationLoop(animate);

    console.log("CITY RUSH: mundo y construcción inicializados.");
}

window.initCityWorld = initCityWorld;
