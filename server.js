// server.js
require('dotenv').config();
const path = require('path');
const express = require('express');
const http = require('http');
const cors = require('cors');
const mongoose = require('mongoose');
const { Server } = require('socket.io');

const Todo = require('./models/Todo');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Connect to MongoDB
const MONGO_URI = process.env.MONGO_URI;
if (!MONGO_URI) {
  console.error('ERROR: MONGO_URI environment variable is not set.');
  process.exit(1);
}
mongoose.connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log('✅ Connected to MongoDB Atlas'))
  .catch(err => { console.error('MongoDB connection error:', err); process.exit(1); });

// helper - send current todos to all clients
async function broadcastTodos() {
  const todos = await Todo.find().sort({ createdAt: -1 }).lean();
  io.emit('todos', todos);
}

io.on('connection', async (socket) => {
  console.log('Socket connected:', socket.id);

  // send initial list
  await broadcastTodos();

  // add todo
  socket.on('addTodo', async (text) => {
    if (!text || !String(text).trim()) return;
    await Todo.create({ text: String(text).trim() });
    await broadcastTodos();
  });

  // toggle complete
  socket.on('toggleTodo', async (id) => {
    const todo = await Todo.findById(id);
    if (!todo) return;
    todo.completed = !todo.completed;
    todo.updatedAt = Date.now();
    await todo.save();
    await broadcastTodos();
  });

  // delete
  socket.on('deleteTodo', async (id) => {
    await Todo.findByIdAndDelete(id);
    await broadcastTodos();
  });

  socket.on('disconnect', () => {
    console.log('Socket disconnected:', socket.id);
  });
});

// health
app.get('/health', (_req, res) => res.json({ ok: true }));

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server listening on port ${PORT}`));
