require('dotenv').config();
const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/auth');
const childrenRoutes = require('./routes/children');
const authMiddleware = require('./middleware/auth');

const app = express();
app.use(cors());
app.use(express.json());

app.use('/uploads', express.static(require('path').join(__dirname, 'uploads')));
app.use('/api/auth', authRoutes);
app.use('/api/children', authMiddleware, childrenRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
