const API =
  import.meta.env.MODE === "production"
    ? "https://todo-app-kcy6.onrender.com"
    : "http://localhost:5000";

export default API;
