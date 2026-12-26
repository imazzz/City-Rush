
/*
=========================================================
 CITY RUSH — GENERADOR DE TERRENO POR REGIONES
 Parte A.2 de la gran actualización.
 
 Este módulo prepara la creación independiente de
 regiones de terreno sin modificar el renderer principal.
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

    const safeSize = Math.max(16, Number(size) || 64);

    const safeSegments = Math.max(
        16,
        Math.min(160, Math.round(Number(segments) || 96))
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
    const colors = [];

    for (let i = 0; i < positions.count; i++) {

        const localX = positions.getX(i);
        const localZ = positions.getZ(i);

        const worldX = x + halfSize + localX;
        const worldZ = z + halfSize + localZ;

        const height = terrainHeight(worldX, worldZ);

        positions.setY(i, height);

        const variation =
            Math.sin(worldX * 0.4) *
            Math.cos(worldZ * 0.35);

        let color;

        if (height > 11) {
            color = new THREE.Color(0x929783);

        } else if (height > 7) {
            color = new THREE.Color(0x858879);

        } else if (height > 3) {
            color = new THREE.Color(0x78966a);

        } else if (variation > 0.65) {
            color = new THREE.Color(0x72965b);

        } else if (variation < -0.65) {
            color = new THREE.Color(0x477b49);

        } else {
            color = new THREE.Color(0x5c9655);
        }

        colors.push(
            color.r,
            color.g,
            color.b
        );
    }

    positions.needsUpdate = true;

    geometry.setAttribute(
        "color",
        new THREE.Float32BufferAttribute(colors, 3)
    );

    geometry.computeVertexNormals();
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
