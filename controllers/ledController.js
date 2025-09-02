const Led = require('../models/Leds.js');

class LedController {
  constructor(mqttClient) {
    this.mqttClient = mqttClient;
  }

  // Obtener estado de todos los LEDs
  async getAllLeds(req, res) {
    try {
      const leds = await Led.find().sort({ ledId: 1 });
      
      res.json({
        success: true,
        data: leds
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error obteniendo estado de LEDs',
        error: error.message
      });
    }
  }

  // Obtener estado de un LED específico
  async getLedById(req, res) {
    try {
      const { ledId } = req.params;
      
      const led = await Led.findOne({ ledId });
      
      if (!led) {
        return res.status(404).json({
          success: false,
          message: 'LED no encontrado'
        });
      }
      
      res.json({
        success: true,
        data: led
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error obteniendo LED',
        error: error.message
      });
    }
  }

  // Controlar LED (encender/apagar)
  async controlLed(req, res) {
    try {
      const { ledId } = req.params;
      const { estado } = req.body;
      
      if (!['ON', 'OFF'].includes(estado)) {
        return res.status(400).json({
          success: false,
          message: 'Estado debe ser ON o OFF'
        });
      }
      
      // Actualizar o crear registro en BD
      const led = await Led.findOneAndUpdate(
        { ledId },
        { 
          estado, 
          ultimoCambio: new Date() 
        },
        { 
          upsert: true, 
          new: true 
        }
      );
      
      // Publicar comando MQTT
      if (this.mqttClient && this.mqttClient.isConnected()) {
        this.mqttClient.publishLedCommand(ledId, estado);
      }
      
      res.json({
        success: true,
        data: led,
        message: `LED ${ledId} ${estado === 'ON' ? 'encendido' : 'apagado'}`
      });
      
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error controlando LED',
        error: error.message
      });
    }
  }

  // Alternar estado de un LED
  async toggleLed(req, res) {
    try {
      const { ledId } = req.params;
      
      let led = await Led.findOne({ ledId });
      
      if (!led) {
        // Si no existe, crear con estado OFF y luego encender
        led = new Led({ ledId, estado: 'OFF' });
      }
      
      const newState = led.estado === 'ON' ? 'OFF' : 'ON';
      
      led.estado = newState;
      led.ultimoCambio = new Date();
      await led.save();
      
      // Publicar comando MQTT
      if (this.mqttClient && this.mqttClient.isConnected()) {
        this.mqttClient.publishLedCommand(ledId, newState);
      }
      
      res.json({
        success: true,
        data: led,
        message: `LED ${ledId} ${newState === 'ON' ? 'encendido' : 'apagado'}`
      });
      
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error alternando LED',
        error: error.message
      });
    }
  }

  // Inicializar LEDs en la base de datos
  async initializeLeds() {
    try {
      const ledIds = ['led1', 'led2', 'led3'];
      
      for (const ledId of ledIds) {
        await Led.findOneAndUpdate(
          { ledId },
          { 
            ledId,
            estado: 'OFF',
            ultimoCambio: new Date()
          },
          { upsert: true }
        );
      }
      
      console.log('🔦 LEDs inicializados en la base de datos');
    } catch (error) {
      console.error('Error inicializando LEDs:', error);
    }
  }
}

module.exports = LedController;