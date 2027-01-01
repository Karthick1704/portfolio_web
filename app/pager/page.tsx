import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { OnCallPager3D } from "@/components/OnCallPager/OnCallPager3D";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata = { title: "On-call pager" };

export default function PagerPage() {
  return <><main className="pager-page">
    <Link className="bio-back" href="/"><ArrowLeft /> Back to portfolio</Link>
    <h1>On-call pager</h1>
    <OnCallPager3D />
  </main><SiteFooter /></>;
}
