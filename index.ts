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
    
    await worker.setParameters({
        tessedit_pageseg_mode: PSM.SINGLE_BLOCK, 
    });

    console.log("Engine ready. Starting Smart Calibrated Sweep...\n");

    for (const file of imageFiles) {
        const inputPath = path.join(INPUT_DIR, file);
        
        try {
            console.log(`\nProcessing: ${file}`);
            
            const rotatedBuffer = await sharp(inputPath).rotate().toBuffer();
            const baseImage = sharp(rotatedBuffer);
            
            const metadata = await baseImage.metadata();
            const width = metadata.width || 0;
            const height = metadata.height || 0;

            // REVERTED CALIBRATION: The 50% "Blinders" crop was too tight and chopped edges. 
            // Back to the proven 60% wide crop.
            const extractLeft = Math.floor(width * 0.20);   
            const extractTop = Math.floor(height * 0.50);   
            const extractWidth = Math.floor(width * 0.60);  
            const extractHeight = Math.floor(height * 0.45); 

            const cropBuffer = await baseImage
                .extract({ left: extractLeft, top: extractTop, width: extractWidth, height: extractHeight })
                .toBuffer();

            // CALIBRATION 2: Trimmed Matrix (9 Max Passes instead of 16)
            // Note: 800px is listed first because it has the highest success rate, triggering Early Exits faster!
            const testWidths = [800, 600, 1000]; 
            const modes = ['Normal', 'Sharpened', 'Thick_Ink'];

            let allValidReads: string[] = []; 
            let finalStudentNumber: string | null = null;

            sweepLoop: 
            for (const testWidth of testWidths) {
                for (const mode of modes) {
                    const tempPath = path.join(TEMP_DIR, `temp_${file}`);
                    
                    let imgPipeline = sharp(cropBuffer)
                        .resize({ width: testWidth }) 
                        .grayscale();

                    if (mode === 'Normal') {
                        imgPipeline = imgPipeline.normalize();
                    } else if (mode === 'Sharpened') {
                        imgPipeline = imgPipeline.normalize().sharpen(); 
                    } else if (mode === 'Thick_Ink') {
                        imgPipeline = imgPipeline.normalize().gamma(3.0); 
                    }

                    await imgPipeline
                        .extend({ top: 50, bottom: 50, left: 50, right: 50, background: '#ffffff' })
                        .toFile(tempPath);

                    const { data: { text } } = await worker.recognize(tempPath);
                    
                    const pureNumbers = text.replace(/[^0-9\s\n\r]/g, ' ').replace(/\s+/g, ' ').trim();
                    const regex = /(?<!\d)(\d{4})[\s\n\r]*(\d{4})(?!\d)/;
                    const match = pureNumbers.match(regex);

                    if (match) {
                        const studentNumber = `${match[1]}${match[2]}`;
                        allValidReads.push(studentNumber);
                        
                        // CALIBRATION 1: The Mercy Rule (Early Exit)
                        // Dropped to 2 votes for even faster processing without sacrificing safety
                        const votes = allValidReads.filter(n => n === studentNumber).length;
                        if (votes >= 2) {
                            finalStudentNumber = studentNumber;
                            console.log(`  ⚡ FAST SUCCESS: "${studentNumber}" secured 2 matching votes early!`);
                            try { await fs.unlink(tempPath); } catch (e) {}
                            break sweepLoop; // Instantly stop testing this image
                        }
                    }
                    try { await fs.unlink(tempPath); } catch (e) {}
                }
            }

            // If we didn't trigger an early exit, check if any number won the majority of the remaining votes
            if (!finalStudentNumber && allValidReads.length > 0) {
                const counts: Record<string, number> = {};
                let maxVotes = 0;

                for (const num of allValidReads) {
                    counts[num] = (counts[num] || 0) + 1;
                    if (counts[num] > maxVotes) {
                        maxVotes = counts[num];
                        finalStudentNumber = num; // Declare the majority winner
                    }
                }
                console.log(`  ⚖️ Hard-Fought Consensus: "${finalStudentNumber}" won with ${maxVotes} votes.`);
            }

            // Final File Move
            if (finalStudentNumber) {
                const ext = path.extname(file);
                const outputPath = path.join(OUTPUT_DIR, `${finalStudentNumber}${ext}`);
                await fs.rename(inputPath, outputPath);
            } else {
                console.log(`  ❌ Exhausted all 9 passes. Moving to review.`);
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