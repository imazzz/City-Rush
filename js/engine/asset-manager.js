
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone as cloneSkeleton } from "three/addons/utils/SkeletonUtils.js";

/*
=========================================================
 CITY RUSH — ASSET MANAGER
 Sistema de carga de modelos 3D GLB / GLTF.
=========================================================
*/

export function createAssetManager() {

    const loader = new GLTFLoader();

    const modelCache = new Map();

    let loadedModels = 0;
    let failedModels = 0;

    function loadSource(url) {

        if (modelCache.has(url)) {
            return modelCache.get(url);
        }

        const promise = new Promise((resolve, reject) => {

            loader.load(
                url,
                resolve,
                undefined,
                reject
            );

        }).catch(error => {

            modelCache.delete(url);
            failedModels++;

            console.error(
                "CITY RUSH: error cargando modelo:",
                url,
                error
            );

            throw error;

        });

        modelCache.set(url, promise);

        return promise;
    }

    async function loadModel(url, options = {}) {

        if (!url || typeof url !== "string") {
            throw new Error(
                "CITY RUSH: URL de modelo no válida."
            );
        }

        const gltf = await loadSource(url);

        // Clonar correctamente también modelos animados.
        const model = cloneSkeleton(gltf.scene);

        model.name =
            options.name ||
            model.name ||
            "CITY_RUSH_MODEL";

        // Sombras y preparación de las mallas.
        model.traverse(object => {

            if (!object.isMesh) return;

            object.castShadow = true;
            object.receiveShadow = true;

        });

        // Escala.
        if (Array.isArray(options.scale)) {

            model.scale.set(
                options.scale[0] ?? 1,
                options.scale[1] ?? 1,
                options.scale[2] ?? 1
            );

        } else {

            model.scale.setScalar(
                Number(options.scale) || 1
            );

        }

        // Posición.
        if (Array.isArray(options.position)) {

            model.position.set(
                options.position[0] ?? 0,
                options.position[1] ?? 0,
                options.position[2] ?? 0
            );

        }

        // Rotación.
        if (Array.isArray(options.rotation)) {

            model.rotation.set(
                options.rotation[0] ?? 0,
                options.rotation[1] ?? 0,
                options.rotation[2] ?? 0
            );

        }

        // Conservar las animaciones originales.
        model.userData.animations = gltf.animations || [];

        model.userData.sourceUrl = url;

        // Añadirlo al escenario si se ha solicitado.
        if (options.parent) {
            options.parent.add(model);
        }

        loadedModels++;

        return model;
    }

    async function preload(urls = []) {

        return Promise.all(
            urls.map(url => loadSource(url))
        );

    }

    function getStats() {

        return {
            cachedModels: modelCache.size,
            loadedInstances: loadedModels,
            failedModels
        };

    }

    function clearCache() {

        // No se destruyen geometrías ni materiales:
        // podrían estar compartidos por modelos activos.
        modelCache.clear();

    }

    return {
        loadModel,
        preload,
        getStats,
        clearCache
    };

}
