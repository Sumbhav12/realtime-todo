// Add at top of server.js
const fs = require("fs");
const DATA_FILE = path.join(__dirname, "todos.json");

// Load todos on startup
let todos = [];
if (fs.existsSync(DATA_FILE)) {
  const data = fs.readFileSync(DATA_FILE, "utf8");
  todos = JSON.parse(data || "[]");
}

// Helper: save todos
function saveTodos() {
  fs.writeFileSync(DATA_FILE, JSON.stringify(todos, null, 2));
}

todos.push(todo);
saveTodos();
