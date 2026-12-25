import { ZodError } from "zod";
import { createPersonalizedPdf } from "@/lib/personalization/createPdfServer";

export async function POST(request, { params }) {
  let input;
  try {
    input = await request.json();
  } catch {
    return Response.json(
      { error: "Personalization data must be valid JSON." },
      { status: 400, headers: { "Cache-Control": "private, no-store" } },
    );
  }

  try {
    const { slug } = await params;
    const pdf = await createPersonalizedPdf(slug, input);
    return new Response(pdf, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="personalized-story.pdf"',
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return Response.json(
        { error: "Personalization data is invalid." },
        { status: 400, headers: { "Cache-Control": "private, no-store" } },
      );
    }
    if (
      error instanceof Error &&
      /no longer available|invalid|must include|selection is|enter a valid|appearance option/.test(
        error.message,
      )
    ) {
      return Response.json(
        { error: error.message },
        { status: 400, headers: { "Cache-Control": "private, no-store" } },
      );
    }
    console.error("Personalized PDF generation failed.", error?.name ?? "UnknownError");
    return Response.json(
      { error: "The personalized PDF could not be created. Please try again." },
      { status: 500, headers: { "Cache-Control": "private, no-store" } },
    );
  }
}
