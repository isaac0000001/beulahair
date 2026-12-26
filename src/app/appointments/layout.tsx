import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Book a Hair & Wig Consultation",
  description:
    "Request a Beulahairs appointment in Spain for a personal hair consultation, wig fitting, extensions or styling service.",
  alternates: { canonical: "/appointments" },
  openGraph: {
    title: "Book a Beulahairs Appointment",
    description:
      "Request a personal hair or wig consultation with Beulahairs in Spain.",
    url: "/appointments",
    type: "website",
  },
};

export default function AppointmentsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
