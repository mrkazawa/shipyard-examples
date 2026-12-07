// NestJS on Shipyard: `npm run build` compiles to dist/ (tsc), `npm start`
// runs dist/main.js. The database comes from DATABASE_URL, which Shipyard injects.
import "reflect-metadata";
import { Controller, Get, Header, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import mysql, { RowDataPacket } from "mysql2/promise";
import { FilesController } from "./files";

const DEFAULT_PORT = 3000;

const pool = mysql.createPool(process.env.DATABASE_URL ?? "");

@Controller()
class AppController {
  @Get()
  @Header("Content-Type", "text/html")
  home(): string {
    return (
      "<h1>NestJS on Shipyard</h1><p>The database check is at <a href='/db'>/db</a>," +
      " uploads kept across deploys at <a href='/files'>/files</a>.</p>"
    );
  }

  // A failing query throws, and Nest answers 500.
  @Get("db")
  async db(): Promise<{ ok: boolean; version: string }> {
    const [rows] = await pool.query<RowDataPacket[]>("SELECT VERSION() AS version");
    return { ok: true, version: rows[0].version };
  }
}

@Module({ controllers: [AppController, FilesController] })
class AppModule {}

async function main(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  // 0.0.0.0, not localhost: Shipyard's router reaches the app from outside its container.
  await app.listen(Number(process.env.PORT) || DEFAULT_PORT, "0.0.0.0");
}

void main();
