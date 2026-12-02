import { okJson } from "@/lib/api-response";
import { isAuthSecretConfigured, isLinkedInOAuthConfigured } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/db";

export async function GET() {
  return okJson({
    ok: true,
    app: "learnlab-au",
    databaseConfigured: isDatabaseConfigured(),
    authSecretConfigured: isAuthSecretConfigured(),
    linkedinOAuthConfigured: isLinkedInOAuthConfigured(),
    zeroAiApiKeyRequired: true,
  });
}
