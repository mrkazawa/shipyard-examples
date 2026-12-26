// NestJS on Shipyard: `npm run build` compiles src/ to dist/ (tsc), and
// `npm start` runs dist/main.js.
//
// Each route shows one thing a Shipyard project has; README.md lists them.
import "reflect-metadata";
import {
  BadRequestException,
  Body,
  ConsoleLogger,
  Controller,
  Get,
  HttpStatus,
  Module,
  NotFoundException,
  Param,
  Post,
  Redirect,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { FileInterceptor } from "@nestjs/platform-express";
import { createReadStream } from "node:fs";
import * as cache from "./cache";
import * as db from "./db";
import * as files from "./files";
import * as pages from "./pages";

const DEFAULT_PORT = 3000;

// What FileInterceptor (multer, which @nestjs/platform-express includes) hands over.
interface Upload {
  originalname: string;
  buffer: Buffer;
}

// A route that throws, or whose promise rejects, answers 500 and Nest logs
// the error: the app keeps running.
//
// What the app prints is the Logs tab, kept 14 days; a level colours the line.
@Controller()
class AppController {
  @Get()
  async home(): Promise<string> {
    // Your own variable: set GREETING in the Variables tab, then Restart.
    const greeting = process.env.GREETING || "Hello from NestJS.";
    const counts = {
      notes: await db.countNotes(),
      files: files.savedFiles().length,
      queued: await db.countQueued(),
    };
    return pages.homePage("NestJS on Shipyard", greeting, counts, await cache.countVisit());
  }

  // The health check (Settings > Health check: /up): quick, and no database,
  // so a slow query never makes Shipyard restart the app.
  @Get("up")
  up(): string {
    return "ok";
  }

  @Get("db")
  async database(): Promise<{ ok: boolean; version: string }> {
    return { ok: true, version: await db.databaseVersion() };
  }

  @Get("notes")
  async listNotes(): Promise<string> {
    return pages.notesPage(await db.recentNotes());
  }

  @Post("notes")
  @Redirect("/notes", HttpStatus.SEE_OTHER)
  async addNote(@Body("body") posted: unknown): Promise<void> {
    const body = typeof posted === "string" ? posted.trim() : "";
    if (!body) throw new BadRequestException("write a note");
    console.log(`INFO note ${await db.addNote(body)} added`);
  }

  @Get("files")
  listFiles(): string {
    return pages.filesPage();
  }

  // FileInterceptor answers 413 by itself for a file over the limit.
  @Post("files")
  @Redirect("/files", HttpStatus.SEE_OTHER)
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: files.MAX_UPLOAD_BYTES } }))
  upload(@UploadedFile() file: Upload | undefined): void {
    if (!file) throw new BadRequestException("choose a file");
    console.log(`INFO file ${files.save(file.originalname, file.buffer)} saved`);
  }

  @Get("files/:name")
  download(@Param("name") name: string): StreamableFile {
    const path = files.storedPath(name);
    if (path === null) {
      console.warn(`WARNING no file called ${JSON.stringify(name)}`);
      throw new NotFoundException();
    }
    return new StreamableFile(createReadStream(path), { disposition: `attachment; filename="${name}"` });
  }

  @Get("exports")
  async listExports(): Promise<string> {
    return pages.exportsPage(await db.recentExports());
  }

  // Only queues the work: worker.ts does it, so this page answers at once.
  @Post("exports")
  @Redirect("/exports", HttpStatus.SEE_OTHER)
  async queueExport(): Promise<void> {
    console.log(`INFO export ${await db.queueExport()} queued`);
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

async function main(): Promise<void> {
  await db.migrate(); // at every start, before the first request: the tables exist from then on
  // Nest's own lines (its start, an error in a route) without colour codes:
  // the Logs tab shows them as text.
  const app = await NestFactory.create(AppModule, { logger: new ConsoleLogger({ colors: false }) });
  // 0.0.0.0, not localhost: Shipyard's router reaches the app from outside its container.
  await app.listen(Number(process.env.PORT) || DEFAULT_PORT, "0.0.0.0");
}

main().catch((error: Error) => {
  console.error(`ERROR the app did not start: ${error.stack}`);
  process.exit(1);
});
