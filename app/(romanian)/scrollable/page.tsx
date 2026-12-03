import type { Metadata } from "next";
import CafeMenu from "@/components/cafe-menu";
import ScrollableSnail from "@/components/scrollable-snail";

export const metadata: Metadata = {
  title: "Studiu de mișcare — PEBBLE",
  robots: { index: false, follow: false },
};

export default function ScrollablePage() {
  return (
    <div data-snail-preview="">
      <CafeMenu locale="ro" />
      <ScrollableSnail />
    </div>
  );
}
