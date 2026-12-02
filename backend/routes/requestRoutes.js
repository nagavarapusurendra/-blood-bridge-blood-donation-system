const express = require("express");
const mongoose = require("mongoose");

const router = express.Router();

const Request = require("../models/Request");
const Donor = require("../models/Donor");
const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");

// Allow only specific user roles
const allowRoles = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: "You are not authorized to perform this action.",
      });
    }

    next();
  };
};

// CREATE BLOOD REQUEST
router.post(
  "/",
  authMiddleware,
  allowRoles("recipient"),
  async (req, res) => {
    try {
      const {
        donorId,
        patientName,
        bloodGroup,
        city,
        hospitalName,
        patientContact,
        urgency,
        unitsNeeded,
      } = req.body;

      if (
        !donorId ||
        !patientName ||
        !bloodGroup ||
        !city ||
        !hospitalName ||
        !patientContact ||
        !unitsNeeded
      ) {
        return res.status(400).json({
          message: "Please provide all required blood request details.",
        });
      }

      if (!mongoose.isValidObjectId(donorId)) {
        return res.status(400).json({
          message: "Invalid donor ID.",
        });
      }

      if (!/^[A-Za-z0-9+ -]+$/.test(bloodGroup)) {
        return res.status(400).json({
          message: "Invalid blood group.",
        });
      }

      const validBloodGroups = [
        "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-",
      ];

      const normalizedBloodGroup = bloodGroup.trim().toUpperCase();

      if (!validBloodGroups.includes(normalizedBloodGroup)) {
        return res.status(400).json({
          message: "Please select a valid blood group.",
        });
      }

      const normalizedUnits = Number(unitsNeeded);

      if (
        !Number.isInteger(normalizedUnits) ||
        normalizedUnits < 1 ||
        normalizedUnits > 20
      ) {
        return res.status(400).json({
          message: "Units needed must be a whole number between 1 and 20.",
        });
      }

      const donor = await Donor.findById(donorId);

      if (!donor) {
        return res.status(404).json({
          message: "Donor not found.",
        });
      }

      if (!donor.available) {
        return res.status(409).json({
          message: "This donor is currently unavailable.",
        });
      }

      if (donor.bloodGroup !== normalizedBloodGroup) {
        return res.status(400).json({
          message: "The selected donor's blood group does not match.",
        });
      }

      const recipient = await User.findById(req.user.userId);

      if (!recipient || recipient.role !== "recipient") {
        return res.status(401).json({
          message: "Recipient account not found. Please log in again.",
        });
      }

      const request = await Request.create({
        recipientId: recipient._id,
        donorId: donor._id,
        patientName: patientName.trim(),
        bloodGroup: normalizedBloodGroup,
        city: city.trim(),
        hospitalName: hospitalName.trim(),
        patientContact: patientContact.trim(),
        urgency: urgency || "Medium",
        unitsNeeded: normalizedUnits,
        status: "Pending",
      });

      return res.status(201).json({
        message: "Blood request sent successfully.",
        request,
      });
    } catch (error) {
      console.error("Create request error:", error.message);

      return res.status(500).json({
        message: "Failed to create blood request.",
      });
    }
  }
);

// RECIPIENT: VIEW OWN REQUESTS
router.get(
  "/my-requests",
  authMiddleware,
  allowRoles("recipient"),
  async (req, res) => {
    try {
      const requests = await Request.find({
        recipientId: req.user.userId,
      })
        .populate({
          path: "donorId",
          select: "bloodGroup city available contactConsent userId",
          populate: {
            path: "userId",
            select: "name phone email",
          },
        })
        .sort({ createdAt: -1 });

      const updatedRequests = requests.map((request) => {
        const requestData = request.toObject();
        const donor = requestData.donorId;

        if (donor) {
          const consentGiven = donor.contactConsent === true;

          requestData.donorContact =
            consentGiven && donor.userId
              ? {
                  name: donor.userId.name,
                  phone: donor.userId.phone,
                  email: donor.userId.email,
                }
              : null;

          requestData.donorId = {
            _id: donor._id,
            bloodGroup: donor.bloodGroup,
            city: donor.city,
            available: donor.available,
            contactConsent: consentGiven,
          };
        } else {
          requestData.donorContact = null;
        }

        return requestData;
      });

      return res.status(200).json({
        count: updatedRequests.length,
        requests: updatedRequests,
      });
    } catch (error) {
      console.error("Recipient requests error:", error.message);

      return res.status(500).json({
        message: "Failed to retrieve your requests.",
      });
    }
  }
);

