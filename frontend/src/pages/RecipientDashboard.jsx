import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";

const API_URL = "http://localhost:5000/api";

function RecipientDashboard() {
  const navigate = useNavigate();

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const token = localStorage.getItem("bloodBridgeToken");

  const fetchRequests = useCallback(async () => {
    if (!token) {
      setError("Please login to view your blood requests.");
      setLoading(false);
      return;
    }

    try {
      const response = await axios.get(
        `${API_URL}/requests/my-requests`,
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
          "Unable to load your blood requests."
      );
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchRequests();

    // Refresh status every 10 seconds.
    const timer = setInterval(fetchRequests, 10000);

    return () => clearInterval(timer);
  }, [fetchRequests]);

  const cancelRequest = async (requestId) => {
    if (!window.confirm("Are you sure you want to cancel this request?")) {
      return;
    }

    setError(
      "Cancellation requires a backend cancellation endpoint. We will connect it after verifying your existing API routes."
    );
  };

  const logout = () => {
    localStorage.removeItem("bloodBridgeToken");
    localStorage.removeItem("bloodBridgeUser");
    navigate("/login");
  };

  const getStatusClass = (status) => {
    return `request-status status-${(status || "Pending").toLowerCase()}`;
  };

  if (loading) {
    return (
      <div className="dashboard-page">
        <p>Loading your requests...</p>
      </div>
    );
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
            <span className="dashboard-eyebrow">RECIPIENT PANEL</span>

            <h1>My Blood Requests</h1>

            <p>
              Track whether donors have accepted or rejected your requests.
            </p>
          </div>

          <div className="dashboard-heading-actions">
            <Link to="/search-donors" className="dashboard-primary-link">
              + Find Donors
            </Link>

            <button
              type="button"
              className="dashboard-refresh"
              onClick={fetchRequests}
            >
              ↻ Refresh
            </button>
          </div>
        </section>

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

          <article className="dashboard-stat">
            <span>Rejected</span>
            <strong>
              {requests.filter((r) => r.status === "Rejected").length}
            </strong>
          </article>
        </section>

        <section className="dashboard-section">
          <h2>Request History</h2>

          {requests.length === 0 ? (
            <div className="dashboard-empty">
              <div>🩸</div>

              <h3>No blood requests yet</h3>

              <p>Find an available donor to create your first request.</p>

              <Link to="/search-donors" className="dashboard-primary-link">
                Search Donors
              </Link>
            </div>
          ) : (
            <div className="request-grid">
              {requests.map((request) => (
                <article className="request-card" key={request._id}>
                  <div className="request-card-top">
                    <span className="blood-group-badge">
                      {request.bloodGroup}
                    </span>

                    <span className={getStatusClass(request.status)}>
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

                    <p>
                      <strong>Created:</strong>{" "}
                      {request.createdAt
                        ? new Date(request.createdAt).toLocaleString()
                        : "Not available"}
                    </p>
                  </div>

                  {/* DONOR CONTACT DETAILS */}
                  <div
                    className="request-details"
                    style={{
                      marginTop: "15px",
                      padding: "15px",
                      borderRadius: "10px",
                      backgroundColor: "#f8f9fa",
                      border: "1px solid #e0e0e0",
                    }}
                  >
                    <h4 style={{ marginBottom: "10px" }}>
                      🩸 Donor Contact Details
                    </h4>

                    {request.donorContact ? (
                      <>
                        {request.donorContact.name && (
                          <p>
                            <strong>Name:</strong>{" "}
                            {request.donorContact.name}
                          </p>
                        )}

                        {request.donorContact.phone && (
                          <p>
                            <strong>Phone:</strong>{" "}
                            <a
                              href={`tel:${request.donorContact.phone}`}
                              style={{ color: "#c62828" }}
                            >
                              {request.donorContact.phone}
                            </a>
                          </p>
                        )}

                        {request.donorContact.email && (
                          <p>
                            <strong>Email:</strong>{" "}
                            <a
                              href={`mailto:${request.donorContact.email}`}
                              style={{ color: "#c62828" }}
                            >
                              {request.donorContact.email}
                            </a>
                          </p>
                        )}

                        {!request.donorContact.name &&
                          !request.donorContact.phone &&
                          !request.donorContact.email && (
                            <p>Donor contact information is unavailable.</p>
                          )}
                      </>
                    ) : (
                      <p>
                        Donor has not enabled contact sharing. Contact details
                        are unavailable.
                      </p>
                    )}
                  </div>

                  {/* ACCEPTED STATUS */}
                  {request.status === "Accepted" && (
                    <div className="dashboard-message success-message">
                      Your request has been accepted. You can coordinate with
                      the donor using the contact details above.
                    </div>
                  )}

                  {/* REJECTED STATUS */}
                  {request.status === "Rejected" && (
                    <div className="dashboard-message error-message">
                      This donor rejected your request. You can search for
                      another available donor.
                    </div>
                  )}

                  {/* PENDING STATUS */}
                  {request.status === "Pending" && (
                    <p className="request-pending-note">
                      Waiting for the donor's response...
                    </p>
                  )}

                  {request.status === "Pending" && (
                    <button
                      type="button"
                      className="request-reject-btn"
                      onClick={() => cancelRequest(request._id)}
                    >
                      Cancel Request
                    </button>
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

export default RecipientDashboard;