
/* =====================================
   CITY RUSH - CATÁLOGO DE EDIFICIOS
===================================== */

const BUILDING_CATALOG = {

    road: {
        name: "Carretera",
        emoji: "🛣️",
        cost: 100,
        color: "#596777",
        type: "road"
    },

    house: {
        name: "Casa familiar",
        emoji: "🏠",
        cost: 1200,
        color: "#d99b59",
        type: "building",
        height: 38
    },

    shop: {
        name: "Comercio",
        emoji: "🏪",
        cost: 2500,
        color: "#d97865",
        type: "building",
        height: 48
    },

    service: {
        name: "Centro de servicios",
        emoji: "🏥",
        cost: 5000,
        color: "#e5e8e8",
        type: "building",
        height: 62
    },

    park: {
        name: "Parque",
        emoji: "🌳",
        cost: 800,
        color: "#47975b",
        type: "park"
    },

    tree: {
        name: "Árbol",
        emoji: "🌲",
        cost: 150,
        color: "#39824c",
        type: "tree"
    }

};


/* =====================================
   CONSULTAR UNA CONSTRUCCIÓN
===================================== */

function getBuildingDefinition(type) {

    return BUILDING_CATALOG[type] || null;

}


/* =====================================
   COMPROBAR OCUPACIÓN
===================================== */

function getBuildingAt(x, y) {

    if (!currentCity) return null;

    return currentCity.buildings.find(building => {

        return building.x === x && building.y === y;

    }) || null;

}

