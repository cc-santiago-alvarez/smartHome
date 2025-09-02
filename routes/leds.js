const express = require('express');

// Función para crear las rutas con el controlador de LEDs
function createLedRoutes(ledController) {
  const router = express.Router();
  
  // GET /api/leds - Obtener estado de todos los LEDs
  router.get('/', (req, res) => ledController.getAllLeds(req, res));
  
  // GET /api/leds/:ledId - Obtener estado de un LED específico
  router.get('/:ledId', (req, res) => ledController.getLedById(req, res));
  
  // PUT /api/leds/:ledId - Controlar LED (encender/apagar)
  router.put('/:ledId', (req, res) => ledController.controlLed(req, res));
  
  // POST /api/leds/:ledId/toggle - Alternar estado del LED
  router.post('/:ledId/toggle', (req, res) => ledController.toggleLed(req, res));
  
  return router;
}

module.exports = createLedRoutes;