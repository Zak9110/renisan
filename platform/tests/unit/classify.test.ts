import { describe, expect, it } from "vitest";
import {
  classifyOpportunity,
  extractDeadline,
  extractHostCountries,
  extractOfficialLink,
  isRoundup,
  type ClassifyInput,
} from "@/lib/ingestion/classify";

const now = new Date("2026-12-04T09:00:00Z");
const lead = (title: string, body: string, summary = ""): ClassifyInput => ({
  title,
  summary,
  body,
  iraqFocusedSource: false,
  officialSource: false,
  now,
});

describe("harvest classifier: eligibility for students from Iraq", () => {
  it("keeps items that name Iraq and marks them eligible", () => {
    const r = classifyOpportunity(
      lead(
        "SAMPLE — Leadership Fellowship 2027",
        "Open to young professionals from Iraq, Jordan and Lebanon. Fully funded. Deadline: 15 January 2027.",
      ),
    );
    expect(r.keep).toBe(true);
    expect(r.iraqiEligibility).toBe("yes");
    expect(r.signals).toContain("iraq_mentioned");
    expect(r.fundingType).toBe("full");
    expect(r.type).toBe("fellowship");
  });

  it("keeps items open to all nationalities as eligible", () => {
    const r = classifyOpportunity(
      lead(
        "SAMPLE — KTH Scholarship 2027 in Sweden",
        "Candidates from all around the world are eligible. Degree Level: Master's",
      ),
    );
    expect(r.keep).toBe(true);
    expect(r.iraqiEligibility).toBe("yes");
    expect(r.levels).toContain("graduate");
    expect(r.countries).toEqual(["SE"]);
  });

  it("keeps broad international calls but leaves eligibility unclear", () => {
    const r = classifyOpportunity(
      lead(
        "SAMPLE — Masters Scholarship 2027",
        "This scholarship is for international students from developing countries.",
      ),
    );
    expect(r.keep).toBe(true);
    expect(r.iraqiEligibility).toBe("unclear");
  });

  it("drops items restricted to other nationalities", () => {
    for (const body of [
      "Applicants must be domiciled in Africa, India, or one of the selected Commonwealth countries.",
      "This award is for Southern Africans only.",
      "Only open to citizens of the United States.",
      "Applicants must be a US citizen or permanent resident.",
    ]) {
      const r = classifyOpportunity(lead("SAMPLE — Scholarship 2027", body));
      expect(r.keep, body).toBe(false);
      expect(r.dropReason).toBe("restricted_to_other_nationalities");
    }
  });

  it("does not read 'non-EU citizens' as an EU-only restriction", () => {
    const r = classifyOpportunity(
      lead("SAMPLE — Scholarship 2027", "Open to non-EU citizens from all countries."),
    );
    expect(r.keep).toBe(true);
  });

  it("drops items that explicitly exclude Iraq", () => {
    const r = classifyOpportunity(
      lead("SAMPLE — Grant 2027", "Open to all nationalities except Syria, Iraq and Yemen."),
    );
    expect(r.keep).toBe(false);
    expect(r.dropReason).toBe("iraq_excluded");
  });

  it("drops aggregator items that never say who can apply", () => {
    const r = classifyOpportunity(lead("SAMPLE — Photography Prize 2027", "Submit your best photos."));
    expect(r.keep).toBe(false);
    expect(r.dropReason).toBe("no_eligibility_signal");
  });

  it("on Iraq-focused sources only Iraqi-applicant wording makes eligibility 'yes'", () => {
    const base = { summary: "", officialSource: true, iraqFocusedSource: true, now };
    const general = classifyOpportunity({
      ...base,
      title: "Embassy grant program",
      body: "The Embassy in Baghdad announces a program.",
    });
    expect(general.keep).toBe(true);
    expect(general.iraqiEligibility).toBe("unclear");
    const targeted = classifyOpportunity({
      ...base,
      title: "Exchange program",
      body: "Applications are open for Iraqi students.",
    });
    expect(targeted.iraqiEligibility).toBe("yes");
    const usOnly = classifyOpportunity({
      ...base,
      title: "Grant program",
      body: "Only open to citizens of the United States.",
    });
    expect(usOnly.keep).toBe(false);
  });
});

