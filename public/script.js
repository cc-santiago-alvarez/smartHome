// Configuración del WebSocket
const socket = io();

// Variables globales
let sensorChart = null;
let chartData = {
    labels: [],
    temperatura: [],
    humedad: []
};

// Inicialización
document.addEventListener('DOMContentLoaded', function() {
    initializeChart();
    loadInitialData();
    setupWebSocketEvents();
    setDefaultDate();
});

// Configuración de eventos WebSocket
function setupWebSocketEvents() {
    socket.on('connect', function() {
        updateConnectionStatus(true);
        showNotification('Conectado al servidor', 'success');
    });

    socket.on('disconnect', function() {
        updateConnectionStatus(false);
        showNotification('Desconectado del servidor', 'error');
    });

    socket.on('sensorData', function(data) {
        updateSensorDisplay(data);
        updateChart(data);
    });

    socket.on('ledUpdate', function(data) {
        updateLedDisplay(data.ledId, data.estado);
        showNotification(`LED ${data.ledId.toUpperCase()} ${data.estado}`, 'info');
    });

    socket.on('error', function(error) {
        console.error('WebSocket error:', error);
        showNotification('Error de comunicación', 'error');
    });
}

// Actualizar estado de conexión
function updateConnectionStatus(connected) {
    const statusDot = document.getElementById('connection-status');
    const statusText = document.getElementById('connection-text');
    
    if (connected) {
        statusDot.className = 'status-dot connected';
        statusText.textContent = 'Conectado';
    } else {
        statusDot.className = 'status-dot disconnected';
        statusText.textContent = 'Desconectado';
    }
}

// Actualizar datos de sensores en tiempo real
function updateSensorDisplay(data) {
    if (data.topic === 'esp32/temperatura') {
        document.getElementById('temperature-value').textContent = parseFloat(data.value).toFixed(1);
        document.getElementById('temp-timestamp').textContent = formatTimestamp(data.timestamp);
    } else if (data.topic === 'esp32/humedad') {
        document.getElementById('humidity-value').textContent = parseFloat(data.value).toFixed(1);
        document.getElementById('humidity-timestamp').textContent = formatTimestamp(data.timestamp);
    }
    
    document.getElementById('last-update').textContent = `Última actualización: ${formatTimestamp(new Date())}`;
}

// Inicializar gráfico
function initializeChart() {
    const ctx = document.getElementById('sensorChart').getContext('2d');
    
    sensorChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: chartData.labels,
            datasets: [
                {
                    label: 'Temperatura (°C)',
                    data: chartData.temperatura,
                    borderColor: '#e74c3c',
                    backgroundColor: 'rgba(231, 76, 60, 0.1)',
                    tension: 0.4,
                    yAxisID: 'y'
                },
                {
                    label: 'Humedad (%)',
                    data: chartData.humedad,
                    borderColor: '#3498db',
                    backgroundColor: 'rgba(52, 152, 219, 0.1)',
                    tension: 0.4,
                    yAxisID: 'y1'
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: {
                    display: true,
                    title: {
                        display: true,
                        text: 'Tiempo'
                    }
                },
                y: {
                    type: 'linear',
                    display: true,
                    position: 'left',
                    title: {
                        display: true,
                        text: 'Temperatura (°C)'
                    }
                },
                y1: {
                    type: 'linear',
                    display: true,
                    position: 'right',
                    title: {
                        display: true,
                        text: 'Humedad (%)'
                    },
                    grid: {
                        drawOnChartArea: false,
                    },
                }
            },
            plugins: {
                title: {
                    display: true,
                    text: 'Datos de Sensores en Tiempo Real'
                }
            }
        }
    });
}

// Actualizar gráfico con nuevos datos
function updateChart(data) {
    const now = new Date();
    const timeLabel = now.toLocaleTimeString();
    
    // Mantener solo los últimos 20 puntos
    if (chartData.labels.length >= 20) {
        chartData.labels.shift();
        chartData.temperatura.shift();
        chartData.humedad.shift();
    }
    
    chartData.labels.push(timeLabel);
    
    if (data.topic === 'esp32/temperatura') {
        chartData.temperatura.push(parseFloat(data.value));
        // Rellenar humedad con el último valor si no está disponible
        if (chartData.humedad.length < chartData.temperatura.length) {
            chartData.humedad.push(chartData.humedad[chartData.humedad.length - 1] || 0);
        }
    } else if (data.topic === 'esp32/humedad') {
        chartData.humedad.push(parseFloat(data.value));
        // Rellenar temperatura con el último valor si no está disponible
        if (chartData.temperatura.length < chartData.humedad.length) {
            chartData.temperatura.push(chartData.temperatura[chartData.temperatura.length - 1] || 0);
        }
    }
    
    sensorChart.update('none');
}

