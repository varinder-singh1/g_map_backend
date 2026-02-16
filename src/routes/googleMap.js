import express from "express";
 
import { getAllJobsController, getLeadsByJobIdController, startGoogleMapScrape } from "../controllers/googleMap.js";

const router = express.Router();

/**
 * POST /api/insta/login
 */
router.post("/", startGoogleMapScrape);
 router.get("/:jobId", getLeadsByJobIdController);
router.get("/", getAllJobsController);

export default router;
