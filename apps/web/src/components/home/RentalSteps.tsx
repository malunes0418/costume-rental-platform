const STEPS = [
  { day: "Today", title: "Book your day", body: "Pay online or send a receipt. The shop confirms your dates.", className: "bg-brand-gold-soft text-foreground" },
  { day: "Fri", title: "It arrives", body: "A rider brings it to your door.", className: "bg-brand-gold text-accent-foreground" },
  { day: "Sat", title: "You wear it", body: "Message the shop any time if something doesn’t fit.", className: "bg-brand-coral text-brand-cream" },
  { day: "Sun", title: "It goes back", body: "Hand it to the rider. The shop checks it in.", className: "bg-brand-field-ink text-brand-cream" },
] as const;

export function RentalSteps() {
  return (
    <section className="home-section">
      <h2 className="home-heading">Wear it Saturday, send it back Sunday</h2>
      <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((step) => (
          <li key={step.day} className={`rounded-2xl p-6 ${step.className}`}>
            <p className="font-display text-5xl font-extrabold leading-none">{step.day}</p>
            <h3 className="mt-5 text-2xl font-bold">{step.title}</h3>
            <p className="mt-1.5 max-w-[34ch] text-pretty">{step.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
