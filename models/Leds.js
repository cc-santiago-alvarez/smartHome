const mongoose = require('mongoose');
const { Schema, model } = require('mongoose');
const collectionName = 'led'


const ledSchema = new Schema({
  ledId: {
    type: String,
    required: true,
    unique: true,
    enum: ['led1', 'led2', 'led3']
  },
  estado: {
    type: String,
    required: true,
    enum: ['ON', 'OFF'],
    default: 'OFF'
  },
  ultimoCambio: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

module.exports = model(collectionName, ledSchema);