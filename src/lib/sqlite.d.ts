// Node 22 runtime. This project's Node 20 typings predate node:sqlite.
declare module "node:sqlite" {
  export class DatabaseSync {
    constructor(path: string);
    exec(sql: string): void;
    prepare(sql: string): {
      get(...args: (string | number)[]): Record<string, unknown> | undefined;
      run(...args: (string | number)[]): { changes: number | bigint };
    };
    close(): void;
  }
}
