// npm run build: check the course, then write the flashcard site's data (js/data/course.js).
import { writeFileSync } from "node:fs";
import { checkCourse, loadCourse, siteData } from "./course.mjs";

const course = loadCourse();
const problems = checkCourse(course);
if (problems.length) {
  console.error(`The course has ${problems.length} problem${problems.length === 1 ? "" : "s"}:\n`);
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}

const data = siteData(course);
const out = new URL("../js/data/course.js", import.meta.url);
writeFileSync(
  out,
  `// Made by npm run build from course/. Don't edit it here.\nexport default ${JSON.stringify(data, null, 2)};\n`
);

const sentences = data.chapters.reduce((sum, chapter) => sum + chapter.sentences.length, 0);
const taught = data.dictionary.filter((entry) => entry.chapter).length;
console.log(
  `${data.chapters.length} chapters, ${sentences} sentences, ${taught} of ${data.dictionary.length} words taught → js/data/course.js`
);
