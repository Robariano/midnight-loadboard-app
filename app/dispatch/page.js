import { SteadyWakePage, PhoneRibbon, Ornament, dispatchHref, BRAND } from "./_shared";

export const metadata = {
  // Same page is reachable at nightlaneloads.com/dispatch...; tell Google the Steady Wake domain is the real one.
  alternates: { canonical: "https://www.steadywakedispatch.com" },
  title: "Steady Wake Dispatch | Cargo Van Dispatch | Four Corners & Texas",
  description:
    "Cargo van dispatch from Navy veteran Rob Ariano. We find cargo van loads the minute they post, check every broker, and confirm every carrier's insurance. Hotshot, box truck, dry van and flatbed too, in the Four Corners and Texas. First load free, then $100 a week plus 5% per load. Dedicated to my mom, Alfreda Sue Ariano (Hudson).",
  openGraph: { title: 'Steady Wake Dispatch: your first load is free', description: "Cargo van dispatch, plus hotshot and more, in the Four Corners and Texas. Every broker checked, every carrier's insurance confirmed." },
  twitter: { card: "summary_large_image", title: 'Steady Wake Dispatch: your first load is free', description: "Cargo van dispatch, plus hotshot and more, in the Four Corners and Texas. Every broker checked, every carrier's insurance confirmed." },
};

