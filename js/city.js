
/* =========================================
   CITY RUSH - MOTOR ISOMÉTRICO 2.5D
========================================= */

let cityCanvas = null;
let cityContext = null;

let camera = {
    x: 0,
    y: 0,
    zoom: 1
};

let selectedTool = "select";
let selectedBuilding = null;
let buildingRotation = 0;

let pointer = {
    x: 0,
    y: 0,
    down: false,
    dragging: false,
    startX: 0,
    startY: 0,
    cameraX: 0,
    cameraY: 0
};

const TILE_WIDTH = 48;
const TILE_HEIGHT = 24;


/* =========================================
   INICIALIZAR EL MUNDO
========================================= */

function initCityWorld() {

    cityCanvas = document.getElementById("city-canvas");

    if (!cityCanvas) return;

    cityContext = cityCanvas.getContext("2d");

    if (!currentCity.buildings) {
        currentCity.buildings = [];
    }

    camera.x = 0;
    camera.y = 0;
    camera.zoom = 1;

    resizeCityCanvas();
    setupCityControls();

    selectBuildTool("select");

    drawCityWorld();

}


function resizeCityCanvas() {

    if (!cityCanvas || !cityContext) return;

    const rect = cityCanvas.getBoundingClientRect();

    const ratio = window.devicePixelRatio || 1;

    cityCanvas.width = Math.round(rect.width * ratio);
    cityCanvas.height = Math.round(rect.height * ratio);

    cityContext.setTransform(
        ratio, 0, 0, ratio, 0, 0
    );

    drawCityWorld();

}


window.addEventListener("resize", () => {

    if (cityCanvas && cityCanvas.isConnected) {
        resizeCityCanvas();
    }

});


/* =========================================
   PROYECCIÓN ISOMÉTRICA
========================================= */

function getWorldOrigin() {

    const width = cityCanvas.clientWidth;
    const height = cityCanvas.clientHeight;

    const dimension = currentCity.mapDimension || 60;

    const tileW = TILE_WIDTH * camera.zoom;
    const tileH = TILE_HEIGHT * camera.zoom;

    return {

        x: width / 2 + camera.x,

        y: height / 2 -
            (dimension * tileH / 2) +
            camera.y,

        tileW,
        tileH

    };

}


function worldToScreen(x, y) {

    const origin = getWorldOrigin();

    return {

        x: origin.x + (x - y) * origin.tileW / 2,

        y: origin.y + (x + y) * origin.tileH / 2

    };

}


function screenToWorld(screenX, screenY) {

    const origin = getWorldOrigin();

    const dx = (screenX - origin.x) / (origin.tileW / 2);

    const dy = (screenY - origin.y) / (origin.tileH / 2);

    return {

        x: Math.floor((dx + dy) / 2),

        y: Math.floor((dy - dx) / 2)

    };

}


/* =========================================
   DIBUJAR POLÍGONOS
========================================= */

function drawDiamond(x, y, width, height, color) {

    const ctx = cityContext;

    ctx.beginPath();

    ctx.moveTo(x, y - height / 2);
    ctx.lineTo(x + width / 2, y);
    ctx.lineTo(x, y + height / 2);
    ctx.lineTo(x - width / 2, y);

    ctx.closePath();

    ctx.fillStyle = color;
    ctx.fill();

    ctx.strokeStyle = "#ffffff12";
    ctx.lineWidth = 0.7;
    ctx.stroke();

}


/* =========================================
   DIBUJAR TERRENO
========================================= */

function drawTerrain() {

    const dimension = currentCity.mapDimension || 60;

    const origin = getWorldOrigin();

    const width = origin.tileW;
    const height = origin.tileH;

    const ctx = cityContext;

    for (let sum = 0; sum < dimension * 2 - 1; sum++) {

        const minX = Math.max(0, sum - dimension + 1);

        const maxX = Math.min(dimension - 1, sum);

        for (let x = minX; x <= maxX; x++) {

            const y = sum - x;

            const point = worldToScreen(x, y);

            const variation = (x * 7 + y * 13) % 5;

            const colors = [
                "#649d68",
                "#609766",
                "#6aa46c",
                "#5b9363",
                "#679f6a"
            ];

            drawDiamond(
                point.x,
                point.y,
                width,
                height,
                colors[variation]
            );

        }

    }

}


