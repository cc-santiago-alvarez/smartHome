const mqtt = require('mqtt');
const Sensor = require('../models/Sensor.js');

const MQTT_BROKER = 'mqtt://10.2.20.113:1883';

class MQTTClient {
  constructor(io) {
    this.client = null;
    this.io = io;
    this.init();
  }

  init() {
    this.client = mqtt.connect(MQTT_BROKER);
    
    this.client.on('connect', () => {
      console.log('✅ Conectado al broker MQTT');
      
      // Suscribirse a los tópicos de sensores
      this.client.subscribe('esp32/temperatura');
      this.client.subscribe('esp32/humedad');
      
      // Opcional: suscribirse a confirmaciones de LEDs
      this.client.subscribe('esp32/led1');
      this.client.subscribe('esp32/led2');
      this.client.subscribe('esp32/led3');
    });

    this.client.on('error', (error) => {
      console.error('❌ Error MQTT:', error);
    });

    this.client.on('message', (topic, message) => {
      this.handleMessage(topic, message.toString());
    });
  }

  async handleMessage(topic, message) {
    console.log(`📨 Mensaje recibido [${topic}]: ${message}`);

    try {
      if (topic === 'esp32/temperatura') {
        // Almacenar temporalmente la temperatura
        this.lastTemperature = parseFloat(message);
        this.checkAndSaveSensorData();
      } else if (topic === 'esp32/humedad') {
        // Almacenar temporalmente la humedad
        this.lastHumidity = parseFloat(message);
        this.checkAndSaveSensorData();
      }
      
      // Emitir datos en tiempo real vía WebSocket
      this.io.emit('sensorData', {
        topic: topic,
        value: message,
        timestamp: new Date()
      });
      
    } catch (error) {
      console.error('Error procesando mensaje MQTT:', error);
    }
  }

  async checkAndSaveSensorData() {
    // Solo guardar cuando tengamos ambos valores
    if (this.lastTemperature !== undefined && this.lastHumidity !== undefined) {
      try {
        const sensorData = new Sensor({
          temperatura: this.lastTemperature,
          humedad: this.lastHumidity
        });
        
        await sensorData.save();
        console.log('💾 Datos del sensor guardados en BD');
        
        // Limpiar valores temporales
        this.lastTemperature = undefined;
        this.lastHumidity = undefined;
        
      } catch (error) {
        console.error('Error guardando datos del sensor:', error);
      }
    }
  }

  // Método para publicar comandos a los LEDs
  publishLedCommand(ledId, state) {
    const topic = `esp32/${ledId}`;
    this.client.publish(topic, state);
    console.log(`🔦 Comando LED enviado [${topic}]: ${state}`);
  }

  // Método para obtener el estado de conexión
  isConnected() {
    return this.client && this.client.connected;
  }
}

module.exports = MQTTClient;