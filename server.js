require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const studentSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  usn: { type: String, required: true, trim: true, unique: true },
  email: { type: String, required: true, trim: true, lowercase: true }
}, { timestamps: true });

const Student = mongoose.model('Student', studentSchema);

app.get('/api/status', (req, res) => {
  res.json({ connected: mongoose.connection.readyState === 1 });
});

app.post('/api/students', async (req, res) => {
  try {
    const { name, usn, email } = req.body;
    if (!name || !usn || !email) {
      return res.status(400).json({ message: 'Please fill in all fields.' });
    }
    const student = await Student.create({ name, usn, email });
    res.status(201).json({ message: 'Student details saved to MongoDB!', student });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'This USN is already registered.' });
    }
    console.error(error);
    res.status(500).json({ message: 'Could not save student. Check your database connection and input.' });
  }
});

app.get('/api/students', async (req, res) => {
  try {
    const students = await Student.find().sort({ createdAt: -1 });
    res.json(students);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Could not retrieve students.' });
  }
});

async function start() {
  if (!process.env.MONGODB_URI || process.env.MONGODB_URI.includes('YOUR_USERNAME')) {
    console.error('Set your MongoDB Atlas connection string in the .env file first.');
    process.exit(1);
  }
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB Atlas successfully!');
    app.listen(PORT, () => console.log(`Website running at http://localhost:${PORT}`));
  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
    process.exit(1);
  }
}

start();
