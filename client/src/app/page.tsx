"use client";

import { useState } from "react";
import Navbar from "@/components/Navbar";
import Contract from "@/components/Contract";

export default function Home() {
  const [address, setAddress] = useState<string | null>(null);

  return (
    <div className="flex flex-col min-h-screen">
      <Navbar onAddressChange={setAddress} />
      <Contract address={address} />
    </div>
  );
}
