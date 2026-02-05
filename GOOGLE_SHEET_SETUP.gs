/**
 * Google Apps Script for Document Processing System
 * 
 * Instructions:
 * 1. Create a new Google Sheet.
 * 2. Go to Extensions > Apps Script.
 * 3. Paste this code into the editor.
 * 4. Create a sheet named "Documents" if it doesn't exist.
 * 5. Deploy as a Web App:
 *    - Click "Deploy" > "New deployment"
 *    - Select type "Web app"
 *    - Set "Execute as" to "Me"
 *    - Set "Who has access" to "Anyone" (or "Anyone with a Google account")
 *    - Copy the Web App URL and paste it into the DocuMint app when prompted.
 */

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName("Documents") || ss.insertSheet("Documents");
    
    // Set headers if empty
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(["Timestamp", "Filename", "Content (JSON)"]);
    }
    
    if (data.action === "save") {
      sheet.appendRow([
        data.timestamp,
        data.filename,
        JSON.stringify(data.content)
      ]);
      
      return ContentService.createTextOutput(JSON.stringify({ status: "success" }))
        .setMimeType(ContentService.MimeType.JSON)
        .addHeader('Access-Control-Allow-Origin', '*');
    }
    
    return ContentService.createTextOutput(JSON.stringify({ status: "error", message: "Invalid action" }))
      .setMimeType(ContentService.MimeType.JSON);
      
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ status: "error", message: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet(e) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName("Documents");
    if (!sheet) return JSON_RESPONSE({ data: [] });
    
    const data = sheet.getDataRange().getValues();
    const headers = data.shift();
    const result = data.map(row => {
      let obj = {};
      headers.forEach((h, i) => obj[h] = row[i]);
      return obj;
    });
    
    return JSON_RESPONSE({ data: result });
  } catch (err) {
    return JSON_RESPONSE({ status: "error", message: err.toString() });
  }
}

function JSON_RESPONSE(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON)
    .addHeader('Access-Control-Allow-Origin', '*');
}

// CORS Support
function doOptions(e) {
  return ContentService.createTextOutput("")
    .setMimeType(ContentService.MimeType.TEXT)
    .addHeader('Access-Control-Allow-Origin', '*')
    .addHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS')
    .addHeader('Access-Control-Allow-Headers', 'Content-Type');
}
