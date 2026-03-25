# **Student Photo ID OCR Auto-Renamer**

A robust, computer-vision-powered Node.js script designed to bulk-process photos of students holding temporary ID cards. The script automatically reads the 8-digit student number from the card and renames the image file accordingly.

## **The Problem**

Standard OCR (Optical Character Recognition) engines struggle with raw photographs due to varying lighting, camera distances, fabric textures (like printed shirts), and faint ink. A simple scan often results in hallucinations, misread digits (like 3 vs 8), or complete failures.

## **The Solution**

This tool employs a **Production-Grade OCR Pipeline** using sharp and tesseract.js. It doesn't just guess once; it runs a **Calibrated Matrix Sweep**, testing multiple scales and visual filters in fractions of a second, and uses a "Democracy Engine" to vote on the most accurate number.

### **Core Features**

* **Auto-Rotation:** Reads EXIF data to automatically correct orientation for photos taken on smartphones.  
* **The "Blinders" Micro-Crop:** Mathematically targets the bottom-center of the photo where the card is held, physically cropping out distracting shirt patterns and backgrounds.  
* **The Digit Stripper:** Allows the AI to read stray fingers or shadows as letters, and then mathematically strips out the alphabet, leaving pure, isolated digits.  
* **Smart Consensus (Democracy Engine):** Runs up to 9 micro-tests per photo. If it gets 3 identical reads, it triggers a "Mercy Rule" for an instant success. If not, it tallies all 9 votes and picks the undisputed majority winner, protecting against 3-vs-8 hallucinations.  
* **Adaptive Ink Handling:** Uses advanced Gamma correction (Gamma 3.0) to digitally bold faint or faded ink for photos taken in dim lighting.

## **Prerequisites**

* Node.js installed on your system.  
* TypeScript execution environment (ts-node).

## **Installation**

1. Initialize a new Node project (if you haven't already):

npm init \-y

2.   
3. Install the required dependencies:

npm install tesseract.js sharp  
npm install \-D typescript ts-node @types/node

4.   
5. Save the script as index.ts.

## **Folder Structure**

Upon the first run, the script will automatically generate the following directories:

* /input \- **Drop your raw photos here.**  
* /output \- Successfully identified and renamed photos will be moved here.  
* /manual\_review \- Photos that completely failed all 9 passes (e.g., thumb covering the number, card completely blurry) are moved here for human inspection.  
* /temp \- Used dynamically by the script to store the zoomed/filtered crops before reading.

## **Usage**

1. Place your .jpg, .jpeg, or .png photos into the input directory.  
2. Run the script:

npx ts-node index.ts

3.   
4. Watch the terminal output as the script sweeps through scales and modes.  
5. Collect your perfectly renamed files in the output directory\!

## **Under the Hood: The Matrix Sweep**

For every photo, the script generates a cropped buffer and runs it through a 3x3 testing matrix:

* **Sizes:** 800px, 600px, 1000px (to handle varying distances from the camera).  
* **Modes:** \* Normal: Best for standard photos.  
  * Sharpened: Fixes the "3 vs 8" blending issue.  
  * Thick\_Ink: Uses Gamma 3.0 to heavily darken faint lines.  
* **Padding:** Adds a mandatory 50px pure white border so Tesseract knows it's looking at a centered document.

