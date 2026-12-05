import "server-only";

export async function GET() {
    try {
        const wordpressUrl = process.env.WORDPRESS_API_URL;

        if (!wordpressUrl) {
            throw new Error("WORDPRESS_API_URL is not configured");
        }

        const response = await fetch(
            `${wordpressUrl}/wp-json/wp/v2/posts?per_page=1`,
            {
                cache: "no-store",
                redirect: "error",
                signal: AbortSignal.timeout(10000),
            }
        );

        if (!response.ok) {
            throw new Error(`WordPress HTTP ${response.status}`);
        }

        const posts = await response.json();

        if (!Array.isArray(posts) || posts.length === 0) {
            throw new Error("No posts returned");
        }

        return Response.json({
            status: "ok",
            wordpress: "connected",
            post: {
                id: posts[0].id,
                title: posts[0].title.rendered,
            },
        });
    } catch (error) {
        console.error("WordPress connection failed:", error);

        return Response.json(
            {
                status: "error",
                wordpress: "unavailable",
            },
            { status: 503 }
        );
    }
}