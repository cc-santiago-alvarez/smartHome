const express = require('express');
const http = require('http');
const cors = require('cors');
const path = require('path');

// Configuraciones
const connectDB = require('./config/database');
const MQTTClient = require('./config/mqtt');
const WebSocketServer = require('./config/websocket');

// Controladores
const LedController = require('./controllers/ledController');

// Rutas
const sensorRoutes = require('./routes/sensors');
const createLedRoutes = require('./routes/leds');

const app = express();
const server = http.createServer(app);

// Configuración de Express
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Conectar a MongoDB
connectDB();

// Inicializar WebSocket
const wsServer = new WebSocketServer(server);
const io = wsServer.getIO();

// Inicializar cliente MQTT
const mqttClient = new MQTTClient(io);

// Inicializar controlador de LEDs
const ledController = new LedController(mqttClient);

// Configurar rutas de API
app.use('/api/sensors', sensorRoutes);

// Configurar rutas de LEDs después de inicializar el controlador
const ledRoutes = createLedRoutes(ledController);
app.use('/api/leds', ledRoutes);

// Inicializar LEDs en la base de datos (después de que todo esté configurado)
setTimeout(() => {
  ledController.initializeLeds();
}, 1000);

// Ruta principal - servir el frontend
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Ruta de estado del sistema
app.get('/api/status', (req, res) => {
  res.json({
    success: true,
    status: 'Sistema operativo',
    mqtt: {
      connected: mqttClient.isConnected(),
      broker: '10.2.20.113:1883'
    },
    websocket: {
      connectedClients: wsServer.getConnectedClients()
    },
    timestamp: new Date()
  });
});

// Manejar eventos de WebSocket para control de LEDs
io.on('connection', (socket) => {
  
  // Manejar control de LEDs desde WebSocket
  socket.on('ledControl', async (data) => {
    try {
      const { ledId, estado } = data;
      
      // Usar el controlador para manejar el LED
      const mockReq = { 
        params: { ledId }, 
        body: { estado } 
      };
      
      const mockRes = {
        json: (response) => {
          // Emitir actualización a todos los clientes
          io.emit('ledUpdate', {
            ledId,
            estado,
            success: response.success,
            timestamp: new Date()
          });
        },
        status: () => mockRes
      };
      
      await ledController.controlLed(mockReq, mockRes);
      
    } catch (error) {
      console.error('Error en control de LED vía WebSocket:', error);
      socket.emit('error', {
        message: 'Error controlando LED',
        error: error.message
      });
    }
  });
});

// Middleware de manejo de errores
app.use((err, req, res, next) => {
  console.error('Error:', err.stack);
  res.status(500).json({
    success: false,
    message: 'Error interno del servidor'
  });
});

// Manejar rutas no encontradas - middleware final
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Ruta no encontrada'
  });
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log(`🚀 Servidor ejecutándose en puerto ${PORT}`);
  console.log(`🌐 Dashboard disponible en http://localhost:${PORT}`);
});