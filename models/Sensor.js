const mongoose = require('mongoose');
const { Schema, model } = require('mongoose');
const collectionName = 'SensorDHT11'

const sensorSchema = new Schema({
  temperatura: {
    type: Number,
    required: true
  },
  humedad: {
    type: Number,
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  dispositivo: {
    type: String,
    default: 'ESP32'
  }
}, {
  timestamps: true
});

// Índice para búsquedas por fecha
sensorSchema.index({ timestamp: 1 });

module.exports = model(collectionName, sensorSchema);