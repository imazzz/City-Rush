
/* =========================================
   CITY RUSH
   SISTEMA DE REGIONES DINÁMICAS
========================================= */

export class WorldStream {

    constructor(options = {}) {

        this.chunkSize = options.chunkSize || 64;
        this.viewRadius = options.viewRadius ?? 1;

        this.loaded = new Map();

        this.centerX = null;
        this.centerZ = null;
    }

    update(worldX, worldZ) {

        const nextCenterX = Math.floor(
            worldX / this.chunkSize
        );

        const nextCenterZ = Math.floor(
            worldZ / this.chunkSize
        );

        const centerKey =
            `${nextCenterX},${nextCenterZ}`;

        // No recalcular si seguimos en la misma región.
        if (centerKey === this.centerKey) {
            return {
                load: [],
                unload: [],
                center: {
                    x: nextCenterX,
                    z: nextCenterZ
                }
            };
        }

        this.centerX = nextCenterX;
        this.centerZ = nextCenterZ;
        this.centerKey = centerKey;

        const desired = new Set();
        const toLoad = [];
        const toUnload = [];

        // Regiones que deben permanecer cargadas.
        for (
            let x = -this.viewRadius;
            x <= this.viewRadius;
            x++
        ) {

            for (
                let z = -this.viewRadius;
                z <= this.viewRadius;
                z++
            ) {

                const chunkX = nextCenterX + x;
                const chunkZ = nextCenterZ + z;

                const key = `${chunkX},${chunkZ}`;

                desired.add(key);

                if (!this.loaded.has(key)) {

                    const chunk = {
                        x: chunkX,
                        z: chunkZ,
                        key
                    };

                    this.loaded.set(key, chunk);
                    toLoad.push(chunk);
                }
            }
        }

        // Descargar las regiones que ya quedan lejos.
        for (const [key, chunk] of this.loaded) {

            if (!desired.has(key)) {

                toUnload.push(chunk);
                this.loaded.delete(key);
            }
        }

        return {
            load: toLoad,
            unload: toUnload,
            center: {
                x: nextCenterX,
                z: nextCenterZ
            }
        };
    }

    getLoadedCount() {
        return this.loaded.size;
    }

    reset() {

        this.loaded.clear();

        this.centerX = null;
        this.centerZ = null;
        this.centerKey = null;
    }
}
