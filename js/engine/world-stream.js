
/*
=========================================================
 CITY RUSH — WORLD STREAMING ENGINE
 Sistema de carga y descarga dinámica de regiones.
 Versión: 1.0
=========================================================

 Este módulo administra regiones cuadradas del mundo.
 Permite:
 - Cargar regiones alrededor de una posición.
 - Descargar regiones lejanas.
 - Evitar generar dos veces la misma región.
 - Mantener un margen antes de descargar regiones.
 - Limpiar correctamente los objetos y recursos.
 - Preparar el mundo para mapas de gran extensión.

 IMPORTANTE:
 Este módulo necesita integrarse con renderer.js
 para que las regiones aparezcan en el juego.
=========================================================
*/

export class WorldStream {

    constructor(options = {}) {

        this.scene = options.scene ?? null;

        this.chunkSize = Math.max(
            16,
            Number(options.chunkSize) || 64
        );
     
this.originX = Number(options.originX) || 0;
this.originZ = Number(options.originZ) || 0;

     this.minChunkX = Number.isInteger(options.minChunkX)
    ? options.minChunkX
    : null;

this.maxChunkX = Number.isInteger(options.maxChunkX)
    ? options.maxChunkX
    : null;

this.minChunkZ = Number.isInteger(options.minChunkZ)
    ? options.minChunkZ
    : null;

this.maxChunkZ = Number.isInteger(options.maxChunkZ)
    ? options.maxChunkZ
    : null;
     
        this.viewRadius = Math.min(
    6,
    Math.max(
        1,
        Math.floor(Number(options.viewRadius) || 2)
    )
);

        this.unloadMargin = Math.min(
    8,
    Math.max(
        0,
        Math.floor(Number(options.unloadMargin) || 1)
    )
);

        this.createChunk =
            typeof options.createChunk === "function"
                ? options.createChunk
                : null;

        this.onChunkLoaded =
            typeof options.onChunkLoaded === "function"
                ? options.onChunkLoaded
                : null;

        this.onChunkUnloaded =
            typeof options.onChunkUnloaded === "function"
                ? options.onChunkUnloaded
                : null;

        this.chunks = new Map();

        this.enabled = true;
        this.disposed = false;

        this.lastCenter = null;

        this.stats = {
            loaded: 0,
            unloaded: 0,
            totalGenerated: 0
        };

    }

    /* ---------------------------------------------
       COORDENADAS
    --------------------------------------------- */

    worldToChunk(x, z) {

    return {
        x: Math.floor(
            (x - this.originX) / this.chunkSize
        ),

        z: Math.floor(
            (z - this.originZ) / this.chunkSize
        )
    };

}

    getChunkKey(chunkX, chunkZ) {

        return `${chunkX},${chunkZ}`;

    }

 isChunkInBounds(chunkX, chunkZ) {

    if (
        this.minChunkX !== null &&
        chunkX < this.minChunkX
    ) {
        return false;
    }

    if (
        this.maxChunkX !== null &&
        chunkX > this.maxChunkX
    ) {
        return false;
    }

    if (
        this.minChunkZ !== null &&
        chunkZ < this.minChunkZ
    ) {
        return false;
    }

    if (
        this.maxChunkZ !== null &&
        chunkZ > this.maxChunkZ
    ) {
        return false;
    }

    return true;

}

    getChunkCoordinates(chunkX, chunkZ) {

    return {
        x: this.originX + chunkX * this.chunkSize,

        z: this.originZ + chunkZ * this.chunkSize,

        centerX:
            this.originX +
            chunkX * this.chunkSize +
            this.chunkSize / 2,

        centerZ:
            this.originZ +
            chunkZ * this.chunkSize +
            this.chunkSize / 2
    };

}

    getChunkAt(x, z) {

        const coordinates = this.worldToChunk(x, z);

        return this.chunks.get(
            this.getChunkKey(
                coordinates.x,
                coordinates.z
            )
        ) ?? null;

    }

    /* ---------------------------------------------
       CREACIÓN DE REGIONES
    --------------------------------------------- */

    loadChunk(chunkX, chunkZ) {

        if (this.disposed || !this.enabled) {
    return null;
}

if (!this.isChunkInBounds(chunkX, chunkZ)) {
    return null;
}

        const key = this.getChunkKey(
            chunkX,
            chunkZ
        );

        if (this.chunks.has(key)) {
            return this.chunks.get(key);
        }

        if (!this.createChunk) {
            console.error(
                "CITY RUSH: falta la función createChunk."
            );
            return null;
        }

        const coordinates = this.getChunkCoordinates(
            chunkX,
            chunkZ
        );

        let object = null;

        try {

            object = this.createChunk({
                chunkX,
                chunkZ,
                key,
                x: coordinates.x,
                z: coordinates.z,
                centerX: coordinates.centerX,
                centerZ: coordinates.centerZ,
                size: this.chunkSize
            });

        } catch (error) {

            console.error(
                `CITY RUSH: error creando región ${key}.`,
                error
            );

            return null;

        }

        if (!object) {
            return null;
        }

        const chunk = {
            key,
            chunkX,
            chunkZ,
            object,
            lastUsed: Date.now()
        };

        this.chunks.set(key, chunk);

        if (this.scene && object.isObject3D) {
            this.scene.add(object);
        }

        this.stats.loaded++;
        this.stats.totalGenerated++;

        if (this.onChunkLoaded) {
            this.onChunkLoaded(chunk);
        }

        return chunk;

    }

