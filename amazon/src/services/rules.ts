import type { OverviewData, SentimentData } from "./types";
export const VERIFIED_OVERVIEW: OverviewData = {
  totalReviews: 2_126_540,
  totalProducts: 94_262,
  monthlyRecords: 242,
  positiveReviews: 1_693_032,
  neutralReviews: 103_956,
  negativeReviews: 329_552,
};
export function classifyRating(rating: number): "positive" | "neutral" | "negative" {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5)
    throw new Error("Rating must be an integer from 1 to 5.");
  return rating <= 2 ? "negative" : rating === 3 ? "neutral" : "positive";
}
export function sentimentPercentages(data: SentimentData) {
  const total = data.positive + data.neutral + data.negative;
  return {
    positive: total ? (data.positive / total) * 100 : 0,
    neutral: total ? (data.neutral / total) * 100 : 0,
    negative: total ? (data.negative / total) * 100 : 0,
  };
}
