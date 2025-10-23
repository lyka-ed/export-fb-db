### Firestore Recursive Data Export

This project contains a Node.js script that performs a complete, recursive backup of a Firebase Cloud Firestore database, including all nested documents and subcollections, and saves the result to a single JSON file.

### How to Run the Export

## Prerequisites

- You must install the Firebase Admin SDK:
- npm install firebase-admin

## Authentication

- Download your Firebase Service Account Key from the Source Project (Firebase Console → Project Settings → Service Accounts).
- Rename the downloaded JSON file to serviceAccountKey.json.
- Place this key file in the same directory as the export script.

##Execution

- Run the script using Node.js:
- node <script_name>.js

A confirmation message will appear with the size and location of your generated firestore_backup.json file.
