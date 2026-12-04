// Open-Meteo oferece geocodificação e previsão sem exigir uma chave de API.
const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

const searchForm = document.querySelector('#search-form');
const cityInput = document.querySelector('#city-input');
const searchButton = document.querySelector('#search-button');
const searchButtonText = searchButton.querySelector('span:first-child');
const statusMessage = document.querySelector('#status-message');
const weatherPanel = document.querySelector('#weather-panel');
const emptyState = document.querySelector('#empty-state');
const forecastGrid = document.querySelector('#forecast-grid');

// Códigos WMO usados pela API: convertemos o número em texto e ícone.
function describeWeather(code, isDay = 1) {
    if (code === 0) return { label: 'Céu limpo', icon: isDay ? '☀️' : '🌙' };
    if (code === 1) return { label: 'Predominantemente limpo', icon: isDay ? '🌤️' : '🌙' };
    if (code === 2) return { label: 'Parcialmente nublado', icon: '⛅' };
    if (code === 3) return { label: 'Nublado', icon: '☁️' };
    if ([45, 48].includes(code)) return { label: 'Neblina', icon: '🌫️' };
    if ([51, 53, 55, 56, 57].includes(code)) return { label: 'Garoa', icon: '🌦️' };
    if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return { label: 'Chuva', icon: '🌧️' };
    if ([71, 73, 75, 77, 85, 86].includes(code)) return { label: 'Neve', icon: '🌨️' };
    if ([95, 96, 99].includes(code)) return { label: 'Trovoadas', icon: '⛈️' };
    return { label: 'Condição variável', icon: '🌡️' };
}

function setLoading(isLoading, message = '') {
    searchButton.disabled = isLoading;
    searchButtonText.textContent = isLoading ? 'Buscando…' : 'Buscar';
    statusMessage.textContent = message;
    statusMessage.classList.remove('is-error');
}

function showError(message) {
    statusMessage.textContent = message;
    statusMessage.classList.add('is-error');
    weatherPanel.hidden = true;
    emptyState.hidden = false;
}

// Procura as coordenadas da cidade pelo nome antes de consultar a previsão.
async function findCity(cityName) {
    const url = new URL(GEOCODING_URL);
    url.search = new URLSearchParams({
        name: cityName,
        count: '1',
        language: 'pt',
        format: 'json',
    });

    const response = await fetch(url);
    if (!response.ok) throw new Error('Não foi possível pesquisar essa cidade agora.');

    const data = await response.json();
    if (!data.results || data.results.length === 0) {
        throw new Error('Não encontrei essa cidade. Confira o nome e tente novamente.');
    }

    return data.results[0];
}

// Busca as condições atuais e a previsão diária para as coordenadas encontradas.
async function getForecast(city) {
    const url = new URL(FORECAST_URL);
    url.search = new URLSearchParams({
        latitude: String(city.latitude),
        longitude: String(city.longitude),
        current: 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m',
        daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
        timezone: 'auto',
        forecast_days: '5',
        temperature_unit: 'celsius',
        wind_speed_unit: 'kmh',
    });

    const response = await fetch(url);
    if (!response.ok) throw new Error('Não foi possível carregar a previsão do tempo.');
    return response.json();
}

function formatLocation(city) {
    return [city.name, city.admin1, city.country].filter(Boolean).join(', ');
}

function formatWeekday(dateString, index) {
    if (index === 0) return 'Hoje';
    const [year, month, day] = dateString.split('-').map(Number);
    const date = new Date(year, month - 1, day, 12);
    return new Intl.DateTimeFormat('pt-BR', { weekday: 'short' }).format(date).replace('.', '');
}

function renderForecast(daily) {
    forecastGrid.replaceChildren();

    daily.time.forEach((date, index) => {
        const weather = describeWeather(daily.weather_code[index]);
        const card = document.createElement('article');
        card.className = 'forecast-card';
        card.innerHTML = `
            <p class="forecast-day">${formatWeekday(date, index)}</p>
            <div class="forecast-icon" aria-hidden="true">${weather.icon}</div>
            <div class="forecast-temps">
                <span>${Math.round(daily.temperature_2m_max[index])}°</span>
                <span>${Math.round(daily.temperature_2m_min[index])}°</span>
            </div>
            <p class="forecast-rain">Chuva ${daily.precipitation_probability_max[index] ?? 0}%</p>
        `;
        forecastGrid.append(card);
    });
}

function renderWeather(city, data) {
    const current = data.current;
    const condition = describeWeather(current.weather_code, current.is_day);
    const currentHour = current.time.slice(11, 16);
    const todayRain = data.daily.precipitation_probability_max[0] ?? 0;

    document.querySelector('#location-name').textContent = formatLocation(city);
    document.querySelector('#location-time').textContent = `Atualizado às ${currentHour} (horário local)`;
    document.querySelector('#current-icon').textContent = condition.icon;
    document.querySelector('#current-temperature').textContent = Math.round(current.temperature_2m);
    document.querySelector('#current-condition').textContent = condition.label;
    document.querySelector('#feels-like').textContent = Math.round(current.apparent_temperature);
    document.querySelector('#humidity').textContent = Math.round(current.relative_humidity_2m);
    document.querySelector('#wind-speed').textContent = Math.round(current.wind_speed_10m);
    document.querySelector('#rain-chance').textContent = Math.round(todayRain);

    renderForecast(data.daily);
    weatherPanel.hidden = false;
    emptyState.hidden = true;
    statusMessage.textContent = 'Condições atualizadas com sucesso.';
    statusMessage.classList.remove('is-error');
}

// Cada envio faz a busca da cidade e, em seguida, atualiza a tela com a previsão.
async function searchWeather(cityName) {
    setLoading(true, `Buscando as condições de ${cityName}…`);

    try {
        const city = await findCity(cityName);
        const forecast = await getForecast(city);
        renderWeather(city, forecast);
    } catch (error) {
        showError(error.message || 'Ocorreu um erro. Tente novamente em instantes.');
    } finally {
        searchButton.disabled = false;
        searchButtonText.textContent = 'Encontrar';
    }
}

searchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const cityName = cityInput.value.trim();
    if (cityName.length >= 2) searchWeather(cityName);
});

// Mostra uma cidade inicial para que a página já abra com conteúdo.
searchWeather('Crato');
