const { Server } = require('socket.io');

class WebSocketServer {
  constructor(server) {
    this.io = new Server(server, {
      cors: {
        origin: "*",
        methods: ["GET", "POST"]
      }
    });
    
    this.setupEvents();
  }

  setupEvents() {
    this.io.on('connection', (socket) => {
      console.log('👤 Cliente conectado:', socket.id);

      // Enviar estado actual al cliente recién conectado
      socket.emit('welcome', {
        message: 'Conectado al dashboard ESP32',
        timestamp: new Date()
      });

      // Manejar desconexión
      socket.on('disconnect', () => {
        console.log('👤 Cliente desconectado:', socket.id);
      });

      // Manejar solicitudes de control de LEDs desde el frontend
      socket.on('ledControl', (data) => {
        console.log(`🔦 Control LED recibido:`, data);
        // Este evento será manejado por el servidor principal
        socket.broadcast.emit('ledCommand', data);
      });
    });
  }

  // Método para emitir datos a todos los clientes conectados
  emitToAll(event, data) {
    this.io.emit(event, data);
  }

  // Método para obtener el número de clientes conectados
  getConnectedClients() {
    return this.io.engine.clientsCount;
  }

  // Getter para el objeto io
  getIO() {
    return this.io;
  }
}

module.exports = WebSocketServer;