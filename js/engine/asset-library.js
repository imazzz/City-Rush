
/*
=========================================================
 CITY RUSH — 3D ASSET LIBRARY
 Biblioteca central de recursos 3D.
 Parte B.4.1.2
=========================================================
*/

const ASSET_CATALOG = [

    // NATURALEZA
    {
        id: "tree_oak",
        name: "Roble",
        category: "vegetation",
        path: "assets/vegetation/oak.glb",
        status: "pending"
    },
    {
    id: "tree_pine",
    name: "Pino realista",
    category: "vegetation",
    path: "assets/vegetation/pine_sapling_small/pine_sapling_small_1k.gltf",
    status: "ready"
},
    {
        id: "tree_birch",
        name: "Abedul",
        category: "vegetation",
        path: "assets/vegetation/birch.glb",
        status: "pending"
    },
    {
        id: "rock_large",
        name: "Roca grande realista",
        category: "terrain",
        path: "assets/terrain/rock_09_1k/rock_09_1k.gltf",
        status: "pending"
    },
    {
        id: "rock_small",
        name: "Piedras pequeñas",
        category: "terrain",
        path: "assets/terrain/rock-small.glb",
        status: "pending"
    },

    // FAUNA
    {
        id: "animal_deer",
        name: "Ciervo",
        category: "wildlife",
        path: "assets/animals/deer.glb",
        status: "pending"
    },
    {
        id: "animal_rabbit",
        name: "Conejo",
        category: "wildlife",
        path: "assets/animals/rabbit.glb",
        status: "pending"
    },
    {
        id: "animal_boar",
        name: "Jabalí",
        category: "wildlife",
        path: "assets/animals/boar.glb",
        status: "pending"
    },

    // HABITANTES
    {
        id: "human_paleolithic",
        name: "Habitante paleolítico",
        category: "characters",
        path: "assets/characters/paleolithic-human.glb",
        status: "pending"
    },

    // CONSTRUCCIONES
    {
        id: "building_shelter",
        name: "Refugio paleolítico",
        category: "buildings",
        path: "assets/buildings/paleolithic-shelter.glb",
        status: "pending"
    },
    {
        id: "building_storage",
        name: "Almacén paleolítico",
        category: "buildings",
        path: "assets/buildings/paleolithic-storage.glb",
        status: "pending"
    },

    // OBJETOS
    {
        id: "prop_campfire",
        name: "Hoguera",
        category: "props",
        path: "assets/resources/campfire.glb",
        status: "pending"
    }
];

export function createAssetLibrary() {

    const catalog = ASSET_CATALOG.map(asset => ({
        ...asset
    }));

    function getAsset(id) {

        return catalog.find(
            asset => asset.id === id
        ) || null;

    }

    function getAssetsByCategory(category) {

        return catalog.filter(
            asset => asset.category === category
        );

    }

    function getAllAssets() {

        return catalog.map(asset => ({
            ...asset
        }));

    }

    function getAvailableAssets() {

        return catalog.filter(
            asset => asset.status === "ready"
        );

    }

    function getStats() {

        const ready = catalog.filter(
            asset => asset.status === "ready"
        ).length;

        return {
            total: catalog.length,
            ready,
            pending: catalog.length - ready,
            categories: [
                ...new Set(
                    catalog.map(asset => asset.category)
                )
            ]
        };

    }

    return {
        getAsset,
        getAssetsByCategory,
        getAllAssets,
        getAvailableAssets,
        getStats
    };
}
