import { useState, useEffect } from 'react';

// --- Helper Functions & Data ---

const wmoCodeToIcon = (code) => {
  const iconMap = {
    0: '01d', // Clear sky
    1: '01d', // Mainly clear
    2: '02d', // Partly cloudy
    3: '03d', // Overcast
    45: '50d', // Fog
    48: '50d', // Depositing rime fog
    51: '09d', // Drizzle: Light
    53: '09d', // Drizzle: Moderate
    55: '09d', // Drizzle: Dense intensity
    56: '09d', // Freezing Drizzle: Light
    57: '09d', // Freezing Drizzle: Dense
    61: '10d', // Rain: Slight
    63: '10d', // Rain: Moderate
    65: '10d', // Rain: Heavy
    66: '10d', // Freezing Rain: Light
    67: '10d', // Freezing Rain: Heavy
    71: '13d', // Snow fall: Slight
    73: '13d', // Snow fall: Moderate
    75: '13d', // Snow fall: Heavy
    77: '13d', // Snow grains
    80: '09d', // Rain showers: Slight
    81: '09d', // Rain showers: Moderate
    82: '09d', // Rain showers: Violent
    85: '13d', // Snow showers slight
    86: '13d', // Snow showers heavy
    95: '11d', // Thunderstorm: Slight or moderate
    96: '11d', // Thunderstorm with slight hail
    99: '11d', // Thunderstorm with heavy hail
  };
  return iconMap[code] || '01d'; // Default to clear sky
};

const wmoCodeToDescription = (code) => {
  const descriptionMap = {
    0: 'Clear sky',
    1: 'Mainly clear',
    2: 'Partly cloudy',
    3: 'Overcast',
    45: 'Fog',
    48: 'Depositing rime fog',
    51: 'Light drizzle',
    53: 'Moderate drizzle',
    55: 'Dense drizzle',
    56: 'Light freezing drizzle',
    57: 'Dense freezing drizzle',
    61: 'Slight rain',
    63: 'Moderate rain',
    65: 'Heavy rain',
    66: 'Light freezing rain',
    67: 'Heavy freezing rain',
    71: 'Slight snow fall',
    73: 'Moderate snow fall',
    75: 'Heavy snow fall',
    77: 'Snow grains',
    80: 'Slight rain showers',
    81: 'Moderate rain showers',
    82: 'Violent rain showers',
    85: 'Slight snow showers',
    86: 'Heavy snow showers',
    95: 'Thunderstorm',
    96: 'Thunderstorm with slight hail',
    99: 'Thunderstorm with heavy hail',
  };
  return descriptionMap[code] || 'Unknown weather';
};

const getWeatherData = async (city) => {
  try {
    // 1. Geocode city to get latitude and longitude
    const geoRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${city}&count=1`);
    if (!geoRes.ok) throw new Error("Failed to geocode city.");
    const geoData = await geoRes.json();
    if (!geoData.results || geoData.results.length === 0) throw new Error("City not found.");
    
    const { latitude, longitude, name, country } = geoData.results[0];

    // 2. Fetch weather data using coordinates
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&daily=weather_code,temperature_2m_max&current=temperature_2m,weather_code,wind_speed_10m,relative_humidity_2m,apparent_temperature`;
    const weatherRes = await fetch(weatherUrl);
    if (!weatherRes.ok) throw new Error("Failed to fetch weather data.");
    const weatherData = await weatherRes.json();

    // 3. Process data
    const processedForecast = weatherData.daily.time.slice(1, 6).map((time, index) => ({
      day: new Date(time).toLocaleDateString('en-US', { weekday: 'short' }),
      temp: Math.round(weatherData.daily.temperature_2m_max[index + 1]),
      icon: wmoCodeToIcon(weatherData.daily.weather_code[index + 1]),
    }));

    return {
      current: {
        temp: Math.round(weatherData.current.temperature_2m),
        city: `${name}, ${country || ''}`,
        description: wmoCodeToDescription(weatherData.current.weather_code),
        icon: wmoCodeToIcon(weatherData.current.weather_code),
        humidity: weatherData.current.relative_humidity_2m,
        wind: weatherData.current.wind_speed_10m,
        feels_like: Math.round(weatherData.current.apparent_temperature)
      },
      forecast: processedForecast
    };
  } catch (error) {
    console.error("Failed to fetch weather data:", error);
    throw error;
  }
};

const getWeatherBackground = (icon) => {
  if (!icon) return 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'; // Default
  const code = icon.slice(0, 2);
  switch (code) {
    case '01': return 'linear-gradient(135deg, #4793ff 0%, #2d68c4 100%)'; // Clear Sky
    case '02': return 'linear-gradient(135deg, #57a0ff 0%, #75baff 100%)'; // Few Clouds
    case '03':
    case '04': return 'linear-gradient(135deg, #8ca0b3 0%, #b0c4de 100%)'; // Clouds
    case '09':
    case '10': return 'linear-gradient(135deg, #4b5878 0%, #7a8baa 100%)'; // Rain
    case '11': return 'linear-gradient(135deg, #3b4358 0%, #5c6784 100%)'; // Thunderstorm
    case '13': return 'linear-gradient(135deg, #a7c0e2 0%, #d5e3f3 100%)'; // Snow
    case '50': return 'linear-gradient(135deg, #a9b7c9 0%, #cdd8e6 100%)'; // Mist
    default: return 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
  }
};

