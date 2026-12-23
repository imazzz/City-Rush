
/* =========================================
   CITY RUSH - SISTEMA DE POBLACIÓN
   Habitantes, necesidades y profesiones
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

    professions: [
        "Leñador",
        "Cantero",
        "Recolector de alimentos",
        "Constructor"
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

        // Compatibilidad con habitantes de partidas anteriores.
        city.residents.forEach(resident => {

            resident.occupation ||= "Sin especializar";
            resident.activity ||= "En el campamento";

            resident.health ??= 100;
            resident.hunger ??= 100;
            resident.energy ??= 100;
            resident.wellbeing ??= 100;

            resident.homeId ||= "campamento-inicial";
        });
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

    /* =====================================
       VIVIENDAS
    ===================================== */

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
       PUESTOS DE TRABAJO
    ===================================== */

    getWorkplaceCapacity(city) {

        if (!city) return 0;

        const buildings = Array.isArray(city.buildings)
            ? city.buildings
            : [];

        const workplaces = buildings.filter(
            building => building.type === "gathering"
        ).length;

        return workplaces * 3;
    },

    getAssignedWorkers(city) {

        if (!city || !Array.isArray(city.residents)) {
            return 0;
        }

        return city.residents.filter(
            resident =>
                this.professions.includes(resident.occupation)
        ).length;
    },

    getAvailablePositions(city) {

        return Math.max(
            0,
            this.getWorkplaceCapacity(city) -
            this.getAssignedWorkers(city)
        );
    },

    assignOccupation(residentId, occupation) {

        const city = window.getCurrentCity?.();

        if (!city) return;

        this.ensure(city);

        const resident = city.residents.find(
            person => person.id === residentId
        );

        if (!resident) return;

        if (
            occupation !== "Sin especializar" &&
            !this.professions.includes(occupation)
        ) {
            return;
        }

        if (occupation !== "Sin especializar") {

            const capacity = this.getWorkplaceCapacity(city);

            const assigned = this.getAssignedWorkers(city);

            const alreadyAssigned =
                this.professions.includes(resident.occupation);

            const occupiedSlots =
                assigned - (alreadyAssigned ? 1 : 0);

            if (occupiedSlots >= capacity) {

                window.showNotification?.(
                    "No hay puestos libres. Construye otra zona de trabajo."
                );

                this.updateDisplay(city);
                return;
            }
        }

        resident.occupation = occupation;

        if (occupation === "Sin especializar") {
            resident.activity = "En el campamento";
        } else {
            resident.activity = "Asignado a " + occupation.toLowerCase();
        }

        this.updateDisplay(city);

        window.refreshCitySave?.();

        window.showNotification?.(
            resident.name + ": " + occupation
        );
    },

    /* =====================================
       PRODUCCIÓN DE RECURSOS
    ===================================== */

    getDailyProduction(city) {

        if (!city || !Array.isArray(city.residents)) {
            return { wood: 0, stone: 0, food: 0 };
        }

        const production = {
            wood: 0,
            stone: 0,
            food: 0
        };

        city.residents.forEach(resident => {

            switch (resident.occupation) {

                case "Leñador":
                    production.wood += 2;
                    break;

                case "Cantero":
                    production.stone += 1;
                    break;

                case "Recolector de alimentos":
                    production.food += 2;
                    break;

            }

        });

        return production;
    },

    applyDailyProduction(city) {

        if (!city) return;

        if (!city.resources) {
            city.resources = {
                wood: 30,
                stone: 20,
                food: 50,
                fiber: 15
            };
        }

        const production = this.getDailyProduction(city);

        city.resources.wood =
            (Number(city.resources.wood) || 0) + production.wood;

        city.resources.stone =
            (Number(city.resources.stone) || 0) + production.stone;

        city.resources.food =
            (Number(city.resources.food) || 0) + production.food;

        city.lastProduction = {
            day: city.day,
            wood: production.wood,
            stone: production.stone,
            food: production.food
        };

        return production;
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
        // Los habitantes producen recursos antes de comer.
        this.applyDailyProduction(city);
       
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
                        (resident.hunger +
                         resident.energy +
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
       INTERFAZ DE POBLACIÓN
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

        const capacity = this.getWorkplaceCapacity(city);
        const assigned = this.getAssignedWorkers(city);
        const available = Math.max(0, capacity - assigned);

        
        const production = this.getDailyProduction(city);

        const lastProduction = city.lastProduction || {
            wood: 0,
            stone: 0,
            food: 0
        };

        const summary = `
            <div class="work-summary">
                <strong>🏕️ Puestos de trabajo</strong>
                <span>${assigned} / ${capacity} ocupados</span>
                <small>${available} puestos disponibles</small>
            </div>

            <div class="production-summary">

                <strong>📦 Producción diaria estimada</strong>

                <div class="production-resources">
                    <span>🪵 +${production.wood} madera</span>
                    <span>🪨 +${production.stone} piedra</span>
                    <span>🍎 +${production.food} comida</span>
                </div>

                <small>
                    Último día: +${lastProduction.wood} madera,
                    +${lastProduction.stone} piedra y
                    +${lastProduction.food} comida.
                </small>

            </div>
        `;


        if (residents.length === 0) {
            container.innerHTML =
                summary + "<p>Todavía no hay habitantes.</p>";
            return;
        }

        const cards = residents.map(resident => {

            const name = this.escapeHTML(resident.name);
            const occupation = this.escapeHTML(resident.occupation);
            const activity = this.escapeHTML(resident.activity);
            const id = this.escapeHTML(resident.id);

            const options = [
                `<option value="Sin especializar">Sin especializar</option>`
            ];

            this.professions.forEach(profession => {

                const selected =
                    resident.occupation === profession
                        ? "selected"
                        : "";

                const isFull =
                    available <= 0 &&
                    resident.occupation !== profession &&
                    !this.professions.includes(resident.occupation);

                options.push(`
                    <option
                        value="${profession}"
                        ${selected}
                        ${isFull ? "disabled" : ""}
                    >
                        ${profession}
                    </option>
                `);
            });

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

                        <label class="profession-label">
                            Profesión
                            <select
                                class="profession-select"
                                onchange="assignResidentOccupation('${id}', this.value)"
                            >
                                ${options.join("")}
                            </select>
                        </label>

                    </div>
                </article>
            `;
        }).join("");

        container.innerHTML = summary + cards;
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
   ACCIONES GLOBALES
========================================= */

window.assignResidentOccupation = function(
    residentId,
    occupation
) {
    window.PopulationSystem.assignOccupation(
        residentId,
        occupation
    );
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
