import { signRealtimeToken } from "@/src/lib/realtime-token";
import { getSession } from "@/src/lib/session";
import { NextResponse } from "next/server";

export async function POST() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }
  try{
    const token =signRealtimeToken(session.user.id)
    const url = process.env.REALTIME_PUBLIC_URL ?? "ws://localhost:4000";
    return NextResponse.json({ token, url });
  }catch(error){
    console.error('Could not sign a realtime token: ',error);
    return NextResponse.json({ error: "REALTIME_UNAVAILABLE" }, { status: 503 });
  }
}
