import "server-only";

export async function GET() {
    return Response.json({
        status: "ok",
        service: "oi-boy-web",
        version: "0.1.0",
        revision: process.env.K_REVISION ?? null,
    }, {
        headers: { "Cache-Control": "no-store" },
    });
}