/* =========================================
   DIBUJAR CARRETERAS
========================================= */

function drawRoad(building) {

    const point = worldToScreen(building.x, building.y);

    const size = TILE_WIDTH * camera.zoom;

    drawDiamond(
        point.x,
        point.y,
        size,
        size / 2,
        "#596575"
    );

    const ctx = cityContext;

    ctx.beginPath();

    ctx.moveTo(point.x - size * 0.18, point.y);
    ctx.lineTo(point.x + size * 0.18, point.y);

    ctx.strokeStyle = "#e9e5bf";
    ctx.lineWidth = Math.max(1, 2 * camera.zoom);
    ctx.setLineDash([5 * camera.zoom, 4 * camera.zoom]);
    ctx.stroke();
    ctx.setLineDash([]);

}


/* =========================================
   DIBUJAR ÁRBOLES
========================================= */

function drawTree(building) {

    const point = worldToScreen(building.x, building.y);

    const ctx = cityContext;

    const zoom = camera.zoom;

    const height = 28 * zoom;

    ctx.fillStyle = "#75533a";

    ctx.fillRect(
        point.x - 3 * zoom,
        point.y - height * 0.15,
        6 * zoom,
        height * 0.5
    );

    ctx.fillStyle = "#2f7548";

    ctx.beginPath();
    ctx.arc(
        point.x,
        point.y - height * 0.55,
        12 * zoom,
        0,
        Math.PI * 2
    );
    ctx.fill();

    ctx.fillStyle = "#65ad63";

    ctx.beginPath();
    ctx.arc(
        point.x - 4 * zoom,
        point.y - height * 0.68,
        7 * zoom,
        0,
        Math.PI * 2
    );
    ctx.fill();

}


/* =========================================
   DIBUJAR EDIFICIOS
========================================= */

function drawBuilding(building) {

    const definition = getBuildingDefinition(building.type);

    if (!definition) return;

    if (building.type === "road") {
        drawRoad(building);
        return;
    }

    if (building.type === "tree") {
        drawTree(building);
        return;
    }

    const point = worldToScreen(building.x, building.y);

    const ctx = cityContext;

    const zoom = camera.zoom;

    const width = 25 * zoom;
    const height = (definition.height || 38) * zoom;

    const depth = 14 * zoom;

    const topY = point.y - height;

    /* SOMBRA */

    ctx.fillStyle = "#00000030";

    ctx.beginPath();

    ctx.ellipse(
        point.x,
        point.y,
        width * 0.85,
        depth * 0.8,
        0,
        0,
        Math.PI * 2
    );

    ctx.fill();

    /* CARA IZQUIERDA */

    ctx.beginPath();

    ctx.moveTo(point.x - width, topY);
    ctx.lineTo(point.x, topY + depth);
    ctx.lineTo(point.x, point.y);
    ctx.lineTo(point.x - width, point.y - depth);

    ctx.closePath();

    ctx.fillStyle = definition.color;
    ctx.fill();

    /* CARA DERECHA */

    ctx.beginPath();

    ctx.moveTo(point.x + width, topY);
    ctx.lineTo(point.x, topY + depth);
    ctx.lineTo(point.x, point.y);
    ctx.lineTo(point.x + width, point.y - depth);

    ctx.closePath();

    ctx.fillStyle = "#a76c47";
    ctx.fill();

    /* TECHO */

    ctx.beginPath();

    ctx.moveTo(point.x, topY - depth);
    ctx.lineTo(point.x + width, topY);
    ctx.lineTo(point.x, topY + depth);
    ctx.lineTo(point.x - width, topY);

    ctx.closePath();

    ctx.fillStyle = definition.color;
    ctx.fill();

    ctx.strokeStyle = "#ffffff55";
    ctx.lineWidth = zoom;
    ctx.stroke();

    /* VENTANAS */

    if (building.type !== "park") {

        ctx.fillStyle = "#bce7e9";

        ctx.fillRect(
            point.x - 15 * zoom,
            topY + 10 * zoom,
            6 * zoom,
            9 * zoom
        );

        ctx.fillRect(
            point.x + 8 * zoom,
            topY + 10 * zoom,
            6 * zoom,
            9 * zoom
        );

    }

    /* SELECCIÓN */

    if (selectedBuilding === building) {

        ctx.beginPath();

        ctx.moveTo(point.x, point.y - depth - 7 * zoom);
        ctx.lineTo(point.x + width + 8 * zoom, point.y - 7 * zoom);
        ctx.lineTo(point.x, point.y + depth + 7 * zoom);
        ctx.lineTo(point.x - width - 8 * zoom, point.y - 7 * zoom);

        ctx.closePath();

        ctx.strokeStyle = "#63e6be";
        ctx.lineWidth = 2 * zoom;
        ctx.stroke();

    }

}


