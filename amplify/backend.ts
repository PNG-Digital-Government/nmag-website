import { defineBackend } from "@aws-amplify/backend";
import { Stack } from "aws-cdk-lib";
import { Distribution, ViewerProtocolPolicy } from "aws-cdk-lib/aws-cloudfront";
import { S3BucketOrigin } from "aws-cdk-lib/aws-cloudfront-origins";
import type { CfnUserPool } from "aws-cdk-lib/aws-cognito";
import { AnyPrincipal, Effect, PolicyStatement } from "aws-cdk-lib/aws-iam";
import { EventSourceMapping, FilterCriteria, FilterRule, StartingPosition } from "aws-cdk-lib/aws-lambda";
import type { Function as LambdaFunction } from "aws-cdk-lib/aws-lambda";
import { auth } from "./auth/resource.js";
import { data } from "./data/resource.js";
import { storage } from "./storage/resource.js";
import { exhibitionStatus, notifications, publicRequests, userAdmin } from "./functions/resources.js";

/**
 * NMAG backend (AWS Amplify Gen 2), modelled on the GPHA reference backend.
 *
 *  - auth      Cognito user pool: SuperAdministrator / Administrator /
 *              Editor / Contributor, mandatory authenticator-app MFA
 *  - data      AppSync + DynamoDB: content, settings, inbox, activity, trash
 *  - storage   S3 bucket for pictures, served through CloudFront (below)
 *  - userAdmin         Admin → Users (Cognito Admin* APIs)
 *  - notifications     SES emails for contact messages and visit bookings
 *  - publicRequests    public visit-booking form and booking tracking
 *  - exhibitionStatus  daily job that moves exhibitions to On now / Past
 */
const backend = defineBackend({
  auth,
  data,
  storage,
  userAdmin,
  notifications,
  publicRequests,
  exhibitionStatus,
});

const tables = backend.data.resources.tables;

// ── Email notifications (Amazon SES) ───────────────────────────────────
// New contact messages and visit bookings trigger the notifications
// function through their tables' DynamoDB streams (INSERTs only).
const notifyLambda = backend.notifications.resources.lambda;
const notifyStack = Stack.of(notifyLambda);
for (const model of ["ContactMessage", "VisitRequest"]) {
  const table = tables[model];
  table.grantStreamRead(notifyLambda);
  new EventSourceMapping(notifyStack, `${model}NotifyStream`, {
    target: notifyLambda,
    eventSourceArn: table.tableStreamArn!,
    startingPosition: StartingPosition.LATEST,
    batchSize: 10,
    retryAttempts: 2,
    filters: [FilterCriteria.filter({ eventName: FilterRule.isEqual("INSERT") })],
  });
}
tables["NotificationSettings"].grantReadData(notifyLambda);
tables["VisitRequest"].grantReadData(notifyLambda);
backend.notifications.addEnvironment("NOTIFICATION_SETTINGS_TABLE", tables["NotificationSettings"].tableName);
backend.notifications.addEnvironment("VISIT_REQUEST_TABLE", tables["VisitRequest"].tableName);
notifyLambda.addToRolePolicy(
  new PolicyStatement({
    actions: ["ses:SendEmail"],
    resources: [`arn:aws:ses:${notifyStack.region}:${notifyStack.account}:identity/*`],
  })
);

// ── Public visit bookings and tracking ─────────────────────────────────
// grantReadWriteData covers the byReference index the tracking lookup uses.
tables["VisitRequest"].grantReadWriteData(backend.publicRequests.resources.lambda);
backend.publicRequests.addEnvironment("VISIT_REQUEST_TABLE", tables["VisitRequest"].tableName);

// ── Daily exhibition status update ─────────────────────────────────────
tables["Exhibition"].grantReadWriteData(backend.exhibitionStatus.resources.lambda);
backend.exhibitionStatus.addEnvironment("EXHIBITION_TABLE", tables["Exhibition"].tableName);

