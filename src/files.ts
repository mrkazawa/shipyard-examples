// Files the app keeps across deploys, such as uploads. Shipyard gives each
// project its own disk and mounts it at SHIPYARD_FILES_DIR (/data). Only that
// folder survives a deploy: anything written anywhere else is gone when the
// app is rebuilt from git. Run locally, the files go to ./data instead.
import {
  BadRequestException,
  Controller,
  Get,
  Header,
  NotFoundException,
  Param,
  Post,
  Redirect,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { createReadStream, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

const UPLOADS = join(process.env.SHIPYARD_FILES_DIR || "data", "uploads");
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MiB a file (larger: HTTP 413); the whole disk is 1 GiB
const NAME_LIMIT = 100;

// What FileInterceptor (multer, which @nestjs/platform-express includes) hands over.
interface Upload {
  originalname: string;
  buffer: Buffer;
}

// The uploaded name, reduced to one that stays inside UPLOADS: no folders,
// no leading dot, only letters, digits, '.', '_' and '-'.
function safeName(name: string): string {
  const cleaned = basename(name).replace(/[^A-Za-z0-9._-]/g, "_").replace(/^\.+/, "").slice(0, NAME_LIMIT);
  return cleaned || "upload";
}

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function savedFiles(): { name: string; size: number }[] {
  if (!existsSync(UPLOADS)) return [];
  return readdirSync(UPLOADS, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => ({ name: entry.name, size: statSync(join(UPLOADS, entry.name)).size }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

@Controller("files")
export class FilesController {
  @Get()
  @Header("Content-Type", "text/html")
  list(): string {
    const rows = savedFiles()
      .map(({ name, size }) => `<li><a href='/files/${escapeHtml(name)}'>${escapeHtml(name)}</a> (${size} bytes)</li>`)
      .join("");
    return (
      "<h1>Files on Shipyard</h1>" +
      `<p>Saved in <code>${escapeHtml(UPLOADS)}</code>, on the project's own disk: kept across deploys.</p>` +
      "<form method='post' action='/files' enctype='multipart/form-data'>" +
      "<input type='file' name='file' required> <button>Upload</button></form>" +
      `<ul>${rows || "<li>No files yet.</li>"}</ul>`
    );
  }

  @Post()
  @Redirect("/files", 303)
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: MAX_UPLOAD_BYTES } }))
  upload(@UploadedFile() file: Upload | undefined): void {
    if (!file) throw new BadRequestException("choose a file");
    mkdirSync(UPLOADS, { recursive: true });
    writeFileSync(join(UPLOADS, safeName(file.originalname)), file.buffer);
  }

  @Get(":name")
  download(@Param("name") name: string): StreamableFile {
    const file = join(UPLOADS, name);
    if (name !== safeName(name) || !existsSync(file)) throw new NotFoundException();
    return new StreamableFile(createReadStream(file), { disposition: `attachment; filename="${name}"` });
  }
}
