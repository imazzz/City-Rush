
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone as cloneSkeleton } from "three/addons/utils/SkeletonUtils.js";

/*
=========================================================
 CITY RUSH — ADVANCED ASSET MANAGER
 Sistema de modelos GLB / GLTF y materiales PBR.
 B.4.1.1
=========================================================
*/

export function createAssetManager(options = {}) {

    const loader = new GLTFLoader();
    const modelCache = new Map();

    const maxAnisotropy = Math.max(
        1,
        Math.min(
            16,
            Number(options.maxAnisotropy) || 4
        )
    );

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

    function prepareTexture(texture, colorTexture = false) {

        if (!texture || !texture.isTexture) {
            return;
        }

        if (colorTexture) {
            texture.colorSpace = "srgb";
        }

        texture.anisotropy = Math.min(
            maxAnisotropy,
            texture.anisotropy || maxAnisotropy
        );

        texture.needsUpdate = true;
    }

    function prepareMaterial(material) {

        if (!material) return;

        // Texturas que representan color visible.
        prepareTexture(material.map, true);
        prepareTexture(material.emissiveMap, true);

        // Texturas de datos físicos.
        prepareTexture(material.normalMap);
        prepareTexture(material.roughnessMap);
        prepareTexture(material.metalnessMap);
        prepareTexture(material.aoMap);
        prepareTexture(material.bumpMap);
        prepareTexture(material.displacementMap);
        prepareTexture(material.alphaMap);

        // Conservar los valores PBR originales del modelo.
        if (Number.isFinite(material.roughness)) {
            material.roughness = Math.max(
                0,
                Math.min(1, material.roughness)
            );
        }

        if (Number.isFinite(material.metalness)) {
            material.metalness = Math.max(
                0,
                Math.min(1, material.metalness)
            );
        }

        material.needsUpdate = true;
    }

    function prepareModel(model, options = {}) {

        model.traverse(object => {

            if (!object.isMesh) return;

            object.castShadow =
                options.castShadow !== false;

            object.receiveShadow =
                options.receiveShadow !== false;

            if (Array.isArray(object.material)) {

                object.material.forEach(prepareMaterial);

            } else {

                prepareMaterial(object.material);

            }

        });

        return model;
    }

    function applyTransform(model, options = {}) {

        // Escala inicial.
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

        // Ajustar opcionalmente la altura del modelo.
        if (
            Number.isFinite(options.fitHeight) &&
            options.fitHeight > 0
        ) {

            model.updateMatrixWorld(true);

            const bounds = new model.constructor().constructor;
            const box = new model.userData.THREE.Box3();

            box.setFromObject(model);

            const currentHeight = box.max.y - box.min.y;

            if (currentHeight > 0) {

                const factor =
                    options.fitHeight / currentHeight;

                model.scale.multiplyScalar(factor);

            }

        }

        model.updateMatrixWorld(true);

        // Apoyar opcionalmente el modelo sobre el suelo.
        if (options.groundToFloor === true) {

            const box = new model.userData.THREE.Box3();

            box.setFromObject(model);

            model.position.y -= box.min.y;

        }
    }

    async function loadModel(url, modelOptions = {}) {

        if (!url || typeof url !== "string") {

            throw new Error(
                "CITY RUSH: URL de modelo no válida."
            );

        }

        const gltf = await loadSource(url);

        // Clonar también los esqueletos de personajes animados.
        const model = cloneSkeleton(gltf.scene);

        model.name =
            modelOptions.name ||
            model.name ||
            "CITY_RUSH_MODEL";

        prepareModel(model, modelOptions);

        model.userData.animations =
            gltf.animations || [];

        model.userData.sourceUrl = url;

        applyTransform(model, modelOptions);

        if (modelOptions.parent) {
            modelOptions.parent.add(model);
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
            failedModels,
            maxAnisotropy
        };

    }

    function clearCache() {

        // No destruir recursos que puedan seguir utilizándose.
        modelCache.clear();

    }

    return {
        loadModel,
        preload,
        getStats,
        clearCache
    };
}