// ── Account security (as GPHA) ─────────────────────────────────────────
// 12-character password policy, 3-day temporary passwords, short-lived
// tokens and a sign-in that can't be silently extended past 12 hours (the
// Admin Panel also signs out after 30 minutes of inactivity).
const { cfnUserPool, cfnUserPoolClient } = backend.auth.resources.cfnResources;
cfnUserPool.policies = {
  passwordPolicy: {
    minimumLength: 12,
    requireLowercase: true,
    requireUppercase: true,
    requireNumbers: true,
    requireSymbols: true,
    temporaryPasswordValidityDays: 3,
  },
};
// Invite-only: nobody can sign themselves up, even by calling Cognito directly.
// Merged, not replaced, so the invitation email set in auth/resource.ts is kept.
cfnUserPool.adminCreateUserConfig = {
  ...(cfnUserPool.adminCreateUserConfig as CfnUserPool.AdminCreateUserConfigProperty | undefined),
  allowAdminCreateUserOnly: true,
};
cfnUserPoolClient.accessTokenValidity = 60;
cfnUserPoolClient.idTokenValidity = 60;
cfnUserPoolClient.refreshTokenValidity = 12 * 60;
cfnUserPoolClient.tokenValidityUnits = { accessToken: "minutes", idToken: "minutes", refreshToken: "minutes" };
cfnUserPoolClient.enableTokenRevocation = true;
cfnUserPoolClient.preventUserExistenceErrors = "ENABLED";

// ── Staff account management ───────────────────────────────────────────
const userPool = backend.auth.resources.userPool;
const userAdminLambda = backend.userAdmin.resources.lambda as LambdaFunction;
userAdminLambda.addEnvironment("USER_POOL_ID", userPool.userPoolId);
userAdminLambda.addToRolePolicy(
  new PolicyStatement({
    actions: [
      "cognito-idp:ListUsersInGroup",
      "cognito-idp:AdminListGroupsForUser",
      "cognito-idp:AdminCreateUser",
      "cognito-idp:AdminAddUserToGroup",
      "cognito-idp:AdminRemoveUserFromGroup",
      "cognito-idp:AdminDeleteUser",
      "cognito-idp:AdminDisableUser",
      "cognito-idp:AdminEnableUser",
    ],
    resources: [userPool.userPoolArn],
  })
);

// ── Data protection (as GPHA) ──────────────────────────────────────────
// Point-in-time recovery on every table (restore to any second in the last
// 35 days). Activity log entries expire after a year (expiresAt).
for (const table of Object.values(backend.data.resources.cfnResources.amplifyDynamoDbTables)) {
  table.pointInTimeRecoveryEnabled = true;
}
backend.data.resources.cfnResources.amplifyDynamoDbTables["AuditEvent"].timeToLiveAttribute = {
  attributeName: "expiresAt",
  enabled: true,
};

// ── Public pictures through CloudFront (as GPHA) ───────────────────────
// The bucket stays private; CloudFront reads it with Origin Access Control,
// so pictures are plain https://<cdn>/<path> URLs that work in any <img>
// and in next/image, without signed URLs and without a public bucket policy
// (which S3 Block Public Access would reject).
const mediaBucket = backend.storage.resources.bucket;
const storageStack = Stack.of(mediaBucket);

// Versioning keeps overwritten or deleted pictures recoverable for 30 days.
const { cfnBucket } = backend.storage.resources.cfnResources;
cfnBucket.versioningConfiguration = { status: "Enabled" };
cfnBucket.lifecycleConfiguration = {
  rules: [
    {
      id: "expire-old-versions",
      status: "Enabled",
      noncurrentVersionExpiration: { noncurrentDays: 30 },
      abortIncompleteMultipartUpload: { daysAfterInitiation: 7 },
    },
  ],
};
// Reject any request that isn't over TLS.
mediaBucket.addToResourcePolicy(
  new PolicyStatement({
    sid: "DenyInsecureTransport",
    effect: Effect.DENY,
    principals: [new AnyPrincipal()],
    actions: ["s3:*"],
    resources: [mediaBucket.bucketArn, mediaBucket.arnForObjects("*")],
    conditions: { Bool: { "aws:SecureTransport": "false" } },
  })
);
// Must live in the same stack as the bucket (the OAC bucket policy and the
// distribution reference each other).
const mediaDistribution = new Distribution(storageStack, "MediaDistribution", {
  defaultBehavior: {
    origin: S3BucketOrigin.withOriginAccessControl(mediaBucket),
    viewerProtocolPolicy: ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
  },
});

// Read by lib/amplify-config.ts to build picture URLs (amplify_outputs.json → custom).
backend.addOutput({
  custom: {
    mediaCdnDomain: mediaDistribution.domainName,
  },
});
