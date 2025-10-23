const { Storage } = require("@google-cloud/storage");
const path = require("path");
const fs = require("fs");

const SERVICE_ACCOUNT_KEY_FILE = "serviceAccountKey.json";
const BUCKET_NAME = "click-d-58f7e.appspot.com";
const DOWNLOAD_DIR = "downloaded-storage-files";

const storage = new Storage({
  keyFilename: path.join(__dirname, SERVICE_ACCOUNT_KEY_FILE),
});

const bucket = storage.bucket(BUCKET_NAME);

async function downloadAllFiles() {
  console.log(
    `🚀 Starting download from Firebase Storage bucket: ${BUCKET_NAME}`
  );

  if (!fs.existsSync(DOWNLOAD_DIR)) {
    fs.mkdirSync(DOWNLOAD_DIR, { recursive: true });
    console.log(`Created local directory: ${DOWNLOAD_DIR}`);
  }

  let filesDownloaded = 0;
  const startTime = Date.now();

  try {
    const [files] = await bucket.getFiles();

    console.log(`Found ${files.length} file(s) to download.`);

    for (const file of files) {
      const fileName = file.name;
      const destFilePath = path.join(DOWNLOAD_DIR, fileName);

      const destDir = path.dirname(destFilePath);
      if (!fs.existsSync(destDir)) {
        fs.mkdirSync(destDir, { recursive: true });
      }

      await file.download({ destination: destFilePath });
      filesDownloaded++;

      // Log progress
      process.stdout.write(
        `\r✅ Downloaded ${filesDownloaded} of ${files.length}: ${fileName}`
      );
    }

    const endTime = Date.now();
    const duration = ((endTime - startTime) / 1000).toFixed(2);

    console.log(`\n\n🎉 DOWNLOAD COMPLETE!`);
    console.log(`   Total Files Downloaded: ${filesDownloaded}`);
    console.log(`   Total Duration: ${duration} seconds.`);
    console.log(`   Files saved to: ${path.join(__dirname, DOWNLOAD_DIR)}`);
  } catch (error) {
    console.error(`\n\n FATAL ERROR during download:`, error.message);
    console.error(
      "   Ensure your Service Account key has 'Storage Object Viewer' permission for the bucket."
    );
    process.exit(1);
  }
}

downloadAllFiles();
