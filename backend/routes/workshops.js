const express = require('express');
const router = express.Router();
const Workshop = require('../models/Workshop');

// GET /api/workshops - Retrieve all workshops
router.get('/', async (req, res) => {
  try {
    const workshops = await Workshop.find().sort({ date: 1, createdAt: -1 });
    res.json(workshops);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch workshops', error: err.message });
  }
});

// POST /api/workshops - Coordinator creates a workshop
router.post('/', async (req, res) => {
  try {
    const { title, trainerName, date, availableSeats } = req.body;
    const seats = Number(availableSeats);

    if (!title?.trim() || !trainerName?.trim() || !date || Number.isNaN(seats) || seats < 1) {
      return res.status(400).json({
        message: 'Workshop name, trainer name, date, and at least 1 available seat are required.'
      });
    }

    const workshop = await Workshop.create({
      title: title.trim(),
      trainerName: trainerName.trim(),
      date,
      totalSeats: seats,
      availableSeats: seats,
      registrations: []
    });

    res.status(201).json({ message: 'Workshop created successfully.', workshop });
  } catch (err) {
    res.status(500).json({ message: 'Failed to create workshop', error: err.message });
  }
});

// POST /api/workshops/:id/register - Student registers with seat & duplicate validation
router.post('/:id/register', async (req, res) => {
  try {
    const { studentName, rollNumber } = req.body;
    const normalizedRoll = rollNumber?.trim().toUpperCase();

    if (!studentName?.trim() || !normalizedRoll) {
      return res.status(400).json({ message: 'Student name and roll number are required.' });
    }

    const workshop = await Workshop.findById(req.params.id);
    if (!workshop) {
      return res.status(404).json({ message: 'Workshop not found.' });
    }

    if (workshop.availableSeats <= 0) {
      return res.status(400).json({ message: 'No seats available for this workshop.' });
    }

    const alreadyRegistered = workshop.registrations.some(
      (r) => r.rollNumber === normalizedRoll
    );
    if (alreadyRegistered) {
      return res.status(409).json({
        message: `Roll number ${normalizedRoll} is already registered for this workshop.`
      });
    }

    // Atomic seat decrement to prevent race conditions under concurrent requests
    const updated = await Workshop.findOneAndUpdate(
      {
        _id: req.params.id,
        availableSeats: { $gt: 0 },
        'registrations.rollNumber': { $ne: normalizedRoll }
      },
      {
        $inc: { availableSeats: -1 },
        $push: {
          registrations: {
            studentName: studentName.trim(),
            rollNumber: normalizedRoll
          }
        }
      },
      { new: true }
    );

    if (!updated) {
      return res.status(400).json({ message: 'Registration failed: seat unavailable or duplicate.' });
    }

    res.status(201).json({
      message: `Registered ${studentName.trim()} (${normalizedRoll}) successfully.`,
      workshop: updated
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to register student', error: err.message });
  }
});

// DELETE /api/workshops/:id - Delete a workshop
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Workshop.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Workshop not found.' });
    }
    res.json({ message: 'Workshop deleted successfully.' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete workshop', error: err.message });
  }
});

module.exports = router;