
/* =========================================
   CITY RUSH - SISTEMA DE POBLACIÓN
   Habitantes, necesidades y vida cotidiana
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

        city.day = Math.max(1, Number(city.day) || 1);
        city.year = Math.max(1, Number(city.year) || 1);

        if (!["Primavera", "Verano", "Otoño", "Invierno"].includes(city.season)) {
            city.season = "Primavera";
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

        return {
            id: "resident-" + city.residentSequence,
            name: firstName + " " + lastName,
            age: 18 + Math.floor(Math.random() * 28),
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

    /* =====================================
       AVANZAR UN DÍA
    ===================================== */

    advanceDay(city) {

        if (!city) return;

        this.ensure(city);

        const residents = city.residents;
        const population = residents.length;

        if (population === 0) return;

        if (!city.resources) {
            city.resources = {
                wood: 30,
                stone: 20,
                food: 50,
                fiber: 15
            };
        }

        const availableFood = Math.max(
            0,
            Number(city.resources.food) || 0
        );

        let message = "";

        if (availableFood >= population) {

            city.resources.food -= population;

            residents.forEach(resident => {
                resident.hunger = Math.min(
                    100,
                    (Number(resident.hunger) || 0) + 8
                );
            });

        } else {

            city.resources.food = 0;

            residents.forEach(resident => {
                resident.hunger = Math.max(
                    0,
                    (Number(resident.hunger) || 0) - 4
                );
            });

            message = "La comunidad necesita más alimentos.";
        }

        residents.forEach(resident => {

            resident.energy = Math.min(
                100,
                (Number(resident.energy) || 0) + 4
            );

            resident.wellbeing = Math.max(
                0,
                Math.min(
                    100,
                    Math.round(
                        (resident.hunger + resident.energy +
                         resident.health) / 3
                    )
                )
            );

        });

        const averageWellbeing = residents.reduce(
            (total, resident) => total + resident.wellbeing,
            0
        ) / population;

        city.happiness = Math.max(
            0,
            Math.min(100, Math.round(averageWellbeing))
        );

        city.day++;

        if (city.day > 30) {
            city.day = 1;

            const seasons = [
                "Primavera",
                "Verano",
                "Otoño",
                "Invierno"
            ];

            const currentSeason = seasons.indexOf(city.season);
            const nextSeason = (currentSeason + 1) % seasons.length;

            city.season = seasons[nextSeason];

            if (nextSeason === 0) {
                city.year++;
            }
        }

        return message;
    },

    /* =====================================
       INTERFAZ
    ===================================== */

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

    updateCalendar(city) {

        if (!city) return;

        const display = document.querySelector(".city-date");

        if (display) {
            display.textContent =
                "📅 Día " + city.day +
                " · " + city.season +
                " · Año " + city.year;
        }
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
                            <span>🍎 Hambre: ${resident.hunger}%</span>
                            <span>⚡ Energía: ${resident.energy}%</span>
                            <span>😊 Bienestar: ${resident.wellbeing}%</span>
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
