import About from "@/components/site/About";
import Contact from "@/components/site/Contact";
import Footer from "@/components/site/Footer";
import Header from "@/components/site/Header";
import Hero from "@/components/site/Hero";
import Motion from "@/components/site/Motion";
import Projects from "@/components/site/Projects";
import Stage from "@/components/site/Stage";
import Year from "@/components/site/Year";
import { activeWeeks } from "@/lib/calendar";
import { getYear } from "@/lib/contributions";
import { getPortfolioData } from "@/lib/github";

// The face covers the page only while scripts run, and never for more than eight seconds.
const early = `document.documentElement.classList.add("loading");setTimeout(function(){document.documentElement.classList.remove("loading")},8000)`;

export const revalidate = 1800;
export default async function Page() {
  const [portfolio, year] = await Promise.all([getPortfolioData(), getYear()]), { weeks, months } = activeWeeks(year);
  const release = portfolio.projects.find(p => p.name === "Psytify")?.releases[0] ?? null;
  const city = { weeks: weeks.length, months, days: weeks.flatMap((week, column) => week.flatMap((day, row): [number, number, number][] => day ? [[column, row, day.count]] : [])) };
  return <>
    <script dangerouslySetInnerHTML={{ __html: early }} />
    <a className="skip" href="#lodatium">Skip to the projects</a>
    <Stage facts={{ city }} />
    <Header />
    <main>
      <Hero />
      <About />
      <Projects release={release} />
      <Year year={year} months={months} />
      <Contact />
    </main>
    <Footer />
    <Motion />
  </>;
}
