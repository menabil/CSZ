import { Link } from "react-router-dom";
import Features from "../components/Features";
import { STORE } from "../data/config";
import Icon from "../components/Icon";

const WARRANTY_SECTIONS = [
  {
    icon: "shield",
    title: "Warranty Coverage",
    text: "All products are covered by warranty according to the period mentioned on the product page, invoice, or warranty card. Warranty applies only to manufacturing defects under normal usage conditions.",
  },
  {
    icon: "check",
    title: "Warranty Claim",
    text: "Customers must provide the original purchase invoice or proof of purchase when claiming warranty service. Products will be inspected by our technical team or authorized service center before approval.",
  },
  {
    icon: "x",
    title: "Warranty Exclusions",
    text: "Warranty will not cover physical damage, liquid damage, burns, electrical damage, unauthorized repairs, misuse, negligence, or damage to warranty stickers and serial numbers.",
  },
  {
    icon: "refresh",
    title: "Repair & Replacement",
    text: "If a manufacturing defect is confirmed, the product will be repaired or replaced according to the manufacturer's warranty policy. Replacement depends on product availability and brand approval.",
  },
  {
    icon: "box",
    title: "Data Responsibility",
    text: "Customers are responsible for backing up their personal data before submitting products for warranty service. We are not responsible for any data loss during repair or replacement.",
  },
  {
    icon: "truck",
    title: "Transportation",
    text: "Courier and transportation charges for warranty claims will be handled according to the applicable warranty terms and conditions.",
  },
];

export default function About() {
  return (
    <>
      {/* Hero Section */}
      <section className="container-x py-14">
        <p className="text-sm font-semibold text-brand">About us</p>
        <h1 className="max-w-2xl mt-2 text-4xl font-bold leading-tight tracking-tight">
          {STORE.fullName} makes building a PC simple.
        </h1>
        <p className="max-w-2xl mt-4 text-lg text-mute">
          We sell processors, graphics cards, memory, storage and more. Every part is genuine, every spec is clear, and our team helps you pick parts that work together.
        </p>
        <Link to="/shop" className="h-12 px-6 mt-6 btn-primary">Start shopping</Link>
      </section>

      <Features />

      {/* Stats */}
      <section className="grid gap-4 py-10 container-x sm:grid-cols-3">
        {[["30+", "Parts in stock"], ["12 months", "Warranty on every part"], ["24 hours", "Dispatch time"]].map(([n, l]) => (
          <div key={l} className="p-6 border rounded-2xl border-line bg-card">
            <div className="text-3xl font-bold text-brand">{n}</div>
            <div className="mt-1 text-mute">{l}</div>
          </div>
        ))}
      </section>

      {/* Warranty Policy Section */}
      <section className="border-t container-x py-14 border-line">
        {/* Header */}
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 text-xs font-semibold rounded-full bg-brand/10 text-brand">
            <Icon name="shield" className="h-3.5 w-3.5" />
            <span>Warranty Policy</span>
          </div>
          <h2 className="mt-3 text-3xl font-bold leading-tight tracking-tight">
            Our Warranty Terms & Conditions
          </h2>
          <p className="mt-3 leading-relaxed text-mute">
            We are committed to providing quality products and reliable after-sales service. Please read our warranty terms and conditions carefully before making a purchase.
          </p>
        </div>

        {/* Warranty Sections Grid */}
        <div className="grid gap-5 mt-10 sm:grid-cols-2 lg:grid-cols-3">
          {WARRANTY_SECTIONS.map((item) => (
            <div
              key={item.title}
              className="p-6 transition border rounded-2xl border-line bg-card hover:border-brand/40 hover:shadow-soft"
            >
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand/10 text-brand">
                <Icon name={item.icon} />
              </span>
              <h3 className="mt-4 text-base font-semibold">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-mute">{item.text}</p>
            </div>
          ))}
        </div>

        {/* Important Notice */}
        <div className="p-6 mt-8 border rounded-2xl border-amber-500/30 bg-amber-500/5">
          <div className="flex items-start gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-amber-500/10 text-amber-500">
              <Icon name="alert" className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-semibold text-ink">Important Notice</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-mute">
                Warranty periods and conditions may vary depending on the product and brand. Please check the product details before purchasing. All warranty services are subject to the manufacturer's policy and applicable laws of Bangladesh.
              </p>
            </div>
          </div>
        </div>

        {/* Contact Support */}
        <div className="p-6 mt-8 border rounded-2xl border-line bg-card">
          <h3 className="text-lg font-bold">Customer Support</h3>
          <p className="mt-1 text-sm text-mute">
            For warranty-related assistance, please contact our customer support team.
          </p>
          <div className="grid gap-4 mt-5 sm:grid-cols-3">
            <a
              href="mailto:computersellzonebd@gmail.com"
              className="flex items-center gap-3 p-4 transition border rounded-xl border-line bg-tile/40 hover:border-brand/40"
            >
              <span className="grid w-10 h-10 rounded-lg shrink-0 place-items-center bg-brand/10 text-brand">
                <Icon name="mail" className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <div className="text-xs text-mute">Email</div>
                <div className="text-sm font-semibold truncate">computersellzonebd@gmail.com</div>
              </div>
            </a>

            <a
              href="tel:01938070356"
              className="flex items-center gap-3 p-4 transition border rounded-xl border-line bg-tile/40 hover:border-brand/40"
            >
              <span className="grid w-10 h-10 rounded-lg shrink-0 place-items-center bg-brand/10 text-brand">
                <Icon name="phone" className="w-5 h-5" />
              </span>
              <div>
                <div className="text-xs text-mute">Phone</div>
                <div className="text-sm font-semibold">01938070356</div>
              </div>
            </a>

            <div className="flex items-center gap-3 p-4 border rounded-xl border-line bg-tile/40">
              <span className="grid w-10 h-10 rounded-lg shrink-0 place-items-center bg-brand/10 text-brand">
                <Icon name="pin" className="w-5 h-5" />
              </span>
              <div>
                <div className="text-xs text-mute">Address</div>
                <div className="text-sm font-semibold">Dhaka, Bangladesh</div>
              </div>
            </div>
          </div>

          <p className="pt-5 mt-6 text-sm text-center border-t border-line text-mute">
            Thank you for choosing us. We appreciate your trust and support.
          </p>
        </div>
      </section>
    </>
  );
}