    /* ---------------------------------------------
       DESCARGA DE REGIONES
    --------------------------------------------- */

    unloadChunk(chunkX, chunkZ) {

        const key = this.getChunkKey(
            chunkX,
            chunkZ
        );

        const chunk = this.chunks.get(key);

        if (!chunk) {
            return false;
        }

        if (this.scene && chunk.object) {
            this.scene.remove(chunk.object);
        }

        if (this.onChunkUnloaded) {
            this.onChunkUnloaded(chunk);
        }

        this.disposeObject(chunk.object);

        this.chunks.delete(key);

        this.stats.unloaded++;

        return true;

    }

    /* ---------------------------------------------
       LIBERACIÓN DE RECURSOS
    --------------------------------------------- */

    disposeObject(object) {

    if (!object) return;

    if (object.parent) {
        object.parent.remove(object);
    }

    // Liberar únicamente geometrías propias de la región.
    // Los materiales y las texturas pueden estar compartidos
    // con otros objetos del mundo.

    object.traverse?.((child) => {

        if (child.geometry) {
            child.geometry.dispose();
        }

    });

}

    /* ---------------------------------------------
       ACTUALIZACIÓN DEL MUNDO
    --------------------------------------------- */

    update(position) {

        if (
            this.disposed ||
            !this.enabled ||
            !position
        ) {
            return;
        }

        const x = Number(position.x);
        const z = Number(position.z);

        if (
            !Number.isFinite(x) ||
            !Number.isFinite(z)
        ) {
            return;
        }

        const center = this.worldToChunk(x, z);

        const centerChanged =
            !this.lastCenter ||
            center.x !== this.lastCenter.x ||
            center.z !== this.lastCenter.z;

        if (!centerChanged) {
            return;
        }

        this.lastCenter = center;

        const required = [];

        for (
            let offsetX = -this.viewRadius;
            offsetX <= this.viewRadius;
            offsetX++
        ) {

            for (
                let offsetZ = -this.viewRadius;
                offsetZ <= this.viewRadius;
                offsetZ++
            ) {

                const chunkX = center.x + offsetX;
                const chunkZ = center.z + offsetZ;

                const distance =
                    Math.max(
                        Math.abs(offsetX),
                        Math.abs(offsetZ)
                    );

                if (this.isChunkInBounds(chunkX, chunkZ)) {

    required.push({
        chunkX,
        chunkZ,
        distance
    });

}

            }

        }

        // Las regiones más cercanas se generan primero.

        required.sort((a, b) => {

            return a.distance - b.distance;

        });

        // Crear las regiones necesarias.

        for (const region of required) {

            this.loadChunk(
                region.chunkX,
                region.chunkZ
            );

        }

        // Descargar regiones que ya están demasiado lejos.

        const unloadDistance =
            this.viewRadius + this.unloadMargin;

        for (const chunk of this.chunks.values()) {

            const distanceX = Math.abs(
                chunk.chunkX - center.x
            );

            const distanceZ = Math.abs(
                chunk.chunkZ - center.z
            );

            if (
                Math.max(distanceX, distanceZ) >
                unloadDistance
            ) {

                this.unloadChunk(
                    chunk.chunkX,
                    chunk.chunkZ
                );

            }

        }

    }

    /* ---------------------------------------------
       CONTROL DEL SISTEMA
    --------------------------------------------- */

    setEnabled(enabled) {

        this.enabled = Boolean(enabled);

        if (!this.enabled) {
            this.lastCenter = null;
        }

    }

    setViewRadius(radius) {

    this.viewRadius = Math.min(
        6,
        Math.max(
            1,
            Math.floor(Number(radius) || 1)
        )
    );

    this.lastCenter = null;

}

    setChunkSize(size) {

        this.chunkSize = Math.max(
            16,
            Number(size) || 64
        );

        this.clear();

    }

    /* ---------------------------------------------
       INFORMACIÓN
    --------------------------------------------- */

    getStats() {

        return {
            loadedChunks: this.chunks.size,
            totalGenerated: this.stats.totalGenerated,
            totalUnloaded: this.stats.unloaded,
            chunkSize: this.chunkSize,
            viewRadius: this.viewRadius,
            enabled: this.enabled
        };

    }

    /* ---------------------------------------------
       LIMPIEZA COMPLETA
    --------------------------------------------- */

    clear() {

        for (const chunk of [...this.chunks.values()]) {

            this.unloadChunk(
                chunk.chunkX,
                chunk.chunkZ
            );

        }

        this.chunks.clear();
        this.lastCenter = null;

    }

    dispose() {

        if (this.disposed) return;

        this.clear();

        this.enabled = false;
        this.disposed = true;

        this.scene = null;
        this.createChunk = null;
        this.onChunkLoaded = null;
        this.onChunkUnloaded = null;

    }

}
