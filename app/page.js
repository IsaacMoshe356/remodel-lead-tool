import activeClient from "@/lib/activeClient";
import LeadForm from "./components/LeadForm";

export default function Home() {
  return (
    <main className="page" style={{ "--brand": activeClient.brandColor }}>
      <div className="pageInner">
        <h1 className="heading">{activeClient.businessName}</h1>
        <p className="subheading">Tell us about your project — takes under 2 minutes.</p>
        <LeadForm client={activeClient} />
      </div>
    </main>
  );
}
