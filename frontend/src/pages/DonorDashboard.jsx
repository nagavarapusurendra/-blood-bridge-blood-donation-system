import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";

const API_URL = "http://localhost:5000/api";

function DonorDashboard() {
  const navigate = useNavigate();

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [processingId, setProcessingId] = useState("");
  const [message, setMessage] = useState("");

  const token = localStorage.getItem("bloodBridgeToken");

  const fetchRequests = useCallback(async () => {
    if (!token) {
      setError("Please login to access your donor dashboard.");
      setLoading(false);
      return;
    }

    try {
      const response = await axios.get(
        `${API_URL}/requests/received`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setRequests(response.data.requests || []);
      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load blood requests. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchRequests();

    // Refresh request statuses periodically.
    const timer = setInterval(fetchRequests, 10000);

    return () => clearInterval(timer);
  }, [fetchRequests]);

  const respondToRequest = async (requestId, action) => {
    if (!token) {
      navigate("/login");
      return;
    }

    const confirmation =
      action === "accept"
        ? "Do you want to accept this blood request?"
        : "Do you want to reject this blood request?";

    if (!window.confirm(confirmation)) return;

    setProcessingId(requestId);
    setMessage("");
    setError("");

    try {
      const response = await axios.patch(
        `${API_URL}/requests/${requestId}/respond`,
        { action },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setMessage(
        response.data.message ||
          `Request ${action === "accept" ? "accepted" : "rejected"} successfully.`
      );

      await fetchRequests();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update this request. Please try again."
      );
    } finally {
      setProcessingId("");
    }
  };

  const logout = () => {
    localStorage.removeItem("bloodBridgeToken");
    localStorage.removeItem("bloodBridgeUser");
    navigate("/login");
  };

  if (loading) {
    return <div className="dashboard-page"><p>Loading requests...</p></div>;
  }

  return (
    <div className="dashboard-page">
      <header className="dashboard-header">
        <Link to="/" className="dashboard-logo">
          🩸 Blood Bridge
        </Link>

        <nav>
          <Link to="/">Home</Link>
          <Link to="/search-donors">Find Donors</Link>
          <button type="button" onClick={logout}>
            Logout
          </button>
        </nav>
      </header>

      <main className="dashboard-container">
        <section className="dashboard-heading">
          <div>
            <span className="dashboard-eyebrow">DONOR PANEL</span>
            <h1>Donor Dashboard</h1>
            <p>Review blood requests and update their status.</p>
          </div>

          <button
            type="button"
            className="dashboard-refresh"
            onClick={fetchRequests}
          >
            ↻ Refresh
          </button>
        </section>

        {message && (
          <div className="dashboard-message success-message">
            {message}
          </div>
        )}

        {error && (
          <div className="dashboard-message error-message">
            {error}
          </div>
        )}

        <section className="dashboard-stats">
          <article className="dashboard-stat">
            <span>Total Requests</span>
            <strong>{requests.length}</strong>
          </article>

          <article className="dashboard-stat">
            <span>Pending</span>
            <strong>
              {requests.filter((r) => r.status === "Pending").length}
            </strong>
          </article>

          <article className="dashboard-stat">
            <span>Accepted</span>
            <strong>
              {requests.filter((r) => r.status === "Accepted").length}
            </strong>
          </article>
        </section>

        <section className="dashboard-section">
          <h2>Blood Requests Received</h2>

          {requests.length === 0 ? (
            <div className="dashboard-empty">
              <div>📭</div>
              <h3>No requests found</h3>
              <p>New requests sent to your donor account will appear here.</p>
            </div>
          ) : (
            <div className="request-grid">
              {requests.map((request) => (
                <article className="request-card" key={request._id}>
                  <div className="request-card-top">
                    <span className="blood-group-badge">
                      {request.bloodGroup}
                    </span>

                    <span
                      className={`request-status status-${(
                        request.status || "Pending"
                      ).toLowerCase()}`}
                    >
                      {request.status}
                    </span>
                  </div>

                  <h3>{request.patientName}</h3>

                  <div className="request-details">
                    <p>
                      <strong>City:</strong> {request.city}
                    </p>
                    <p>
                      <strong>Hospital:</strong> {request.hospitalName}
                    </p>
                    <p>
                      <strong>Urgency:</strong> {request.urgency}
                    </p>
                    <p>
                      <strong>Units Needed:</strong> {request.unitsNeeded}
                    </p>
                  </div>

                  {request.status === "Pending" ? (
                    <div className="request-actions">
                      <button
                        type="button"
                        className="request-accept-btn"
                        disabled={processingId === request._id}
                        onClick={() =>
                          respondToRequest(request._id, "accept")
                        }
                      >
                        {processingId === request._id
                          ? "Please wait..."
                          : "✓ Accept"}
                      </button>

                      <button
                        type="button"
                        className="request-reject-btn"
                        disabled={processingId === request._id}
                        onClick={() =>
                          respondToRequest(request._id, "reject")
                        }
                      >
                        ✕ Reject
                      </button>
                    </div>
                  ) : (
                    <p className="request-final-status">
                      Current status: <strong>{request.status}</strong>
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default DonorDashboard;