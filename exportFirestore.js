const admin = require("firebase-admin");
const fs = require("fs");
const path = require("path");

//place your service account key in the same directory
const SERVICE_ACCOUNT_KEY_PATH = path.join(
  __dirname,
  "serviceAccountKey-1.json"
);
const OUTPUT_FILE = "firestore_backup.json";

try {
  // Initialize the Firebase Admin SDK
  const serviceAccount = require(SERVICE_ACCOUNT_KEY_PATH);
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
} catch (error) {
  console.error(`\n ERROR: Could not initialize Firebase Admin SDK.`);
  console.error(
    `   Please ensure your service account key is saved as 'serviceAccountKey.json'`
  );
  console.error(`   in the same directory as this script.`);
  process.exit(1);
}

const db = admin.firestore();

/**
 * Recursively fetches all documents and subcollections from a given Firestore collection reference.
 * @param {admin.firestore.CollectionReference} collectionRef The reference to the collection to process.
 * @returns {Promise<Object>} A promise that resolves to an object representing the collection structure.
 */

async function fetchCollection(collectionRef) {
  console.log(`\n- Fetching collection: ${collectionRef.path}`);
  const collectionData = {};

  try {
    const snapshot = await collectionRef.get();
    const documentPromises = [];

    snapshot.forEach((doc) => {
      documentPromises.push(
        fetchDocument(doc).then((docData) => {
          collectionData[doc.id] = docData;
        })
      );
    });

    await Promise.all(documentPromises);
  } catch (error) {
    console.error(
      `\n   Failed to fetch documents in ${collectionRef.path}:`,
      error.message
    );
  }

  return collectionData;
}

/**
 * Fetches document data and recursively checks for subcollections.
 * @param {admin.firestore.DocumentSnapshot} doc The document snapshot.
 * @returns {Promise<Object>} A promise that resolves to the document data including subcollections.
 */
async function fetchDocument(doc) {
  let docData = doc.data();

  const collections = await doc.ref.listCollections();

  if (collections.length > 0) {
    console.log(
      `   > Found ${collections.length} subcollection(s) in document: ${doc.ref.path}`
    );
    docData = {
      ...docData,
      __subcollections: {},
    };

    const subCollectionPromises = collections.map(async (subColRef) => {
      const subColData = await fetchCollection(subColRef);
      if (Object.keys(subColData).length > 0) {
        docData.__subcollections[subColRef.id] = subColData;
      }
    });

    await Promise.all(subCollectionPromises);
  }

  return docData;
}

async function backupDatabase() {
  console.log(`Starting Cloud Firestore Backup Process...`);
  const startTime = Date.now();
  const allData = {};

  try {
    const rootCollections = await db.listCollections();

    if (rootCollections.length === 0) {
      console.log("No root collections found in the database.");
      return allData;
    }

    console.log(
      `\nFound ${rootCollections.length} root collection(s) to process.`
    );

    const collectionPromises = rootCollections.map(async (collectionRef) => {
      const collectionId = collectionRef.id;
      allData[collectionId] = await fetchCollection(collectionRef);
    });

    await Promise.all(collectionPromises);

    const jsonContent = JSON.stringify(allData, null, 2);
    fs.writeFileSync(OUTPUT_FILE, jsonContent, "utf8");

    const endTime = Date.now();
    const duration = ((endTime - startTime) / 1000).toFixed(2);
    console.log(`\n SUCCESS! Data successfully exported.`);
    console.log(`   Total Duration: ${duration} seconds.`);
    console.log(`   Output File: ${OUTPUT_FILE}`);
    console.log(`   File Size: ${Math.ceil(jsonContent.length / 1024)} KB`);
  } catch (error) {
    console.error(`\n FATAL ERROR during backup:`, error.message);
  }
}

backupDatabase();
