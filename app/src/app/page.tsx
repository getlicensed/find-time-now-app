import Link from 'next/link';

export default function Home() {
  return (
    <div className="relative flex flex-col min-h-screen bg-sky-200 overflow-hidden">
      <main className="flex-grow flex items-center justify-center text-center px-4 z-10">
        <div className="space-y-4 text-slate-800">
          <h1 className="text-5xl md:text-6xl font-bold">Let's Find Time</h1>
          <h2 className="text-2xl md:text-3xl">No signup required</h2>
          <p className="text-lg">Find a time that works for everyone</p>
          <div className="pt-6">
            <Link
              href="/create"
              className="inline-block bg-black text-white font-bold rounded-lg text-base px-12 h-16 leading-[64px] transition-transform transform hover:scale-105"
            >
              Start Now
            </Link>
          </div>
        </div>
      </main>
      <div
        className="absolute -bottom-12 md:-bottom-24 left-1/2 -translate-x-1/2 w-[200%] h-48 bg-white rounded-[100%]"
      />
    </div>
  );
}

