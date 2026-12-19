const mongoose = require('mongoose');

const registrationSchema = new mongoose.Schema(
  {
    studentName: { type: String, required: true, trim: true },
    rollNumber: { type: String, required: true, trim: true, uppercase: true },
    registeredAt: { type: Date, default: Date.now }
  },
  { _id: true }
);

const workshopSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    trainerName: { type: String, required: true, trim: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    totalSeats: { type: Number, required: true, min: 1 },
    availableSeats: { type: Number, required: true, min: 0 },
    registrations: [registrationSchema]
  },
  { timestamps: true }
);

module.exports = mongoose.model('Workshop', workshopSchema);