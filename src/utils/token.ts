const TOKEN_PREFIX = "mock-token:";

export const createMockToken = (userId: string): string => {
  return Buffer.from(`${TOKEN_PREFIX}${userId}`, "utf-8").toString("base64url");
};

export const parseMockToken = (token: string): string | null => {
  try {
    const decodedToken = Buffer.from(token, "base64url").toString("utf-8");

    if (!decodedToken.startsWith(TOKEN_PREFIX)) {
      return null;
    }

    const userId = decodedToken.slice(TOKEN_PREFIX.length);
    return userId || null;
  } catch {
    return null;
  }
};
