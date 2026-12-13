export type D1QueryResponse = {
  success: boolean;
  errors?: { message: string }[];
  result?: Array<{
    success: boolean;
    results?: Record<string, unknown>[];
  }>;
};
