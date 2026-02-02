require('dotenv').config(); // Load environment variables

const express = require('express');
const cors = require('cors');
const otpRoutes = require('./routes/otp');

const app = express();
const PORT = process.env.PORT || 5000;
const HOST = "0.0.0.0"; // listen on all network interfaces


// Middleware
// In development, allow all origins to simplify testing over LAN with Expo Go
app.use(cors({
  origin: '*',
}));
app.use(express.json());

// Routes
app.use('/api/otp', otpRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'Jharkhand Civic App Backend Running' });
});

// Start server
app.listen(PORT, HOST,() => {
  console.log(`🚀 Backend server running on http://localhost:${PORT}`);
  console.log(`📱 Health check: http://localhost:${PORT}/health`);
});