/* =========================================
   DIBUJAR EL MUNDO COMPLETO
========================================= */

function drawCityWorld() {

    if (!cityCanvas || !cityContext || !currentCity) return;

    const ctx = cityContext;

    const width = cityCanvas.clientWidth;
    const height = cityCanvas.clientHeight;

    ctx.clearRect(0, 0, width, height);

    drawTerrain();

    const buildings = [...(currentCity.buildings || [])];

    buildings.sort((a, b) => {

        return (a.x + a.y) - (b.x + b.y);

    });

    buildings.forEach(building => {

        drawBuilding(building);

    });

}


/* =========================================
   SELECCIONAR HERRAMIENTA
========================================= */

function selectBuildTool(tool) {

    selectedTool = tool;

    selectedBuilding = null;

    document.querySelectorAll(".build-button").forEach(button => {

        button.classList.remove("active");

        if (
            button.getAttribute("onclick") ===
            `selectBuildTool('${tool}')`
        ) {
            button.classList.add("active");
        }

    });

    const canvas = document.getElementById("city-canvas");

    if (canvas) {

        canvas.style.cursor =
            tool === "select" ? "default" : "crosshair";

    }

    drawCityWorld();

}


/* =========================================
   CONSTRUIR
========================================= */

function placeBuilding(x, y) {

    const dimension = currentCity.mapDimension || 60;

    if (
        x < 0 || y < 0 ||
        x >= dimension || y >= dimension
    ) {

        showNotification("No puedes construir fuera del mapa.");

        return;

    }

    if (getBuildingAt(x, y)) {

        showNotification("Esta casilla ya está ocupada.");

        return;

    }

    const definition = getBuildingDefinition(selectedTool);

    if (!definition) return;

    if (!spendMoney(definition.cost)) return;

    const building = {

        id: Date.now() + Math.random(),

        type: selectedTool,

        x: x,

        y: y,

        rotation: buildingRotation,

        created: Date.now()

    };

    currentCity.buildings.push(building);

    selectedBuilding = building;

    drawCityWorld();

    saveGame(false);

    showNotification(
        definition.name + " construida. -" +
        definition.cost.toLocaleString("es-ES") + " €"
    );

}


/* =========================================
   SELECCIONAR O DEMOLER
========================================= */

function handleWorldClick(x, y) {

    const building = getBuildingAt(x, y);

    if (selectedTool === "select") {

        selectedBuilding = building;

        if (building) {

            const definition = getBuildingDefinition(building.type);

            showNotification(
                definition.name + " · " +
                definition.cost.toLocaleString("es-ES") + " €"
            );

        }

        drawCityWorld();

        return;

    }

    if (selectedTool === "bulldozer") {

        if (!building) {

            showNotification("No hay ninguna construcción aquí.");

            return;

        }

        const definition = getBuildingDefinition(building.type);

        currentCity.buildings =
            currentCity.buildings.filter(item => item !== building);

        selectedBuilding = null;

        refundMoney(Math.floor(definition.cost * 0.5));

        drawCityWorld();

        saveGame(false);

        showNotification("Construcción demolida. Se devuelve el 50%.");

        return;

    }

    placeBuilding(x, y);

}


