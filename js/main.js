
/* =========================================
   CITY RUSH
   SISTEMA PRINCIPAL
========================================= */

let currentCity = null;
let notificationTimeout = null;


/* =========================================
   INICIALIZACIÓN
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    loadSettings();

    const savedCity = localStorage.getItem("cityRushSave");

    const continueButton = document.getElementById("continue-button");

    if (savedCity && continueButton) {
        try {
            const city = JSON.parse(savedCity);

            if (city && city.name) {
                continueButton.disabled = false;
                continueButton.style.opacity = "1";
            } else {
                continueButton.disabled = true;
                continueButton.style.opacity = "0.45";
            }

        } catch (error) {
            continueButton.disabled = true;
            continueButton.style.opacity = "0.45";
        }

    } else if (continueButton) {
        continueButton.disabled = true;
        continueButton.style.opacity = "0.45";
    }

});


/* =========================================
   CAMBIO DE PANTALLAS
========================================= */

function showScreen(screenId) {

    document.querySelectorAll(".screen").forEach(screen => {
        screen.classList.remove("active");
    });

    const destination = document.getElementById(screenId);

    if (destination) {
        destination.classList.add("active");
    }

    closeSettings();

}


/* =========================================
   CREAR UNA NUEVA CIUDAD
========================================= */

function newCity() {

    const nameInput = document.getElementById("city-name");

    if (nameInput) {
        nameInput.value = "New Horizon";
    }

    showScreen("create-screen");

}


function createCity() {

    const nameInput = document.getElementById("city-name");
    const sizeInput = document.getElementById("map-size");
    const difficultyInput = document.getElementById("difficulty");

    const name = nameInput.value.trim();

    if (name.length < 2) {
        showNotification("El nombre debe tener al menos 2 caracteres.");
        return;
    }

    const mapSizes = {
        small: 40,
        medium: 60,
        large: 80
    };

    currentCity = {

        name: name,

        size: sizeInput.value,

        mapDimension: mapSizes[sizeInput.value],

        difficulty: difficultyInput.value,

        money: difficultyInput.value === "easy" ? 75000 :
               difficultyInput.value === "hard" ? 30000 : 50000,

        population: 5,

        happiness: 100,

        day: 1,

        season: "Primavera",

        buildings: [],

resources: {
    wood: 30,
    stone: 20,
    food: 50,
    fiber: 15
},

created: new Date().toISOString()

    };

    saveGame(false);

    openCity();

    showNotification("¡Tu nueva ciudad ha sido creada!");

}


/* =========================================
   ABRIR LA CIUDAD
========================================= */


function openCity() {

    window.PopulationSystem?.ensure(currentCity);

    // Guardar también los habitantes creados al cargar
    // una partida antigua.
    saveGame(false);

    if (!Array.isArray(currentCity.buildings)) {
        currentCity.buildings = [];
    }

   if (!currentCity.resources) {
    currentCity.resources = {
        wood: 30,
        stone: 20,
        food: 50,
        fiber: 15
    };
}

currentCity.resources.wood ??= 30;
currentCity.resources.stone ??= 20;
currentCity.resources.food ??= 50;
currentCity.resources.fiber ??= 15;

updateResourceDisplay();
    if (!currentCity.mapDimension) {
        currentCity.mapDimension = 60;
    }

    document.getElementById("display-city-name").textContent =
        currentCity.name;

    updateCityStats();

    showScreen("game-screen");

    requestAnimationFrame(() => {
    initCityWorld();
    window.refreshPopulationVisuals?.();
});

}



function updateCityStats() {

    if (!currentCity) return;

    document.getElementById("money-display").textContent =
        currentCity.money.toLocaleString("es-ES") + " €";

    window.PopulationSystem?.updateDisplay(currentCity);
    window.PopulationSystem?.updateCalendar(currentCity);

    document.getElementById("happiness-display").textContent =
        currentCity.happiness + "%";

}


/* =========================================
   TERRENO INICIAL
========================================= */

function generateStarterGrid() {

    const grid = document.getElementById("city-grid");

    if (!grid) return;

    grid.innerHTML = "";

    for (let i = 0; i < 100; i++) {

        const tile = document.createElement("div");

        tile.className = "city-tile";

        grid.appendChild(tile);

    }

}


/* =========================================
   GUARDAR PARTIDA
========================================= */

function saveGame(showMessage = true) {

    if (!currentCity) return;

    try {

        localStorage.setItem(
            "cityRushSave",
            JSON.stringify(currentCity)
        );

        if (showMessage) {
            showNotification("Partida guardada correctamente.");
        }

        const continueButton =
            document.getElementById("continue-button");

        if (continueButton) {
            continueButton.disabled = false;
            continueButton.style.opacity = "1";
        }

    } catch (error) {

        showNotification("No se ha podido guardar la partida.");

    }

}


/* =========================================
   CONTINUAR PARTIDA
========================================= */

function continueGame() {

    const savedCity = localStorage.getItem("cityRushSave");

    if (!savedCity) {
        showNotification("Todavía no tienes ninguna partida.");
        return;
    }

    try {

        currentCity = JSON.parse(savedCity);

        if (!currentCity || !currentCity.name) {
            throw new Error("Partida no válida");
        }

        openCity();

        showNotification("¡Bienvenido de nuevo a tu ciudad!");

    } catch (error) {

        showNotification("No se ha podido cargar la partida.");

    }

}


