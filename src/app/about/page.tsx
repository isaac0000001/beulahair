
import Link from "next/link";

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-[#FAF7F2] px-5 py-16">
      <div className="mx-auto max-w-4xl">
        <Link href="/" className="text-sm text-[#542536]">← Beulahairs home</Link>
        <p className="mt-12 text-sm uppercase tracking-widest text-[#C6A15B]">Our story</p>
        <h1 className="mt-4 text-5xl font-semibold leading-tight">Beauty, confidence and elegance.</h1>
        <p className="mt-8 max-w-2xl text-lg leading-8 text-gray-600">
          Beulahairs is a luxury hair and beauty brand serving customers in Spain and Nigeria. We aim to make beautiful hair experiences accessible through carefully selected hair products and personalised salon services.
        </p>
        <div className="mt-12 grid gap-6 sm:grid-cols-2">
          <div className="rounded-xl bg-white p-7">
            <h2 className="text-2xl font-semibold">Our mission</h2>
            <p className="mt-3 leading-7 text-gray-600">To help every customer express their beauty and confidence through quality hair products and thoughtful service.</p>
          </div>
          <div className="rounded-xl bg-white p-7">
            <h2 className="text-2xl font-semibold">Our markets</h2>
            <p className="mt-3 leading-7 text-gray-600">We are building for customers in Spain and Nigeria, with EUR and NGN pricing and English and Spanish experiences.</p>
          </div>
        </div>
        <Link href="/shop" className="mt-10 inline-block rounded-lg bg-[#542536] px-7 py-4 text-white">Explore our shop</Link>
      </div>
    </main>
  );
}
