import type { Metadata } from "next";
import BucketsPortalClient from "./BucketsPortalClient";

export const metadata: Metadata = {
  title: "buckets.media · Behind the Stage",
  description:
    "Interested in a custom interactive website, 3D experience, or Backstage platform built by buckets.media? Inquire here.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function BucketsSecretCorridorPage() {
  return <BucketsPortalClient />;
}