/* =========================================
   SISTEMA DE AJUSTES
========================================= */

function openSettings() {

    const modal = document.getElementById("settings-modal");

    modal.classList.add("open");

}


function closeSettings() {

    const modal = document.getElementById("settings-modal");

    if (modal) {
        modal.classList.remove("open");
    }

}


function saveSettings() {

    const animations = document.getElementById("animations-setting").checked;
    const sound = document.getElementById("sound-setting").checked;

    const settings = {
        animations: animations,
        sound: sound
    };

    localStorage.setItem(
        "cityRushSettings",
        JSON.stringify(settings)
    );

    applySettings(settings);

    closeSettings();

    showNotification("Ajustes guardados.");

}


function loadSettings() {

    let settings = {
        animations: true,
        sound: true
    };

    try {

        const savedSettings =
            localStorage.getItem("cityRushSettings");

        if (savedSettings) {
            settings = {
                ...settings,
                ...JSON.parse(savedSettings)
            };
        }

    } catch (error) {

        console.warn("No se pudieron cargar los ajustes.");

    }

    applySettings(settings);

}


function applySettings(settings) {

    document.body.classList.toggle(
        "no-animations",
        !settings.animations
    );

    document.getElementById("animations-setting").checked =
        settings.animations;

    document.getElementById("sound-setting").checked =
        settings.sound;

}


/* =========================================
   BOTONES DE CONSTRUCCIÓN
========================================= */

function showBuildMessage(category) {

    const messages = {

        "Viviendas": "El sistema de viviendas llegará en la siguiente fase.",

        "Carreteras": "El sistema de carreteras está en desarrollo.",

        "Comercios": "Pronto podrás crear zonas comerciales.",

        "Servicios": "Los servicios públicos llegarán próximamente.",

        "Parques": "Estamos preparando los parques y zonas verdes.",

        "Decoración": "La decoración de la ciudad llegará más adelante.",

        "Mapa": "El mapa avanzado está en desarrollo.",

        "Economía": "El panel de economía llegará en una próxima fase.",

        "Población": "El sistema de habitantes está en desarrollo.",

        "Misiones": "Las misiones llegarán próximamente."

    };

    showNotification(
        messages[category] || "Esta función llegará próximamente."
    );

}


/* =========================================
   NOTIFICACIONES
========================================= */

function showNotification(message) {

    const notification =
        document.getElementById("notification");

    if (!notification) return;

    notification.textContent = message;

    notification.classList.add("show");

    clearTimeout(notificationTimeout);

    notificationTimeout = setTimeout(() => {

        notification.classList.remove("show");

    }, 3000);

}

/* =========================================
   CONEXIÓN CON EL MOTOR 3D
========================================= */

window.getCurrentCity = function() {
    return currentCity;
};


window.updateResourceDisplay = function() {

    if (!currentCity || !currentCity.resources) return;

    const resources = currentCity.resources;

    const wood = document.getElementById("wood-display");
    const stone = document.getElementById("stone-display");
    const food = document.getElementById("food-display");
    const fiber = document.getElementById("fiber-display");

    if (wood) wood.textContent = resources.wood;
    if (stone) stone.textContent = resources.stone;
    if (food) food.textContent = resources.food;
    if (fiber) fiber.textContent = resources.fiber;
};


// RECOLECCIÓN DE RECURSOS

window.collectResource = function(type, amount = null) {

    if (!currentCity) return;

    if (!currentCity.resources) {
        currentCity.resources = {
            wood: 30,
            stone: 20,
            food: 50,
            fiber: 15
        };
    }

    const amounts = {
        wood: 10,
        stone: 6,
        food: 10,
        fiber: 6
    };

    const names = {
        wood: "madera",
        stone: "piedra",
        food: "comida",
        fiber: "fibras"
    };

    if (!Object.prototype.hasOwnProperty.call(amounts, type)) {
        return;
    }

    const quantity = Number.isFinite(amount)
        ? Math.max(0, Math.floor(amount))
        : amounts[type];

    if (quantity <= 0) return;

    currentCity.resources[type] =
        (currentCity.resources[type] || 0) + quantity;

    updateResourceDisplay();
    saveGame(false);

    showNotification(
        "Has conseguido " + quantity + " de " + names[type] + "."
    );
};


window.refreshCitySave = function() {
    saveGame(false);
    updateResourceDisplay();
};
window.updatePopulationDisplay = function() {
    if (!currentCity) return;

    window.PopulationSystem?.updateDisplay(currentCity);
};
/* =========================================
   SIMULACIÓN DEL MUNDO
========================================= */

window.cityRushSimulationStarted = false;

if (!window.cityRushSimulationStarted) {

    window.cityRushSimulationStarted = true;

    setInterval(() => {

        if (!currentCity) return;

        const gameScreen = document.getElementById("game-screen");

        if (!gameScreen || !gameScreen.classList.contains("active")) {
            return;
        }

        const message =
            window.PopulationSystem?.advanceDay(currentCity);

        updateCityStats();
        updateResourceDisplay();

        saveGame(false);

        if (message) {
            showNotification(message);
        }

    }, 60000);

}
