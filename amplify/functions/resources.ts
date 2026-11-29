import { defineFunction } from "@aws-amplify/backend";

/**
 * Server-side functions, matching the GPHA reference backend where NMAG has
 * an equivalent. Permissions and environment variables are wired in
 * amplify/backend.ts once the tables and user pool exist.
 */

/**
 * Backs Admin → Users: Cognito's Admin* APIs need IAM permissions no
 * signed-in staff member has, so account management goes through this
 * Lambda (listStaffUsers, createStaffUser, … in amplify/data/resource.ts).
 */
export const userAdmin = defineFunction({
  name: "user-admin",
  entry: "./user-admin/handler.ts",
  timeoutSeconds: 30,
});

/**
 * Sends NMAG's emails through Amazon SES:
 *  - an alert to staff when a contact message or a visit booking arrives
 *    (DynamoDB stream INSERTs), plus an optional receipt to the sender;
 *  - a status update to a booking's contact when staff choose to send one
 *    (the notifyRequester mutation).
 * Sender and recipients come from the NotificationSettings row.
 */
export const notifications = defineFunction({
  name: "notifications",
  entry: "./notifications/handler.ts",
  timeoutSeconds: 30,
  // Lives in the data stack: it reads data tables and backs a data mutation.
  resourceGroupName: "data",
});

/**
 * Backs the public "Book a school or group visit" form and the "Track your
 * booking" page (submitVisitRequest, trackRequest). Visitors never touch the
 * VisitRequest table directly: this function sets the reference number and
 * status, and tracking returns only public fields.
 */
export const publicRequests = defineFunction({
  name: "public-requests",
  entry: "./public-requests/handler.ts",
  timeoutSeconds: 15,
  resourceGroupName: "data",
});

/**
 * Daily at 00:05 Papua New Guinea time: moves exhibitions whose end date has
 * passed to "Past", and "Opening soon" exhibitions whose start date has
 * arrived to "On now". (NMAG's version of GPHA's close-expired job.)
 */
export const exhibitionStatus = defineFunction({
  name: "exhibition-status",
  entry: "./exhibition-status/handler.ts",
  timeoutSeconds: 60,
  schedule: { cron: "5 0 * * ? *", timezone: "Pacific/Port_Moresby", description: "Update exhibition status by date" },
  resourceGroupName: "data",
});