// DONOR: VIEW REQUESTS SENT TO THEM
router.get(
  "/received",
  authMiddleware,
  allowRoles("donor"),
  async (req, res) => {
    try {
      const donor = await Donor.findOne({
        userId: req.user.userId,
      });

      if (!donor) {
        return res.status(404).json({
          message: "Donor profile not found.",
        });
      }

      const requests = await Request.find({
        donorId: donor._id,
      })
        .populate("recipientId", "name email")
        .sort({ createdAt: -1 });

      return res.status(200).json({
        count: requests.length,
        requests,
      });
    } catch (error) {
      console.error("Received requests error:", error.message);

      return res.status(500).json({
        message: "Failed to retrieve received requests.",
      });
    }
  }
);

// DONOR: ACCEPT OR REJECT A PENDING REQUEST
router.patch(
  "/:requestId/respond",
  authMiddleware,
  allowRoles("donor"),
  async (req, res) => {
    let reservedDonorId = null;

    try {
      const { action } = req.body;

      if (!["accept", "reject"].includes(action)) {
        return res.status(400).json({
          message: 'Action must be either "accept" or "reject".',
        });
      }

      if (!mongoose.isValidObjectId(req.params.requestId)) {
        return res.status(400).json({
          message: "Invalid request ID.",
        });
      }

      const donor = await Donor.findOne({
        userId: req.user.userId,
      });

      if (!donor) {
        return res.status(404).json({
          message: "Donor profile not found.",
        });
      }

      if (action === "reject") {
        const rejectedRequest = await Request.findOneAndUpdate(
          {
            _id: req.params.requestId,
            donorId: donor._id,
            status: "Pending",
          },
          {
            $set: {
              status: "Rejected",
              rejectedAt: new Date(),
            },
          },
          { new: true }
        );

        if (!rejectedRequest) {
          return res.status(409).json({
            message: "Request not found or it has already been processed.",
          });
        }

        return res.status(200).json({
          message: "Request rejected. Your availability remains unchanged.",
          request: rejectedRequest,
        });
      }

      // Reserve the donor atomically so two requests cannot
      // both be accepted while the donor is available.
      const reservedDonor = await Donor.findOneAndUpdate(
        {
          _id: donor._id,
          available: true,
        },
        {
          $set: { available: false },
        },
        { new: true }
      );

      if (!reservedDonor) {
        return res.status(409).json({
          message: "You are unavailable or another request has already been accepted.",
        });
      }

      reservedDonorId = reservedDonor._id;

      const acceptedRequest = await Request.findOneAndUpdate(
        {
          _id: req.params.requestId,
          donorId: donor._id,
          status: "Pending",
        },
        {
          $set: {
            status: "Accepted",
            acceptedAt: new Date(),
          },
        },
        { new: true }
      );

      if (!acceptedRequest) {
        // Restore availability if the request could not be accepted.
        await Donor.updateOne(
          { _id: reservedDonorId },
          { $set: { available: true } }
        );

        return res.status(409).json({
          message: "Request not found or it has already been processed.",
        });
      }

      return res.status(200).json({
        message: "Request accepted successfully. You are now marked unavailable.",
        request: acceptedRequest,
      });
    } catch (error) {
      // Best-effort rollback if an unexpected error happens after reservation.
      if (reservedDonorId) {
        await Donor.updateOne(
          { _id: reservedDonorId },
          { $set: { available: true } }
        ).catch(() => {});
      }

      console.error("Respond to request error:", error.message);

      return res.status(500).json({
        message: "Failed to process the request response.",
      });
    }
  }
);

module.exports = router;