/* =========================================
   ROTAR CONSTRUCCIÓN
========================================= */

function rotateBuilding() {

    if (selectedTool !== "select") {

        buildingRotation = (buildingRotation + 90) % 360;

        showNotification(
            "Rotación preparada: " + buildingRotation + "°"
        );

        return;

    }

    if (!selectedBuilding) {

        showNotification("Selecciona una construcción primero.");

        return;

    }

    selectedBuilding.rotation =
        (selectedBuilding.rotation + 90) % 360;

    drawCityWorld();

    saveGame(false);

    showNotification("Rotación actualizada.");

}


/* =========================================
   CENTRAR CÁMARA
========================================= */

function resetCamera() {

    camera.x = 0;
    camera.y = 0;
    camera.zoom = 1;

    drawCityWorld();

}


/* =========================================
   CONTROLES DEL RATÓN
========================================= */

function setupCityControls() {

    if (!cityCanvas) return;

    cityCanvas.oncontextmenu = event => event.preventDefault();

    cityCanvas.onpointerdown = event => {

        const rect = cityCanvas.getBoundingClientRect();

        pointer.x = event.clientX - rect.left;
        pointer.y = event.clientY - rect.top;

        pointer.down = true;

        pointer.dragging =
            event.button === 1 ||
            event.button === 2 ||
            selectedTool === "select";

        pointer.startX = event.clientX;
        pointer.startY = event.clientY;

        pointer.cameraX = camera.x;
        pointer.cameraY = camera.y;

        cityCanvas.setPointerCapture(event.pointerId);

    };


    cityCanvas.onpointermove = event => {

        const rect = cityCanvas.getBoundingClientRect();

        pointer.x = event.clientX - rect.left;
        pointer.y = event.clientY - rect.top;

        if (!pointer.down || !pointer.dragging) return;

        camera.x =
            pointer.cameraX + event.clientX - pointer.startX;

        camera.y =
            pointer.cameraY + event.clientY - pointer.startY;

        drawCityWorld();

    };


    cityCanvas.onpointerup = event => {

        if (!pointer.down) return;

        const moved = Math.hypot(
            event.clientX - pointer.startX,
            event.clientY - pointer.startY
        );

        if (moved < 5 && event.button === 0) {

            const world = screenToWorld(
                pointer.x,
                pointer.y
            );

            handleWorldClick(world.x, world.y);

        }

        pointer.down = false;
        pointer.dragging = false;

    };


    cityCanvas.onpointercancel = () => {

        pointer.down = false;
        pointer.dragging = false;

    };


    cityCanvas.onwheel = event => {

        event.preventDefault();

        const oldZoom = camera.zoom;

        camera.zoom *= event.deltaY < 0 ? 1.1 : 0.9;

        camera.zoom = Math.max(
            0.45,
            Math.min(2.2, camera.zoom)
        );

        const factor = camera.zoom / oldZoom;

        camera.x *= factor;
        camera.y *= factor;

        drawCityWorld();

    };

}


/* =========================================
   CONTROLES DE TECLADO
========================================= */

document.addEventListener("keydown", event => {

    if (!document.getElementById("game-screen")?.classList.contains("active")) {
        return;
    }

    if (event.key.toLowerCase() === "r") {

        rotateBuilding();

    }

    if (event.key === "Escape") {

        selectBuildTool("select");

    }

    if (event.key === "+" || event.key === "=") {

        camera.zoom = Math.min(2.2, camera.zoom * 1.1);

        drawCityWorld();

    }

    if (event.key === "-") {

        camera.zoom = Math.max(0.45, camera.zoom * 0.9);

        drawCityWorld();

    }

});

