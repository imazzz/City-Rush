/* =========================================
   CITY RUSH
   MOTOR 3D PRINCIPAL
   Three.js
========================================= */

import * as THREE from
"https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";


/* =========================================
   VARIABLES PRINCIPALES
========================================= */

let scene;
let camera;
let renderer;
let canvas;

let terrain;
let fire;
let fireLight;

let cameraYaw = Math.PI / 4;
let cameraElevation = Math.PI / 4.2;
let cameraDistance = 95;
let cameraZoom = 1;

let cameraTarget = new THREE.Vector3(0, 0, 0);

let dragging = false;
let lastPointer = { x: 0, y: 0 };

let worldInitialized = false;


/* =========================================
   COLORES Y MATERIALES
========================================= */

const materials = {

    grass: new THREE.MeshStandardMaterial({
        color: 0xffffff,
        vertexColors: true,
        roughness: 1
    }),

    trunk: new THREE.MeshStandardMaterial({
        color: 0x765034,
        roughness: 1
    }),

    leaves: new THREE.MeshStandardMaterial({
        color: 0x39734b,
        roughness: 1
    }),

    rock: new THREE.MeshStandardMaterial({
        color: 0x77796f,
        roughness: 1
    }),

    wood: new THREE.MeshStandardMaterial({
        color: 0x765034,
        roughness: 1
    }),

    hut: new THREE.MeshStandardMaterial({
        color: 0x9a7848,
        roughness: 1
    }),

    roof: new THREE.MeshStandardMaterial({
        color: 0x80613b,
        roughness: 1
    })

};


/* =========================================
   ALTURA DEL TERRENO
========================================= */

function terrainHeight(x, z) {

    const distance = Math.sqrt(x * x + z * z);

    const hills =
        Math.sin(x * 0.075) *
        Math.cos(z * 0.08) * 1.2
        +
        Math.sin((x + z) * 0.045) * 1.5
        +
        Math.cos((x - z) * 0.06) * 0.8;

    const flatten = Math.min(distance / 18, 1);

    return hills * flatten;

}


/* =========================================
   CREAR TERRENO
========================================= */

function createTerrain() {

    const size = 120;
    const segments = 100;

    const geometry = new THREE.PlaneGeometry(
        size,
        size,
        segments,
        segments
    );

    geometry.rotateX(-Math.PI / 2);

    const positions = geometry.attributes.position;
    const colors = [];

    for (let i = 0; i < positions.count; i++) {

        const x = positions.getX(i);
        const z = positions.getZ(i);

        const height = terrainHeight(x, z);

        positions.setY(i, height);

        const variation =
            Math.sin(x * 0.4) *
            Math.cos(z * 0.35);

        let color;

        if (height > 2.1) {

            color = new THREE.Color(0x87927c);

        } else if (variation > 0.65) {

            color = new THREE.Color(0x72965b);

        } else if (variation < -0.65) {

            color = new THREE.Color(0x477b49);

        } else {

            color = new THREE.Color(0x5c9655);

        }

        colors.push(color.r, color.g, color.b);

    }

    geometry.setAttribute(
        "color",
        new THREE.Float32BufferAttribute(colors, 3)
    );

    geometry.computeVertexNormals();

    terrain = new THREE.Mesh(
        geometry,
        materials.grass
    );

    terrain.receiveShadow = true;

    scene.add(terrain);

}


/* =========================================
   CREAR BOSQUES
========================================= */

function createForests() {

    const treeCount = 220;

    const trunkGeometry =
        new THREE.CylinderGeometry(
            0.16,
            0.25,
            1.6,
            6
        );

    const crownGeometry =
        new THREE.ConeGeometry(
            1.05,
            2.7,
            7
        );

    const trunks = new THREE.InstancedMesh(
        trunkGeometry,
        materials.trunk,
        treeCount
    );

    const crowns = new THREE.InstancedMesh(
        crownGeometry,
        materials.leaves,
        treeCount
    );

    const dummy = new THREE.Object3D();

    let index = 0;

    while (index < treeCount) {

        const x = (Math.random() - 0.5) * 105;
        const z = (Math.random() - 0.5) * 105;

        const distance = Math.sqrt(x * x + z * z);

        // Dejamos espacio alrededor del campamento.
        if (distance < 13) continue;

        const height = terrainHeight(x, z);
        const scale = 0.75 + Math.random() * 0.65;
        const rotation = Math.random() * Math.PI * 2;

        dummy.rotation.set(0, rotation, 0);

        dummy.position.set(
            x,
            height + 0.8 * scale,
            z
        );

        dummy.scale.setScalar(scale);
        dummy.updateMatrix();

        trunks.setMatrixAt(index, dummy.matrix);

        dummy.position.set(
            x,
            height + 2.1 * scale,
            z
        );

        dummy.updateMatrix();

        crowns.setMatrixAt(index, dummy.matrix);

        index++;

    }

    trunks.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;

    trunks.castShadow = true;
    crowns.castShadow = true;

    scene.add(trunks);
    scene.add(crowns);

}


