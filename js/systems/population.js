
/* =========================================
   CITY RUSH - SISTEMA DE POBLACIÓN
   Identidad y datos individuales
========================================= */

window.PopulationSystem = {

    firstNames: [
        "Aren", "Nara", "Eren", "Luma", "Tarek",
        "Mira", "Ilan", "Sira", "Daren", "Ayla",
        "Narek", "Elia", "Aran", "Maia", "Kalen"
    ],

    lastNames: [
        "del Valle", "de la Montaña", "del Río",
        "del Bosque", "de la Llanura", "de la Cueva",
        "de la Colina", "del Lago"
    ],

    ensure(city) {
        if (!city) return;

        if (!Number.isFinite(Number(city.population)) ||
            Number(city.population) < 1) {
            city.population = 5;
        }

        city.population = Math.floor(Number(city.population));

        if (!Array.isArray(city.residents)) {
            city.residents = [];
        }

        if (!Number.isFinite(Number(city.residentSequence))) {
            city.residentSequence = 0;
        }

        while (city.residents.length < city.population) {
            city.residents.push(this.createResident(city));
        }
    },

    createResident(city) {

        city.residentSequence++;

        const firstName =
            this.firstNames[
                Math.floor(Math.random() * this.firstNames.length)
            ];

        const lastName =
            this.lastNames[
                Math.floor(Math.random() * this.lastNames.length)
            ];

        const age = 18 + Math.floor(Math.random() * 28);

        return {
            id: "resident-" + city.residentSequence,

            name: firstName + " " + lastName,

            age: age,

            occupation: "Sin especializar",

            activity: "En el campamento",

            health: 100,

            hunger: 100,

            energy: 100,

            wellbeing: 100,

            homeId: "campamento-inicial"
        };
    },

    getHousingCapacity(city) {

        if (!city) return 0;

        const buildings = Array.isArray(city.buildings)
            ? city.buildings
            : [];

        const shelters = buildings.filter(
            building => building.type === "shelter"
        ).length;

        return 6 + shelters * 3;
    },

    updateDisplay(city) {

        if (!city) return;

        const display = document.getElementById(
            "population-display"
        );

        const capacity = this.getHousingCapacity(city);

        if (display) {
            display.textContent =
                city.population + " / " + capacity;
        }

        this.renderResidents(city);
    },

    renderResidents(city) {

        const container = document.getElementById(
            "population-panel-list"
        );

        if (!container || !city) return;

        const residents = Array.isArray(city.residents)
            ? city.residents
            : [];

        if (residents.length === 0) {
            container.textContent = "Todavía no hay habitantes.";
            return;
        }

        container.innerHTML = residents.map(resident => {

            const name = this.escapeHTML(resident.name);
            const occupation = this.escapeHTML(resident.occupation);
            const activity = this.escapeHTML(resident.activity);

            return `
                <article class="resident-card">
                    <div class="resident-avatar">👤</div>

                    <div class="resident-information">
                        <strong>${name}</strong>

                        <span>
                            ${resident.age} años · ${occupation}
                        </span>

                        <small>${activity}</small>

                        <div class="resident-status">
                            <span>❤️ ${resident.health}%</span>
                            <span>🍎 ${resident.hunger}%</span>
                            <span>⚡ ${resident.energy}%</span>
                        </div>
                    </div>
                </article>
            `;
        }).join("");
    },

    escapeHTML(value) {

        return String(value ?? "").replace(
            /[&<>"']/g,
            character => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            })[character]
        );
    }

};


/* =========================================
   ABRIR Y CERRAR EL PANEL
========================================= */

window.togglePopulationPanel = function() {

    const panel = document.getElementById("population-panel");

    if (!panel) return;

    panel.hidden = !panel.hidden;

    const city = window.getCurrentCity?.();

    if (!panel.hidden && city) {
        window.PopulationSystem.renderResidents(city);
    }
};
