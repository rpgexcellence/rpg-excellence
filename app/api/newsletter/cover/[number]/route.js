import { getInsightsEditor, isInsightsEditionVisible, loadManagedEdition } from "../../../../../lib/insights-library";

export async function GET(request, { params }) {
  const { number } = await params;
  const edition = await loadManagedEdition(number, "status,scheduled_at,cover");
  if (!edition?.cover || (!isInsightsEditionVisible(edition) && !await getInsightsEditor())) {
    return new Response(null, { status: 404 });
  }

  return new Response(Buffer.from(edition.cover, "base64"), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
