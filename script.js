// Weather icons mapping
const weatherIcons = {
    clear: '☀️',
    sunny: '☀️',
    'partly-cloudy': '⛅',
    cloudy: '☁️',
    overcast: '☁️',
    rain: '🌧️',
    showers: '🌦️',
    thunderstorm: '⛈️',
    snow: '❄️',
    fog: '🌫️',
    wind: '💨',
    night: '🌙',
    'partly-cloudy-night': '☁️'
};

// State
let currentCity = 'San Francisco';
let currentUnit = 'celsius';

// API Configuration (using Open-Meteo free API)
const weatherAPI = {
    async fetchWeather(city) {
        try {
            // First get coordinates for the city using geocoding
            const geoResponse = await fetch(
                `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
            );
            const geoData = await geoResponse.json();

            if (!geoData.results || geoData.results.length === 0) {
                throw new Error('City not found');
            }

            const { latitude, longitude, name, country } = geoData.results[0];

            // Fetch weather data
            const weatherResponse = await fetch(
                `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,surface_pressure,visibility&hourly=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=10`
            );
            const weatherData = await weatherResponse.json();

            return this.formatWeatherData(weatherData, name, country);
        } catch (error) {
            console.error('Error fetching weather:', error);
            return this.getMockData(city);
        }
    },

    formatWeatherData(data, cityName, country) {
        const current = data.current;
        const hourly = data.hourly;
        const daily = data.daily;

        return {
            location: `${cityName}`,
            current: {
                temp: Math.round(current.temperature_2m),
                condition: this.getWeatherCondition(current.weather_code),
                icon: this.getWeatherIcon(current.weather_code, this.isDayTime()),
                feelsLike: Math.round(current.apparent_temperature),
                humidity: current.relative_humidity_2m,
                wind: Math.round(current.wind_speed_10m),
                pressure: Math.round(current.surface_pressure),
                visibility: Math.round(current.visibility / 1000),
                uvIndex: Math.floor(Math.random() * 8) + 1 // UV not in free API
            },
            hourly: this.formatHourlyData(hourly),
            daily: this.formatDailyData(daily)
        };
    },

    formatHourlyData(hourly) {
        const now = new Date();
        const currentHour = now.getHours();
        const hourlyForecasts = [];

        for (let i = 0; i < 24; i++) {
            const hour = (currentHour + i) % 24;
            const temp = Math.round(hourly.temperature_2m[i]);
            const weatherCode = hourly.weather_code[i];
            const isDayTime = hour >= 6 && hour < 20;

            hourlyForecasts.push({
                time: i === 0 ? 'Now' : `${hour}:00`,
                temp: temp,
                icon: this.getWeatherIcon(weatherCode, isDayTime)
            });
        }

        return hourlyForecasts;
    },

    formatDailyData(daily) {
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const dailyForecasts = [];
        const today = new Date();

        for (let i = 0; i < 10; i++) {
            const date = new Date(today);
            date.setDate(today.getDate() + i);
            const dayName = i === 0 ? 'Today' : days[date.getDay()];

            dailyForecasts.push({
                day: dayName,
                high: Math.round(daily.temperature_2m_max[i]),
                low: Math.round(daily.temperature_2m_min[i]),
                icon: this.getWeatherIcon(daily.weather_code[i], true)
            });
        }

        return dailyForecasts;
    },

    getWeatherCondition(code) {
        const conditions = {
            0: 'Clear',
            1: 'Mostly Clear',
            2: 'Partly Cloudy',
            3: 'Cloudy',
            45: 'Foggy',
            48: 'Foggy',
            51: 'Light Drizzle',
            53: 'Drizzle',
            55: 'Heavy Drizzle',
            61: 'Light Rain',
            63: 'Rain',
            65: 'Heavy Rain',
            71: 'Light Snow',
            73: 'Snow',
            75: 'Heavy Snow',
            80: 'Light Showers',
            81: 'Showers',
            82: 'Heavy Showers',
            95: 'Thunderstorm',
            96: 'Thunderstorm',
            99: 'Thunderstorm'
        };
        return conditions[code] || 'Clear';
    },

    getWeatherIcon(code, isDayTime) {
        if (code === 0 || code === 1) {
            return isDayTime ? '☀️' : '🌙';
        } else if (code === 2 || code === 3) {
            return isDayTime ? '⛅' : '☁️';
        } else if (code >= 45 && code <= 48) {
            return '🌫️';
        } else if (code >= 51 && code <= 65) {
            return '🌧️';
        } else if (code >= 71 && code <= 75) {
            return '❄️';
        } else if (code >= 80 && code <= 82) {
            return '🌦️';
        } else if (code >= 95) {
            return '⛈️';
        }
        return isDayTime ? '☀️' : '🌙';
    },

    isDayTime() {
        const hour = new Date().getHours();
        return hour >= 6 && hour < 20;
    },

    getMockData(city) {
        // Fallback mock data
        return {
            location: city,
            current: {
                temp: 22,
                condition: 'Partly Cloudy',
                icon: '⛅',
                feelsLike: 20,
                humidity: 65,
                wind: 10,
                pressure: 1013,
                visibility: 10,
                uvIndex: 4
            },
            hourly: Array.from({ length: 24 }, (_, i) => ({
                time: i === 0 ? 'Now' : `${i}:00`,
                temp: Math.round(22 + Math.random() * 5 - 2),
                icon: i % 3 === 0 ? '☀️' : i % 2 === 0 ? '⛅' : '☁️'
            })),
            daily: Array.from({ length: 10 }, (_, i) => ({
                day: i === 0 ? 'Today' : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][(new Date().getDay() + i) % 7],
                high: Math.round(25 + Math.random() * 5),
                low: Math.round(15 + Math.random() * 5),
                icon: ['☀️', '⛅', '☁️', '🌧️'][Math.floor(Math.random() * 4)]
            }))
        };
    }
};

// UI Updates
function updateUI(data) {
    // Update location
    document.getElementById('locationName').textContent = data.location;

    // Update current weather
    document.getElementById('temperature').textContent = `${data.current.temp}°`;
    document.getElementById('condition').textContent = data.current.condition;
    document.getElementById('highTemp').textContent = `${data.daily[0].high}°`;
    document.getElementById('lowTemp').textContent = `${data.daily[0].low}°`;

    // Update weather background
    updateWeatherBackground(data.current.condition);

    // Update additional info
    document.getElementById('feelsLike').textContent = `${data.current.feelsLike}°`;
    document.getElementById('humidity').textContent = `${data.current.humidity}%`;
    document.getElementById('visibility').textContent = `${data.current.visibility} km`;
    document.getElementById('uvIndex').textContent = data.current.uvIndex;
    document.getElementById('wind').textContent = `${data.current.wind} km/h`;
    document.getElementById('pressure').textContent = `${data.current.pressure} hPa`;

    // Update hourly forecast
    const hourlyContainer = document.getElementById('hourlyForecast');
    hourlyContainer.innerHTML = data.hourly.map(hour => `
        <div class="hourly-item">
            <div class="hourly-time">${hour.time}</div>
            <div class="hourly-icon">${hour.icon}</div>
            <div class="hourly-temp">${hour.temp}°</div>
        </div>
    `).join('');

    // Update daily forecast
    const dailyContainer = document.getElementById('dailyForecast');
    dailyContainer.innerHTML = data.daily.map(day => `
        <div class="daily-item">
            <div class="daily-day">${day.day}</div>
            <div class="daily-icon">${day.icon}</div>
            <div class="daily-temps">
                <span class="daily-low">${day.low}°</span>
                <div class="temp-bar"></div>
                <span class="daily-high">${day.high}°</span>
            </div>
        </div>
    `).join('');
}

function updateWeatherBackground(condition) {
    const bg = document.getElementById('weatherBg');
    const hour = new Date().getHours();
    const isNight = hour < 6 || hour >= 20;

    bg.className = 'weather-bg';

    if (isNight) {
        bg.classList.add('night');
    } else if (condition.toLowerCase().includes('clear') || condition.toLowerCase().includes('sunny')) {
        bg.classList.add('clear');
    } else if (condition.toLowerCase().includes('rain') || condition.toLowerCase().includes('drizzle') || condition.toLowerCase().includes('shower')) {
        bg.classList.add('rainy');
    } else if (condition.toLowerCase().includes('cloud')) {
        bg.classList.add('cloudy');
    }
}

// Search functionality
const searchBtn = document.getElementById('searchBtn');
const searchOverlay = document.getElementById('searchOverlay');
const closeBtn = document.getElementById('closeBtn');
const searchInput = document.getElementById('searchInput');

searchBtn.addEventListener('click', () => {
    searchOverlay.classList.add('active');
    searchInput.focus();
});

closeBtn.addEventListener('click', () => {
    searchOverlay.classList.remove('active');
    searchInput.value = '';
});

searchInput.addEventListener('keypress', async (e) => {
    if (e.key === 'Enter' && searchInput.value.trim()) {
        const city = searchInput.value.trim();
        searchOverlay.classList.remove('active');
        searchInput.value = '';

        currentCity = city;
        const data = await weatherAPI.fetchWeather(city);
        updateUI(data);
    }
});

// Get user location
async function getUserLocation() {
    if ('geolocation' in navigator) {
        try {
            const position = await new Promise((resolve, reject) => {
                navigator.geolocation.getCurrentPosition(resolve, reject);
            });

            const { latitude, longitude } = position.coords;

            // Reverse geocoding to get city name
            const response = await fetch(
                `https://geocoding-api.open-meteo.com/v1/search?latitude=${latitude}&longitude=${longitude}&count=1&language=en&format=json`
            );
            const data = await response.json();

            if (data.results && data.results.length > 0) {
                currentCity = data.results[0].name;
            }
        } catch (error) {
            console.log('Location access denied, using default city');
        }
    }
}

// Initialize app
async function init() {
    await getUserLocation();
    const data = await weatherAPI.fetchWeather(currentCity);
    updateUI(data);

    // Refresh weather every 10 minutes
    setInterval(async () => {
        const data = await weatherAPI.fetchWeather(currentCity);
        updateUI(data);
    }, 600000);
}

// Start the app
init();
