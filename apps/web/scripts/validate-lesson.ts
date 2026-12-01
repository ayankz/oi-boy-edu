import { readFileSync } from "node:fs";
import { LessonImportSchema } from "../src/lib/schemas/lesson.schema";

const filePath = process.argv[2];

if (!filePath) {
    console.error("Lesson file path is required");
    process.exit(1);
}

try {
    const content = JSON.parse(
        readFileSync(filePath, "utf8")
    );

    const result = LessonImportSchema.safeParse(content);

    if (!result.success) {
        console.error("Lesson validation failed:");
        console.error(JSON.stringify(result.error.issues, null, 2));
        process.exit(1);
    }

    console.log("Lesson validation passed");
} catch (error) {
    console.error(error);
    process.exit(1);
}