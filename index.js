const express = require("express");
const http = require("http");
const WebSocket = require("ws");
const app = express();
const port = 3000;

app.get("/", (req, res) => {
  res.send("Hello World!");
});
app.use(express.json());

let tasks = Array.from({ length: 100 }, (_, i) => ({
  id: i + 1,
  title: `Task ${i + 1}`,
  completed: false,
}));
let nextId = 101;

// WebSocket setup
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

function broadcast(data) {
  const msg = JSON.stringify(data);
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(msg);
    }
  });
}

function notifyTasks() {
  broadcast({ type: "tasks", tasks });
}

wss.on("connection", (ws) => {
  ws.send(JSON.stringify({ type: "tasks", tasks }));
});

// Create a task
app.post("/tasks", (req, res) => {
  const { title, completed = false } = req.body;
  if (!title) return res.status(400).json({ error: "Title is required" });
  const task = { id: nextId++, title, completed };
  tasks.push(task);
  // notifyTasks();
  broadcast({ type: "created", task });
  res.status(201).json(task);
});

// Get all tasks
app.get("/tasks", (req, res) => {
  res.json(tasks);
});

// Get a single task
app.get("/tasks/:id", (req, res) => {
  const task = tasks.find((t) => t.id === parseInt(req.params.id));
  if (!task) return res.status(404).json({ error: "Task not found" });
  res.json(task);
});

// Update a task
app.put("/tasks/:id", (req, res) => {
  const task = tasks.find((t) => t.id === parseInt(req.params.id));
  if (!task) return res.status(404).json({ error: "Task not found" });
  const { title, completed } = req.body;
  if (title !== undefined) task.title = title;
  if (completed !== undefined) task.completed = completed;
  broadcast({ type: "updated", task });
  res.json(task);
});

// Delete a task
app.delete("/tasks/:id", (req, res) => {
  const idx = tasks.findIndex((t) => t.id === parseInt(req.params.id));
  if (idx === -1) return res.status(404).json({ error: "Task not found" });
  const deleted = tasks.splice(idx, 1);
  broadcast({ type: "deleted", task: deleted[0] });
  res.json(deleted[0]);
});

server.listen(port, () => {
  console.log(`Server running with WebSocket on port ${port}`);
});
