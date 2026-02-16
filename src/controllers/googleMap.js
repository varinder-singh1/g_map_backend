import GoogleMapJob from "../models/googleMapJob.js";
import Lead from "../models/Lead.js";
import { getLeadsByJobId, visitGoogleMaps } from "../services/googleMap.js";

export const startGoogleMapScrape = async (req, res) => {
  try {
    const {
      url,
      keyword,
      minRating,
      minReviews,
      hasPhone,
      hasWebsite,
    } = req.body;

    // 1️⃣ Create job
    const job = await GoogleMapJob.create({
      // userId: req.user._id,
      keyword,
      googleMapsUrl: url,
      filters: {
        minRating,
        minReviews,
        hasPhone,
        hasWebsite,
      },
      status: "running",
    });

    // 2️⃣ Run scraper
   const scrapeResult = await visitGoogleMaps({
  url,
  userId: req.user?._id,
  jobId: job._id,
  maxResults: 50,
});

console.log("scrapeResult----",scrapeResult);

     

    // 5️⃣ Return JSON
    res.json({
      success: true,
      jobId: job._id,
      ...scrapeResult
      // total: leads.length,
      // leads,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};


export async function getLeadsByJobIdController(req, res) {
  try {
    const { jobId } = req.params;

    if (!jobId) {
      return res.status(400).json({
        success: false,
        message: "jobId is required",
      });
    }

    const leads = await getLeadsByJobId(jobId);

    return res.status(200).json({
      success: true,
      count: leads.length,
      data: leads,
    });
  } catch (error) {
    console.error("Get leads error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch leads",
      error: error.message,
    });
  }
}


/**
 * GET /api/jobs
 * Query params:
 *  - page (default: 1)
 *  - limit (default: 10)
 */
export async function getAllJobsController(req, res) {
  try {
    let { page = 1, limit = 10 } = req.query;

    page = parseInt(page);
    limit = parseInt(limit);

    const skip = (page - 1) * limit;

    // If you use auth, uncomment this
    // const userId = req.user.id;
    // const filter = { userId };

    const filter = {}; // return all jobs

    const [jobs, total] = await Promise.all([
      GoogleMapJob.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      GoogleMapJob.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      totalJobs: total,
      count: jobs.length,
      data: jobs,
    });
  } catch (error) {
    console.error("Get all jobs error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch jobs",
    });
  }
}