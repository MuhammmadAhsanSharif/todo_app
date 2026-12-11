import dns from "node:dns";
dns.setServers(["8.8.8.8", "8.8.4.4"]);

import express from "express";
import dotenv from "dotenv/config";
import mongoose from "mongoose";

// instantiate express
const app = express();

// config ejs
app.set("view engine", "ejs");

// Serve static files from the "public" directory
app.use(express.static("public"));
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

const Todo = mongoose.model("Todo", todoSchema);

// 1. Read All & Search
app.get("/", async (req, res) => {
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
});

// 2. Create
app.post("/todo", async (req, res) => {
  await Todo.create({
    title: req.body.title?.trim(),
    description: req.body.description?.trim(),
  });
  res.redirect("/");
});

// 3. Update Todo
app.post("/todo/:id", async (req, res) => {
  try {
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
    await Todo.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false });
  }
});

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("connected to database");

    app.listen(4000, () =>
      console.log(`Server is running at http://localhost:4000`),
    );
  })
  .catch((e) => console.error(`${e}: error while connecting to database`));

  export default app;