"use client";

import { useEffect, useState } from "react";
import { MemberScreen } from "@/components/member/member-screen";

// Data member dibaca dari localStorage (sisi klien); tunggu mount.
export default function MemberPage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return <MemberScreen />;
}
