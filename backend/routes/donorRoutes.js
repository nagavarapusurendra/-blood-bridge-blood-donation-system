
const express = require("express");
const router = express.Router();

const Donor = require("../models/Donor");
const authMiddleware = require("../middleware/authMiddleware");

// TEST DONOR ROUTES
router.get("/test", (req, res) => {
  res.status(200).json({
    message: "Donor routes are working!",
  });
});

// SEARCH AVAILABLE DONORS
router.get("/search", async (req, res) => {
  try {
    const { bloodGroup, city } = req.query;

    // Always return only available donors.
    const filter = {
      available: true,
    };

    // Filter by blood group when provided.
    if (bloodGroup && bloodGroup.trim()) {
      filter.bloodGroup = bloodGroup.trim().toUpperCase();
    }

    // City is optional.
    // If entered, search within that city.
    // If blank, search across all cities.
    if (typeof city === "string" && city.trim()) {
      const safeCity = city
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.city = {
        $regex: safeCity,
        $options: "i",
      };
    }

    const donors = await Donor.find(filter)
      .populate("userId", "name phone email")
      .sort({ createdAt: -1 });

    const results = donors
      .filter((donor) => donor.userId)
      .map((donor) => {
        const consentGiven = donor.contactConsent === true;

        return {
          id: donor._id,
          name: donor.userId.name,
          bloodGroup: donor.bloodGroup,
          city: donor.city,
          available: donor.available,
          contactConsent: consentGiven,

          // Share contact information only with donor consent.
          phone: consentGiven ? donor.userId.phone : null,
          email: consentGiven ? donor.userId.email : null,
        };
      });

    return res.status(200).json({
      count: results.length,
      donors: results,
    });
  } catch (error) {
    console.error("Donor search error:", error.message);

    return res.status(500).json({
      message: "Failed to search donors.",
    });
  }
});

// DONOR: UPDATE CONTACT-SHARING CONSENT
router.patch("/contact-consent", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "donor") {
      return res.status(403).json({
        message: "Only donors can update contact-sharing consent.",
      });
    }

    const { contactConsent } = req.body;

    if (typeof contactConsent !== "boolean") {
      return res.status(400).json({
        message: "contactConsent must be true or false.",
      });
    }

    const donor = await Donor.findOneAndUpdate(
      { userId: req.user.userId },
      { $set: { contactConsent } },
      { new: true, runValidators: true }
    );

    if (!donor) {
      return res.status(404).json({
        message: "Donor profile not found.",
      });
    }

    return res.status(200).json({
      message: contactConsent
        ? "Contact sharing enabled."
        : "Contact sharing disabled.",
      contactConsent: donor.contactConsent,
    });
  } catch (error) {
    console.error("Contact consent error:", error.message);

    return res.status(500).json({
      message: "Failed to update contact-sharing consent.",
    });
  }
});

module.exports = router;

