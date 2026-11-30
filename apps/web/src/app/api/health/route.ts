export async function GET() {
    return Response.json({
        status: "ok",
        service: "oi-boy-web",
        version: "0.1.0",
    });
}