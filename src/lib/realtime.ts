import { RealtimeEvent } from "./realtime-events";

export async function publishToUsers(
  recipients: string[],
  event: RealtimeEvent,
) {
  const url = process.env.REALTIME_URL;
  const secret = process.env.REALTIME_PUBLISH_SECRET;

  if (!url || !secret || recipients.length === 0) {
    return;
  }

  try {
    const response = await fetch(`${url}/publish`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${secret}`,
      },
      body: JSON.stringify({ recipients, event }),
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      console.error(`Realtime publish failed with HTTP ${response.status}`);
    }
  } catch (error) {
    console.error("Realtime publish failed: ", error);
  }
}

export async function disconnectUser(userId:string,reason:string){
     await publishToUsers([userId], { type: "disconnect", reason });
}