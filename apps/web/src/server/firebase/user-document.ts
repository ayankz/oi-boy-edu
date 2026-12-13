import "server-only";

import { getFirestore } from "firebase-admin/firestore";
import { getFirebaseAdminApp } from "./admin";
import { getSession } from "@/server/auth/session";

export async function userDocument() {
  const session = await getSession();
  if (!session) throw new Error("Authentication required");
  if (!session.uid || session.uid.includes("/")) throw new Error("Invalid user document ID");
  return getFirestore(getFirebaseAdminApp()).collection("users").doc(session.uid);
}
