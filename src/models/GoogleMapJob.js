import mongoose from "mongoose";

const googleMapJobSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
      // index: true,
    },

    // Search inputs
    keyword: {
      type: String,
      required: true,
      trim: true,
    },

    location: {
      type: String,
      trim: true,
    },

    googleMapsUrl: {
      type: String,
      required: true,
    },

    // Filters used BEFORE scraping
    filters: {
      minRating: Number,
      minReviews: Number,
      hasPhone: Boolean,
      hasWebsite: Boolean,
    },

    // Job tracking
    status: {
      type: String,
      enum: ["pending", "running", "completed", "failed"],
      default: "pending",
      index: true,
    },

    totalScraped: {
      type: Number,
      default: 0,
    },

    errorMessage: {
      type: String,
    },
  },
  { timestamps: true }
);

const GoogleMapJob =
  mongoose.models.GoogleMapJob ||
  mongoose.model("GoogleMapJob", googleMapJobSchema);

export default GoogleMapJob;