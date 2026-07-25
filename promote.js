const admin = require("firebase-admin");

const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY.replace(/\\n/g, '\n');

admin.initializeApp({
  credential: admin.credential.cert({
    projectId: process.env.FIREBASE_ADMIN_PROJECT_ID,
    clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
    privateKey: privateKey,
  })
});

async function promoteUsers() {
  const listUsersResult = await admin.auth().listUsers();
  for (const user of listUsersResult.users) {
    await admin.auth().setCustomUserClaims(user.uid, { role: "admin" });
    await admin.firestore().collection("users").doc(user.uid).set({
      email: user.email,
      role: "admin",
      name: user.displayName || user.email.split("@")[0]
    }, { merge: true });
    console.log(`Successfully promoted ${user.email} to Admin!`);
  }
  process.exit(0);
}

promoteUsers().catch(console.error);
