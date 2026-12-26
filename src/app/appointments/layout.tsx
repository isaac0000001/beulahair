import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Book a Hair & Wig Consultation",
  description:
    "Request a Beulahairs appointment for a personal hair consultation, wig fitting, extensions or styling service. Check service availability for your location.",
  alternates: { canonical: "/appointments" },
  openGraph: {
    title: "Book a Beulahairs Appointment",
    description:
      "Request a personal hair or wig consultation with Beulahairs. Check appointment availability for your location.",
    url: "/appointments",
    type: "website",
  },
};

export default function AppointmentsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
