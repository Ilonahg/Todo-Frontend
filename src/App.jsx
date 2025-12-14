import React, { useEffect, useState, useMemo } from "react";

import API from "./api";


export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const [todos, setTodos] = useState([]);
  const [title, setTitle] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState("");

  const [filter, setFilter] = useState("all"); // all | active | completed

  /* ================= AUTH + LOAD TODOS ================= */
  useEffect(() => {
    if (!token) return;

    async function init() {
      try {
        setLoading(true);

        const me = await fetch(`${API}/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!me.ok) throw new Error();

        const res = await fetch(`${API}/todos`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        const data = await res.json();
        setTodos(Array.isArray(data) ? data : []);
      } catch {
        localStorage.removeItem("token");
        setToken(null);
      } finally {
        setLoading(false);
      }
    }

    init();
  }, [token]);

  /* ================= LOGIN ================= */
  async function handleLogin(e) {
    e.preventDefault();
    setError("");

    const res = await fetch(`${API}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();
    if (!res.ok) {
      setError(data.message || "Login failed");
      return;
    }

    localStorage.setItem("token", data.token);
    setToken(data.token);
  }

  /* ================= TODOS ================= */
  async function addTodo() {
    if (!title.trim()) return;

    const res = await fetch(`${API}/todos`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ title }),
    });

    const todo = await res.json();
    if (res.ok) {
      setTodos([todo, ...todos]);
      setTitle("");
    }
  }

  async function toggleTodo(id) {
    const t = todos.find(t => t._id === id);

    const res = await fetch(`${API}/todos/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ completed: !t.completed }),
    });

    const updated = await res.json();
    if (res.ok) {
      setTodos(todos.map(x => (x._id === id ? updated : x)));
    }
  }

  async function updateTodo(id, title) {
    if (!title.trim()) {
      setEditingId(null);
      return;
    }

    const res = await fetch(`${API}/todos/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ title }),
    });

    const updated = await res.json();
    if (res.ok) {
      setTodos(todos.map(t => (t._id === id ? updated : t)));
    }

    setEditingId(null);
  }

  async function deleteTodo(id) {
    const res = await fetch(`${API}/todos/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });

    if (res.ok) {
      setTodos(todos.filter(t => t._id !== id));
    }
  }

  function logout() {
    localStorage.removeItem("token");
    setToken(null);
  }

  /* ================= DERIVED STATE ================= */
  const filteredTodos = useMemo(() => {
    if (filter === "active") return todos.filter(t => !t.completed);
    if (filter === "completed") return todos.filter(t => t.completed);
    return todos;
  }, [todos, filter]);

  const stats = useMemo(() => {
    const total = todos.length;
    const completed = todos.filter(t => t.completed).length;
    const active = total - completed;
    return { total, active, completed };
  }, [todos]);

  /* ================= LOGIN PAGE ================= */
  if (!token) {
    return (
      <div className="app">
        <div className="card">
          <h1 className="title">Todo App</h1>

          <form onSubmit={handleLogin}>
            <input
              placeholder="Email"
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={e => setPassword(e.target.value)}
            />
            <button>Login</button>
          </form>

          {error && <p className="error">{error}</p>}
        </div>
      </div>
    );
  }

  /* ================= TODOS PAGE ================= */
  return (
    <div className="app">
      <div className="card">
        <div className="header">
          <h1 className="title">Todo App</h1>
          <button className="logout" onClick={logout}>Logout</button>
        </div>

        <div className="add-todo">
          <input
            placeholder="New todo"
            value={title}
            onChange={e => setTitle(e.target.value)}
          />
          <button onClick={addTodo}>Add</button>
        </div>

        {/* FILTERS */}
        <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
          <button onClick={() => setFilter("all")}>All</button>
          <button onClick={() => setFilter("active")}>Active</button>
          <button onClick={() => setFilter("completed")}>Completed</button>
        </div>

        {/* STATS */}
        <p style={{ marginBottom: 12 }}>
          Total: {stats.total} | Active: {stats.active} | Completed: {stats.completed}
        </p>

        {loading && <p>Loading...</p>}

        <ul className="list">
          {filteredTodos.map(todo => (
            <li className="todo" key={todo._id}>
              <input
                type="checkbox"
                checked={todo.completed}
                onChange={() => toggleTodo(todo._id)}
              />

              {editingId === todo._id ? (
                <input
                  autoFocus
                  value={editTitle}
                  onChange={e => setEditTitle(e.target.value)}
                  onBlur={() => updateTodo(todo._id, editTitle)}
                  onKeyDown={e => {
                    if (e.key === "Enter") updateTodo(todo._id, editTitle);
                    if (e.key === "Escape") setEditingId(null);
                  }}
                />
              ) : (
                <span
                  className={todo.completed ? "done" : ""}
                  onDoubleClick={() => {
                    setEditingId(todo._id);
                    setEditTitle(todo.title);
                  }}
                >
                  {todo.title}
                </span>
              )}

              <button className="delete" onClick={() => deleteTodo(todo._id)}>
                ✕
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}




 
