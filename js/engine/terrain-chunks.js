
/*
=========================================================
 CITY RUSH — GENERADOR DE TERRENO POR REGIONES
 Parte B.1 — Superficies naturales mejoradas.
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

    // Colores naturales reutilizables.
    const grassDark = new THREE.Color(0x456d3b);
    const grassGreen = new THREE.Color(0x63894b);
    const grassLight = new THREE.Color(0x82985a);

    const earthDark = new THREE.Color(0x756449);
    const earthLight = new THREE.Color(0x9a805c);

    const rockDark = new THREE.Color(0x686b63);
    const rockLight = new THREE.Color(0x929187);

    const color = new THREE.Color();

    const colors = new Float32Array(
        positions.count * 3
    );

    // 1. Crear las alturas del terreno.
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

    // Calcular normales para detectar pendientes.
    geometry.computeVertexNormals();

    const normals = geometry.attributes.normal;

    // 2. Aplicar variaciones naturales de color.
    for (let i = 0; i < positions.count; i++) {

        const { x: worldX, z: worldZ } =
            worldCoordinates[i];

        const height = heights[i];

        const normalY = normals.getY(i);

        const variation =
            Math.sin(worldX * 0.19) *
            Math.cos(worldZ * 0.16) * 0.5 +
            Math.sin((worldX + worldZ) * 0.09) * 0.25 +
            Math.cos((worldX - worldZ) * 0.12) * 0.25;

        const moisture =
            Math.sin(worldX * 0.045 + 1.7) *
            Math.cos(worldZ * 0.052 - 0.8);

        // Base: pradera con variaciones de vegetación.
        color.copy(grassGreen);

        if (variation < -0.25) {

            color.lerp(
                grassDark,
                Math.min(1, Math.abs(variation))
            );

        } else if (variation > 0.25) {

            color.lerp(
                grassLight,
                Math.min(1, variation)
            );
        }

        // Zonas más secas y terrosas.
        if (moisture < -0.45 && height < 7) {

            const earthAmount = Math.min(
                0.48,
                Math.abs(moisture) * 0.55
            );

            color.lerp(
                earthDark,
                earthAmount
            );

        } else if (moisture > 0.55 && height < 4) {

            color.lerp(
                grassDark,
                0.2
            );
        }

        // Transición hacia terreno rocoso en altura.
        if (height > 3) {

            const elevationBlend = THREE.MathUtils.clamp(
                (height - 3) / 9,
                0,
                0.85
            );

            color.lerp(
                rockLight,
                elevationBlend
            );
        }

        // Las pendientes pronunciadas muestran más roca.
        const slope = THREE.MathUtils.clamp(
            (0.94 - normalY) / 0.42,
            0,
            1
        );

        if (slope > 0.05) {

            color.lerp(
                rockDark,
                slope * 0.72
            );
        }

        // Variación adicional en las zonas elevadas.
        if (height > 10) {

            color.lerp(
                rockLight,
                0.22
            );
        }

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

    return terrainMesh;
}