// --- React Components ---

const WeatherIcon = ({ icon, size = '100px' }) => (
  <img
    src={`https://openweathermap.org/img/wn/${icon}@2x.png`}
    alt="weather icon"
    style={{ width: size, height: size, filter: 'drop-shadow(0 5px 10px rgba(0,0,0,0.2))' }}
  />
);

const App = () => {
  const [city, setCity] = useState('London');
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchWeather = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await getWeatherData(city);
        setWeather(data);
      } catch (err) {
        setError('Could not fetch weather. Please check the city name.');
      } finally {
        setLoading(false);
      }
    };
    fetchWeather();
  }, [city]);

  const handleSearch = (e) => {
    e.preventDefault();
    const searchInput = e.target.elements.city.value;
    if (searchInput) {
      setCity(searchInput);
    }
  };

  const styles = {
    container: {
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      background: getWeatherBackground(weather?.current.icon),
      transition: 'background 0.5s ease-in-out',
      padding: '20px'
    },
    weatherCard: {
      width: '100%',
      maxWidth: '1000px',
      background: 'rgba(255, 255, 255, 0.2)',
      backdropFilter: 'blur(20px) saturate(180%)',
      borderRadius: '20px',
      border: '1px solid rgba(255, 255, 255, 0.3)',
      boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.2)',
      color: 'white',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden'
    },
    mainContent: {
      display: 'flex',
      flexDirection: 'row',
      flexWrap: 'wrap',
      padding: '40px',
      gap: '40px'
    },
    leftPanel: {
      flex: 2,
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between'
    },
    rightPanel: {
      flex: 1,
      background: 'rgba(0, 0, 0, 0.1)',
      padding: '30px',
      borderRadius: '15px',
      display: 'flex',
      flexDirection: 'column',
      gap: '20px'
    },
    searchBar: {
      display: 'flex',
      marginBottom: '20px'
    },
    searchInput: {
      flex: 1,
      padding: '15px 20px',
      border: 'none',
      borderRadius: '30px 0 0 30px',
      background: 'rgba(255, 255, 255, 0.8)',
      color: '#333',
      fontSize: '16px',
      outline: 'none'
    },
    searchButton: {
      padding: '15px 25px',
      border: 'none',
      borderRadius: '0 30px 30px 0',
      background: '#667eea',
      color: 'white',
      fontSize: '16px',
      cursor: 'pointer',
      fontWeight: 'bold'
    },
    currentTemp: {
      fontSize: '80px',
      fontWeight: 'bold',
      margin: 0,
      lineHeight: 1
    },
    currentCity: {
      fontSize: '28px',
      margin: '10px 0',
      fontWeight: 300
    },
    currentDesc: {
      fontSize: '20px',
      fontStyle: 'italic',
      margin: 0
    },
    detailsItem: {
      display: 'flex',
      justifyContent: 'space-between',
      padding: '10px 0',
      borderBottom: '1px solid rgba(255, 255, 255, 0.2)'
    },
    forecastContainer: {
      display: 'flex',
      justifyContent: 'space-around',
      background: 'rgba(0, 0, 0, 0.1)',
      padding: '20px',
    },
    forecastItem: {
      textAlign: 'center',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '5px'
    },
    forecastDay: {
      fontWeight: 'bold',
      fontSize: '16px'
    },
    forecastTemp: {
      fontSize: '18px'
    }
  };

  if (loading) {
    return <div style={styles.container}><h1 style={{color: 'white'}}>Loading...</h1></div>;
  }

  if (error) {
    return <div style={styles.container}><h1 style={{color: 'white'}}>{error}</h1></div>;
  }

  return (
    <div style={styles.container}>
      <div style={styles.weatherCard}>
        <div style={styles.mainContent}>
          <div style={styles.leftPanel}>
            <form onSubmit={handleSearch} style={styles.searchBar}>
              <input name="city" type="text" placeholder="Search for a city..." style={styles.searchInput} />
              <button type="submit" style={styles.searchButton}>Search</button>
            </form>
            <div>
              <p style={styles.currentCity}>{weather?.current.city}</p>
              <p style={styles.currentTemp}>{weather?.current.temp}°C</p>
              <p style={styles.currentDesc}>{weather?.current.description}</p>
            </div>
            <div style={{ alignSelf: 'flex-start' }}>
              <WeatherIcon icon={weather?.current.icon} />
            </div>
          </div>
          <div style={styles.rightPanel}>
            <h3 style={{ marginTop: 0, borderBottom: '1px solid rgba(255,255,255,0.3)', paddingBottom: '10px' }}>Weather Details</h3>
            <div style={styles.detailsItem}>
              <span>Feels Like</span>
              <strong>{weather?.current.feels_like}°C</strong>
            </div>
            <div style={styles.detailsItem}>
              <span>Humidity</span>
              <strong>{weather?.current.humidity}%</strong>
            </div>
            <div style={styles.detailsItem}>
              <span>Wind</span>
              <strong>{weather?.current.wind} m/s</strong>
            </div>
          </div>
        </div>
        <div style={styles.forecastContainer}>
          {weather?.forecast.map((day, index) => (
            <div key={index} style={styles.forecastItem}>
              <span style={styles.forecastDay}>{day.day}</span>
              <WeatherIcon icon={day.icon} size="50px" />
              <span style={styles.forecastTemp}>{day.temp}°C</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default App;