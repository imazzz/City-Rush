
/* =========================================
   CITY RUSH - SISTEMA DE POBLACIÓN
========================================= */

window.PopulationSystem = {

    ensure(city) {
        if (!city) return;

        if (!Number.isFinite(Number(city.population)) ||
            Number(city.population) < 1) {
            city.population = 5;
        }

        city.population = Math.floor(Number(city.population));
    },

    getHousingCapacity(city) {
        if (!city) return 0;

        const buildings = Array.isArray(city.buildings)
            ? city.buildings
            : [];

        const shelters = buildings.filter(
            building => building.type === "shelter"
        ).length;

        // El campamento inicial puede alojar a 6 personas.
        // Cada refugio construido añade 3 plazas.
        return 6 + shelters * 3;
    },

    updateDisplay(city) {
        if (!city) return;

        const display = document.getElementById(
            "population-display"
        );

        if (!display) return;

        const capacity = this.getHousingCapacity(city);

        display.textContent =
            city.population + " / " + capacity;
    }

};

