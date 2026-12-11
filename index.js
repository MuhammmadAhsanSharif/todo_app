import dns from "node:dns";
dns.setServers(["8.8.8.8", "8.8.4.4"]);

import express from "express";
import dotenv from "dotenv/config";
import mongoose from "mongoose";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.static(path.join(__dirname, "public")));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

const todoSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
  },
  description: {
    type: String,
    default: "",
    trim: true,
  },
  date: {
    type: Date,
    default: Date.now,
  },
});

const Todo = mongoose.models.Todo || mongoose.model("Todo", todoSchema);

// Serverless ke liye database connection helper
async function connectDB() {
  if (mongoose.connection.readyState === 1) return;
  await mongoose.connect(process.env.MONGO_URI);
}

// 1. Read All & Search
app.get("/", async (req, res) => {
  try {
    await connectDB();
    const search = req.query.search;

    let todos;
    if (search) {
      todos = await Todo.find({
        $or: [
          { title: { $regex: search, $options: "i" } },
          { description: { $regex: search, $options: "i" } },
        ],
      });
    } else {
      todos = await Todo.find();
    }

    res.render("home", { todos, search });
  } catch (err) {
    console.error(err);
    res.status(500).send("Error: " + err.message);
  }
});

// 2. Create
app.post("/todo", async (req, res) => {
  try {
    await connectDB();
    await Todo.create({
      title: req.body.title?.trim(),
      description: req.body.description?.trim(),
    });
    res.redirect("/");
  } catch (err) {
    console.error(err);
    res.status(500).send("Error creating todo: " + err.message);
  }
});

// 3. Update Todo
app.post("/todo/:id", async (req, res) => {
  try {
    await connectDB();
    await Todo.findByIdAndUpdate(req.params.id, {
      title: req.body.title?.trim(),
      description: req.body.description?.trim(),
    });
    res.redirect("/");
  } catch (err) {
    console.error(err);
    res.status(500).send("Error updating todo");
  }
});

// 4. Delete Todo
app.delete("/todo/:id", async (req, res) => {
  try {
    await connectDB();
    await Todo.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false });
  }
});

if (process.env.NODE_ENV !== "production") {
  connectDB().then(() => {
    app.listen(4000, () =>
      console.log(`Server is running at http://localhost:4000`),
    );
  });
}

export default app;