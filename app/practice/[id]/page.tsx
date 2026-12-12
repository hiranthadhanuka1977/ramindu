"use client";

import { PracticeRunner } from "@/components/PracticeRunner";
import { useParams } from "next/navigation";

export default function Page() {
  const params = useParams<{ id: string }>();
  return <PracticeRunner id={params.id} />;
}
