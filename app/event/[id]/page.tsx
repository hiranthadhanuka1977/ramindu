"use client";

import { EventScreen } from "@/components/EventScreen";
import { useParams } from "next/navigation";

export default function Page() {
  const params = useParams<{ id: string }>();
  return <EventScreen id={params.id} />;
}
