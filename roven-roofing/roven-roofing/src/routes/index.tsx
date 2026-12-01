import { createFileRoute } from "@tanstack/react-router";
import { Footer, Header } from "../components/Chrome";
import { Hero } from "../components/Hero";
import { About, Financing, Pricing, Process, Reviews, ServiceArea, Services } from "../components/Sections";
import { EstimateForm } from "../components/EstimateForm";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <About />
        <Services />
        <Process />
        <Financing />
        <ServiceArea />
        <Reviews />
        <Pricing />
        <EstimateForm />
      </main>
      <Footer />
    </>
  );
}
