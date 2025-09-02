const Sensor = require('../models/Sensor.js');

class SensorController {
  
  // Obtener todos los datos de sensores
  static async getAllSensorData(req, res) {
    try {
      const { page = 1, limit = 50 } = req.query;
      
      const sensors = await Sensor.find()
        .sort({ timestamp: -1 })
        .limit(limit * 1)
        .skip((page - 1) * limit);
      
      const total = await Sensor.countDocuments();
      
      res.json({
        success: true,
        data: sensors,
        pagination: {
          current: page,
          pages: Math.ceil(total / limit),
          total
        }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error obteniendo datos de sensores',
        error: error.message
      });
    }
  }

  // Obtener datos más recientes
  static async getLatestSensorData(req, res) {
    try {
      const latestData = await Sensor.findOne().sort({ timestamp: -1 });
      
      if (!latestData) {
        return res.status(404).json({
          success: false,
          message: 'No hay datos de sensores disponibles'
        });
      }
      
      res.json({
        success: true,
        data: latestData
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error obteniendo datos recientes',
        error: error.message
      });
    }
  }

  // Obtener datos por fecha específica
  static async getSensorDataByDate(req, res) {
    try {
      const { date } = req.params;
      
      // Crear rango de fecha (todo el día)
      const startDate = new Date(date);
      const endDate = new Date(date);
      endDate.setDate(endDate.getDate() + 1);
      
      const sensorData = await Sensor.find({
        timestamp: {
          $gte: startDate,
          $lt: endDate
        }
      }).sort({ timestamp: 1 });
      
      res.json({
        success: true,
        data: sensorData,
        date: date,
        count: sensorData.length
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error obteniendo datos por fecha',
        error: error.message
      });
    }
  }

  // Obtener estadísticas del día
  static async getDailyStats(req, res) {
    try {
      const { date } = req.params;
      
      const startDate = new Date(date);
      const endDate = new Date(date);
      endDate.setDate(endDate.getDate() + 1);
      
      const stats = await Sensor.aggregate([
        {
          $match: {
            timestamp: {
              $gte: startDate,
              $lt: endDate
            }
          }
        },
        {
          $group: {
            _id: null,
            avgTemperatura: { $avg: '$temperatura' },
            maxTemperatura: { $max: '$temperatura' },
            minTemperatura: { $min: '$temperatura' },
            avgHumedad: { $avg: '$humedad' },
            maxHumedad: { $max: '$humedad' },
            minHumedad: { $min: '$humedad' },
            count: { $sum: 1 }
          }
        }
      ]);
      
      res.json({
        success: true,
        data: stats[0] || null,
        date: date
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error obteniendo estadísticas',
        error: error.message
      });
    }
  }

  // Crear datos de sensor manualmente (para testing)
  static async createSensorData(req, res) {
    try {
      const { temperatura, humedad } = req.body;
      
      const sensorData = new Sensor({
        temperatura,
        humedad
      });
      
      await sensorData.save();
      
      res.status(201).json({
        success: true,
        data: sensorData,
        message: 'Datos de sensor creados exitosamente'
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: 'Error creando datos de sensor',
        error: error.message
      });
    }
  }

  // Eliminar datos antiguos (limpieza)
  static async deleteOldData(req, res) {
    try {
      const { days = 30 } = req.query;
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - days);
      
      const result = await Sensor.deleteMany({
        timestamp: { $lt: cutoffDate }
      });
      
      res.json({
        success: true,
        message: `Eliminados ${result.deletedCount} registros anteriores a ${days} días`,
        deletedCount: result.deletedCount
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error eliminando datos antiguos',
        error: error.message
      });
    }
  }
}

module.exports = SensorController;