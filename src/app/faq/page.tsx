
import Link from "next/link";

const questions = [
  {
    q: "Where does Beulahairs operate?",
    a: "Beulahairs is being developed to serve customers in Spain and Nigeria.",
  },
  {
    q: "What products can I buy?",
    a: "Our planned collection includes wigs, human hair, extensions, hair care products and accessories.",
  },
  {
    q: "Can I book a salon appointment?",
    a: "Yes. Use our appointment booking page to submit your preferred service, date and time. The team will need to confirm your booking.",
  },
  {
    q: "Can I pay online?",
    a: "No. Beulahairs does not currently accept online payments. After an order is submitted, the team will contact the customer to arrange payment and delivery.",
  },
  {
    q: "How can I track my order?",
    a: "Use the order tracking page and enter the email address used when submitting your order. Full tracking will be available once the central order system is connected.",
  },
  {
    q: "Which currencies are supported?",
    a: "The planned markets are Spain with EUR (€) and Nigeria with NGN (₦).",
  },
];

export default function FAQPage() {
  return (
    <main className="min-h-screen bg-[#FAF7F2] px-5 py-12">
      <div className="mx-auto max-w-3xl">
        <Link href="/" className="text-sm text-[#542536]">← Beulahairs home</Link>
        <p className="mt-10 text-sm uppercase tracking-widest text-[#C6A15B]">Help centre</p>
        <h1 className="mt-3 text-4xl font-semibold">Frequently asked questions</h1>
        <div className="mt-8 space-y-4">
          {questions.map((item) => (
            <details key={item.q} className="rounded-xl border border-[#E8D8C3] bg-white p-5">
              <summary className="cursor-pointer font-semibold">{item.q}</summary>
              <p className="mt-3 leading-7 text-gray-600">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </main>
  );
}
