import * as fs from 'fs/promises';
import * as path from 'path';
import { createWorker, PSM } from 'tesseract.js';
import sharp from 'sharp';

const INPUT_DIR = path.join(__dirname, 'input');
const OUTPUT_DIR = path.join(__dirname, 'output');
const REVIEW_DIR = path.join(__dirname, 'manual_review');
const TEMP_DIR = path.join(__dirname, 'temp');

async function ensureDirectories() {
    await fs.mkdir(INPUT_DIR, { recursive: true });
    await fs.mkdir(OUTPUT_DIR, { recursive: true });
    await fs.mkdir(REVIEW_DIR, { recursive: true });
    await fs.mkdir(TEMP_DIR, { recursive: true });
}

async function processImages() {
    await ensureDirectories();
    
    const files = await fs.readdir(INPUT_DIR);
    const imageFiles = files.filter(file => /\.(jpg|jpeg|png)$/i.test(file));

    if (imageFiles.length === 0) {
        console.log("No images found in the input directory.");
        return;
    }

    console.log(`Found ${imageFiles.length} images. Initializing OCR Engine...`);

    const worker = await createWorker('eng');
    
    // Whitelist OFF (letting the Digit Stripper handle noise)
    // SINGLE_BLOCK ON (forces top-to-bottom reading)
    await worker.setParameters({
        tessedit_pageseg_mode: PSM.SINGLE_BLOCK, 
    });

    console.log("Engine ready. Starting Full Matrix Consensus...\n");

    for (const file of imageFiles) {
        const inputPath = path.join(INPUT_DIR, file);
        
        try {
            console.log(`\nProcessing: ${file}`);
            
            const rotatedBuffer = await sharp(inputPath).rotate().toBuffer();
            const baseImage = sharp(rotatedBuffer);
            
            const metadata = await baseImage.metadata();
            const width = metadata.width || 0;
            const height = metadata.height || 0;

            const extractLeft = Math.floor(width * 0.20);   
            const extractTop = Math.floor(height * 0.50);   
            const extractWidth = Math.floor(width * 0.60);  
            const extractHeight = Math.floor(height * 0.45); 

            const cropBuffer = await baseImage
                .extract({ left: extractLeft, top: extractTop, width: extractWidth, height: extractHeight })
                .toBuffer();

            // THE MASTER MATRIX: 4 Sizes x 4 Modes = 16 Tests per image
            const testWidths = [600, 800, 1000, 1200];
            const modes = ['Normal', 'Sharpened', 'Gamma_2', 'Gamma_3'];

            let allValidReads: string[] = []; // Collects ALL successful reads

            for (const testWidth of testWidths) {
                for (const mode of modes) {
                    const tempPath = path.join(TEMP_DIR, `temp_${file}`);
                    
                    let imgPipeline = sharp(cropBuffer)
                        .resize({ width: testWidth }) 
                        .grayscale();

                    // Apply the precise filter
                    if (mode === 'Normal') {
                        imgPipeline = imgPipeline.normalize();
                    } else if (mode === 'Sharpened') {
                        // Sharpens edges to prevent 8s from blending into 3s
                        imgPipeline = imgPipeline.normalize().sharpen(); 
                    } else if (mode === 'Gamma_2') {
                        imgPipeline = imgPipeline.normalize().gamma(2.2);
                    } else if (mode === 'Gamma_3') {
                        // Heavily darkens faint ink for images like IMG_3
                        imgPipeline = imgPipeline.normalize().gamma(3.0); 
                    }

                    await imgPipeline
                        .extend({ top: 50, bottom: 50, left: 50, right: 50, background: '#ffffff' })
                        .toFile(tempPath);

                    const { data: { text } } = await worker.recognize(tempPath);
                    
                    // The Digit Stripper
                    const pureNumbers = text.replace(/[^0-9\s\n\r]/g, ' ').replace(/\s+/g, ' ').trim();
                    const regex = /(?<!\d)(\d{4})[\s\n\r]*(\d{4})(?!\d)/;
                    const match = pureNumbers.match(regex);

                    if (match) {
                        const studentNumber = `${match[1]}${match[2]}`;
                        allValidReads.push(studentNumber);
                    }
                    
                    // Clean up temp file immediately
                    try { await fs.unlink(tempPath); } catch (e) {}
                }
            }

            // ---> THE DEMOCRACY ENGINE <---
            // Count all the votes across the 16 tests and find the majority winner
            if (allValidReads.length > 0) {
                const counts: Record<string, number> = {};
                let maxVotes = 0;
                let winningNumber = '';

                for (const num of allValidReads) {
                    counts[num] = (counts[num] || 0) + 1;
                    if (counts[num] > maxVotes) {
                        maxVotes = counts[num];
                        winningNumber = num;
                    }
                }

                console.log(`  ✅ Consensus Reached: "${winningNumber}" won with ${maxVotes} out of ${allValidReads.length} valid reads!`);
                
                const ext = path.extname(file);
                const outputPath = path.join(OUTPUT_DIR, `${winningNumber}${ext}`);
                await fs.rename(inputPath, outputPath);
                
            } else {
                console.log(`  ❌ All 16 matrix tests failed to find a valid 8-digit block. Moving to review.`);
                const reviewPath = path.join(REVIEW_DIR, file);
                await fs.rename(inputPath, reviewPath);
            }

        } catch (error) {
            console.error(`  ⚠️ Error processing ${file}:`, error);
        }
    }
    
    await worker.terminate();
    console.log("\nBatch processing complete!");
}

processImages();