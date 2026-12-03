export interface OverviewData {
  totalReviews: number;
  totalProducts: number;
  monthlyRecords: number;
  positiveReviews: number;
  neutralReviews: number;
  negativeReviews: number;
  averageRating?: number;
  lastUpdated?: string;
}
export interface MonthlyRecord {
  month: string;
  reviewCount: number;
  averageRating: number;
  positiveCount: number;
  neutralCount: number;
  negativeCount: number;
}
export interface SentimentData {
  positive: number;
  neutral: number;
  negative: number;
}
export interface WordRecord {
  productId: string;
  word: string;
  frequency: number;
  tfidf: number;
}
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
export interface Filters {
  from?: string;
  to?: string;
  period?: string;
  product?: string;
  page?: number;
  sort?: "desc" | "asc";
}
export type PageKind = "overview" | "monthly" | "sentiment" | "product" | "frequency" | "tfidf";
export interface AnalyticsData {
  overview: OverviewData;
  monthly: MonthlyRecord[];
  sentiment: SentimentData;
  frequency: PaginatedResponse<WordRecord>;
  tfidf: PaginatedResponse<WordRecord>;
  topFrequency: WordRecord[];
  topTfidf: WordRecord[];
}