/* =========================================
   CREAR ROCAS
========================================= */

function createRocks() {

    const count = 85;

    const geometry =
        new THREE.DodecahedronGeometry(0.65, 0);

    const rocks = new THREE.InstancedMesh(
        geometry,
        materials.rock,
        count
    );

    const dummy = new THREE.Object3D();

    for (let i = 0; i < count; i++) {

        const x = (Math.random() - 0.5) * 105;
        const z = (Math.random() - 0.5) * 105;

        const height = terrainHeight(x, z);
        const scale = 0.35 + Math.random() * 1.2;

        dummy.position.set(
            x,
            height + 0.25 * scale,
            z
        );

        dummy.rotation.set(
            Math.random(),
            Math.random(),
            Math.random()
        );

        dummy.scale.setScalar(scale);
        dummy.updateMatrix();

        rocks.setMatrixAt(i, dummy.matrix);

    }

    rocks.instanceMatrix.needsUpdate = true;
    rocks.castShadow = true;
    rocks.receiveShadow = true;

    scene.add(rocks);

}


/* =========================================
   CREAR CABAÑAS PREHISTÓRICAS
========================================= */

function createHut(x, z, scale = 1) {

    const group = new THREE.Group();

    const groundHeight = terrainHeight(x, z);

    const base = new THREE.Mesh(
        new THREE.CylinderGeometry(
            0.95,
            1.15,
            1.25,
            7
        ),
        materials.hut
    );

    base.position.y = 0.62;

    const roof = new THREE.Mesh(
        new THREE.ConeGeometry(
            1.4,
            1.7,
            7
        ),
        materials.roof
    );

    roof.position.y = 2.05;

    const door = new THREE.Mesh(
        new THREE.BoxGeometry(
            0.45,
            0.8,
            0.12
        ),
        materials.wood
    );

    door.position.set(0, 0.4, 1.02);

    group.add(base);
    group.add(roof);
    group.add(door);

    group.position.set(
        x,
        groundHeight,
        z
    );

    group.scale.setScalar(scale);

    group.rotation.y = Math.random() * Math.PI * 2;

    group.traverse(object => {

        if (object.isMesh) {
            object.castShadow = true;
            object.receiveShadow = true;
        }

    });

    scene.add(group);

}


/* =========================================
   CREAR CAMPAMENTO
========================================= */

function createCamp() {

    const groundHeight = terrainHeight(0, 0);

    // Zona central de la hoguera.

    const fireBase = new THREE.Mesh(
        new THREE.CylinderGeometry(
            1.3,
            1.5,
            0.18,
            12
        ),
        new THREE.MeshStandardMaterial({
            color: 0x665b4b
        })
    );

    fireBase.position.set(
        0,
        groundHeight + 0.1,
        0
    );

    scene.add(fireBase);


    // Piedras alrededor de la hoguera.

    for (let i = 0; i < 10; i++) {

        const angle =
            (i / 10) * Math.PI * 2;

        const stone = new THREE.Mesh(
            new THREE.DodecahedronGeometry(
                0.28,
                0
            ),
            materials.rock
        );

        stone.position.set(
            Math.cos(angle) * 1.35,
            groundHeight + 0.3,
            Math.sin(angle) * 1.35
        );

        stone.castShadow = true;

        scene.add(stone);

    }


    // Leña.

    for (let i = 0; i < 3; i++) {

        const log = new THREE.Mesh(
            new THREE.CylinderGeometry(
                0.13,
                0.13,
                1.5,
                7
            ),
            materials.wood
        );

        log.rotation.z = Math.PI / 2;
        log.rotation.y = i * Math.PI / 3;

        log.position.set(
            0,
            groundHeight + 0.35,
            0
        );

        scene.add(log);

    }


    // Llamas.

    fire = new THREE.Mesh(
        new THREE.ConeGeometry(
            0.48,
            1.5,
            7
        ),
        new THREE.MeshStandardMaterial({
            color: 0xff8a26,
            emissive: 0xff4b08,
            emissiveIntensity: 1.4
        })
    );

    fire.position.set(
        0,
        groundHeight + 0.95,
        0
    );

    scene.add(fire);


    fireLight = new THREE.PointLight(
        0xff9b43,
        3,
        13
    );

    fireLight.position.set(
        0,
        groundHeight + 2,
        0
    );

    scene.add(fireLight);


    // Refugios del campamento.

    createHut(-5, -4, 1);
    createHut(5, -3, 0.9);
    createHut(2, 6, 0.85);

}


