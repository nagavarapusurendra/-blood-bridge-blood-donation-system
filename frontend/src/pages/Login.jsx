import { useState } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";

function Login() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  const handleChange = (event) => {
    setFormData({
      ...formData,
      [event.target.name]: event.target.value,
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setMessage("");
    setIsError(false);
    setLoading(true);

    try {
      const response = await axios.post(
        "http://localhost:5000/api/auth/login",
        formData
      );

      const { token, user } = response.data;

      if (!token || !user) {
        throw new Error(
          "Login response is missing the token or user details."
        );
      }

      if (!["donor", "recipient"].includes(user.role)) {
        throw new Error("Invalid account role. Please contact support.");
      }

      // Save authentication details.
      localStorage.setItem("bloodBridgeToken", token);
      localStorage.setItem("bloodBridgeUser", JSON.stringify(user));

      setMessage("Login successful!");

      // Navigate to the correct dashboard.
      const dashboard =
        user.role === "donor"
          ? "/donor-dashboard"
          : "/recipient-dashboard";

      setTimeout(() => {
        navigate(dashboard, { replace: true });
      }, 500);
    } catch (error) {
      setIsError(true);

      setMessage(
        error.response?.data?.message ||
          error.message ||
          "Login failed. Please check your email and password."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <Link to="/" className="auth-logo">
          <span className="auth-logo-icon">♥</span>
          <span>
            Blood <span className="logo-highlight">Bridge</span>
          </span>
        </Link>

        <h1>Welcome back!</h1>

        <p className="auth-subtitle">
          Login to continue to your Blood Bridge account.
        </p>

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="auth-field">
            <label htmlFor="email">Email Address</label>

            <input
              id="email"
              name="email"
              type="email"
              placeholder="Enter your email address"
              value={formData.email}
              onChange={handleChange}
              autoComplete="email"
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="password">Password</label>

            <input
              id="password"
              name="password"
              type="password"
              placeholder="Enter your password"
              value={formData.password}
              onChange={handleChange}
              autoComplete="current-password"
              required
            />
          </div>

          <button
            className="btn btn-primary auth-submit"
            type="submit"
            disabled={loading}
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        {message && (
          <p
            className={`auth-message ${isError ? "error" : "success"}`}
            role="status"
          >
            {message}
          </p>
        )}

        <p className="auth-switch">
          Don't have an account? <Link to="/register">Register</Link>
        </p>

        <p className="privacy-note">
          Keep your password private and never share it with anyone.
        </p>
      </div>
    </div>
  );
}

export default Login;