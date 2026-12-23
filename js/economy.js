
/* =====================================
   CITY RUSH - ECONOMÍA
===================================== */

function canAfford(amount) {

    return Boolean(currentCity) &&
        currentCity.money >= amount;

}


function spendMoney(amount) {

    if (!currentCity || !canAfford(amount)) {

        showNotification("No tienes suficiente dinero.");

        return false;

    }

    currentCity.money -= amount;

    updateCityStats();

    return true;

}


function refundMoney(amount) {

    if (!currentCity) return;

    currentCity.money += amount;

    updateCityStats();

}


function getCityMoney() {

    return currentCity ? currentCity.money : 0;

}

