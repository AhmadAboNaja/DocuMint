# DocuMint - Intelligent Document Processor

A professional web-based system to upload, analyze, edit, and regenerate PDF and Word documents with full English and Arabic support.

## Features

- **Multi-format Support**: Process both `.pdf` and `.docx` files.
- **Intelligent Segregation**: Automatically identifies headers and paragraphs using font-size heuristics (PDF) and semantic tags (Word).
- **Dual Language Engine**: Seamless RTL (Right-to-Left) support for Arabic documents.
- **Interactive Editor**: Edit content chunks directly in a beautiful, responsive UI.
- **Google Sheets Integration**: Store document metadata and content history in a Google Sheet.
- **Zero-Loss Regeneration**: Export edited documents back to PDF while maintaining professional styling.

## Getting Started

1. **Open the App**: Simply open `index.html` in any modern web browser.
2. **Google Sheets Setup**:
   - Open `GOOGLE_SHEET_SETUP.gs`.
   - Follow the instructions inside the file to set up your Google Sheets backend using Google Apps Script.
   - Deploy the script as a Web App and copy the URL.
3. **Usage**:
   - Upload a document on the home screen.
   - Wait for the analysis to complete.
   - Edit the headers and text as needed.
   - Click "Save to Sheet" to sync with Google Sheets.
   - Click "Export PDF" to download your edited version.

## Technical Stack

- **Frontend**: Vanilla HTML5, CSS3, JavaScript (ES6+).
- **Parsing**: `pdf.js` for PDFs, `mammoth.js` for Word.
- **Styling**: Modern CSS with Glassmorphism, CSS Variables, and Flex/Grid.
- **Icons**: Lucide Icons.
- **Regeneration**: `html2pdf.js` for high-fidelity PDF generation.
- **Database**: Google Sheets via Google Apps Script (REST API).

## Limitations & Heuristics

- **PDF Headers**: Since PDFs don't have native "header" tags, DocuMint identifies text with a font size > 12pt as a header.
- **Scanned PDFs**: This system supports digital/text-searchable PDFs. Scanned images will requires OCR which is not included in this client-side version.
