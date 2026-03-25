# **Setup & Installation Guide: Student ID Auto-Renamer**

This manual provides step-by-step instructions to set up the OCR automated renaming tool on a fresh Windows PC.

## **Phase 1: Prerequisites**

The tool runs on JavaScript/TypeScript, which requires Node.js to be installed on your computer.

1. **Download Node.js:** Go to [nodejs.org](https://nodejs.org/) and download the **LTS (Long Term Support)** version for Windows.  
2. **Install:** Run the downloaded .msi installer. You can just click "Next" through all the default prompts.  
3. **Verify Installation:** \* Open **Command Prompt** (Press Win \+ R, type cmd, and hit Enter).  
   * Type node \-v and hit Enter. You should see a version number (e.g., v20.x.x).  
   * Type npm \-v and hit Enter. You should see another version number.

## **Phase 2: Project Setup**

1. **Create a Folder:** Create a new folder on your PC where you want the tool to live (e.g., on your Desktop, name it ID\_Scanner).  
2. **Open Command Prompt inside the folder:**  
   * Open the new folder in File Explorer.  
   * Click on the address bar at the top (where it shows the folder path).  
   * Type cmd and press **Enter**. This opens a black terminal window directly in your folder.  
3. **Initialize the Project:**  
   In the Command Prompt, type the following command and press Enter:  
   npm init \-y

   *(This creates a package.json file in your folder).*

## **Phase 3: Install Dependencies**

We need to download the image processing engine (sharp), the OCR AI (tesseract.js), and the TypeScript execution tools.

In the same Command Prompt, run these two commands one after the other:

1. **Install Core Engines:**  
   npm install tesseract.js sharp

2. **Install TypeScript Tools:**  
   npm install \-D typescript ts-node @types/node

   *(You will now see a node\_modules folder and a package-lock.json file appear. Do not modify these).*

## **Phase 4: Configuration Files**

You need to create two specific files in your folder.

### **1\. The Config File (tsconfig.json)**

This file tells the system how to read TypeScript code properly on Windows.

1. Right-click inside your folder \-\> **New** \-\> **Text Document**.  
2. Name it exactly tsconfig.json *(Make sure it doesn't accidentally end in .txt\! If you don't see file extensions, click the "View" tab in File Explorer and check "File name extensions").*  
3. Open tsconfig.json in Notepad, paste the following code, and Save:

{  
  "compilerOptions": {  
    "target": "es2022",  
    "module": "commonjs",  
    "esModuleInterop": true,  
    "forceConsistentCasingInFileNames": true,  
    "strict": true,  
    "skipLibCheck": true  
  }  
}

### **2\. The Main Script (index.ts)**

1. Create another new text file and name it exactly index.ts.  
2. Open it in Notepad, paste the entire OCR script code provided by your developer, and Save.

## **Phase 5: The First Run (Building Directories)**

The script is programmed to automatically build its own workspace.

1. Go back to your Command Prompt.  
2. Type the following command and press Enter:  
   npx ts-node index.ts

3. You should see the script say No images found in the input directory.  
4. Look at your folder in File Explorer. You will see four brand-new folders generated automatically:  
   * input  
   * output  
   * manual\_review  
   * temp

**Setup is complete\!**

## **Phase 6: Daily Workflow Guide**

When you are ready to process a batch of student photos, follow these steps:

1. **Load Images:** Copy or move all your raw .jpg or .png student photos into the input folder.  
2. **Run the Script:** \* Open Command Prompt in your main ID\_Scanner folder (using the cmd trick in the address bar).  
   * Run the start command:  
     npx ts-node index.ts

3. **Wait:** The terminal will show you the progress. It runs 16 visual tests per image, so a large batch will take a few minutes. Grab a coffee\!  
4. **Collect Results:**  
   * Open the output folder to find all successfully identified photos neatly renamed with their 8-digit IDs.  
   * Open the manual\_review folder. Any photos where the student's thumb covered the number, the lighting was too blinding, or the card was at an extreme angle will safely land here so you can rename them manually.