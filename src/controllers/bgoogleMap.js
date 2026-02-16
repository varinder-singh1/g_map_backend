import XLSX from "xlsx";
import { visitGoogleMapS } from "../services/googleMap.js";

export const visitGoogleMap = async (req, res) => {
  try {
    const { url } = req.query;

    // if (!url) {
    //   return res.status(400).json({
    //     success: false,
    //     message: "Google Maps URL is required",
    //   });
    // }

    // 1️⃣ Run Google Maps scraper
    const result = await visitGoogleMapS(url);

    if (!result || !result.results || result.results.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No data found",
      });
    }

    // 2️⃣ Create Excel file in memory
    const worksheet = XLSX.utils.json_to_sheet(result.results);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Google Maps Results");

    const excelBuffer = XLSX.write(workbook, {
      type: "buffer",
      bookType: "xlsx",
    });

    // 3️⃣ Force browser to download (CLIENT SIDE)
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="google_maps_results.xlsx"'
    );
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );

    // 4️⃣ Send file bytes
    return res.send(excelBuffer);
  } catch (error) {
    console.error("Google Maps Excel download error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
 