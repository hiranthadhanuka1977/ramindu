"use client";

import { LibraryScreen } from "@/components/LibraryScreen";
import { Suspense } from "react";

export default function Page() {
  return (
    <Suspense>
      <LibraryScreen />
    </Suspense>
  );
}
