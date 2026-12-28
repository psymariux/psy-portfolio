import { githubProfileUrl } from "@/config/portfolio";
import { longDate, yearStats, type Year as Days } from "@/lib/year";
import { Mark } from "./Marks";

/** The year on GitHub. The mark in the sky is GitHub's own, unchanged, and leads to the profile. */
export default function Year({ year, months }: { year: Days; months: { column: number; label: string }[] }) {
  const { total, activeDays, streak, best } = yearStats(year);
  return <section className="chapter year" id="github" aria-labelledby="year-title"><div className="view" data-view>
    <h2 id="year-title">My year on GitHub</h2>
    <p className="shout" data-beat="0.04 0.2">Every tower is a day.</p>
    <p className="shout" data-beat="0.27 0.46">Some days, one block.</p>
    <p className="shout" data-beat="0.52 0.66">Some days, {best.count}.</p>
    <a className="moon" data-beat="0.74 1.4" href={githubProfileUrl}><Mark name="github-mark-white" size={132} /><span>See it on GitHub</span></a>
    <div className="sum" data-box="sum" data-beat="0.74 1.4">
      <p><strong>{total.toLocaleString("en")}</strong> contributions in the last year</p>
      <dl><div><dt>Active days</dt><dd>{activeDays}</dd></div><div><dt>Longest streak</dt><dd>{streak.days} days</dd></div><div><dt>Busiest day</dt><dd>{best.count} on {longDate(year, best.day)}</dd></div></dl>
    </div>
    <div aria-hidden="true">{months.map(month => <span key={month.column} className="month" data-pin={month.label + month.column}>{month.label}</span>)}</div>
  </div></section>;
}
