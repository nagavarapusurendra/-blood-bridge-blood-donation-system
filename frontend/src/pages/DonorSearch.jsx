
import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const API_URL = "http://localhost:5000/api";

const BLOOD_GROUPS = [
  "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-",
];

function getWhatsAppNumber(phone) {
  if (!phone) return "";

  // Remove spaces and common phone-number separators.
  let number = String(phone).replace(/[\s\-()+]/g, "");

  // Convert Indian mobile numbers to international format.
  if (/^[6-9]\d{9}$/.test(number)) {
    number = `91${number}`;
  }

  // Accept a valid Indian number with country code.
  if (!/^91[6-9]\d{9}$/.test(number)) {
    return "";
  }

  return number;
}

function DonorSearch() {
  const navigate = useNavigate();

  const [bloodGroup, setBloodGroup] = useState("O+");
  const [city, setCity] = useState("");
  const [donors, setDonors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);

  const [selectedDonor, setSelectedDonor] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    patientName: "",
    bloodGroup: "O+",
    city: "",
    hospitalName: "",
    patientContact: "",
    urgency: "Medium",
    unitsNeeded: "1",
  });

  const token = localStorage.getItem("bloodBridgeToken");

  // Search available donors.
  const searchDonors = async (event) => {
    event.preventDefault();

    setLoading(true);
    setError("");
    setSuccess("");
    setDonors([]);
    setSelectedDonor(null);
    setSearched(true);

    try {
      const response = await axios.get(`${API_URL}/donors/search`, {
        params: {
          bloodGroup,
          city: city.trim(),
        },
      });

      setDonors(response.data.donors || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to search donors. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // Open the blood request form for the selected donor.
  const openRequestForm = (donor) => {
    if (!token) {
      alert("Please login as a recipient to request blood.");
      navigate("/login");
      return;
    }

    const storedUser = localStorage.getItem("bloodBridgeUser");

    if (storedUser) {
      try {
        const user = JSON.parse(storedUser);

        if (user.role && user.role !== "recipient") {
          alert("Only recipients can submit blood requests.");
          return;
        }
      } catch {
        // Continue; the backend will verify the authenticated user.
      }
    }

    setSelectedDonor(donor);
    setSuccess("");
    setError("");

    setForm({
      patientName: "",
      bloodGroup: donor.bloodGroup,
      city: donor.city,
      hospitalName: "",
      patientContact: "",
      urgency: "Medium",
      unitsNeeded: "1",
    });

    document
      .getElementById("blood-request-form-section")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // Update request form fields.
  const handleFormChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Submit a blood request.
  const submitBloodRequest = async (event) => {
    event.preventDefault();

    if (!token) {
      navigate("/login");
      return;
    }

    if (!selectedDonor) {
      setError("Please select a donor.");
      return;
    }

    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const response = await axios.post(
        `${API_URL}/requests`,
        {
          donorId: selectedDonor.id,
          patientName: form.patientName.trim(),
          bloodGroup: form.bloodGroup,
          city: form.city.trim(),
          hospitalName: form.hospitalName.trim(),
          patientContact: form.patientContact.trim(),
          urgency: form.urgency,
          unitsNeeded: Number(form.unitsNeeded),
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const successMessage =
        response.data.message ||
        "Blood request submitted successfully!";

      setSuccess(successMessage);
      setSelectedDonor(null);

      alert(
        "Blood request submitted successfully! You can check its status in your Recipient Dashboard."
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to send blood request. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Cancel the blood request form.
  const cancelRequestForm = () => {
    if (submitting) return;
    setSelectedDonor(null);
    setError("");
  };

  return (
    <main className="donor-search-page">
      <section className="donor-search-container">
        <span className="eyebrow">FIND A BLOOD DONOR</span>

        <h1>Find Blood Donors Near You</h1>

        <p>Search registered donors by blood group and city.</p>

        {/* Donor search form */}
        <form className="donor-search-form" onSubmit={searchDonors}>
          <div className="form-group">
            <label htmlFor="searchBloodGroup">Blood Group</label>

            <select
              id="searchBloodGroup"
              value={bloodGroup}
              onChange={(event) => setBloodGroup(event.target.value)}
              required
            >
              {BLOOD_GROUPS.map((group) => (
                <option key={group} value={group}>
                  {group}
                </option>
              ))}
            </select>
          </div>

          
<div className="form-group">
  <label htmlFor="searchCity">City (Optional)</label>

  <input
    id="searchCity"
    type="text"
    placeholder="Enter city or leave blank for all cities"
    value={city}
    onChange={(event) => setCity(event.target.value)}
    maxLength={100}
  />
</div>



          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading}
          >
            {loading ? "Searching..." : "Search Donors"}
          </button>
        </form>

        {error && (
          <p className="search-error" role="alert">
            {error}
          </p>
        )}

        {success && (
          <p className="request-success" role="status">
            {success}
          </p>
        )}

        {/* Donor search results */}
        {searched && !loading && !error && (
          <section className="donor-results">
            <h2>Search Results</h2>

            {donors.length === 0 ? (
              <p>No available donors matched your search.</p>
            ) : (
              <>
                <p>
                  Found {donors.length} matching donor
                  {donors.length === 1 ? "" : "s"}.
                </p>

                <div className="donor-results-grid">
                  {donors.map((donor) => {
                    const hasConsent =
                      donor.contactConsent === true;

                    const phone = hasConsent
                      ? String(donor.phone || "").replace(/\D/g, "")
                      : "";

                    const whatsappNumber = hasConsent
                      ? getWhatsAppNumber(donor.phone)
                      : "";

                    const canCall =
                      hasConsent &&
                      /^[6-9]\d{9}$/.test(phone);

                    return (
                      <article className="donor-card" key={donor.id}>
                        <div className="donor-blood-group">
                          {donor.bloodGroup}
                        </div>

                        <h3>{donor.name || "Registered Donor"}</h3>

                        <p>
                          <strong>Blood Group:</strong>{" "}
                          {donor.bloodGroup}
                        </p>

                        <p>
                          <strong>City:</strong> {donor.city}
                        </p>

                        <p>
                          <strong>Availability:</strong>{" "}
                          {donor.available ? "Available" : "Unavailable"}
                        </p>

                        {/* Contact options appear only with donor consent. */}
                        {donor.available && hasConsent ? (
                          <div className="donor-contact-actions">
                            {canCall && (
                              <a
                                className="btn btn-primary"
                                href={`tel:${phone}`}
                              >
                                📞 Call Donor
                              </a>
                            )}

                            {whatsappNumber && (
                              <a
                                className="btn btn-outline"
                                href={`https://wa.me/${whatsappNumber}`}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                💬 WhatsApp Chat
                              </a>
                            )}

                            {!canCall && !whatsappNumber && (
                              <p>
                                Contact number is not available.
                              </p>
                            )}
                          </div>
                        ) : (
                          <p className="contact-unavailable">
                            {donor.available
                              ? "Contact options are unavailable because the donor has not provided contact consent."
                              : "This donor is currently unavailable."}
                          </p>
                        )}

                        {/* Request blood */}
                        {donor.available && (
                          <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => openRequestForm(donor)}
                          >
                            🩸 Request Blood
                          </button>
                        )}
                      </article>
                    );
                  })}
                </div>
              </>
            )}
          </section>
        )}

        {/* Blood request form */}
        {selectedDonor && (
          <section
            id="blood-request-form-section"
            className="blood-request-form-section"
          >
            <h2>Send Blood Request</h2>

            <p>
              Selected Donor:{" "}
              <strong>{selectedDonor.name}</strong>
            </p>

            <form
              className="blood-request-form"
              onSubmit={submitBloodRequest}
            >
              <div className="form-group">
                <label htmlFor="patientName">Patient Name</label>

                <input
                  id="patientName"
                  name="patientName"
                  value={form.patientName}
                  onChange={handleFormChange}
                  required
                  maxLength={100}
                  placeholder="Enter patient name"
                />
              </div>

              <div className="form-group">
                <label htmlFor="requestBloodGroup">Blood Group</label>

                <select
                  id="requestBloodGroup"
                  name="bloodGroup"
                  value={form.bloodGroup}
                  onChange={handleFormChange}
                  required
                >
                  {BLOOD_GROUPS.map((group) => (
                    <option key={group} value={group}>
                      {group}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="requestCity">City</label>

                <input
                  id="requestCity"
                  name="city"
                  value={form.city}
                  onChange={handleFormChange}
                  required
                  maxLength={100}
                />
              </div>

              <div className="form-group">
                <label htmlFor="hospitalName">Hospital Name</label>

                <input
                  id="hospitalName"
                  name="hospitalName"
                  value={form.hospitalName}
                  onChange={handleFormChange}
                  required
                  maxLength={150}
                  placeholder="Enter hospital name"
                />
              </div>

              <div className="form-group">
                <label htmlFor="patientContact">Patient Contact</label>

                <input
                  id="patientContact"
                  name="patientContact"
                  type="tel"
                  value={form.patientContact}
                  onChange={handleFormChange}
                  required
                  pattern="[0-9]{10}"
                  maxLength={10}
                  minLength={10}
                  placeholder="10-digit mobile number"
                  title="Enter a 10-digit mobile number"
                />
              </div>

              <div className="form-group">
                <label htmlFor="urgency">Urgency</label>

                <select
                  id="urgency"
                  name="urgency"
                  value={form.urgency}
                  onChange={handleFormChange}
                  required
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="unitsNeeded">Units Needed</label>

                <input
                  id="unitsNeeded"
                  name="unitsNeeded"
                  type="number"
                  min="1"
                  max="20"
                  step="1"
                  value={form.unitsNeeded}
                  onChange={handleFormChange}
                  required
                />
              </div>

              <div className="request-form-actions">
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting
                    ? "Sending Request..."
                    : "Send Blood Request"}
                </button>

                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={submitting}
                  onClick={cancelRequestForm}
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
        )}
      </section>
    </main>
  );
}

export default DonorSearch;

