import { getSession } from "@/src/lib/session";
import { redirect } from "next/navigation";

export const metadata = { title: "Profile · CollectorHub" };

export default async function AccountPage(){
  const session = await getSession()
  if(!session){
    redirect("/sign-in")
  }

  redirect(`/players/${session.user.id}#notices`)
}