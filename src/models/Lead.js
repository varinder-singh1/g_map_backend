import mongoose from "mongoose";

const leadSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "GoogleMapJob",
      required: true,
      index: true,
    },

    // Google Maps data (RAW)
    name: {
      type: String,
      trim: true,
      index: true,
    },

    rating: {
      type: Number,
      index: true,
    },

    reviews: {
      type: String,
      index: true,
    },

    category: {
      type: String,
      trim: true,
      index: true,
    },

    address: {
      type: String,
      trim: true,
    },

    phone: {
      type: String,
      trim: true,
      index: true,
    },

    website: {
      type: String,
      trim: true,
    },

    placeUrl: {
      type: String,
      required: true,
    },

    // Lead enrichment (USER ADDED)
    email: {
      type: String,
      lowercase: true,
      trim: true,
      index: true,
    },

    notes: {
      type: String,
      trim: true,
    },

    tags: {
      type: [String],
      index: true, // hot / warm / cold
    },

    contacted: {
      type: Boolean,
      default: false,
      index: true,
    },

    // Metadata
    source: {
      type: String,
      default: "google_maps",
    },
  },
  { timestamps: true }
);

// 🚀 Prevent duplicate leads per user
leadSchema.index(
  { userId: 1, placeUrl: 1 },
  { unique: true }
);

export default mongoose.model("Lead", leadSchema);
