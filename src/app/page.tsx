import { LearnLabStudio } from "@/components/LearnLabStudio";
import { getAuthenticatedUser, isLinkedInOAuthConfigured } from "@/lib/auth";
import { DatabaseUnavailableError } from "@/lib/db";
import { loadLearnerWorkspace } from "@/lib/workspace-service";
import type { WorkspacePayload } from "@/types/learnlab";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const authNotice = typeof params.authNotice === "string" ? params.authNotice : null;
  const viewParam =
    typeof params.view === "string"
      ? params.view
      : params.onboarding === "linkedin-pdf"
        ? "onboarding"
        : null;
  const labParam = typeof params.lab === "string" ? params.lab : null;

  let workspace: WorkspacePayload | null = null;
  let dbUnavailable = false;

  try {
    const user = await getAuthenticatedUser();
    if (user) {
      workspace = await loadLearnerWorkspace(user);
    }
  } catch (error) {
    if (error instanceof DatabaseUnavailableError) {
      dbUnavailable = true;
    } else {
      dbUnavailable = true;
    }
  }

  return (
    <LearnLabStudio
      initialWorkspace={workspace}
      linkedinOAuthConfigured={isLinkedInOAuthConfigured()}
      dbUnavailable={dbUnavailable}
      initialAuthNotice={authNotice}
      initialViewParam={viewParam}
      initialLabParam={labParam}
    />
  );
}