export default function DispatchHome() {
  return (
    <SteadyWakePage active="Home">
      <h1 className="swd-brand">
        Steady Wake Dispatch
        <small>Cargo van owner-operators first · hotshot &amp; more · Four Corners &amp; Texas lanes</small>
      </h1>

      <section aria-label="Our mission" style={{ borderLeft: "4px solid currentColor", padding: "4px 0 4px 16px", margin: "24px 0 24px" }}>
        <p className="swd-eyebrow" style={{ margin: "0 0 6px" }}>Our mission</p>
        <p style={{ fontSize: 19, fontStyle: "italic", lineHeight: 1.5, margin: 0 }}>
          We find cargo van loads the minute they post, check every broker, and confirm every carrier&apos;s insurance,
          so owner-operators can drive with confidence.
        </p>
      </section>

      <section aria-label="Quick summary" style={{ border: "2px solid currentColor", borderRadius: 12, padding: "18px 20px", margin: "0 0 28px" }}>
        <p style={{ fontSize: 20, fontWeight: 700, margin: "0 0 10px" }}>Dispatch for cargo van owner-operators. Your first load is free.</p>
        <ul style={{ listStyle: "none", padding: 0, margin: "0 0 16px", fontSize: 17, lineHeight: 1.7 }}>
          <li>✓ <b>First load free</b>, then $100 a week + 5% per load</li>
          <li>✓ <b>Class A CDL holder for over 20 years</b>, Navy veteran</li>
          <li>✓ Loads you can legally finish, and no surprises at pickup</li>
          <li>✓ I keep you looking good to brokers</li>
          <li>✓ You approve every load before it&apos;s booked</li>
        </ul>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <a className="swd-btn" href={BRAND.phoneHref}>Call Rob {BRAND.phone}</a>
          <a className="swd-btn" href="sms:+19709039226">Text Rob</a>
          <a className="swd-btn" href={dispatchHref("/contact")}>Get started online</a>
        </div>
      </section>

      <div className="swd-mom">
        <p className="tag">Why this business exists</p>
        <h2>In loving memory</h2>
        <p>
          I&apos;m building Steady Wake Dispatch to honor the memory of my mom, Alfreda Sue Ariano (Hudson).
        </p>
      </div>


      <div className="swd-thesis">
        <h2>
          <span className="a">Built by a guy</span>
          <span className="b">who&apos;s moved the freight</span>
        </h2>
        <Ornament />
        <p>
          My name is Rob Ariano. I&apos;ve held a CDL for over 20 years. I grew up on a loading dock, started delivering at 14, spent two
          years in the Navy blocking and bracing loads on flatbed trucks, and worked the routes and the warehouse for a beverage distributor until I was 44. Along the way I earned a bachelor&apos;s and a master&apos;s in Information Technology, with the master&apos;s focused on project management. Now I dispatch for
          owner-operators, and I run your truck the way I&apos;d want mine run.
        </p>
      </div>

      <PhoneRibbon />

      <section aria-labelledby="h-promise">
        <p className="swd-eyebrow">In her name</p>
        <h3 id="h-promise">Alfreda&apos;s Promise</h3>
        <p>
          Your first load is on me. Every new client gets their first load with no dispatch fee,
          in honor of my mom. After that it&apos;s $100 a week plus 5% of each
          load, with the 5% paid after you&apos;re paid. I keep a limited number of spots each month so every truck gets my full attention.
        </p>
        <p className="swd-note">
          Why &quot;Steady Wake&quot;? It comes from my time in the Navy. A ship that holds a steady course leaves a steady wake behind it. That&apos;s how I run every truck: steady, on course, no surprises.
        </p>
      </section>

      <section aria-labelledby="h-bring">
        <p className="swd-eyebrow">For shippers and carriers</p>
        <h3 id="h-bring">What I bring to your business</h3>
        <p>
          I spent 11 years inside high-volume beverage distribution: running delivery routes, building loads, managing
          shipping and receiving, and keeping temperature-sensitive product moving on tight schedules. I know how
          shippers think, how warehouses run, and what large carriers need to keep freight moving. Whether you&apos;re
          one truck or a fleet, a local shipper or a large operation, I understand your side of the dock.
        </p>
        <p>
          I also hold a master&apos;s in Information Technology with a Project Management concentration, and dispatch is project management on wheels: planning
          routes, scheduling pickups and deliveries around hours of service, managing risk, keeping everyone informed,
          and making sure every load pays.
        </p>
      </section>

      <section aria-labelledby="h-flat">
        <p className="swd-eyebrow">Navy-trained on load securement</p>
        <h3 id="h-flat">I know what holds a load down</h3>
        <p>
          In the Navy I spent two years blocking and bracing loads on civilian flatbed trucks at a Naval Weapons
          Station. When the cargo can&apos;t shift, you learn to do it
          right every time. I bring that to every flatbed load I book for you.
        </p>
        <div className="swd-services">
          {[
            ["Securement checked before I book", "I look at what's being hauled and make sure your chains, straps and binders are enough for it."],
            ["Tarps, oversize, extra stops and hours called out", "You hear about tarps, permits, extra stops and whether the load fits your hours before you say yes, not at the shipper."],
            ["Steel, lumber, pipe, machinery", "I know the freight and what it takes, so I can push the broker for the rate it deserves."],
          ].map(([t, d]) => (
            <div className="swd-svc" key={t}>
              <div>
                <b>{t}</b>
                <span>{d}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="h-do">
        <p className="swd-eyebrow">For owner-operators</p>
        <h3 id="h-do">What I handle for your truck</h3>
        <p>
          <b>I don&apos;t just find you loads. I make sure you look good to brokers so you keep getting them.</b>
        </p>
        <div className="swd-services">
          {[
            ["Looking good to brokers", "I keep your Highway profile in order, help you connect your ELD, check that your authority dates are right in FMCSA's Motus system, and make sure brokers always have a current insurance certificate. I protect that certificate too: it only goes to brokers I've verified, since thieves use stolen COIs to impersonate carriers. Fewer rejections, more loads offered, less risk."],
            ["Your own Nightlane link brokers trust", "Once your agent confirms your coverage, you get one Nightlane page showing your authority, insurance confirmed by your agent, and reviewed documents. Brokers check one link instead of asking you to text your COI and CDL around."],
            ["Finding and booking loads", "I search the load boards and call brokers directly so you're not hunting freight from the cab."],
            ["Every rate negotiated", "I don't take the first offer. I counter to get your truck real money."],
            ["Brokers checked on FMCSA", "Active authority, matching name and MC, and bond on file before I book."],
            ["Coverage checked, truck by truck", "Before your first load I confirm with your insurance agent which trucks (by VIN) and which drivers are on your policy. New truck or new driver? They go on the policy first, then they run loads. It protects you, your authority and your broker relationships."],
            ["You approve every load", "I send you the details first. Nothing gets booked without your yes."],
            ["Your authority watched every day", "Every client gets Authority Watch free: a check of your FMCSA status every morning, with an alert if a Motus glitch or insurance mix-up shuts your authority off. No finding out at a pickup."],
            ["Planned around your hours and your ELD", "I watch your available hours so every load fits legally, with no running out of clock halfway there. I also make sure your ELD is on FMCSA's approved list, so it never gets you put out of service. I've driven commercial routes myself."],
            ["Cargo vans first, plus hotshot, box truck, dry van, reefer, flatbed and step deck", "New authority? I know which brokers work with new carriers, handle the setup paperwork, and open up the bigger brokers once you pass 90 days."],
          ].map(([t, d]) => (
            <div className="swd-svc" key={t}>
              <div>
                <b>{t}</b>
                <span>{d}</span>
              </div>
            </div>
          ))}
        </div>
        <p style={{ marginTop: 16 }}>
          Run a Sprinter, Transit or ProMaster?{" "}
          <a href={dispatchHref("/cargo-van")}>See how I dispatch cargo vans →</a>
        </p>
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

      <section aria-labelledby="h-expect">
        <p className="swd-eyebrow">What to expect</p>
        <h3 id="h-expect">What I can and can&apos;t promise</h3>
        <ul>
          <li>I search the boards, bid on loads that fit, call brokers on good ones, and tell you the moment a broker says yes.</li>
          <li>I can&apos;t promise a load every day, or on holidays when freight slows down and brokers stop answering.</li>
          <li>I&apos;ll try to get your drivers home when they need to be, but available freight decides.</li>
          <li>I&apos;m an independent dispatcher, not your employee. I work with the owner, not the drivers, on insurance, drivers and rates.</li>
          <li>I only book trucks and drivers that are on your insurance policy.</li>
        </ul>
      </section>

      <section aria-labelledby="h-start">
        <p className="swd-eyebrow">Getting started</p>
        <h3 id="h-start">How we get your truck rolling</h3>
        <ol className="swd-steps">
          <li>
            <div>
              <b>Call or text me</b>
              <span>Tell me what you pull, where you like to run, and how often you want to be home.</span>
            </div>
          </li>
          <li>
            <div>
              <b>I check your authority</b>
              <span>A quick look at your MC on SAFER, then we sign a simple dispatch agreement.</span>
            </div>
          </li>
          <li>
            <div>
              <b>Send your paperwork</b>
              <span>W-9, MC authority letter, and a certificate of insurance listing every truck by VIN, plus the names of the drivers on your policy. I confirm it with your insurance agent before I book.</span>
            </div>
          </li>
          <li>
            <div>
              <b>I start booking</b>
              <span>I find the loads, negotiate the rates and send them to you to approve.</span>
            </div>
          </li>
        </ol>
      </section>

      <section aria-labelledby="h-tools">
        <p className="swd-eyebrow">Free tools</p>
        <h3 id="h-tools">Use the same checks I use</h3>
        <p>I built these for my own dispatching. They&apos;re free, no account needed, whether you work with me or not.</p>
        <ul>
          <li>
            <a href="https://www.nightlaneloads.com/check-broker">Broker check</a>: is this DOT or MC real, active and bonded?
          </li>
          <li>
            <a href="https://www.nightlaneloads.com/trip">Trip planner</a>: real miles, this week&apos;s fuel price, and what&apos;s left after fuel.
          </li>
          <li>
            <a href="https://www.nightlaneloads.com/coi-check">COI check</a>: spot a fake or wrong certificate of insurance. The PDF never leaves your computer.
          </li>
        </ul>
      </section>

      <section className="swd-cta" aria-labelledby="h-cta">
        <p className="swd-eyebrow">Talk to Rob</p>
        <h3 id="h-cta" style={{ marginBottom: 4 }}>Let&apos;s get your truck loaded</h3>
        <a className="swd-btn" href={dispatchHref("/contact")}>
          Get started
        </a>
        <p className="swd-note" style={{ textAlign: "left" }}>
          Steady Wake Dispatch works for carriers. I&apos;m a dispatcher, not a freight broker, so you sign every rate
          confirmation and get paid directly by the broker.
        </p>
      </section>
    </SteadyWakePage>
  );
}
