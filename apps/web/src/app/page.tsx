import LogoutButtons from "./logout-buttons";
import { requirePageSession } from "@/lib/firebase/session";

export const runtime = "nodejs";

export default async function Home() {
  await requirePageSession();
  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-4">
      <h1 className="text-5xl font-bold">
        Oi-Boy
      </h1>

      <p className="text-xl">
        Google Cloud Infrastructure Demo
      </p>

      <p className="text-green-500">
        Application is running successfully
      </p>

      <p className="text-gray-500">
        Environment: Development | Version: 0.1.0
      </p>
      <LogoutButtons />
    </main>
  );
}