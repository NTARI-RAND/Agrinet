const express = require('express');
const router = express.Router();
const locationController = require('../controllers/locationController');

router.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

// Save, reload or delete the owner's location; server.js rate-limits every location route.
router.post('/:id', locationController.requireOwner, locationController.setLocation);
router.get('/:id', locationController.requireOwner, locationController.getLocation);
router.delete('/:id', locationController.requireOwner, locationController.deleteLocation);

// Retrieve public locations filtered by geofence
router.get('/', locationController.getPublicLocations);

module.exports = router;
