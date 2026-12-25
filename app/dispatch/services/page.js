import { SteadyWakePage, PhoneRibbon, dispatchHref } from "../_shared";

export const metadata = {
  // Same page is reachable at nightlaneloads.com/dispatch...; tell Google the Steady Wake domain is the real one.
  alternates: { canonical: "https://www.steadywakedispatch.com/services" },
  title: "Dispatch Services | Steady Wake Dispatch",
  description:
    "Load booking, rate negotiation, FMCSA broker checks, route planning and paperwork for cargo van owner-operators first, plus hotshot, box truck, dry van and flatbed. First load free, then $100 a week plus 5% per load.",
};

const services = [
  ["Load booking", "Finding solid freight that fits your equipment, your lanes and your schedule."],
  ["Every rate negotiated", "I counter every offer and push for a rate that actually pays your truck."],
  ["Broker checks", "Every broker checked on FMCSA before you commit: active authority, matching name and MC, and bond on file."],
  ["Coverage checked, truck by truck", "Before your first load I confirm with your insurance agent which trucks (by VIN) and which drivers are on your policy. New truck or new driver? They go on the policy first, then they run loads. It protects you, your authority and your broker relationships."],
  ["Route planning", "Cutting deadhead miles and keeping your truck moving and earning."],
  ["Planned around your hours and your ELD", "Loads that fit your legal hours and your home time. I won't push you to run past your clock, and I make sure your ELD is on FMCSA's approved list so it never gets you put out of service."],
  ["Paperwork", "Rate confirmations, broker setup packets and load documents handled for you."],
  ["Your authority watched daily", "Free for every client: Authority Watch checks your FMCSA status every morning and alerts you if a Motus glitch or insurance mix-up shuts your authority off."],
  ["Direct communication", "Fast, honest answers from me. No runaround, no ghosting."],
  ["Load securement know-how", "Flatbed blocking and bracing learned in the Navy, so I know what your load needs."],
];

export default function DispatchServices() {
  return (
    <SteadyWakePage active="Services">
      <section style={{ paddingTop: 32 }}>
        <p className="swd-eyebrow">Services</p>
        <h1 className="swd-h">Everything between pickup and delivery</h1>
        <p className="swd-lede">
          You drive. I handle the freight hunting, the brokers and the paperwork. Cargo vans first, plus hotshot, box truck, dry van, reefer and flatbed, across the Four Corners and Texas.
        </p>
      </section>

      <section style={{ paddingTop: 20 }} aria-label="What's included">
        <div className="swd-services">
          {services.map(([t, d]) => (
            <div className="swd-svc" key={t}>
              <div>
                <b>{t}</b>
                <span>{d}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="h-terms">
        <p className="swd-eyebrow">Plain terms</p>
        <h3 id="h-terms">Simple terms</h3>
        <div className="swd-terms">
          <div className="big" style={{ fontSize: "clamp(2.4rem, 7vw, 3.6rem)", lineHeight: 1.05 }}>$100/wk<br />+ 5%</div>
          <ul>
            <li>Your first load is free.</li>
            <li>Then $100 a week for my time, plus 5% of each load I book for you.</li>
            <li>No weekly fee for any week you tell me ahead of time you&apos;re not running.</li>
            <li>No fee on detention or lumper pay. No setup charges.</li>
            <li>The 5% is billed after the broker pays you.</li>
            <li>A short written agreement so we both know the deal.</li>
          </ul>
        </div>
      </section>

      <section aria-labelledby="h-authority">
        <p className="swd-note" id="h-authority">
          Freight can only be booked in the name of whoever holds the operating authority. If you run under someone
          else&apos;s authority, dispatch has to be arranged with that carrier. It&apos;s still worth reaching out, and
          we can talk it through.
        </p>
      </section>

      <section className="swd-cta" style={{ paddingTop: 28 }}>
        <a className="swd-btn" href={dispatchHref("/contact")}>
          Get started
        </a>
      </section>

      <PhoneRibbon />
    </SteadyWakePage>
  );
}