describe("harvest classifier: deadlines and noise", () => {
  it("reads common deadline formats and picks the earliest upcoming one", () => {
    expect(extractDeadline("Deadline: April 14, 2027", now).deadline?.toISOString()).toBe(
      "2027-04-14T20:59:59.000Z",
    );
    expect(extractDeadline("Deadline: 15th January 2027", now).deadline?.toISOString()).toBe(
      "2027-01-15T20:59:59.000Z",
    );
    expect(extractDeadline("Applications close on 2027-03-01.", now).deadline?.toISOString()).toBe(
      "2027-03-01T20:59:59.000Z",
    );
    expect(
      extractDeadline(
        "Early deadline: November 1, 2026. Regular deadline: January 2, 2027",
        now,
      ).deadline?.toISOString(),
    ).toBe("2027-01-02T20:59:59.000Z");
    expect(extractDeadline("Founded on 3 March 2027 by …", now).deadline).toBeNull(); // no deadline keyword
  });

  it("drops items whose stated deadlines have all passed", () => {
    const r = classifyOpportunity(
      lead("SAMPLE — Fellowship", "Open to all nationalities. Deadline: 1 October 2026."),
    );
    expect(r.keep).toBe(false);
    expect(r.dropReason).toBe("deadline_passed");
  });

  it("drops round-ups and old cycles", () => {
    expect(isRoundup("Top 20+ Scholarships in Sweden for International Students")).toBe(true);
    expect(isRoundup("New Scholarships at Oxford, NTU, Stockholm and Geneva")).toBe(true);
    expect(isRoundup("KTH Scholarship 2027 in Sweden")).toBe(false);
    const old = classifyOpportunity(lead("SAMPLE — Scholarship 2025", "Open to all nationalities."));
    expect(old.dropReason).toBe("old_cycle");
  });

  it("ranks an Iraq-named, dated, fully funded item above a vague international one", () => {
    const strong = classifyOpportunity(
      lead("SAMPLE — Scholarship 2027", "For Iraqi students. Fully funded. Deadline: 1 March 2027. Master's"),
    );
    const weak = classifyOpportunity(lead("SAMPLE — Scholarship 2027", "For international students."));
    expect(strong.score).toBeGreaterThan(weak.score);
  });
});

describe("harvest classifier: helpers", () => {
  it("finds host countries from the title", () => {
    expect(extractHostCountries("Commonwealth Shared Scholarship 2027 in UK (Fully Funded)", "")).toEqual([
      "GB",
    ]);
    expect(extractHostCountries("Heidelberg University Scholarships 2027 | Germany", "")).toEqual(["DE"]);
  });

  it("finds the official link and ignores the aggregator's own and social links", () => {
    const html = `<a href="https://facebook.com/x">Official Site</a>
      <a href="https://agg.example.org/other">Apply Now</a>
      <a href="https://www.kth.se/en/studies/master/scholarships">Official Website</a>`;
    expect(extractOfficialLink(html, "https://agg.example.org/post")).toBe(
      "https://www.kth.se/en/studies/master/scholarships",
    );
  });
});

describe("harvest classifier: restriction precedence", () => {
  it("drops Commonwealth-only scholarships even when the page mentions developing countries", () => {
    const r = classifyOpportunity(
      lead(
        "SAMPLE — Commonwealth Shared Scholarship 2027 in UK",
        "For students from low and middle income countries. Deadline: 1 March 2027.",
      ),
    );
    expect(r.keep).toBe(false);
  });

  it("keeps multi-award pages with mixed wording, ranked low", () => {
    const r = classifyOpportunity(
      lead(
        "SAMPLE — Example University Scholarships 2027",
        "Some awards are open to students from all countries. The Commonwealth Shared Scholarship is for Commonwealth citizens.",
      ),
    );
    expect(r.keep).toBe(true);
    expect(r.iraqiEligibility).toBe("unclear");
    expect(r.signals).toContain("mixed_eligibility_wording");
  });
});
