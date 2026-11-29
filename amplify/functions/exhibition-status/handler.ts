import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, ScanCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";

/*
 * Daily job (NMAG's version of GPHA's close-expired):
 *  - an exhibition whose endDate (YYYY-MM-DD) is before today in Papua New
 *    Guinea time becomes PAST;
 *  - an OPENING_SOON exhibition whose startDate is today or earlier (and
 *    that hasn't ended) becomes ON_NOW.
 * Exhibitions without dates are left alone, so "Permanent" ones stay on.
 */

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const TABLE = process.env.EXHIBITION_TABLE as string;

function pngToday() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Pacific/Port_Moresby" }).format(new Date());
}

async function setPhase(id: string, phase: string) {
  await ddb.send(
    new UpdateCommand({
      TableName: TABLE,
      Key: { id },
      UpdateExpression: "SET #p = :p, updatedAt = :now",
      ExpressionAttributeNames: { "#p": "phase" },
      ExpressionAttributeValues: { ":p": phase, ":now": new Date().toISOString() },
    })
  );
}

export const handler = async () => {
  const today = pngToday();
  let toPast = 0;
  let toOn = 0;
  let startKey: Record<string, unknown> | undefined;
  do {
    const page = await ddb.send(
      new ScanCommand({
        TableName: TABLE,
        ProjectionExpression: "id, #p, startDate, endDate",
        ExpressionAttributeNames: { "#p": "phase" },
        ExclusiveStartKey: startKey,
      })
    );
    for (const item of page.Items ?? []) {
      const { id, phase, startDate, endDate } = item as { id: string; phase?: string; startDate?: string; endDate?: string };
      if (endDate && endDate < today) {
        if (phase !== "PAST") {
          await setPhase(id, "PAST");
          toPast++;
        }
      } else if (phase === "OPENING_SOON" && startDate && startDate <= today) {
        await setPhase(id, "ON_NOW");
        toOn++;
      }
    }
    startKey = page.LastEvaluatedKey;
  } while (startKey);
  console.log(`NMAG exhibition-status: ${toOn} now on, ${toPast} now past (today ${today})`);
};
