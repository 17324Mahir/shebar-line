import type { Metadata } from "next";
import { ContentPage } from "@/components/content-page";
import { CONTENT } from "@/lib/content";
export const metadata: Metadata = { title: `${CONTENT.presentation.title} | Shebar Line` };
export default function Page() { return <ContentPage content={CONTENT.presentation} />; }
