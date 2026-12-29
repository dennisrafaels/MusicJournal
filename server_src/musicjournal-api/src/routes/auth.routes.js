const express = require('express');
const { register, login } = require('../controllers/auth.controller');

const router = express.Router();

router.post('/register', express.json(), express.urlencoded({ extended: false}), register);
router.post('/login', express.json(), express.urlencoded({ extended: false}), login);


router.use((error, _req, res, _next) => {
  if (error.status >= 400 && error.status < 500) {
    return res.status(400).json({
      code: 'INVALID_REQUEST',
      message: 'Send a valid JSON request body.',
    });
  }

  console.error('Authentication request failed.', error.code || error.name);
  return res.status(500).json({
    code: 'INTERNAL_SERVER_ERROR',
    message: 'Internal server error',
  });
});

module.exports = router;
