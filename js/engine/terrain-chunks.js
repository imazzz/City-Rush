
/*
=========================================================
 CITY RUSH — GENERADOR DE TERRENO POR REGIONES
 Parte B.2 — Sistema de biomas y superficies naturales.
=========================================================
*/

export function createTerrainChunk({
    THREE,
    terrainHeight,
    material,
    x = 0,
    z = 0,
    size = 64,
    segments = 96
} = {}) {

    if (!THREE) {
        throw new Error(
            "CITY RUSH: falta la referencia a THREE."
        );
    }

    if (typeof terrainHeight !== "function") {
        throw new Error(
            "CITY RUSH: falta la función terrainHeight."
        );
    }

    if (!material) {
        throw new Error(
            "CITY RUSH: falta el material del terreno."
        );
    }

    const safeSize = Math.max(
        16,
        Number(size) || 64
    );

    const safeSegments = Math.max(
        16,
        Math.min(
            160,
            Math.round(Number(segments) || 96)
        )
    );

    const halfSize = safeSize / 2;

    const geometry = new THREE.PlaneGeometry(
        safeSize,
        safeSize,
        safeSegments,
        safeSegments
    );

    geometry.rotateX(-Math.PI / 2);

    const positions = geometry.attributes.position;

    const heights = new Float32Array(
        positions.count
    );

    const worldCoordinates = new Array(
        positions.count
    );

    const colors = new Float32Array(
        positions.count * 3
    );

    // Paleta de biomas.
    const biomeColors = {

        meadow: new THREE.Color(0x63894b),

        meadowDark: new THREE.Color(0x456d37),

        forest: new THREE.Color(0x385d35),

        forestLight: new THREE.Color(0x527744),

        dry: new THREE.Color(0x9b8958),

        dryLight: new THREE.Color(0xb3a06b),

        wetland: new THREE.Color(0x526f49),

        alpine: new THREE.Color(0x89877b),

        alpineLight: new THREE.Color(0xa6a397),

        rock: new THREE.Color(0x686b63),

        earth: new THREE.Color(0x756449)

    };

    const color = new THREE.Color();

    const clamp = THREE.MathUtils.clamp;

    function smoothstep(min, max, value) {

        const t = clamp(
            (value - min) / (max - min),
            0,
            1
        );

        return t * t * (3 - 2 * t);
    }

    // Generación de alturas.
    for (let i = 0; i < positions.count; i++) {

        const localX = positions.getX(i);
        const localZ = positions.getZ(i);

        const worldX = x + halfSize + localX;
        const worldZ = z + halfSize + localZ;

        const height = terrainHeight(
            worldX,
            worldZ
        );

        positions.setY(i, height);

        heights[i] = height;

        worldCoordinates[i] = {
            x: worldX,
            z: worldZ
        };
    }

    positions.needsUpdate = true;

    geometry.computeVertexNormals();

    const normals = geometry.attributes.normal;

    // Colorear cada vértice según el bioma.
    for (let i = 0; i < positions.count; i++) {

        const {
            x: worldX,
            z: worldZ
        } = worldCoordinates[i];

        const height = heights[i];

        const normalY = normals.getY(i);

        // Variación natural del terreno.
        const variation =
            Math.sin(worldX * 0.19) *
            Math.cos(worldZ * 0.16) * 0.5 +
            Math.sin((worldX + worldZ) * 0.09) * 0.25 +
            Math.cos((worldX - worldZ) * 0.12) * 0.25;

        // Humedad del suelo.
        const moisture =
            Math.sin(worldX * 0.045 + 1.7) *
            Math.cos(worldZ * 0.052 - 0.8);

        // Distribución determinista de vegetación.
        const forestSignal =
            Math.sin(worldX * 0.027 + 2.4) *
            Math.cos(worldZ * 0.031 - 1.2) * 0.65 +
            Math.sin((worldX - worldZ) * 0.018) * 0.35;

        // Pradera como superficie inicial.
        color.copy(biomeColors.meadow);

        if (variation < -0.25) {

            color.lerp(
                biomeColors.meadowDark,
                Math.min(1, Math.abs(variation))
            );

        }

        // Zonas boscosas.
        const forestBlend = smoothstep(
            0.05,
            0.55,
            forestSignal
        );

        if (moisture > -0.25 && height < 8) {

            color.lerp(
                biomeColors.forest,
                forestBlend * 0.85
            );

            if (variation > 0.2) {

                color.lerp(
                    biomeColors.forestLight,
                    forestBlend * 0.25
                );

            }
        }

        // Terrenos secos.
        const dryBlend = smoothstep(
            -0.25,
            -0.75,
            -moisture
        );

        if (height < 7) {

            color.lerp(
                biomeColors.dry,
                dryBlend * 0.8
            );

            if (dryBlend > 0.35 && variation > 0.2) {

                color.lerp(
                    biomeColors.dryLight,
                    dryBlend * 0.3
                );

            }
        }

        // Zonas húmedas y vegetación de ribera.
        const wetBlend = smoothstep(
            0.35,
            0.85,
            moisture
        );

        if (height < 3.8) {

            color.lerp(
                biomeColors.wetland,
                wetBlend * 0.48
            );

        }

        // Transición hacia zonas alpinas.
        const alpineBlend = smoothstep(
            6,
            15,
            height
        );

        color.lerp(
            biomeColors.alpine,
            alpineBlend * 0.85
        );

        if (height > 12) {

            color.lerp(
                biomeColors.alpineLight,
                smoothstep(12, 19, height) * 0.45
            );

        }

        // Pendientes rocosas.
        const slope = clamp(
            (0.94 - normalY) / 0.42,
            0,
            1
        );

        color.lerp(
            biomeColors.rock,
            slope * 0.72
        );

        // Variación adicional de superficie.
        if (moisture < -0.45 && height < 7) {

            color.lerp(
                biomeColors.earth,
                Math.min(
                    0.35,
                    Math.abs(moisture) * 0.35
                )
            );

        }

        // Registrar el color final.
        colors[i * 3] = color.r;
        colors[i * 3 + 1] = color.g;
        colors[i * 3 + 2] = color.b;
    }

    geometry.setAttribute(
        "color",
        new THREE.BufferAttribute(colors, 3)
    );

    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();

    const terrainMesh = new THREE.Mesh(
        geometry,
        material
    );

    terrainMesh.position.set(
        x + halfSize,
        0,
        z + halfSize
    );

    terrainMesh.receiveShadow = true;

    terrainMesh.userData.isTerrain = true;
    terrainMesh.userData.isTerrainChunk = true;

    terrainMesh.userData.chunk = {
        x,
        z,
        size: safeSize
    };

    terrainMesh.userData.biomeSystem = true;

    return terrainMesh;
}
