import { QueryClient } from "@tanstack/react-query";
import { analyticsQuery } from "./analytics";
import { describe, expect, it } from "vitest";
import { classifyRating, sentimentPercentages, VERIFIED_OVERVIEW } from "./rules";
import { mockMonthly, mockOverview, mockWords } from "./mock";
describe("Verified project results", () => {
  it("keeps the verified review total", () =>
    expect(VERIFIED_OVERVIEW.totalReviews).toBe(2_126_540));
  it("keeps the verified product total", () =>
    expect(VERIFIED_OVERVIEW.totalProducts).toBe(94_262));
  it("keeps the verified monthly total", () => expect(VERIFIED_OVERVIEW.monthlyRecords).toBe(242));
  it("keeps the verified positive total", () =>
    expect(VERIFIED_OVERVIEW.positiveReviews).toBe(1_693_032));
  it("keeps the verified neutral total", () =>
    expect(VERIFIED_OVERVIEW.neutralReviews).toBe(103_956));
  it("keeps the verified negative total", () =>
    expect(VERIFIED_OVERVIEW.negativeReviews).toBe(329_552));
  it("does not invent an overall average rating", async () =>
    expect(await mockOverview()).not.toHaveProperty("averageRating"));
});
describe("Sentiment classification", () => {
  it("classifies ratings 1 and 2 as negative", () => {
    expect(classifyRating(1)).toBe("negative");
    expect(classifyRating(2)).toBe("negative");
  });
  it("classifies rating 3 as neutral", () => expect(classifyRating(3)).toBe("neutral"));
  it("classifies ratings 4 and 5 as positive", () => {
    expect(classifyRating(4)).toBe("positive");
    expect(classifyRating(5)).toBe("positive");
  });
  it("calculates percentages from actual counts", () =>
    expect(sentimentPercentages({ positive: 80, neutral: 5, negative: 15 })).toEqual({
      positive: 80,
      neutral: 5,
      negative: 15,
    }));
});
describe("Preview interactions", () => {
  it("filters monthly records by date", async () => {
    const rows = await mockMonthly({ from: "2024-03-01", to: "2024-04-30" });
    expect(rows.map((r) => r.month)).toEqual(["2024-03", "2024-04"]);
  });
  it("returns no fabricated results for an unknown product", async () =>
    expect((await mockWords({ product: "UNKNOWN" }, "tfidf")).total).toBe(0));
  it("paginates ten words per page", async () => {
    const first = await mockWords({}, "tfidf");
    const second = await mockWords({ page: 2 }, "tfidf");
    expect(first.items).toHaveLength(10);
    expect(second.items).toHaveLength(6);
    expect(first.items[0]?.word).toBe("filter");
    expect(second.items[0]?.word).toBe("delivery");
  });
  it("sorts TF-IDF ascending", async () =>
    expect((await mockWords({ sort: "asc" }, "tfidf")).items[0]?.word).toBe("recommend"));
});

describe("Top ten rankings", () => {
  it("keeps the ten highest TF-IDF words independent of table page and sort", async () => {
    const client = new QueryClient();
    const result = await client.fetchQuery(analyticsQuery({ page: 2, sort: "asc" }, "tfidf"));
    expect(result.topTfidf).toHaveLength(10);
    expect(result.topTfidf[0]?.word).toBe("filter");
    expect(result.topTfidf[9]?.word).toBe("original");
    expect(result.topTfidf[0]?.tfidf).toBe(0.8241);
    expect(result.tfidf.page).toBe(2);
  });
});