/* =========================================
   ILUMINACIÓN
========================================= */

function createLighting() {

    const ambient = new THREE.HemisphereLight(
        0xd9efff,
        0x465b36,
        2.1
    );

    scene.add(ambient);


    const sunlight = new THREE.DirectionalLight(
        0xfff0d2,
        3
    );

    sunlight.position.set(
        -35,
        65,
        35
    );

    sunlight.castShadow = true;

    sunlight.shadow.mapSize.set(
        2048,
        2048
    );

    sunlight.shadow.camera.left = -75;
    sunlight.shadow.camera.right = 75;
    sunlight.shadow.camera.top = 75;
    sunlight.shadow.camera.bottom = -75;

    sunlight.shadow.normalBias = 0.04;

    scene.add(sunlight);

}


/* =========================================
   PREPARAR CÁMARA ISOMÉTRICA
========================================= */

function updateCamera() {

    if (!camera) return;

    const horizontalDistance =
        cameraDistance *
        Math.cos(cameraElevation);

    const verticalDistance =
        cameraDistance *
        Math.sin(cameraElevation);

    camera.position.set(
        cameraTarget.x +
            Math.cos(cameraYaw) * horizontalDistance,

        cameraTarget.y + verticalDistance,

        cameraTarget.z +
            Math.sin(cameraYaw) * horizontalDistance
    );

    camera.zoom = cameraZoom;

    camera.lookAt(cameraTarget);

    camera.updateProjectionMatrix();

}


/* =========================================
   CENTRAR CÁMARA
========================================= */

function resetCamera() {

    cameraYaw = Math.PI / 4;
    cameraElevation = Math.PI / 4.2;

    cameraDistance = 95;
    cameraZoom = 1;

    cameraTarget.set(0, 0, 0);

    updateCamera();

}


/* =========================================
   GIRAR CÁMARA
========================================= */

function rotateCamera() {

    cameraYaw += Math.PI / 2;

    updateCamera();

}


/* =========================================
   MOVIMIENTO DE CÁMARA
========================================= */

function moveCamera(event) {

    if (!dragging || !camera) return;

    const deltaX = event.clientX - lastPointer.x;
    const deltaY = event.clientY - lastPointer.y;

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

    const unitsPerPixel =
        0.075 / cameraZoom;

    cameraTarget.addScaledVector(
        right,
        -deltaX * unitsPerPixel
    );

    cameraTarget.addScaledVector(
        forward,
        deltaY * unitsPerPixel
    );

    cameraTarget.x = THREE.MathUtils.clamp(
        cameraTarget.x,
        -48,
        48
    );

    cameraTarget.z = THREE.MathUtils.clamp(
        cameraTarget.z,
        -48,
        48
    );

    updateCamera();

}


/* =========================================
   CONTROLES DEL RATÓN
========================================= */

