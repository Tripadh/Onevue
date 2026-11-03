import { analyticsJson, authenticateAnalytics } from "../../../../lib/analytics/http";
import { listOwnedResources } from "../../../../lib/analytics/resources";

export async function OPTIONS() {
  return analyticsJson({ success: true });
}

export async function GET(req: Request) {
  try {
    const auth = await authenticateAnalytics(req);
    if (!auth.ok) return auth.response;
    const resources = await listOwnedResources(auth.user._id);
    return analyticsJson({ success: true, resources });
  } catch {
    console.error("analytics_resources_failed");
    return analyticsJson({ success: false, message: "Analytics resources could not be loaded.", code: "query_failed" }, 500);
  }
}
