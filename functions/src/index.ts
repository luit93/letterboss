import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
import * as nodemailer from "nodemailer";

admin.initializeApp();

// Configure email transporter
// You'll need to set up email credentials in Firebase config
// For Gmail: Use App Password
// For other providers: Update SMTP settings
const transporter = nodemailer.createTransport({
  service: "gmail", // Change to your email provider
  auth: {
    user: functions.config().email?.user || process.env.EMAIL_USER,
    pass: functions.config().email?.password || process.env.EMAIL_PASSWORD,
  },
});

// Scheduled function to check for overdue dates daily at 9 AM
export const checkOverdueDates = functions.pubsub
  .schedule("0 9 * * *") // Every day at 9 AM
  .timeZone("Asia/Kolkata")
  .onRun(async (context) => {
    const db = admin.firestore();
    const now = admin.firestore.Timestamp.now();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Get all letters
    const lettersSnapshot = await db.collection("letters").get();
    const notifications: Array<{
      letterId: string;
      subject: string;
      type: string;
      date: Date;
      userId: string;
    }> = [];

    lettersSnapshot.forEach((doc) => {
      const letter = doc.data();
      const userId = letter.userId;

      // Check expected response date
      if (letter.expectedResponseDate) {
        const responseDate = letter.expectedResponseDate.toDate();
        if (responseDate < today && letter.status !== "Resolved" && letter.status !== "Closed") {
          notifications.push({
            letterId: doc.id,
            subject: letter.subject,
            type: "Expected Response",
            date: responseDate,
            userId,
          });
        }
      }

      // Check expected action date
      if (letter.expectedActionDate) {
        const actionDate = letter.expectedActionDate.toDate();
        if (actionDate < today && letter.status !== "Resolved" && letter.status !== "Closed") {
          notifications.push({
            letterId: doc.id,
            subject: letter.subject,
            type: "Expected Action",
            date: actionDate,
            userId,
          });
        }
      }

      // Check expected resolution date
      if (letter.expectedResolutionDate) {
        const resolutionDate = letter.expectedResolutionDate.toDate();
        if (
          resolutionDate < today &&
          !letter.caseResolved &&
          letter.status !== "Resolved" &&
          letter.status !== "Closed"
        ) {
          notifications.push({
            letterId: doc.id,
            subject: letter.subject,
            type: "Expected Resolution",
            date: resolutionDate,
            userId,
          });
        }
      }
    });

    // Group notifications by user
    const userNotifications = new Map<string, typeof notifications>();
    notifications.forEach((notif) => {
      if (!userNotifications.has(notif.userId)) {
        userNotifications.set(notif.userId, []);
      }
      userNotifications.get(notif.userId)!.push(notif);
    });

    // Send emails to each user
    const emailPromises: Promise<void>[] = [];
    
    for (const [userId, notifs] of userNotifications.entries()) {
      try {
        // Get user email
        const userDoc = await admin.auth().getUser(userId);
        const userEmail = userDoc.email;

        if (!userEmail) continue;

        // Get notification settings (if you add them later)
        // For now, send to user email
        const emailAddresses = [userEmail];

        // Build email content
        let emailBody = "<h2>Overdue Letter Notifications</h2><ul>";
        notifs.forEach((notif) => {
          const daysOverdue = Math.floor(
            (today.getTime() - notif.date.getTime()) / (1000 * 60 * 60 * 24)
          );
          emailBody += `<li><strong>${notif.subject}</strong> - ${notif.type} was due on ${notif.date.toLocaleDateString()} (${daysOverdue} days overdue)</li>`;
        });
        emailBody += "</ul>";

        // Send email to all addresses
        for (const email of emailAddresses) {
          emailPromises.push(
            transporter
              .sendMail({
                from: functions.config().email?.user || process.env.EMAIL_USER,
                to: email,
                subject: `LetterBoss: ${notifs.length} Overdue Letter${notifs.length > 1 ? "s" : ""}`,
                html: emailBody,
              })
              .then(() => {
                console.log(`Email sent to ${email}`);
              })
              .catch((error) => {
                console.error(`Error sending email to ${email}:`, error);
              })
          );
        }

        // Store notifications in Firestore
        const batch = db.batch();
        notifs.forEach((notif) => {
          const notifRef = db.collection("notifications").doc();
          batch.set(notifRef, {
            userId,
            letterId: notif.letterId,
            type: notif.type,
            date: admin.firestore.Timestamp.fromDate(notif.date),
            createdAt: admin.firestore.Timestamp.now(),
            read: false,
          });
        });
        await batch.commit();
      } catch (error) {
        console.error(`Error processing notifications for user ${userId}:`, error);
      }
    }

    await Promise.all(emailPromises);
    console.log(`Processed ${notifications.length} overdue notifications`);
  });