function setupControls() {

    if (canvas.dataset.controlsReady === "true") {
        return;
    }

    canvas.dataset.controlsReady = "true";


    canvas.addEventListener(
        "pointerdown",
        event => {

            if (event.button !== 0) return;

            dragging = true;

            lastPointer.x = event.clientX;
            lastPointer.y = event.clientY;

            canvas.setPointerCapture(event.pointerId);

        }
    );


    canvas.addEventListener(
        "pointermove",
        moveCamera
    );


    canvas.addEventListener(
        "pointerup",
        () => {
            dragging = false;
        }
    );


    canvas.addEventListener(
        "pointercancel",
        () => {
            dragging = false;
        }
    );


    canvas.addEventListener(
        "wheel",
        event => {

            event.preventDefault();

            if (event.deltaY < 0) {
                cameraZoom *= 1.12;
            } else {
                cameraZoom /= 1.12;
            }

            cameraZoom = THREE.MathUtils.clamp(
                cameraZoom,
                0.55,
                2.8
            );

            updateCamera();

        },
        { passive: false }
    );


    window.addEventListener(
        "keydown",
        event => {

            const tag = event.target?.tagName;

            if (
                tag === "INPUT" ||
                tag === "TEXTAREA" ||
                tag === "SELECT"
            ) {
                return;
            }

            if (
                event.key.toLowerCase() === "q" ||
                event.key === "ArrowLeft"
            ) {
                rotateCamera();
            }

            if (
                event.key.toLowerCase() === "e" ||
                event.key === "ArrowRight"
            ) {
                cameraYaw -= Math.PI / 2;
                updateCamera();
            }

        }
    );

}


/* =========================================
   AJUSTAR TAMAÑO DEL MOTOR
========================================= */

function resizeWorld() {

    if (!renderer || !camera || !canvas) return;

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    if (!width || !height) return;

    renderer.setSize(
        width,
        height,
        false
    );

    camera.left = -width / height * 28;
    camera.right = width / height * 28;
    camera.top = 28;
    camera.bottom = -28;

    camera.updateProjectionMatrix();

}


/* =========================================
   ANIMACIÓN DEL MUNDO
========================================= */

function animate(time) {

    if (!renderer || !scene || !camera) return;

    if (fire && fireLight) {

        const pulse =
            Math.sin(time * 0.008) * 0.08;

        fire.scale.y = 1 + pulse;

        fireLight.intensity =
            2.7 + Math.sin(time * 0.01) * 0.35;

    }

    renderer.render(
        scene,
        camera
    );

}


/* =========================================
   INICIAR MUNDO CITY RUSH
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


    scene = new THREE.Scene();

    scene.background = new THREE.Color(0x9ec9d9);

    scene.fog = new THREE.Fog(
        0x9ec9d9,
        85,
        175
    );


    camera = new THREE.OrthographicCamera(
        -28,
        28,
        28,
        -28,
        0.1,
        300
    );


    renderer = new THREE.WebGLRenderer({

        canvas: canvas,

        antialias: true,

        powerPreference: "high-performance"

    });


    renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, 1.75)
    );

    renderer.shadowMap.enabled = true;

    renderer.shadowMap.type =
        THREE.PCFSoftShadowMap;

    renderer.outputColorSpace =
        THREE.SRGBColorSpace;

    renderer.toneMapping =
        THREE.ACESFilmicToneMapping;

    renderer.toneMappingExposure = 1.1;


    createLighting();

    createTerrain();

    createForests();

    createRocks();

    createCamp();


    updateCamera();

    setupControls();

    resizeWorld();


    const resizeObserver = new ResizeObserver(() => {
        resizeWorld();
    });

    resizeObserver.observe(
        canvas.parentElement
    );


    const label = document.querySelector(".world-label");

    const hint = document.querySelector(".world-hint");

    if (label) {
        label.textContent = "🌲 VALLE PREHISTÓRICO";
    }

    if (hint) {
        hint.textContent =
            "Arrastra para moverte · Rueda para zoom · Q/E o botones para girar";
    }


    worldInitialized = true;

    renderer.setAnimationLoop(animate);

    console.log("CITY RUSH: motor 3D iniciado correctamente.");

}


/* =========================================
   CONECTAR CON LA INTERFAZ HTML
========================================= */

window.initCityWorld = initCityWorld;

window.resetCamera = resetCamera;

window.rotateBuilding = rotateCamera;


window.selectBuildTool = function(tool) {

    document.querySelectorAll(".build-button").forEach(button => {
        button.classList.remove("active");
    });

    const buttons = document.querySelectorAll(".build-button");

    const tools = [
        "select",
        "road",
        "house",
        "shop",
        "service",
        "park",
        "tree",
        "bulldozer"
    ];

    const index = tools.indexOf(tool);

    if (index >= 0 && buttons[index]) {
        buttons[index].classList.add("active");
    }

    if (typeof window.showNotification === "function") {
        window.showNotification(
            "Herramienta seleccionada: " + tool
        );
    }

};