// Control de LEDs
async function toggleLed(ledId) {
    try {
        const response = await fetch(`/api/leds/${ledId}/toggle`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        const result = await response.json();
        
        if (result.success) {
            updateLedDisplay(ledId, result.data.estado);
            
            // También enviar vía WebSocket para sincronización en tiempo real
            socket.emit('ledControl', {
                ledId: ledId,
                estado: result.data.estado
            });
        } else {
            showNotification('Error controlando LED', 'error');
        }
    } catch (error) {
        console.error('Error:', error);
        showNotification('Error de comunicación', 'error');
    }
}

// Actualizar visualización de LED
function updateLedDisplay(ledId, estado) {
    const ledLight = document.getElementById(`${ledId}-light`);
    const ledButton = document.getElementById(`${ledId}-btn`);
    const ledText = document.getElementById(`${ledId}-text`);
    
    if (estado === 'ON') {
        ledLight.classList.add('on');
        ledButton.classList.remove('off');
        ledButton.classList.add('on');
        ledText.textContent = 'ON';
    } else {
        ledLight.classList.remove('on');
        ledButton.classList.remove('on');
        ledButton.classList.add('off');
        ledText.textContent = 'OFF';
    }
}

// Control maestro de todos los LEDs
async function controlAllLeds(estado) {
    const leds = ['led1', 'led2', 'led3'];
    
    for (const ledId of leds) {
        try {
            const response = await fetch(`/api/leds/${ledId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ estado })
            });
            
            const result = await response.json();
            
            if (result.success) {
                updateLedDisplay(ledId, estado);
            }
        } catch (error) {
            console.error(`Error controlando ${ledId}:`, error);
        }
    }
    
    showNotification(`Todos los LEDs ${estado}`, estado === 'ON' ? 'success' : 'info');
}

// Cargar datos iniciales
async function loadInitialData() {
    try {
        // Cargar estado de LEDs
        const ledsResponse = await fetch('/api/leds');
        const ledsResult = await ledsResponse.json();
        
        if (ledsResult.success) {
            ledsResult.data.forEach(led => {
                updateLedDisplay(led.ledId, led.estado);
            });
        }
        
        // Cargar datos recientes de sensores
        const sensorsResponse = await fetch('/api/sensors/latest');
        const sensorsResult = await sensorsResponse.json();
        
        if (sensorsResult.success) {
            const data = sensorsResult.data;
            document.getElementById('temperature-value').textContent = data.temperatura.toFixed(1);
            document.getElementById('humidity-value').textContent = data.humedad.toFixed(1);
            document.getElementById('temp-timestamp').textContent = formatTimestamp(data.timestamp);
            document.getElementById('humidity-timestamp').textContent = formatTimestamp(data.timestamp);
        }
        
        // Cargar datos para el gráfico (últimos datos del día)
        const today = new Date().toISOString().split('T')[0];
        loadChartData(today);
        
    } catch (error) {
        console.error('Error cargando datos iniciales:', error);
        showNotification('Error cargando datos iniciales', 'error');
    }
}

// Cargar datos para el gráfico
async function loadChartData(date) {
    try {
        const response = await fetch(`/api/sensors/date/${date}`);
        const result = await response.json();
        
        if (result.success && result.data.length > 0) {
            // Tomar solo los últimos 50 registros para el gráfico
            const data = result.data.slice(-50);
            
            chartData.labels = data.map(item => 
                new Date(item.timestamp).toLocaleTimeString()
            );
            chartData.temperatura = data.map(item => item.temperatura);
            chartData.humedad = data.map(item => item.humedad);
            
            sensorChart.update();
            
            document.getElementById('data-count').textContent = `Registros: ${result.data.length}`;
        }
    } catch (error) {
        console.error('Error cargando datos del gráfico:', error);
    }
}

// Buscar datos por fecha
async function searchByDate() {
    const dateInput = document.getElementById('search-date');
    const date = dateInput.value;
    
    if (!date) {
        showNotification('Selecciona una fecha', 'error');
        return;
    }
    
    try {
        const response = await fetch(`/api/sensors/date/${date}`);
        const result = await response.json();
        
        const historyResults = document.getElementById('history-results');
        
        if (result.success && result.data.length > 0) {
            let html = `<h4>📊 Datos del ${date} (${result.data.length} registros)</h4>`;
            
            result.data.forEach(item => {
                html += `
                    <div class="history-item">
                        <span>${formatTimestamp(item.timestamp)}</span>
                        <span>🌡️ ${item.temperatura.toFixed(1)}°C</span>
                        <span>💧 ${item.humedad.toFixed(1)}%</span>
                    </div>
                `;
            });
            
            historyResults.innerHTML = html;
            
            // Cargar datos en el gráfico
            loadChartData(date);
            
        } else {
            historyResults.innerHTML = `<p>❌ No hay datos disponibles para ${date}</p>`;
        }
        
    } catch (error) {
        console.error('Error buscando por fecha:', error);
        showNotification('Error buscando datos', 'error');
    }
}

// Establecer fecha por defecto (hoy)
function setDefaultDate() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('search-date').value = today;
}

// Formatear timestamp
function formatTimestamp(timestamp) {
    const date = new Date(timestamp);
    return date.toLocaleString('es-ES', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
}

// Mostrar notificaciones
function showNotification(message, type = 'info') {
    // Remover notificación existente
    const existingNotification = document.querySelector('.notification');
    if (existingNotification) {
        existingNotification.remove();
    }
    
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    // Mostrar notificación
    setTimeout(() => {
        notification.classList.add('show');
    }, 100);
    
    // Ocultar después de 3 segundos
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => {
            notification.remove();
        }, 300);
    }, 3000);
}

// Manejo de errores de red
window.addEventListener('online', function() {
    showNotification('Conexión restaurada', 'success');
});

window.addEventListener('offline', function() {
    showNotification('Sin conexión a internet', 'error');
});

// Actualización periódica de datos
setInterval(async function() {
    try {
        const response = await fetch('/api/sensors/latest');
        const result = await response.json();
        
        if (result.success) {
            const data = result.data;
            document.getElementById('temperature-value').textContent = data.temperatura.toFixed(1);
            document.getElementById('humidity-value').textContent = data.humedad.toFixed(1);
        }
    } catch (error) {
        console.error('Error en actualización periódica:', error);
    }
}, 30000); // Cada 30 segundos