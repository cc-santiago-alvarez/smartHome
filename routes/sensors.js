const express = require('express');
const SensorController = require('../controllers/sensorController.js');

const router = express.Router();

// GET /api/sensors - Obtener todos los datos de sensores (con paginación)
router.get('/', SensorController.getAllSensorData);

// GET /api/sensors/latest - Obtener datos más recientes
router.get('/latest', SensorController.getLatestSensorData);

// GET /api/sensors/date/:date - Obtener datos por fecha (YYYY-MM-DD)
router.get('/date/:date', SensorController.getSensorDataByDate);

// GET /api/sensors/stats/:date - Obtener estadísticas del día
router.get('/stats/:date', SensorController.getDailyStats);

// POST /api/sensors - Crear datos de sensor manualmente
router.post('/', SensorController.createSensorData);

// DELETE /api/sensors/cleanup - Eliminar datos antiguos
router.delete('/cleanup', SensorController.deleteOldData);

module.exports = router;